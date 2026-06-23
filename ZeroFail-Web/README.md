# ZeroFail Web: Multi-Region Cloud Architecture with Automated Failover

This repository contains a cloud-computing mini-project implemented with Java Spring Boot.

## Current Progress

This codebase is implemented up to **Phase 7**:
- Phase 1: Spring Boot app with `/`, `/health`, `/api/status`
- Phase 2: Environment-driven instance metadata, request submission API, and live dashboard with logs
- Phase 3: Two backend instances can run simultaneously on separate ports from the same codebase
- Phase 4: Nginx routing layer in front of both instances
- Phase 5: Automated failover behavior across two instances
- Phase 6: Full Docker Compose orchestration with monitor service and failover log stream
- Phase 7: Deployment automation with one-command demo startup and shutdown scripts

Upcoming phases (not implemented yet):
- Phase 8+: Production hardening and external observability integrations

## Phase 2 Features

- Single configurable cloud instance
- Input form for request submission
- Live dashboard cards:
  - active instance
  - region
  - status
  - failover state
  - request count
  - simulated load
  - last processed request
  - timestamp
- Events log stream
- APIs:
  - `GET /health`
  - `GET /api/status`
  - `POST /api/submit`
  - `GET /api/logs`

## Environment Variables

- `PROJECT_NAME` (default: `ZeroFail Web`)
- `INSTANCE_NAME` (default: `App-Server-1`)
- `REGION_NAME` (default: `Region-A`)
- `HEALTH_STATUS` (default: `Healthy`)
- `APP_STATUS` (default: `Healthy`)
- `FAILOVER_STATUS` (default: `Not Active`)
- `REQUEST_COUNT` (default: `0`)
- `SIMULATED_LOAD` (default: `20`)
- `LOG_LIMIT` (default: `15`)
- `SERVER_PORT` (default: `8080`)

## Run Locally (VS Code / PowerShell)

```powershell
Set-Location "C:\Prakya credentials\CCA- ZeroFail\ZeroFail-Web\app"
mvn spring-boot:run
```

## Phase 2 Alignment

- **Single configurable instance:** The Spring Boot app reads instance metadata from environment variables and property files (see [app/src/main/resources/application.properties](app/src/main/resources/application.properties#L1)).
- **In-memory demand and logs:** `POST /api/submit` updates in-memory counters and app logs in real time via the service implementation at [app/src/main/java/com/zerofail/web/service/ZeroFailStateService.java](app/src/main/java/com/zerofail/web/service/ZeroFailStateService.java#L1-L1).
- **How to run a single Phase 2 instance:** use the default `mvn spring-boot:run` or the provided script `./app/scripts/start-instance1.ps1` to start one instance with environment-driven values.
- **Verification:** Use `GET /api/status` and `GET /api/logs` to confirm real-time updates after submitting requests to `POST /api/submit`.

Open:
- http://localhost:8080/

## Phase 3: Run Two Instances

Open two terminals and run one script in each:

Terminal 1:

```powershell
Set-Location "C:\Prakya credentials\CCA- ZeroFail\ZeroFail-Web\app"
.\scripts\start-instance1.ps1
```

Terminal 2:

```powershell
Set-Location "C:\Prakya credentials\CCA- ZeroFail\ZeroFail-Web\app"
.\scripts\start-instance2.ps1
```

Instance URLs:
- http://localhost:8081/
- http://localhost:8082/

## Phase 4: Nginx Routing Layer

Run the full phase-4 stack from the repository root:

```powershell
Set-Location "C:\Prakya credentials\CCA- ZeroFail\ZeroFail-Web"
docker compose up --build
```

Open the proxy entry point:
- http://localhost:8080/

The proxy forwards `/`, `/health`, and `/api/*` requests to the two backend instances using upstream routing.
The app containers are built from the same Spring Boot codebase with `instance1` and `instance2` profiles.

## Phase 5: Automated Failover Behavior

The Nginx proxy retries the healthy backend automatically when one instance returns a failure or becomes unreachable.
This keeps `/health`, `/api/status`, and `/api/submit` available through `http://localhost:8080/` even if one app container fails.

## Phase 6: Full Compose Orchestration and Monitoring

The Compose stack now includes four services:
- `app1` and `app2` Spring Boot instances
- `nginx` reverse proxy
- `monitor` health-check container that writes failover state transitions to `monitor/failover_log.txt`

Run and validate:

```powershell
Set-Location "C:\Prakya credentials\CCA- ZeroFail\ZeroFail-Web"
docker compose up -d --build
docker compose ps
Get-Content .\monitor\failover_log.txt -Tail 30
```

Quick checks:

```powershell
Invoke-RestMethod http://localhost:8080/health | ConvertTo-Json -Depth 5
Invoke-RestMethod http://localhost:8080/api/status | ConvertTo-Json -Depth 5
```

## Phase 7: Deployment Automation

Use the repository-level scripts to start and stop the full demo stack on Windows:

```powershell
Set-Location "C:\Prakya credentials\CCA- ZeroFail\ZeroFail-Web"
.\scripts\deploy-demo.ps1
```

To shut everything down:

```powershell
Set-Location "C:\Prakya credentials\CCA- ZeroFail\ZeroFail-Web"
.\scripts\stop-demo.ps1
```

The deploy script starts Docker Desktop if needed, brings up `app1`, `app2`, `nginx`, and `monitor`, and waits for `http://localhost:8080/health` to respond.

## Example Submit Payload

```json
{
  "requestId": "REQ-1001",
  "userName": "Ananya",
  "requestType": "Data-Processing",
  "priority": "High",
  "loadSize": 7,
  "preferredRegion": "Region-A"
}
```

## Quick API Checks

```powershell
Invoke-RestMethod http://localhost:8080/health | ConvertTo-Json -Depth 5
Invoke-RestMethod http://localhost:8080/api/status | ConvertTo-Json -Depth 5
```
