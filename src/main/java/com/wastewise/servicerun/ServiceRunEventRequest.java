package com.wastewise.servicerun;

public record ServiceRunEventRequest(
    String eventType,
    String description
) {
}