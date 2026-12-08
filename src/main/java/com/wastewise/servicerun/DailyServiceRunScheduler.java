
package com.wastewise.servicerun;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class DailyServiceRunScheduler {

    private static final Logger logger =
            LoggerFactory.getLogger(DailyServiceRunScheduler.class);

    private static final ZoneId INDIA_ZONE =
            ZoneId.of("Asia/Kolkata");

    private final ServiceRunService serviceRunService;

    public DailyServiceRunScheduler(ServiceRunService serviceRunService) {
        this.serviceRunService = serviceRunService;
    }

    // Generate today's missing routes when the backend starts.
    @EventListener(ApplicationReadyEvent.class)
    public void generateRoutesOnStartup() {

        logger.info("Backend started. Checking today's missing daily routes.");

        generateRoutesForToday("Startup");
    }

    // Automatically generate routes every day at 12:05 AM IST.
    @Scheduled(cron = "0 5 0 * * *", zone = "Asia/Kolkata")
    public void generateDailyServiceRuns() {

        generateRoutesForToday("Scheduled task");
    }

    private void generateRoutesForToday(String trigger) {

        LocalDate serviceDate = LocalDate.now(INDIA_ZONE);

        logger.info(
                "{}: Starting daily route generation for {}",
                trigger,
                serviceDate
        );

        try {

            List<ServiceRun> generatedRuns =
                    serviceRunService.generateDailyRuns(serviceDate);

            logger.info(
                    "{}: Daily route generation completed for {}. New runs created: {}",
                    trigger,
                    serviceDate,
                    generatedRuns.size()
            );

        } catch (Exception exception) {

            logger.error(
                    "{}: Daily route generation failed for {}",
                    trigger,
                    serviceDate,
                    exception
            );
        }
    }
}
