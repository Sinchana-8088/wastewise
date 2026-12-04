package com.wastewise.dashboard;

public class TodayServiceRunStatusResponse {

    private long planned;
    private long ready;
    private long inProgress;
    private long delayed;
    private long disrupted;
    private long completed;
    private long cancelled;

    public TodayServiceRunStatusResponse() {
    }

    public TodayServiceRunStatusResponse(
            long planned,
            long ready,
            long inProgress,
            long delayed,
            long disrupted,
            long completed,
            long cancelled) {

        this.planned = planned;
        this.ready = ready;
        this.inProgress = inProgress;
        this.delayed = delayed;
        this.disrupted = disrupted;
        this.completed = completed;
        this.cancelled = cancelled;
    }

    public long getPlanned() {
        return planned;
    }

    public long getReady() {
        return ready;
    }

    public long getInProgress() {
        return inProgress;
    }

    public long getDelayed() {
        return delayed;
    }

    public long getDisrupted() {
        return disrupted;
    }

    public long getCompleted() {
        return completed;
    }

    public long getCancelled() {
        return cancelled;
    }
}