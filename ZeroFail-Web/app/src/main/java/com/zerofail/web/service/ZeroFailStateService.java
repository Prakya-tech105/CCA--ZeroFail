package com.zerofail.web.service;

import com.zerofail.web.config.ZeroFailProperties;
import com.zerofail.web.model.FailoverEvent;
import com.zerofail.web.model.OperationalAlert;
import com.zerofail.web.model.OperationsSnapshot;
import com.zerofail.web.model.LogEvent;
import com.zerofail.web.model.StatusResponse;
import com.zerofail.web.model.SubmitRequest;
import com.zerofail.web.model.SubmitResponse;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.nio.file.StandardOpenOption;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class ZeroFailStateService {

    private final ZeroFailProperties properties;
    private final AtomicInteger requestCount;
    private final AtomicInteger simulatedLoad;
    private final Deque<LogEvent> logs;
    private final Deque<FailoverEvent> failoverEvents;
    private volatile String lastProcessedRequest;

    public ZeroFailStateService(ZeroFailProperties properties) {
        this.properties = properties;
        this.requestCount = new AtomicInteger(Math.max(0, properties.getRequestCount()));
        this.simulatedLoad = new AtomicInteger(Math.max(0, properties.getSimulatedLoad()));
        this.logs = new LinkedList<>();
        this.failoverEvents = new LinkedList<>();
        this.lastProcessedRequest = "No request processed yet";
        addLog("Service started for " + properties.getInstanceName() + " in " + properties.getRegionName());
    }

    public Map<String, Object> healthPayload() {
        String health = isHealthy() ? "UP" : "DOWN";
        return Map.of(
                "status", health,
                "service", properties.getProjectName(),
                "instance", properties.getInstanceName(),
                "region", properties.getRegionName(),
                "timestamp", now()
        );
    }

    public StatusResponse statusResponse() {
        String failoverStatus = currentFailoverStatus();
        return new StatusResponse(
                properties.getProjectName(),
                properties.getInstanceName(),
                properties.getRegionName(),
                properties.getAppStatus(),
            failoverStatus,
                requestCount.get(),
                simulatedLoad.get(),
                lastProcessedRequest,
                now()
        );
    }

    public synchronized SubmitResponse submitRequest(SubmitRequest request) {
        if (!isHealthy()) {
            String rejected = "Request " + safeRequestId(request.getRequestId()) + " rejected: instance marked unhealthy";
            addLog(rejected);
            throw new IllegalStateException("Instance is unhealthy. Failover routing will be handled in Phase 3+");
        }

        int incomingLoad = normalizeLoad(request.getLoadSize());
        int updatedCount = requestCount.incrementAndGet();
        int updatedLoad = simulatedLoad.addAndGet(incomingLoad);
        String assignedRegion = chooseRegion(request.getPreferredRegion());
        String requestSummary = safeRequestId(request.getRequestId()) + " | " + safeValue(request.getUserName()) +
                " | " + safeValue(request.getRequestType()) + " | priority=" + safeValue(request.getPriority());
        lastProcessedRequest = requestSummary;

        addLog("Processed " + safeRequestId(request.getRequestId()) + " on " + properties.getInstanceName() +
                " (load +" + incomingLoad + ", total load=" + updatedLoad + ")");

        // Dynamic failover trigger: if total simulated load exceeds configured threshold, append failover event
        int threshold = properties.getFailoverThreshold();
        if (threshold <= 0) {
            // default threshold if not configured
            threshold = 10000000;
        }

        if (updatedLoad >= threshold) {
            String detail = "High load " + updatedLoad + " on " + properties.getInstanceName() + "; routing to other region";
            appendFailoverEvent("NORMAL->FAILOVER_ACTIVE", detail);
        }

        return new SubmitResponse(
                "Request routed to " + properties.getInstanceName(),
                properties.getInstanceName(),
                assignedRegion,
                updatedCount,
                updatedLoad,
            currentFailoverStatus(),
                now()
        );
    }

    public synchronized List<LogEvent> recentLogs() {
        return new ArrayList<>(logs);
    }

    public List<FailoverEvent> recentFailoverEvents() {
        List<FailoverEvent> combined = new ArrayList<>();
        // include in-memory recent events first
        synchronized (failoverEvents) {
            for (FailoverEvent e : failoverEvents) {
                combined.add(e);
            }
        }

        Path logPath = resolveFailoverLogPath();
        if (logPath == null || !Files.exists(logPath)) {
            if (combined.isEmpty()) {
                return List.of(new FailoverEvent(now(), "INFO", "Monitor log not available yet"));
            }
            return combined;
        }

        List<String> lines;
        try {
            lines = Files.readAllLines(logPath);
        } catch (IOException exception) {
            if (combined.isEmpty()) {
                return List.of(new FailoverEvent(now(), "ERROR", "Unable to read monitor log"));
            }
            return combined;
        }

        int limit = Math.max(1, properties.getFailoverLogLimit());

        // iterate file lines from newest to oldest and append until we reach limit
        for (int i = lines.size() - 1; i >= 0 && combined.size() < limit; i--) {
            String line = lines.get(i);
            if (line == null || line.isBlank() || !line.matches("\\d{4}-\\d{2}-\\d{2}T.*")) {
                continue;
            }
            FailoverEvent parsed = parseFailoverEvent(line);
            // avoid duplicating events already present in memory (match timestamp+message)
            boolean dup = combined.stream().anyMatch(e -> e.getTimestamp().equals(parsed.getTimestamp()) && e.getMessage().equals(parsed.getMessage()));
            if (!dup) combined.add(parsed);
        }

        if (combined.isEmpty()) {
            return List.of(new FailoverEvent(now(), "INFO", "No failover events recorded yet"));
        }

        return combined.stream().limit(limit).collect(Collectors.toList());
    }

    public OperationsSnapshot operationsSnapshot() {
        List<FailoverEvent> events = recentFailoverEvents();
        List<FailoverEvent> significantEvents = events.stream()
                .filter(event -> isState(event.getState()))
                .collect(Collectors.toList());

        String currentState = significantEvents.isEmpty() ? "UNKNOWN" : significantEvents.get(0).getState();
        String currentMode = switch (currentState) {
            case "FAILOVER_ACTIVE" -> "Failover Active";
            case "OUTAGE" -> "Outage";
            case "NORMAL" -> "Normal";
            default -> "Monitoring";
        };

        int alertCount = 0;
        int recoveryCount = 0;
        List<OperationalAlert> alerts = new ArrayList<>();

        for (FailoverEvent event : significantEvents) {
            if ("FAILOVER_ACTIVE".equals(event.getState()) || "OUTAGE".equals(event.getState())) {
                alertCount++;
                alerts.add(new OperationalAlert(
                        event.getTimestamp(),
                        "CRITICAL",
                        "Failover alert",
                        event.getMessage()
                ));
                continue;
            }

            if ("NORMAL".equals(event.getState())) {
                recoveryCount++;
                alerts.add(new OperationalAlert(
                        event.getTimestamp(),
                        "INFO",
                        "Recovery notice",
                        event.getMessage()
                ));
            }
        }

        String lastTransition = significantEvents.isEmpty()
                ? "No transitions yet"
                : significantEvents.get(0).getTimestamp() + " | " + significantEvents.get(0).getMessage();

        return new OperationsSnapshot(
                currentState,
                currentMode,
                lastTransition,
                significantEvents.size(),
                alertCount,
                recoveryCount,
                now(),
                alerts.stream().limit(Math.max(1, properties.getFailoverLogLimit())).collect(Collectors.toList())
        );
    }

    public boolean isHealthy() {
        String value = properties.getHealthStatus();
        return value != null && value.toLowerCase(Locale.ROOT).contains("healthy");
    }

    private String chooseRegion(String preferredRegion) {
        if (preferredRegion == null || preferredRegion.isBlank()) {
            return properties.getRegionName();
        }
        return preferredRegion;
    }

    private int normalizeLoad(Integer loadSize) {
        if (loadSize == null || loadSize < 1) {
            return 1;
        }
        return loadSize;
    }

    private String safeRequestId(String value) {
        return (value == null || value.isBlank()) ? "REQ-UNKNOWN" : value;
    }

    private String safeValue(String value) {
        return (value == null || value.isBlank()) ? "N/A" : value;
    }

    private void addLog(String event) {
        logs.addFirst(new LogEvent(now(), event));
        while (logs.size() > properties.getLogLimit()) {
            logs.removeLast();
        }
    }

    private String currentFailoverStatus() {
        for (FailoverEvent event : recentFailoverEvents()) {
            if ("FAILOVER_ACTIVE".equals(event.getState())) {
                return "Active";
            }
            if ("NORMAL".equals(event.getState())) {
                return "Not Active";
            }
            if ("OUTAGE".equals(event.getState())) {
                return "Outage";
            }
        }
        return properties.getFailoverStatus();
    }

    private boolean isState(String value) {
        return "FAILOVER_ACTIVE".equals(value) || "OUTAGE".equals(value) || "NORMAL".equals(value);
    }

    private FailoverEvent parseFailoverEvent(String line) {
        String timestamp = now();
        String message = line.trim();
        String state = "INFO";

        int firstSpace = message.indexOf(' ');
        if (firstSpace > 0) {
            timestamp = message.substring(0, firstSpace);
            message = message.substring(firstSpace + 1).trim();
        }

        if (message.startsWith("state-change:")) {
            String payload = message.substring("state-change:".length()).trim();
            String detail = payload;

            int separator = payload.indexOf('|');
            if (separator >= 0) {
                detail = payload.substring(separator + 1).trim();
                String transition = payload.substring(0, separator).trim();
                int arrow = transition.indexOf("->");
                if (arrow >= 0) {
                    state = transition.substring(arrow + 2).trim();
                }
            }

            return new FailoverEvent(timestamp, state, detail);
        }

        if (message.startsWith("monitor-start:")) {
            return new FailoverEvent(timestamp, "MONITOR_START", message.substring("monitor-start:".length()).trim());
        }

        return new FailoverEvent(timestamp, state, message);
    }

    private void appendFailoverEvent(String transition, String detail) {
        Path logPath = resolveFailoverLogPath();
        if (logPath == null) {
            addLog("Failover event not recorded (no log path configured): " + detail);
            return;
        }

        String iso = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss")) + "Z";
        // normalize arrow spacing to match monitor script (e.g. "NORMAL -> FAILOVER_ACTIVE")
        String normalizedTransition = transition.replace("->", " -> ").replaceAll("\s+->\s+", " -> ");
        String line = iso + " state-change: " + normalizedTransition + " | " + detail + System.lineSeparator();

        // Build the in-memory event now so we always have it available for the dashboard
        String state = "INFO";
        int arrow = normalizedTransition.indexOf("->");
        if (arrow >= 0) {
            state = normalizedTransition.substring(arrow + 2).trim();
        }
        FailoverEvent ev = new FailoverEvent(iso, state, detail);

        try {
            Files.writeString(logPath, line, StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            addLog("Recorded failover event: " + transition + " | " + detail);
        } catch (IOException e) {
            addLog("Failed writing failover log: " + e.getMessage());
        }

        // Always keep a recent in-memory copy so the dashboard updates immediately
        synchronized (failoverEvents) {
            failoverEvents.addFirst(ev);
            while (failoverEvents.size() > Math.max(1, properties.getFailoverLogLimit())) {
                failoverEvents.removeLast();
            }
        }
    }

    private Path resolveFailoverLogPath() {
        String configuredPath = properties.getFailoverLogPath();
        if (configuredPath == null || configuredPath.isBlank()) {
            return null;
        }
        return Path.of(configuredPath);
    }

    private String now() {
        return LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
    }
}
