package com.mefriend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserRegistrationRequest {

    @NotBlank(message = "Phone number is required")
    private String phoneNumber;

    @NotBlank(message = "Name is required")
    private String name;

    @Min(value = 18, message = "Must be 18 years or older")
    private Integer age;

    private String dob;

    @NotBlank(message = "Gender is required")
    private String gender;  // M, F, OTHER

    private String email;

    private String bio;

    private String[] languages;

    private String[] interests;

    private String googleId;
}
