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
        setText('lastProcessedRequest', data.lastProcessedRequest);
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
}

async function loadFailoverEvents() {
    const summaryElement = document.getElementById('failoverSummary');
    const list = document.getElementById('failoverTimeline');

    try {
        const response = await fetch('/api/failover-events', { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Failover request failed: ${response.status}`);
        }

        const events = await response.json();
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
        list.innerHTML = '<li class="timeline-item timeline-outage">Failover timeline unavailable.</li>';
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
        const response = await fetch('/api/logs', { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Log request failed: ${response.status}`);
        }
        const logs = await response.json();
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
        list.innerHTML = '<li>Unable to load logs.</li>';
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
        const response = await fetch('/api/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Submit failed');
        }

        resultElement.textContent = `${data.message} | region=${data.assignedRegion} | requests=${data.requestCount}`;
        await loadStatus();
        await loadLogs();
    } catch (error) {
        resultElement.textContent = `Submit failed: ${error.message}`;
    }
}

document.getElementById('requestForm').addEventListener('submit', handleSubmit);

loadStatus();
loadLogs();
loadFailoverEvents();
loadOperations();
setInterval(loadStatus, 4000);
setInterval(loadLogs, 5000);
setInterval(loadFailoverEvents, 4000);
setInterval(loadOperations, 4000);
