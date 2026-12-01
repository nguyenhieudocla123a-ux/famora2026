package com.famora.person;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Profile;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Outside automated test suites, populates any existing family that still has an empty
 * family tree with sample family user accounts and a 3-generation lineage so the app is
 * immediately rich and intuitive to explore.
 */
@Component
@Profile("!test")
public class SampleFamilyBootstrap {

    private static final Logger log = LoggerFactory.getLogger(SampleFamilyBootstrap.class);

    private final FamilySampleSeeder sampleSeeder;

    public SampleFamilyBootstrap(FamilySampleSeeder sampleSeeder) {
        this.sampleSeeder = sampleSeeder;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        try {
            sampleSeeder.seedAllEmptyFamilies();
            log.info("Checked and seeded sample members/tree for any empty families.");
        } catch (Exception ex) {
            log.warn("Sample family bootstrap skipped due to: {}", ex.getMessage());
        }
    }
}
