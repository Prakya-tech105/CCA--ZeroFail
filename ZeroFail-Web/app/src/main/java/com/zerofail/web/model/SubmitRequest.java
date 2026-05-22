package com.zerofail.web.model;

public class SubmitRequest {
    private String requestId;
    private String userName;
    private String requestType;
    private String priority;
    private Integer loadSize;
    private String preferredRegion;

    public String getRequestId() {
        return requestId;
    }

    public void setRequestId(String requestId) {
        this.requestId = requestId;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public String getRequestType() {
        return requestType;
    }

    public void setRequestType(String requestType) {
        this.requestType = requestType;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public Integer getLoadSize() {
        return loadSize;
    }

    public void setLoadSize(Integer loadSize) {
        this.loadSize = loadSize;
    }

    public String getPreferredRegion() {
        return preferredRegion;
    }

    public void setPreferredRegion(String preferredRegion) {
        this.preferredRegion = preferredRegion;
    }
}
