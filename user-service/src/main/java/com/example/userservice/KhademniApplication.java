package com.example.userservice;

import com.example.userservice.config.TunisTime;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class KhademniApplication {

    public static void main(String[] args) {
        TunisTime.useUtc();
        SpringApplication.run(KhademniApplication.class, args);
    }
}