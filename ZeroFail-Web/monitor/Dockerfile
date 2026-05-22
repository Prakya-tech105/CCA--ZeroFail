FROM alpine:3.20

RUN apk add --no-cache curl

WORKDIR /monitor

COPY health_check.sh /monitor/health_check.sh

RUN chmod +x /monitor/health_check.sh \
    && touch /monitor/failover_log.txt

CMD ["/monitor/health_check.sh"]