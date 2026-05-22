#!/usr/bin/env sh
set -eu

LOG_FILE="${LOG_FILE:-/monitor/failover_log.txt}"
CHECK_INTERVAL_SECONDS="${CHECK_INTERVAL_SECONDS:-5}"
ALERT_WEBHOOK_URL="${ALERT_WEBHOOK_URL:-}"

timestamp() {
	date -u +"%Y-%m-%dT%H:%M:%SZ"
}

is_healthy() {
	curl --silent --show-error --fail --max-time 2 "$1" >/dev/null
}

send_alert() {
	state="$1"
	detail="$2"
	if [ -z "$ALERT_WEBHOOK_URL" ]; then
		return
	fi
	curl --silent --show-error --fail -X POST \
		-H "Content-Type: application/json" \
		-d "{\"timestamp\":\"$(timestamp)\",\"state\":\"$state\",\"message\":\"$detail\"}" \
		"$ALERT_WEBHOOK_URL" >/dev/null || true
}

touch "$LOG_FILE"
current_state="UNKNOWN"

echo "$(timestamp) monitor-start: checking app1 and app2 every ${CHECK_INTERVAL_SECONDS}s" >> "$LOG_FILE"

while true; do
	app1_state="DOWN"
	app2_state="DOWN"

	if is_healthy "http://app1:8081/health"; then
		app1_state="UP"
	fi

	if is_healthy "http://app2:8082/health"; then
		app2_state="UP"
	fi

	next_state="OUTAGE"
	detail="both backends unavailable"

	if [ "$app1_state" = "UP" ] && [ "$app2_state" = "UP" ]; then
		next_state="NORMAL"
		detail="both backends healthy"
	elif [ "$app1_state" = "UP" ] || [ "$app2_state" = "UP" ]; then
		next_state="FAILOVER_ACTIVE"
		if [ "$app1_state" = "UP" ]; then
			detail="app2 unavailable, traffic should be served by app1"
		else
			detail="app1 unavailable, traffic should be served by app2"
		fi
	fi

	if [ "$next_state" != "$current_state" ]; then
		echo "$(timestamp) state-change: ${current_state} -> ${next_state} | ${detail}" >> "$LOG_FILE"
		case "$next_state" in
			FAILOVER_ACTIVE|OUTAGE)
				echo "$(timestamp) alert-dispatch: ${next_state} | ${detail}" >> "$LOG_FILE"
				send_alert "$next_state" "$detail"
				;;
			NORMAL)
				echo "$(timestamp) recovery-dispatch: ${next_state} | ${detail}" >> "$LOG_FILE"
				send_alert "$next_state" "$detail"
				;;
		esac
		current_state="$next_state"
	fi

	sleep "$CHECK_INTERVAL_SECONDS"
done
