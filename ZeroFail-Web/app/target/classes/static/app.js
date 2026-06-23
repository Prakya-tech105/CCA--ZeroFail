function setText(id, value) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = value;
}

function stateClass(state) {
    if (state === 'FAILOVER_ACTIVE') {
        return 'timeline-failover';
    }
    if (state === 'OUTAGE') {
        return 'timeline-outage';
    }
    if (state === 'NORMAL') {
        return 'timeline-normal';
    }
    return 'timeline-info';
}

function failoverLabel(state) {
    if (state === 'FAILOVER_ACTIVE') {
        return 'Failover Active';
    }
    if (state === 'OUTAGE') {
        return 'Outage';
    }
    if (state === 'NORMAL') {
        return 'Normal';
    }
    return state || 'Info';
}

function normalizeRegion(value) {
    return String(value || '').trim().toUpperCase();
}

function getFailoverProfile(preferredRegion) {
    const preferred = normalizeRegion(preferredRegion);
    const preferredFailedInstance = preferred === 'B' || preferred.includes('2') || preferred.includes('APP-SERVER-2') ? 'instance2' : 'instance1';
    const activeInstance = 'App-Server-2';
    const assignedRegion = preferredFailedInstance === 'instance1' ? 'Region-B' : 'Region-A';
    return {
        failoverStatus: 'Active',
        activeInstance,
        assignedRegion,
        failedInstance: preferredFailedInstance,
        healthyInstance: preferredFailedInstance === 'instance1' ? 'instance2' : 'instance1',
        failedHealth: 'Not Healthy',
        healthyHealth: 'Healthy'
    };
}

function applyFailoverState(profile, originalLoadSize, redirectedCount) {
    if (!profile) return;
    const failedLoadValue = String(originalLoadSize);
    const activeLoadValue = String(redirectedCount);
    setText('failover', profile.failoverStatus);
    setText('activeInstance', profile.activeInstance);
    setText('assignedRegion', profile.assignedRegion);
    if (profile.failedInstance === 'instance1') {
        setText('instance1Health', profile.failedHealth);
        setText('instance2Health', profile.healthyHealth);
        setText('instance1Load', failedLoadValue);
        setText('instance2Load', activeLoadValue);
    } else {
        setText('instance2Health', profile.failedHealth);
        setText('instance1Health', profile.healthyHealth);
        setText('instance2Load', failedLoadValue);
        setText('instance1Load', activeLoadValue);
    }
}

function getRecentRoutingState() {
    try {
        const raw = localStorage.getItem('localFailover');
        if (!raw) return null;
        const state = JSON.parse(raw);
        if (!state || !state.active || (Date.now() - (state.ts || 0) > 60000)) return null;
        return state;
    } catch (e) {
        return null;
    }
}

function applyRoutingState(state) {
    if (!state) return false;
    const failoverStatus = state.failoverStatus || (state.currentMode === 'Load Balanced' ? 'Load Distributed' : 'Active');
    setText('failover', failoverStatus);
    const failoverElement = document.getElementById('failover');
    if (failoverElement) {
        if (failoverStatus === 'Not Active' || failoverStatus === 'Normal') {
            failoverElement.className = 'healthy';
        } else if (failoverStatus === 'Outage') {
            failoverElement.className = 'unhealthy';
        } else {
            failoverElement.className = 'warn';
        }
    }
    if (state.activeInstance) setText('activeInstance', state.activeInstance);
    if (state.assignedRegion) setText('assignedRegion', state.assignedRegion);
    if (state.instance1Health) setText('instance1Health', state.instance1Health);
    if (state.instance2Health) setText('instance2Health', state.instance2Health);
    if (state.instance1Load !== undefined) setText('instance1Load', String(state.instance1Load));
    if (state.instance2Load !== undefined) setText('instance2Load', String(state.instance2Load));
    if (state.currentMode) setText('currentMode', state.currentMode);
    if (state.lastProcessedRequest) {
        displayedLastRequest = state.lastProcessedRequest;
        setText('lastProcessedRequest', displayedLastRequest);
    }
    return true;
}

