# Viva Notes (Phase 7)

- Spring Boot is used for Java-oriented cloud demo implementation.
- Core OOP separation:
  - `ZeroFailProperties`: centralized configuration model
  - `ZeroFailStateService`: mutable runtime state and business rules
  - `StatusController`: API layer only
- Phase 2 simulates cloud instance behavior using environment variables and runtime counters.
- Phase 5 introduces proxy-level failover retries between app instances.
- Phase 6 packages app1, app2, nginx, and monitor into one Compose stack with persistent failover logging.
- Phase 7 adds repository-level PowerShell scripts to launch and stop the full demo stack in one step.
