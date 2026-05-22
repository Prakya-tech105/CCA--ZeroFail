package com.zerofail.web.model;

public class FailoverEvent {

    private String timestamp;
    private String state;
    private String message;

    public FailoverEvent() {
    }

    public FailoverEvent(String timestamp, String state, String message) {
        this.timestamp = timestamp;
        this.state = state;
        this.message = message;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }

    public String getState() {
        return state;
    }

    public void setState(String state) {
        this.state = state;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}