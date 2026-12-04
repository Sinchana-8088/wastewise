
package com.wastewise.dashboard;

public class ComplaintStatusSummaryResponse {

    private long submitted;
    private long inProgress;
    private long resolved;

    public ComplaintStatusSummaryResponse() {
    }

    public ComplaintStatusSummaryResponse(
            long submitted,
            long inProgress,
            long resolved) {

        this.submitted = submitted;
        this.inProgress = inProgress;
        this.resolved = resolved;
    }

    public long getSubmitted() {
        return submitted;
    }

    public long getInProgress() {
        return inProgress;
    }

    public long getResolved() {
        return resolved;
    }
}