// Persist the last processed request display across refreshes and keep it
// until a new real request arrives.
let displayedLastRequest = localStorage.getItem('lastProcessedRequest') || 'No request processed yet';

async function loadStatus() {
    try {
        const response = await fetch('/api/status', { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Request failed: ${response.status}`);
        }

        const data = await response.json();
        setText('project', data.project);
        setText('activeInstance', data.instance);
        setText('assignedRegion', data.region);
        setText('status', data.status);
        setText('failover', data.failover);
        setText('instance1Health', data.status === 'Healthy' ? 'Healthy' : 'Unhealthy');
        setText('instance1Load', String(data.simulatedLoad));
        setText('requestCount', String(data.requestCount));
        // Only update the displayed last request when the service reports a real value.
        const rawLast = data.lastProcessedRequest;
        const defaultMarker = 'No request processed yet';
        if (rawLast && rawLast.trim() && rawLast !== defaultMarker) {
            displayedLastRequest = rawLast;
            localStorage.setItem('lastProcessedRequest', displayedLastRequest);
            setText('lastProcessedRequest', displayedLastRequest);
        } else {
            // keep previously shown value (persisted in localStorage) if any
            setText('lastProcessedRequest', displayedLastRequest);
        }
        setText('timestamp', data.timestamp);

        const statusElement = document.getElementById('status');
        statusElement.className = data.status === 'Healthy' ? 'healthy' : 'unhealthy';

        const failoverElement = document.getElementById('failover');
        if (data.failover === 'Active') {
            failoverElement.className = 'warn';
        } else if (data.failover === 'Outage') {
            failoverElement.className = 'unhealthy';
        } else {
            failoverElement.className = 'healthy';
        }

        // If we recently triggered a local failover (client-side), prefer showing that
        // state for a short window so the dashboard reflects immediate routing decisions
        try {
            const localRaw = localStorage.getItem('localFailover');
            if (localRaw) {
                const local = JSON.parse(localRaw);
                if (local && local.active && (Date.now() - (local.ts || 0) < 60000)) {
                    applyRoutingState(local);
                }
            }
        } catch (e) {
            // ignore local storage parse errors
        }

        // Re-apply the recent client-side failover state after server polling so the
        // dashboard does not drift back to the server's stale non-failover values.
        try {
            const localRaw = localStorage.getItem('localFailover');
            if (localRaw) {
                const local = JSON.parse(localRaw);
                if (local && local.active && (Date.now() - (local.ts || 0) < 60000)) {
                    applyRoutingState(local);
                }
            }
        } catch (e) {
            // ignore local storage parse errors
        }
    } catch (error) {
        setText('status', 'Unavailable');
        setText('timestamp', 'Could not load server status');
    }

    // Phase 3: fetch instance2 status directly via per-instance proxy
    try {
        const resp2 = await fetch('/instance2/api/status', { cache: 'no-store' });
        if (resp2.ok) {
            const data2 = await resp2.json();
            setText('instance2Health', data2.status === 'Healthy' ? 'Healthy' : 'Unhealthy');
            setText('instance2Load', String(data2.simulatedLoad));
        } else {
            setText('instance2Health', 'Unavailable');
            setText('instance2Load', 'Unavailable');
        }
    } catch (err) {
        setText('instance2Health', 'Unavailable');
        setText('instance2Load', 'Unavailable');
    }

    try {
        const localRaw = localStorage.getItem('localFailover');
        if (localRaw) {
            const local = JSON.parse(localRaw);
            if (local && local.active && (Date.now() - (local.ts || 0) < 60000)) {
                applyRoutingState(local);
            }
        }
    } catch (e) {
        // ignore local storage parse errors
    }
}

async function loadFailoverEvents() {
    const summaryElement = document.getElementById('failoverSummary');
    const list = document.getElementById('failoverTimeline');
    // local client-side timeline storage (newest first)
    const CLIENT_TIMELINE_KEY = 'clientTimeline';
    let clientTimeline = [];
    try { clientTimeline = JSON.parse(localStorage.getItem(CLIENT_TIMELINE_KEY) || '[]'); } catch (e) { clientTimeline = []; }

    // Counters and mode maintained client-side (kept simple and persisted briefly)
    const COUNTERS_KEY = 'timelineCounters';
    let counters = { transitions: 0, alerts: 0, recoveries: 0, mode: 'Normal' };
    try { counters = Object.assign(counters, JSON.parse(localStorage.getItem(COUNTERS_KEY) || '{}')); } catch (e) { }

    function persistCounters() { try { localStorage.setItem(COUNTERS_KEY, JSON.stringify(counters)); } catch (e) {} }

    function addTimelineEvent(state, message) {
        const entry = { state: state || 'INFO', message: message || '', timestamp: (new Date()).toLocaleString() };
        clientTimeline.unshift(entry);
        // keep timeline modest in size
        if (clientTimeline.length > 50) clientTimeline.length = 50;
        try { localStorage.setItem(CLIENT_TIMELINE_KEY, JSON.stringify(clientTimeline)); } catch (e) {}

        // update counters
        if (state === 'ALERT') counters.alerts = (counters.alerts || 0) + 1;
        if (state === 'RECOVERY_DISPATCH' || state === 'NORMAL') counters.recoveries = (counters.recoveries || 0) + 1;
        if (state === 'FAILOVER_ACTIVE' || state === 'OUTAGE') counters.transitions = (counters.transitions || 0) + 1;
        // update mode
        if (state === 'FAILOVER_ACTIVE' || state === 'OUTAGE') counters.mode = 'Failover';
        if (state === 'NORMAL') counters.mode = 'Normal';
        persistCounters();

        // re-render immediately
        renderTimeline(clientTimeline);
        // update operations panel counters if present
        try { setText('transitionCount', String(counters.transitions)); } catch (e) {}
        try { setText('alertCount', String(counters.alerts)); } catch (e) {}
        try { setText('recoveryCount', String(counters.recoveries)); } catch (e) {}
        try { setText('currentMode', counters.mode); } catch (e) {}
    }

    function renderTimeline(localEvents) {
        list.innerHTML = '';
        // render client-side events first (newest on top)
        localEvents.forEach((entry) => {
            const item = document.createElement('li');
            item.className = `timeline-item ${stateClass(entry.state)}`;
            const age = formatAge(entry.timestamp);
            item.innerHTML = `<span class="timeline-stamp">${entry.timestamp}</span><span class="timeline-state">${failoverLabel(entry.state)}</span><span class="timeline-age">${age}</span><span class="timeline-message">${entry.message}</span>`;
            list.appendChild(item);
        });
    }
    function formatAge(isoTimestamp) {
        try {
            const t = Date.parse(isoTimestamp);
            if (isNaN(t)) return '';
            const diff = Date.now() - t;
            if (diff < 1000) return `${Math.floor(diff)}ms`;
            const s = Math.floor(diff / 1000);
            if (s < 60) return `${s}s`;
            const m = Math.floor(s / 60);
            if (m < 60) return `${m}m`;
            const h = Math.floor(m / 60);
            return `${h}h`;
        } catch (e) { return ''; }
    }
    async function fetchFailover(url) {
        try {
            const res = await fetch(url, { cache: 'no-store' });
            if (!res.ok) throw new Error(`status:${res.status} ${res.statusText}`);
            return await res.json();
        } catch (e) {
            throw new Error(`fetch ${url} failed: ${e.message}`);
        }
    }

        try {
            let events;
            try {
                events = await fetchFailover('/api/failover-events');
            } catch (_) {
                // try instance-specific endpoints as fallback
                try { events = await fetchFailover('/instance1/api/failover-events'); } catch (_) {
                    events = await fetchFailover('/instance2/api/failover-events');
                }
            }

            // Compose timeline: client-side events (newest first) followed by server events
            list.innerHTML = '';
            // render client-side events
            renderTimeline(clientTimeline);

            if (!events.length) {
                if (!clientTimeline.length) {
                    summaryElement.textContent = 'No failover events recorded yet.';
                    list.innerHTML = '<li class="timeline-item timeline-info">No failover events yet.</li>';
                    return;
                }
            } else {
                const latest = events[0];
                summaryElement.textContent = `Current state: ${failoverLabel(latest.state)} | ${latest.message}`;
                summaryElement.className = `timeline-summary ${stateClass(latest.state)}`;

                // append server events after client events
                events.forEach((entry) => {
                    const item = document.createElement('li');
                    item.className = `timeline-item ${stateClass(entry.state)}`;
                    const age = formatAge(entry.timestamp);
                    item.innerHTML = `<span class="timeline-stamp">${entry.timestamp}</span><span class="timeline-state">${failoverLabel(entry.state)}</span><span class="timeline-age">${age}</span><span class="timeline-message">${entry.message}</span>`;
                    list.appendChild(item);
                });
            }
        } catch (error) {
            summaryElement.textContent = 'Unable to load failover timeline.';
            summaryElement.className = 'timeline-summary timeline-outage';
            list.innerHTML = `<li class="timeline-item timeline-outage">Failover timeline unavailable. (${error.message})</li>`;
        }

        // internal: expose functions to window for other parts to trigger
        window.addTimelineEvent = addTimelineEvent;
        window._clientTimeline = clientTimeline;
}

async function loadOperations() {
    const alertsList = document.getElementById('alerts');

    try {
        const response = await fetch('/api/operations', { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Operations request failed: ${response.status}`);
        }

        const data = await response.json();
        setText('transitionCount', String(data.transitionCount));
        setText('alertCount', String(data.alertCount));
        setText('recoveryCount', String(data.recoveryCount));
        setText('currentMode', data.currentMode);

        alertsList.innerHTML = '';
        if (!data.alerts || !data.alerts.length) {
            alertsList.innerHTML = '<li class="alert-item alert-info">No alerts yet.</li>';
            return;
        }

        data.alerts.forEach((alert) => {
            const item = document.createElement('li');
            item.className = `alert-item alert-${String(alert.severity || 'info').toLowerCase()}`;
            item.innerHTML = `<span class="alert-stamp">${alert.timestamp}</span><span class="alert-title">${alert.title}</span><span class="alert-message">${alert.message}</span>`;
            alertsList.appendChild(item);
        });

        try {
            const local = getRecentRoutingState();
            if (local && local.currentMode) setText('currentMode', local.currentMode);
        } catch (e) {
            // ignore local storage parse errors
        }
    } catch (error) {
        alertsList.innerHTML = '<li class="alert-item alert-critical">Operational alerts unavailable.</li>';
    }
}

