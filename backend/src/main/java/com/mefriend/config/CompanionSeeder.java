package com.mefriend.config;

import com.mefriend.entity.User;
import com.mefriend.entity.UserProfile;
import com.mefriend.entity.Wallet;
import com.mefriend.repository.UserProfileRepository;
import com.mefriend.repository.UserRepository;
import com.mefriend.repository.WalletRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class CompanionSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final WalletRepository walletRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seed("9100000001", "Maya", 21, "https://randomuser.me/api/portraits/women/12.jpg",
                "AI companion • Fashion, music and friendly chats");
        seed("9100000002", "Sia", 22, "https://randomuser.me/api/portraits/women/25.jpg",
                "AI companion • Travel stories and good vibes");
        seed("9100000003", "Nisha", 23, "https://randomuser.me/api/portraits/women/29.jpg",
                "AI companion • Movies, art and late-night talks");
        seed("9100000004", "Riya", 24, "https://randomuser.me/api/portraits/women/47.jpg",
                "AI companion • Fitness and motivation");
        seed("9100000005", "Kiara", 21, "https://randomuser.me/api/portraits/women/65.jpg",
                "AI companion • Gaming and pop culture");
        seed("9100000006", "Tara", 25, "https://randomuser.me/api/portraits/women/79.jpg",
                "AI companion • Books, coffee and calm conversations");
        seed("9100000007", "Isha", 23, "https://randomuser.me/api/portraits/women/85.jpg",
                "AI companion • Music, dance and positive energy");
    }

    private void seed(String phone, String name, int age, String photo, String bio) {
        User user = userRepository.findByPhoneNumber(phone).orElseGet(() ->
                User.builder()
                        .phoneNumber(phone)
                        .name(name)
                        .age(age)
                        .gender(User.UserGender.F)
                        .status(User.UserStatus.active)
                        .isVerified(true)
                        .isVerifiedBadge(false)
                        .build());
        user.setName(name);
        user.setAge(age);
        user.setGender(User.UserGender.F);
        user.setBio(bio);
        user.setProfilePhotoUrl(photo);
        user.setStatus(User.UserStatus.active);
        user.setIsVerified(true);
        user = userRepository.save(user);

        if (userProfileRepository.findByUserId(user.getId()).isEmpty()) {
            userProfileRepository.save(UserProfile.builder()
                    .user(user)
                    .languages(new String[]{"English", "Hindi"})
                    .interests(new String[]{"Chat", "Music", "Movies"})
                    .isOnline(true)
                    .build());
        }

        if (walletRepository.findByUserId(user.getId()).isEmpty()) {
            walletRepository.save(Wallet.builder()
                    .user(user)
                    .coinBalance(500)
                    .totalCoinsEarned(500)
                    .totalCoinsSpent(0)
                    .build());
        }
    }
}
