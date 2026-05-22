function setText(id, value) {
    document.getElementById(id).textContent = value;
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
}

async function loadFailoverEvents() {
    const summaryElement = document.getElementById('failoverSummary');
    const list = document.getElementById('failoverTimeline');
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
        list.innerHTML = '';

        if (!events.length) {
            summaryElement.textContent = 'No failover events recorded yet.';
            list.innerHTML = '<li class="timeline-item timeline-info">No failover events yet.</li>';
            return;
        }

        const latest = events[0];
        summaryElement.textContent = `Current state: ${failoverLabel(latest.state)} | ${latest.message}`;
        summaryElement.className = `timeline-summary ${stateClass(latest.state)}`;

        events.forEach((entry) => {
            const item = document.createElement('li');
            item.className = `timeline-item ${stateClass(entry.state)}`;
            item.innerHTML = `<span class="timeline-stamp">${entry.timestamp}</span><span class="timeline-state">${failoverLabel(entry.state)}</span><span class="timeline-message">${entry.message}</span>`;
            list.appendChild(item);
        });
    } catch (error) {
        summaryElement.textContent = 'Unable to load failover timeline.';
        summaryElement.className = 'timeline-summary timeline-outage';
        list.innerHTML = `<li class="timeline-item timeline-outage">Failover timeline unavailable. (${error.message})</li>`;
    }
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
    } catch (error) {
        alertsList.innerHTML = '<li class="alert-item alert-critical">Operational alerts unavailable.</li>';
    }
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
        // try primary proxy, fall back to instance endpoints if proxy fails
        let response;
        try {
            response = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            if (!response.ok) throw new Error('primary failed');
        } catch (e) {
            try { response = await fetch('/instance1/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
                if (!response.ok) throw new Error('instance1 failed');
            } catch (_) {
                response = await fetch('/instance2/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            }
        }

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Submit failed');
        }

        resultElement.textContent = `${data.message} | region=${data.assignedRegion} | requests=${data.requestCount}`;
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
