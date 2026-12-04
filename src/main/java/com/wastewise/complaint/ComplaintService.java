
package com.wastewise.complaint;

import java.util.List;
import java.util.Locale;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;

    public ComplaintService(
            ComplaintRepository complaintRepository,
            UserRepository userRepository) {
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ComplaintResponse submitComplaint(
            Authentication authentication,
            ComplaintRequest request) {

        User citizen = getAuthenticatedCitizen(authentication);

        Complaint complaint = new Complaint();
        complaint.setUserId(citizen.getUserId());
        String category = request.getCategory().trim().toUpperCase(Locale.ROOT);

        if (!List.of(
                "MISSED_COLLECTION",
                "OVERFLOWING_BIN",
                "ILLEGAL_DUMPING",
                "VEHICLE_ISSUE",
                "OTHER"
        ).contains(category)) {
            throw new IllegalArgumentException("Invalid complaint category");
        }

        complaint.setCategory(category);
        complaint.setDescription(request.getDescription().trim());
        complaint.setStatus("SUBMITTED");

        Complaint savedComplaint = complaintRepository.save(complaint);

        return new ComplaintResponse(savedComplaint);
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getMyComplaints(
            Authentication authentication) {

        User citizen = getAuthenticatedCitizen(authentication);

        return complaintRepository
                .findByUserIdOrderByCreatedAtDesc(citizen.getUserId())
                .stream()
                .map(ComplaintResponse::new)
                .toList();
    }
    @Transactional(readOnly = true)
    public List<ComplaintResponse> getAllComplaints() {

        return complaintRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(ComplaintResponse::new)
                .toList();
    }

    @Transactional
    public ComplaintResponse updateComplaint(
            Long complaintId,
            ComplaintUpdateRequest request) {

    	Complaint complaint = complaintRepository.findById(complaintId)
    	        .orElseThrow(() ->
    	                new org.springframework.web.server.ResponseStatusException(
    	                        org.springframework.http.HttpStatus.NOT_FOUND,
    	                        "Complaint not found"));

        String newStatus = request.getStatus().trim().toUpperCase(Locale.ROOT);

        if (!List.of("IN_PROGRESS", "RESOLVED").contains(newStatus)) {
            throw new IllegalArgumentException("Invalid complaint status");
        }

        if ("RESOLVED".equals(complaint.getStatus())
                && !"RESOLVED".equals(newStatus)) {
            throw new IllegalArgumentException(
                    "Resolved complaints cannot be reopened");
        }

        if ("RESOLVED".equals(newStatus)
                && (request.getResolutionRemarks() == null
                || request.getResolutionRemarks().isBlank())) {
            throw new IllegalArgumentException(
                    "Resolution remarks are required when resolving a complaint");
        }

        complaint.setStatus(newStatus);

        String remarks = request.getResolutionRemarks();
        complaint.setResolutionRemarks(
                remarks == null || remarks.isBlank() ? null : remarks.trim());

        Complaint updatedComplaint = complaintRepository.save(complaint);

        return new ComplaintResponse(updatedComplaint);
    }

    private User getAuthenticatedCitizen(Authentication authentication) {

        if (authentication == null || authentication.getName() == null) {
            throw new IllegalArgumentException("User is not authenticated");
        }

        String email = authentication.getName()
                .trim()
                .toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User account not found"));

        if (!"CITIZEN".equals(user.getRole())) {
            throw new IllegalArgumentException("Citizen account required");
        }

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new IllegalArgumentException("Account is inactive");
        }

        return user;
    }
}
