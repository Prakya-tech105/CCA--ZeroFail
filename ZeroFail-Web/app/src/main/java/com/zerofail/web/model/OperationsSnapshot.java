package com.zerofail.web.model;

import java.util.List;

public class OperationsSnapshot {

    private String currentState;
    private String currentMode;
    private String lastTransition;
    private int transitionCount;
    private int alertCount;
    private int recoveryCount;
    private String timestamp;
    private List<OperationalAlert> alerts;

    public OperationsSnapshot() {
    }

    public OperationsSnapshot(String currentState, String currentMode, String lastTransition, int transitionCount,
                              int alertCount, int recoveryCount, String timestamp, List<OperationalAlert> alerts) {
        this.currentState = currentState;
        this.currentMode = currentMode;
        this.lastTransition = lastTransition;
        this.transitionCount = transitionCount;
        this.alertCount = alertCount;
        this.recoveryCount = recoveryCount;
        this.timestamp = timestamp;
        this.alerts = alerts;
    }

    public String getCurrentState() {
        return currentState;
    }

    public void setCurrentState(String currentState) {
        this.currentState = currentState;
    }

    public String getCurrentMode() {
        return currentMode;
    }

    public void setCurrentMode(String currentMode) {
        this.currentMode = currentMode;
    }

    public String getLastTransition() {
        return lastTransition;
    }

    public void setLastTransition(String lastTransition) {
        this.lastTransition = lastTransition;
    }

    public int getTransitionCount() {
        return transitionCount;
    }

    public void setTransitionCount(int transitionCount) {
        this.transitionCount = transitionCount;
    }

    public int getAlertCount() {
        return alertCount;
    }

    public void setAlertCount(int alertCount) {
        this.alertCount = alertCount;
    }

    public int getRecoveryCount() {
        return recoveryCount;
    }

    public void setRecoveryCount(int recoveryCount) {
        this.recoveryCount = recoveryCount;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }

    public List<OperationalAlert> getAlerts() {
        return alerts;
    }

    public void setAlerts(List<OperationalAlert> alerts) {
        this.alerts = alerts;
    }
}