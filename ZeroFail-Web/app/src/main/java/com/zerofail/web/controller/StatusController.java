package com.zerofail.web.controller;

import com.zerofail.web.model.LogEvent;
import com.zerofail.web.model.FailoverEvent;
import com.zerofail.web.model.OperationsSnapshot;
import com.zerofail.web.model.StatusResponse;
import com.zerofail.web.model.SubmitRequest;
import com.zerofail.web.model.SubmitResponse;
import com.zerofail.web.service.ZeroFailStateService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
public class StatusController {

    private final ZeroFailStateService stateService;

    public StatusController(ZeroFailStateService stateService) {
        this.stateService = stateService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        HttpStatus code = stateService.isHealthy() ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
        return ResponseEntity.status(code).body(stateService.healthPayload());
    }

    @GetMapping("/api/status")
    public StatusResponse status() {
        return stateService.statusResponse();
    }

    @PostMapping("/api/submit")
    public ResponseEntity<?> submit(@RequestBody SubmitRequest request) {
        try {
            SubmitResponse response = stateService.submitRequest(request);
            return ResponseEntity.ok(response);
        } catch (IllegalStateException exception) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", exception.getMessage()));
        }
    }

    @GetMapping("/api/logs")
    public List<LogEvent> logs() {
        return stateService.recentLogs();
    }

    @GetMapping("/api/failover-events")
    public List<FailoverEvent> failoverEvents() {
        return stateService.recentFailoverEvents();
    }

    @GetMapping("/api/operations")
    public OperationsSnapshot operations() {
        return stateService.operationsSnapshot();
    }

    @GetMapping("/api/request-types")
    public List<String> requestTypes() {
        return List.of(
                "Data-Processing",
                "Analytics",
                "Image-Processing",
                "Notification",
                "Reporting",
                "Other"
        );
    }
}
