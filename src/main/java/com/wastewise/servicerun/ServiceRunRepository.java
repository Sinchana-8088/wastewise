package com.wastewise.servicerun;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ServiceRunRepository
        extends JpaRepository<ServiceRun, Long> {

    boolean existsByScheduleIdAndServiceDate(
        Long scheduleId,
        LocalDate serviceDate
    );

    Optional<ServiceRun> findByScheduleIdAndServiceDate(
        Long scheduleId,
        LocalDate serviceDate
    );

    List<ServiceRun> findByServiceDateOrderByServiceRunIdAsc(
        LocalDate serviceDate
    );
}