# Architecture (Up to Phase 7)

## Active Design

- Two Spring Boot application instances from one shared codebase
- Profile-driven defaults: `instance1` and `instance2`
- Environment variable driven metadata for cloud simulation per instance
- In-memory state service for request count, load tracking, and event logs
- Static frontend served by each instance for form + dashboard
- Nginx reverse proxy on port 8080 routes traffic to both instances
- Monitor sidecar service performs periodic health checks and records failover transitions
- Single Compose stack orchestrates all services for reproducible local demo setup
- Repository-level deployment scripts start and stop the full demo stack on Windows

## APIs

- `GET /health`
- `GET /api/status`
- `POST /api/submit`
- `GET /api/logs`

## Planned Next Expansion

- Add production hardening, external observability, and release packaging
