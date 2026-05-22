package com.zerofail.web.model;

public class OperationalAlert {

    private String timestamp;
    private String severity;
    private String title;
    private String message;

    public OperationalAlert() {
    }

    public OperationalAlert(String timestamp, String severity, String title, String message) {
        this.timestamp = timestamp;
        this.severity = severity;
        this.title = title;
        this.message = message;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}