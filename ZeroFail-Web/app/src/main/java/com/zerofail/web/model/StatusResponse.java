package com.zerofail.web.model;

public class StatusResponse {
    private String project;
    private String instance;
    private String region;
    private String status;
    private String failover;
    private int requestCount;
    private int simulatedLoad;
    private String lastProcessedRequest;
    private String timestamp;

    public StatusResponse() {
    }

    public StatusResponse(String project, String instance, String region, String status, String failover,
                          int requestCount, int simulatedLoad, String lastProcessedRequest, String timestamp) {
        this.project = project;
        this.instance = instance;
        this.region = region;
        this.status = status;
        this.failover = failover;
        this.requestCount = requestCount;
        this.simulatedLoad = simulatedLoad;
        this.lastProcessedRequest = lastProcessedRequest;
        this.timestamp = timestamp;
    }

    public String getProject() {
        return project;
    }

    public void setProject(String project) {
        this.project = project;
    }

    public String getInstance() {
        return instance;
    }

    public void setInstance(String instance) {
        this.instance = instance;
    }

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getFailover() {
        return failover;
    }

    public void setFailover(String failover) {
        this.failover = failover;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }

    public int getRequestCount() {
        return requestCount;
    }

    public void setRequestCount(int requestCount) {
        this.requestCount = requestCount;
    }

    public int getSimulatedLoad() {
        return simulatedLoad;
    }

    public void setSimulatedLoad(int simulatedLoad) {
        this.simulatedLoad = simulatedLoad;
    }

    public String getLastProcessedRequest() {
        return lastProcessedRequest;
    }

    public void setLastProcessedRequest(String lastProcessedRequest) {
        this.lastProcessedRequest = lastProcessedRequest;
    }
}
