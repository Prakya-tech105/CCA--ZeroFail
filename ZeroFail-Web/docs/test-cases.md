# Test Cases (Phase 7)

## 1. Health Endpoint

1. Start app.
2. Call `GET /health`.
3. Expect status `UP` when `HEALTH_STATUS=Healthy`.

## 2. Status Dashboard Data

1. Call `GET /api/status`.
2. Verify project, instance, region, failover, timestamp.
3. Verify `requestCount`, `simulatedLoad`, `lastProcessedRequest` fields exist.

## 3. Submit Request Flow

1. Open `/` dashboard.
2. Fill form and click Route Request.
3. Verify message confirms assigned instance.
4. Verify request count increments.
5. Verify load increases based on `loadSize`.
6. Verify log entry appears in Recent Events.

## 4. Unhealthy Instance Simulation

1. Start app with `HEALTH_STATUS=Unhealthy`.
2. Submit request from UI or API.
3. Expect `503` from `/api/submit` and rejection log entry.

## 5. Dual Instance Startup (Phase 3)

1. Run `scripts/start-instance1.ps1` in one terminal.
2. Run `scripts/start-instance2.ps1` in a second terminal.
3. Call `GET /api/status` on both ports:
   - `http://localhost:8081/api/status`
   - `http://localhost:8082/api/status`
4. Verify instance and region are different for each server.

## 6. Nginx Routing Layer (Phase 4)

1. Start the full stack with `docker compose up -d --build`.
2. Verify Nginx is running in Compose.
3. Open `http://localhost:8080/`.
4. Verify the dashboard loads through the proxy.
5. Call `GET /api/status` and `GET /health` through port 8080.
6. Refresh a few times and confirm requests can land on either backend instance.

## 7. Automated Failover (Phase 5)

1. Start the full Docker Compose stack.
2. Stop one backend container.
3. Call `GET /health` through `http://localhost:8080/`.
4. Verify the proxy still responds successfully from the remaining backend.
5. Call `POST /api/submit` through `http://localhost:8080/`.
6. Verify the request is still processed without exposing the backend outage to the client.

## 8. Monitor Logging (Phase 6)

1. Start the stack with `docker compose up -d --build`.
2. Open `monitor/failover_log.txt` and confirm monitor startup entry is present.
3. Stop one backend container.
4. Wait for one monitor interval.
5. Verify a `state-change` entry to `FAILOVER_ACTIVE` is recorded.
6. Restart the stopped backend container.
7. Verify a `state-change` entry back to `NORMAL` is recorded.

## 9. Deployment Automation (Phase 7)

1. Run `scripts/deploy-demo.ps1` from the repository root.
2. Verify Docker Desktop launches if it was not already running.
3. Verify the script waits for `http://localhost:8080/health` before returning.
4. Run `scripts/stop-demo.ps1`.
5. Verify the full stack shuts down cleanly.
