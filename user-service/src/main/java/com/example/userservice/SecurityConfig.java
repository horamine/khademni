package com.example.userservice;

import com.example.userservice.security.JwtFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        // API documentation (springdoc): /swagger-ui.html and /v3/api-docs
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/api/auth/register").permitAll()
                        .requestMatchers("/api/auth/login").permitAll()
                        // Photos and realisation images are shown in <img> tags, which send no token
                        .requestMatchers(HttpMethod.GET, "/api/freelancers/*/photo",
                                "/api/freelancers/*/realisations/*/image", "/api/freelancers/*/realisations/*/captures/*").permitAll()
                        // Selection: métiers and their standard are public
                        .requestMatchers(HttpMethod.GET, "/api/selection/trades", "/api/selection/trades/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/selection/promotions", "/api/selection/promotions/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/selection/members/*").permitAll()
                        // Public profile of a freelancer and its realisations (the CV stays for companies)
                        .requestMatchers(HttpMethod.GET, "/api/freelancers/*", "/api/freelancers/*/realisations").permitAll()
                        // Feed, offers and suggestions: a visitor reads them (writing needs an account)
                        .requestMatchers(HttpMethod.GET, "/api/feed", "/api/feed/*/comments",
                                "/api/offers", "/api/follows/suggestions").permitAll()
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}