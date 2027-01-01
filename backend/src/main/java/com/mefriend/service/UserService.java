package com.mefriend.service;

import com.mefriend.dto.UserRegistrationRequest;
import com.mefriend.dto.UserResponse;
import com.mefriend.entity.User;
import com.mefriend.entity.UserProfile;
import com.mefriend.entity.Wallet;
import com.mefriend.exception.InvalidAgeException;
import com.mefriend.exception.ResourceNotFoundException;
import com.mefriend.repository.UserProfileRepository;
import com.mefriend.repository.UserRepository;
import com.mefriend.repository.WalletRepository;
import com.mefriend.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.List;
import java.time.LocalDate;
import java.time.Period;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final WalletRepository walletRepository;
    private final JwtService jwtService;

    @Transactional
    public UserResponse registerUser(UserRegistrationRequest request) {
        int age = request.getAge() == null ? calculateAge(request.getDob()) : request.getAge();
        if (age < 18) {
            throw new InvalidAgeException("User must be 18 years or older");
        }

        if (userRepository.existsByPhoneNumber(request.getPhoneNumber())) {
            throw new IllegalArgumentException("Phone number already registered");
        }

        User user = User.builder()
                .phoneNumber(request.getPhoneNumber())
                .name(request.getName())
                .age(age)
                .gender(toUserGender(request.getGender()))
                .email(request.getEmail())
                .bio(request.getBio())
                .googleId(request.getGoogleId())
                .status(User.UserStatus.active)
                .isVerified(false)
                .build();

        User savedUser = userRepository.save(user);

        // Create user profile
        UserProfile profile = UserProfile.builder()
                .user(savedUser)
                .languages(request.getLanguages())
                .interests(request.getInterests())
                .isOnline(false)
                .build();
        userProfileRepository.save(profile);

        // Create wallet with 0 coins initially
        Wallet wallet = Wallet.builder()
                .user(savedUser)
                .coinBalance(0)
                .totalCoinsEarned(0)
                .totalCoinsSpent(0)
                .build();
        walletRepository.save(wallet);

        return withToken(savedUser);
    }

    // Phone number only, like the existing sign-in: this does not prove who owns the number.
    @Transactional(readOnly = true)
    public UserResponse login(String phoneNumber) {
        User user = userRepository.findByPhoneNumber(phoneNumber)
                .filter(u -> u.getStatus() == User.UserStatus.active)
                .orElseThrow(() -> new ResourceNotFoundException("No account found for that phone number"));
        return withToken(user);
    }

    private UserResponse withToken(User user) {
        UserResponse response = convertToUserResponse(user);
        response.setToken(jwtService.issue(user.getId()));
        return response;
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        return convertToUserResponse(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::convertToUserResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public UserResponse getUserByPhoneNumber(String phoneNumber) {
        User user = userRepository.findByPhoneNumber(phoneNumber)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with phone: " + phoneNumber));
        return convertToUserResponse(user);
    }

    @Transactional
    public void markUserOnline(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        UserProfile profile = userProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User profile not found"));
        profile.setIsOnline(true);
        userProfileRepository.save(profile);
    }

    @Transactional
    public void markUserOffline(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        UserProfile profile = userProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User profile not found"));
        profile.setIsOnline(false);
        userProfileRepository.save(profile);
    }

    private UserResponse convertToUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .phoneNumber(user.getPhoneNumber())
                .name(user.getName())
                .age(user.getAge())
                .gender(user.getGender().toString())
                .email(user.getEmail())
                .bio(user.getBio())
                .profilePhotoUrl(user.getProfilePhotoUrl())
                .isVerified(user.getIsVerified())
                .isVerifiedBadge(user.getIsVerifiedBadge())
                .lastOnlineAt(user.getLastOnlineAt())
                .createdAt(user.getCreatedAt())
                .build();
    }

    private int calculateAge(String dob) {
        if (dob == null || dob.isBlank()) {
            throw new IllegalArgumentException("Date of birth is required");
        }
        try {
            return Period.between(LocalDate.parse(dob), LocalDate.now()).getYears();
        } catch (java.time.format.DateTimeParseException e) {
            throw new IllegalArgumentException("Date of birth must use YYYY-MM-DD format");
        }
    }

    private User.UserGender toUserGender(String gender) {
        return switch (gender.toUpperCase()) {
            case "MALE", "M" -> User.UserGender.M;
            case "FEMALE", "F" -> User.UserGender.F;
            case "OTHER" -> User.UserGender.Other;
            default -> throw new IllegalArgumentException("Unsupported gender");
        };
    }
}
