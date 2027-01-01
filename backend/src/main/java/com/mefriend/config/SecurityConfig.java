package com.mefriend.config;

import com.mefriend.security.JwtAuthFilter;
import com.mefriend.security.JwtService;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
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
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService) throws Exception {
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
                                "/api/v1/wallet/**").permitAll()
                        .requestMatchers(HttpMethod.POST,
                                "/v1/users/register",
                                "/api/v1/users/register",
                                "/v1/users/login",
                                "/v1/purchases/verify",
                                "/api/v1/purchases/verify").permitAll()
                        .requestMatchers("/v1/calls/**").authenticated()
                        // Everything else stays closed, including the Spring Data REST
                        // repository routes, which a session token must not open.
                        .anyRequest().denyAll())
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .addFilterBefore(new JwtAuthFilter(jwtService), UsernamePasswordAuthenticationFilter.class)
                .httpBasic(AbstractHttpConfigurer::disable)
                .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
