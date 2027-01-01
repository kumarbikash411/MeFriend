package com.mefriend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(HttpMethod.GET,
                                "/v1/health/**",
                                "/api/v1/health/**",
                                "/v1/users/phone/**",
                                "/api/v1/users/phone/**",
                                "/v1/users",
                                "/api/v1/users",
                                "/v1/wallet/**",
                                "/api/v1/wallet/**",
                                "/v1/calls/**",
                                "/api/v1/calls/**").permitAll()
                        .requestMatchers(HttpMethod.POST,
                                "/v1/users/register",
                                "/api/v1/users/register",
                                "/v1/purchases/verify",
                                "/api/v1/purchases/verify",
                                "/v1/calls/**",
                                "/api/v1/calls/**").permitAll()
                        .anyRequest().authenticated())
                .httpBasic(AbstractHttpConfigurer::disable)
                .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
