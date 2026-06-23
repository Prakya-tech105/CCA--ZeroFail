Set-Location "$PSScriptRoot\.."

$env:PROJECT_NAME = "ZeroFail Web"
$env:INSTANCE_NAME = "App-Server-2"
$env:REGION_NAME = "Region-B"
$env:HEALTH_STATUS = "Healthy"
$env:APP_STATUS = "Healthy"
$env:FAILOVER_STATUS = "Not Active"
$env:REQUEST_COUNT = "0"
$env:SIMULATED_LOAD = "10"
$env:SERVER_PORT = "8082"
$env:FAILOVER_THRESHOLD = "1000000"

mvn spring-boot:run "-Dspring-boot.run.profiles=instance2"
