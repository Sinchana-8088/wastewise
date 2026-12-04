
package com.wastewise.complaint;

import java.time.LocalDateTime;

public class ComplaintResponse {

    private Long complaintId;
    private Long userId;
    private String category;
    private String description;
    private String status;
    private String resolutionRemarks;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public ComplaintResponse(Complaint complaint) {
        this.complaintId = complaint.getComplaintId();
        this.userId = complaint.getUserId();
        this.category = complaint.getCategory();
        this.description = complaint.getDescription();
        this.status = complaint.getStatus();
        this.resolutionRemarks = complaint.getResolutionRemarks();
        this.createdAt = complaint.getCreatedAt();
        this.updatedAt = complaint.getUpdatedAt();
    }

    public Long getComplaintId() {
        return complaintId;
    }

    public Long getUserId() {
        return userId;
    }

    public String getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public String getStatus() {
        return status;
    }

    public String getResolutionRemarks() {
        return resolutionRemarks;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
