package com.wastewise.servicerun;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ServiceRunEventRepository
        extends JpaRepository<ServiceRunEvent, Long> {

    List<ServiceRunEvent>
        findByServiceRunIdOrderByReportedAtAsc(Long serviceRunId);
}