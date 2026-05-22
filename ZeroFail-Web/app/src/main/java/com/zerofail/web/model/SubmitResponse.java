package com.zerofail.web.model;

public class SubmitResponse {
    private String message;
    private String activeInstance;
    private String assignedRegion;
    private int requestCount;
    private int simulatedLoad;
    private String failover;
    private String timestamp;

    public SubmitResponse() {
    }

    public SubmitResponse(String message, String activeInstance, String assignedRegion, int requestCount,
                          int simulatedLoad, String failover, String timestamp) {
        this.message = message;
        this.activeInstance = activeInstance;
        this.assignedRegion = assignedRegion;
        this.requestCount = requestCount;
        this.simulatedLoad = simulatedLoad;
        this.failover = failover;
        this.timestamp = timestamp;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getActiveInstance() {
        return activeInstance;
    }

    public void setActiveInstance(String activeInstance) {
        this.activeInstance = activeInstance;
    }

    public String getAssignedRegion() {
        return assignedRegion;
    }

    public void setAssignedRegion(String assignedRegion) {
        this.assignedRegion = assignedRegion;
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
}