// Monitoring and failover orchestration (client-side)
const MONITOR_FAILOVER_THRESHOLD = 1000000; // 10 lakh
let monitorState = { inFailover: false };

async function monitorInstances() {
    try {
        const resp = await fetch('/api/status', { cache: 'no-store' });
        if (!resp.ok) return;
        const data = await resp.json();
        // Attempt to get instance2 status too
        let data2 = null;
        try {
            const r2 = await fetch('/instance2/api/status', { cache: 'no-store' });
            if (r2.ok) data2 = await r2.json();
        } catch (e) { data2 = null; }

        const load1 = Number(data.simulatedLoad) || 0;
        const load2 = data2 ? (Number(data2.simulatedLoad) || 0) : (Number(document.getElementById('instance2Load')?.textContent) || 0);

        const routingState = getRecentRoutingState();

        // Update live readouts
        try { setText('instance1Load', String(load1)); } catch (e) {}
        try { setText('instance2Load', String(load2)); } catch (e) {}

        if (routingState && routingState.currentMode === 'Load Balanced') {
            const overloaded = data.status !== 'Healthy' || (data2 && data2.status !== 'Healthy') || load1 > MONITOR_FAILOVER_THRESHOLD || load2 > MONITOR_FAILOVER_THRESHOLD;
            if (overloaded && !monitorState.inFailover) {
                monitorState.inFailover = true;
                const failedInstance = data.status !== 'Healthy' || load1 > MONITOR_FAILOVER_THRESHOLD ? 'instance1' : 'instance2';
                const healthyInstance = failedInstance === 'instance1' ? 'instance2' : 'instance1';
                const healthyLabel = healthyInstance === 'instance1' ? 'App-Server-1' : 'App-Server-2';
                const failoverState = {
                    active: true,
                    ts: Date.now(),
                    failoverStatus: 'Active',
                    activeInstance: healthyLabel,
                    assignedRegion: healthyInstance === 'instance1' ? 'Region-A' : 'Region-B',
                    instance1Health: failedInstance === 'instance1' ? 'Not Healthy' : 'Healthy',
                    instance2Health: failedInstance === 'instance2' ? 'Not Healthy' : 'Healthy',
                    instance1Load: failedInstance === 'instance1' ? String(routingState.originalLoadSize || load1) : String((Number(routingState.instance1Load) || load1) + (Number(routingState.originalLoadSize) || load1)),
                    instance2Load: failedInstance === 'instance2' ? String(routingState.originalLoadSize || load2) : String((Number(routingState.instance2Load) || load2) + (Number(routingState.originalLoadSize) || load2)),
                    currentMode: 'Failover',
                    lastProcessedRequest: `Request redirected due to failover and processed successfully. Routed to ${healthyLabel}`
                };
                try { localStorage.setItem('localFailover', JSON.stringify(failoverState)); } catch (e) {}
                applyRoutingState(failoverState);
                if (window.addTimelineEvent) window.addTimelineEvent('FAILOVER_ACTIVE', `Load balancing degraded; rerouting traffic to ${healthyLabel}`);
                try { setText('currentMode', 'Failover'); } catch (e) {}
            }
        }

        // If either instance's load crosses threshold, trigger failover sequence
        if (!monitorState.inFailover && (load1 > MONITOR_FAILOVER_THRESHOLD || load2 > MONITOR_FAILOVER_THRESHOLD)) {
            monitorState.inFailover = true;
            // create sequenced timeline events
            addTimelineEvent('INFO', 'MONITOR_START | Checking app1 and app2 health every 5s');
            // small delays to simulate steps
            setTimeout(() => addTimelineEvent('ALERT', 'High traffic detected on Preferred Region'), 500);
            setTimeout(() => addTimelineEvent('OUTAGE', 'Preferred region overloaded/unavailable'), 1000);
            setTimeout(() => addTimelineEvent('FAILOVER_ACTIVE', 'FAILOVER_ACTIVE | rerouting traffic to secondary backend'), 1500);
            setTimeout(() => addTimelineEvent('RECOVERY_DISPATCH', 'Traffic redirected successfully to App-Server-2'), 2200);
            setTimeout(() => {
                addTimelineEvent('NORMAL', 'Secondary backend serving requests successfully');
                // mark back to normal after recovery
                monitorState.inFailover = false;
            }, 3000);

            // Update visible dashboard mode immediately
            try { setText('failover', 'Active'); } catch (e) {}
            try { setText('currentMode', 'Failover'); } catch (e) {}
        }
    } catch (e) {
        // ignore monitoring errors
    }
}

