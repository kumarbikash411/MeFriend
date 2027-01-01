package com.mefriend.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserResponse {

    private UUID id;
    private String phoneNumber;
    private String name;
    private Integer age;
    private String gender;
    private String email;
    private String bio;
    private String profilePhotoUrl;
    private Boolean isVerified;
    private Boolean isVerifiedBadge;
    private LocalDateTime lastOnlineAt;
    private LocalDateTime createdAt;

    /** Session token; only set in register and login responses. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String token;
}
