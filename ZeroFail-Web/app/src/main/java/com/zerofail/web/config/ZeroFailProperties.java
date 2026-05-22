package com.zerofail.web.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "zerofail")
public class ZeroFailProperties {

    private String projectName;
    private String instanceName;
    private String regionName;
    private String healthStatus;
    private String appStatus;
    private String failoverStatus;
    private int requestCount;
    private int simulatedLoad;
    private int logLimit;
    private String failoverLogPath;
    private int failoverLogLimit;
    private int failoverThreshold;

    public String getProjectName() {
        return projectName;
    }

    public void setProjectName(String projectName) {
        this.projectName = projectName;
    }

    public String getInstanceName() {
        return instanceName;
    }

    public void setInstanceName(String instanceName) {
        this.instanceName = instanceName;
    }

    public String getRegionName() {
        return regionName;
    }

    public void setRegionName(String regionName) {
        this.regionName = regionName;
    }

    public String getAppStatus() {
        return appStatus;
    }

    public void setAppStatus(String appStatus) {
        this.appStatus = appStatus;
    }

    public String getFailoverStatus() {
        return failoverStatus;
    }

    public void setFailoverStatus(String failoverStatus) {
        this.failoverStatus = failoverStatus;
    }

    public String getHealthStatus() {
        return healthStatus;
    }

    public void setHealthStatus(String healthStatus) {
        this.healthStatus = healthStatus;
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

    public int getLogLimit() {
        return logLimit;
    }

    public void setLogLimit(int logLimit) {
        this.logLimit = logLimit;
    }

    public String getFailoverLogPath() {
        return failoverLogPath;
    }

    public void setFailoverLogPath(String failoverLogPath) {
        this.failoverLogPath = failoverLogPath;
    }

    public int getFailoverLogLimit() {
        return failoverLogLimit;
    }

    public void setFailoverLogLimit(int failoverLogLimit) {
        this.failoverLogLimit = failoverLogLimit;
    }

    public int getFailoverThreshold() {
        return failoverThreshold;
    }

    public void setFailoverThreshold(int failoverThreshold) {
        this.failoverThreshold = failoverThreshold;
    }
}