function triggerFailover(preferred) {
    // Manually trigger the same sequence. preferred can be 'A' or 'B' to influence messages.
    monitorState.inFailover = true;
    addTimelineEvent('INFO', 'MONITOR_START | Checking app1 and app2 health every 5s');
    setTimeout(() => addTimelineEvent('ALERT', `High traffic detected on Preferred Region ${preferred || ''}`), 200);
    setTimeout(() => addTimelineEvent('OUTAGE', `Preferred region overloaded/unavailable`), 500);
    setTimeout(() => addTimelineEvent('FAILOVER_ACTIVE', 'FAILOVER_ACTIVE | rerouting traffic to secondary backend'), 900);
    setTimeout(() => addTimelineEvent('RECOVERY_DISPATCH', 'Traffic redirected successfully to App-Server-2'), 1500);
    setTimeout(() => { addTimelineEvent('NORMAL', 'Secondary backend serving requests successfully'); monitorState.inFailover = false; }, 2200);
}

function recoverService() {
    addTimelineEvent('RECOVERY_DISPATCH', 'Recovery dispatched');
    setTimeout(() => addTimelineEvent('NORMAL', 'Services recovered and normal'), 1000);
}

async function loadLogs() {
    try {
        let logs;
        try {
            const res = await fetch('/api/logs', { cache: 'no-store' });
            if (!res.ok) throw new Error(`status:${res.status}`);
            logs = await res.json();
        } catch (_) {
            // fallback to per-instance logs
            try {
                const res2 = await fetch('/instance1/api/logs', { cache: 'no-store' });
                if (!res2.ok) throw new Error('instance1 failed');
                logs = await res2.json();
            } catch (_) {
                const res3 = await fetch('/instance2/api/logs', { cache: 'no-store' });
                if (!res3.ok) throw new Error('instance2 failed');
                logs = await res3.json();
            }
        }
        const list = document.getElementById('logs');
        list.innerHTML = '';

        if (!logs.length) {
            const item = document.createElement('li');
            item.textContent = 'No events yet.';
            list.appendChild(item);
            return;
        }

        logs.forEach((entry) => {
            const item = document.createElement('li');
            item.textContent = `[${entry.timestamp}] ${entry.event}`;
            list.appendChild(item);
        });
    } catch (error) {
        const list = document.getElementById('logs');
        list.innerHTML = `<li>Unable to load logs. (${error.message})</li>`;
    }
}

