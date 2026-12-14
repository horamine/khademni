package com.freelance.projectservice;

import com.freelance.projectservice.config.TunisTime;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ProjectServiceApplication {

    public static void main(String[] args) {
        TunisTime.useUtc();
        SpringApplication.run(ProjectServiceApplication.class, args);
    }
}