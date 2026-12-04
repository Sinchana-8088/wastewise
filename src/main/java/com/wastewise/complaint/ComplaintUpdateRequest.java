package com.wastewise.complaint;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ComplaintUpdateRequest {

    @NotBlank(message = "Complaint status is required")
    private String status;

    @Size(max = 1000, message = "Resolution remarks cannot exceed 1000 characters")
    private String resolutionRemarks;

    public ComplaintUpdateRequest() {
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getResolutionRemarks() {
        return resolutionRemarks;
    }

    public void setResolutionRemarks(String resolutionRemarks) {
        this.resolutionRemarks = resolutionRemarks;
    }
}