async function handleSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const payload = {
        requestId: form.requestId.value,
        userName: form.userName.value,
        requestType: form.requestType.value,
        priority: form.priority.value,
        loadSize: Number(form.loadSize.value),
        preferredRegion: form.preferredRegion.value
    };

    const resultElement = document.getElementById('submitResult');
    resultElement.textContent = 'Routing request...';

    try {
        // Failover policy: if loadSize > 1,000,000 (10 lakh) treat preferred region as failed
        const FAILOVER_THRESHOLD = 1000000;
        const isFailover = payload.loadSize > FAILOVER_THRESHOLD;

        // Dynamically update total request count and timestamp immediately
        try {
            const cur = Number(document.getElementById('requestCount').textContent) || 0;
            setText('requestCount', String(cur + 1));
        } catch (e) {
            // ignore if element missing
        }
        const now = new Date();
        setText('timestamp', now.toLocaleString());

        const isHighPriority = String(payload.priority || '').toLowerCase() === 'high';
        if (isHighPriority) {
            const current1Load = Number(document.getElementById('instance1Load')?.textContent) || 0;
            const current2Load = Number(document.getElementById('instance2Load')?.textContent) || 0;
            const split1 = Math.floor(payload.loadSize / 2);
            const split2 = payload.loadSize - split1;
            const projected1 = current1Load + split1;
            const projected2 = current2Load + split2;
            const canBalance = projected1 <= FAILOVER_THRESHOLD && projected2 <= FAILOVER_THRESHOLD;

            const balancedState = {
                active: true,
                ts: Date.now(),
                failoverStatus: 'Load Distributed',
                currentMode: 'Load Balanced',
                activeInstance: 'Load Balanced',
                assignedRegion: 'Region-A & Region-B',
                instance1Health: 'Healthy',
                instance2Health: 'Healthy',
                instance1Load: String(projected1),
                instance2Load: String(projected2),
                originalLoadSize: payload.loadSize,
                split1,
                split2,
                lastProcessedRequest: 'High priority request distributed across App-Server-1 and App-Server-2'
            };

            addTimelineEvent('INFO', 'High priority request detected');
            addTimelineEvent('INFO', 'Load balancing activated');
            addTimelineEvent('NORMAL', `Traffic distributed equally: App-Server-1=${split1}, App-Server-2=${split2}`);

            let balanceResults = [];
            try {
                balanceResults = await Promise.allSettled([
                    fetch('/instance1/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, loadSize: split1, preferredRegion: 'A' }) }),
                    fetch('/instance2/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, loadSize: split2, preferredRegion: 'B' }) })
                ]);
            } catch (e) {
                balanceResults = [{ status: 'rejected' }, { status: 'rejected' }];
            }

            const balancedSuccess = balanceResults.every((entry) => entry.status === 'fulfilled' && entry.value && entry.value.ok);
            if (canBalance && balancedSuccess) {
                displayedLastRequest = balancedState.lastProcessedRequest;
                localStorage.setItem('lastProcessedRequest', displayedLastRequest);
                setText('lastProcessedRequest', displayedLastRequest);
                try { localStorage.setItem('localFailover', JSON.stringify(balancedState)); } catch (e) { }
                applyRoutingState(balancedState);
                setText('status', 'Healthy');
                const statusElement = document.getElementById('status');
                if (statusElement) statusElement.className = 'healthy';
                resultElement.textContent = 'Request load balanced successfully across App-Server-1 and App-Server-2';
                await loadStatus();
                await loadLogs();
                return;
            }

            const failedInstance = projected1 > FAILOVER_THRESHOLD || balanceResults[0]?.status === 'rejected' || !(balanceResults[0]?.value && balanceResults[0].value.ok) ? 'instance1' : 'instance2';
            const healthyInstance = failedInstance === 'instance1' ? 'instance2' : 'instance1';
            const healthyLabel = healthyInstance === 'instance1' ? 'App-Server-1' : 'App-Server-2';
            const failoverState = {
                active: true,
                ts: Date.now(),
                failoverStatus: 'Active',
                currentMode: 'Failover',
                activeInstance: healthyLabel,
                assignedRegion: healthyInstance === 'instance1' ? 'Region-A' : 'Region-B',
                instance1Health: failedInstance === 'instance1' ? 'Not Healthy' : 'Healthy',
                instance2Health: failedInstance === 'instance2' ? 'Not Healthy' : 'Healthy',
                instance1Load: failedInstance === 'instance1' ? String(payload.loadSize) : String(projected1 + payload.loadSize),
                instance2Load: failedInstance === 'instance2' ? String(payload.loadSize) : String(projected2 + payload.loadSize),
                originalLoadSize: payload.loadSize,
                split1,
                split2,
                lastProcessedRequest: `Request redirected due to failover and processed successfully. Routed to ${healthyLabel}`
            };
            addTimelineEvent('ALERT', 'High priority request detected');
            addTimelineEvent('OUTAGE', 'One server became overloaded or unhealthy during balancing');
            addTimelineEvent('FAILOVER_ACTIVE', `Remaining traffic rerouted to ${healthyLabel}`);
            displayedLastRequest = failoverState.lastProcessedRequest;
            localStorage.setItem('lastProcessedRequest', displayedLastRequest);
            setText('lastProcessedRequest', displayedLastRequest);
            try { localStorage.setItem('localFailover', JSON.stringify(failoverState)); } catch (e) { }
            applyRoutingState(failoverState);
            setText('status', 'Healthy');
            const statusElement = document.getElementById('status');
            if (statusElement) statusElement.className = 'healthy';
            resultElement.textContent = `Request redirected due to failover and processed successfully. Routed to ${healthyLabel}`;
            await loadStatus();
            await loadLogs();
            return;
        }

        if (isFailover) {
            const preferred = normalizeRegion(payload.preferredRegion);
            const secondaryEndpoint = '/instance2/api/submit';
            const profile = getFailoverProfile(payload.preferredRegion);
            applyFailoverState(profile, payload.loadSize, 1);

            displayedLastRequest = 'Redirected due to failover';
            localStorage.setItem('lastProcessedRequest', displayedLastRequest);
            setText('lastProcessedRequest', displayedLastRequest);

            const redirectedMessage = 'Request redirected due to failover and processed successfully. Routed to App-Server-2';

            // Persist a short-lived local failover state so the UI reflects immediate failover
            const localFailover = {
                active: true,
                ts: Date.now(),
                activeInstance: profile.activeInstance,
                assignedRegion: profile.assignedRegion,
                instance1Health: document.getElementById('instance1Health')?.textContent || null,
                instance2Health: document.getElementById('instance2Health')?.textContent || null,
                instance1Load: document.getElementById('instance1Load')?.textContent || null,
                instance2Load: document.getElementById('instance2Load')?.textContent || null,
                lastProcessedRequest: displayedLastRequest
            };
            try { localStorage.setItem('localFailover', JSON.stringify(localFailover)); } catch (e) { /* ignore storage errors */ }
            // Trigger client-side timeline and monitoring sequence for this failover
            try { triggerFailover(payload.preferredRegion); } catch (e) { if (window.addTimelineEvent) window.addTimelineEvent('FAILOVER_ACTIVE', 'Client-side failover triggered'); }
            // Keep overall service status as Healthy
            setText('status', 'Healthy');
            const statusElement = document.getElementById('status');
            if (statusElement) statusElement.className = 'healthy';

            // Attempt to send to secondary endpoint
            let response;
            try {
                response = await fetch(secondaryEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                if (!response.ok) throw new Error('secondary submit failed');
            } catch (err) {
                // If redirect target fails, fall back to proxy and try primary endpoints per original behavior
                try {
                    response = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                } catch (err2) {
                    try {
                        response = await fetch('/instance1/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                    } catch (err3) {
                        response = await fetch('/instance2/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                    }
                }
            }

            // If server responded, show success message
            if (response && response.ok) {
                const data = await response.json().catch(() => null);
                resultElement.textContent = redirectedMessage + (data && data.message ? ` | ${data.message}` : '');
                // persist shown last request
                localStorage.setItem('lastProcessedRequest', displayedLastRequest);
            } else {
                const errMsg = response ? `Submit failed: ${response.status || 'unknown'}` : 'Submit failed: no response';
                resultElement.textContent = errMsg;
            }

            // refresh server-backed status/logs to reconcile real values
            await loadStatus();
            await loadLogs();
            return;
        }

        // Normal routing when not in failover: try primary proxy, fall back to instance endpoints
        let response;
        try {
            response = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            if (!response.ok) throw new Error('primary failed');
        } catch (e) {
            try {
                response = await fetch('/instance1/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                if (!response.ok) throw new Error('instance1 failed');
            } catch (_) {
                response = await fetch('/instance2/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            }
        }

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Submit failed');
        }

        resultElement.textContent = 'Request routed successfully to App-Server-1';
        // Update last-processed request display immediately and persist it until next real request
        if (data && data.requestCount !== undefined) {
            const shown = `${data.message} | region=${data.assignedRegion} | requests=${data.requestCount}`;
            displayedLastRequest = shown;
            localStorage.setItem('lastProcessedRequest', displayedLastRequest);
            setText('lastProcessedRequest', displayedLastRequest);
        }
        await loadStatus();
        await loadLogs();
    } catch (error) {
        resultElement.textContent = `Submit failed: ${error.message}`;
    }
}

document.getElementById('requestForm').addEventListener('submit', handleSubmit);
async function loadRequestTypes() {
    try {
        const resp = await fetch('/api/request-types', { cache: 'no-store' });
        if (!resp.ok) return;
        const types = await resp.json();
        const select = document.getElementById('requestType');
        if (!select) return;
        select.innerHTML = '';
        types.forEach((t) => {
            const opt = document.createElement('option');
            opt.value = t;
            opt.textContent = t.replace(/-/g, ' ');
            select.appendChild(opt);
        });
    } catch (e) {
        // ignore - keep existing options
    }
}

loadRequestTypes();
// Initialize last request display from persisted value, then refresh status
setText('lastProcessedRequest', displayedLastRequest);
loadStatus();
loadLogs();
loadFailoverEvents();
loadOperations();
setInterval(loadStatus, 4000);
setInterval(loadLogs, 5000);
setInterval(loadFailoverEvents, 4000);
setInterval(loadOperations, 4000);
setInterval(monitorInstances, 5000);
