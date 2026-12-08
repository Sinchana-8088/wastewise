
package com.wastewise.complaint;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    List<Complaint> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Complaint> findAllByOrderByCreatedAtDesc();

    long countByStatus(String status);

    // Check whether a citizen has complaint history
    long countByUserId(Long userId);
}
