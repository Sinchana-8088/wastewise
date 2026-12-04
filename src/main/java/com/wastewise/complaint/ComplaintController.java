
package com.wastewise.complaint;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @PostMapping
    public ResponseEntity<ComplaintResponse> submitComplaint(
            Authentication authentication,
            @Valid @RequestBody ComplaintRequest request) {

        ComplaintResponse response =
                complaintService.submitComplaint(authentication, request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/me")
    public ResponseEntity<List<ComplaintResponse>> getMyComplaints(
            Authentication authentication) {

        List<ComplaintResponse> complaints =
                complaintService.getMyComplaints(authentication);

        return ResponseEntity.ok(complaints);
    }
    @GetMapping
    public ResponseEntity<List<ComplaintResponse>> getAllComplaints() {

        List<ComplaintResponse> complaints =
                complaintService.getAllComplaints();

        return ResponseEntity.ok(complaints);
    }

    @PatchMapping("/{complaintId}")
    public ResponseEntity<ComplaintResponse> updateComplaint(
            @PathVariable Long complaintId,
            @Valid @RequestBody ComplaintUpdateRequest request) {

        ComplaintResponse response =
                complaintService.updateComplaint(complaintId, request);

        return ResponseEntity.ok(response);
    }
}
