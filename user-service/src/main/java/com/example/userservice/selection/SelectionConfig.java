package com.example.userservice.selection;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.example.userservice.config.TunisTime;
import java.time.Clock;

@Configuration
public class SelectionConfig {

    /** Today's date for the promotions; tests can replace it. */
    @Bean
    public Clock clock() {
        return TunisTime.clock();
    }
}
