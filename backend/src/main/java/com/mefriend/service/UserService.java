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
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final WalletRepository walletRepository;

    @Transactional
    public UserResponse registerUser(UserRegistrationRequest request) {
        if (request.getAge() < 18) {
            throw new InvalidAgeException("User must be 18 years or older");
        }

        if (userRepository.existsByPhoneNumber(request.getPhoneNumber())) {
            throw new IllegalArgumentException("Phone number already registered");
        }

        User user = User.builder()
                .phoneNumber(request.getPhoneNumber())
                .name(request.getName())
                .age(request.getAge())
                .gender(User.UserGender.valueOf(request.getGender()))
                .email(request.getEmail())
                .bio(request.getBio())
                .googleId(request.getGoogleId())
                .status(User.UserStatus.ACTIVE)
                .isVerified(false)
                .build();

        User savedUser = userRepository.save(user);

        // Create user profile
        UserProfile profile = UserProfile.builder()
                .user(savedUser)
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

        return convertToUserResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        return convertToUserResponse(user);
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
}
