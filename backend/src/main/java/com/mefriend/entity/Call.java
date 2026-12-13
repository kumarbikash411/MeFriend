package com.mefriend.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "calls")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Call {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "caller_id", nullable = false)
    private User caller;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "callee_id", nullable = false)
    private User callee;

    @Column(nullable = false, length = 10)
    @Enumerated(EnumType.STRING)
    private CallType callType;

    @Column(nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    private CallStatus status = CallStatus.INITIATED;

    @Column(name = "is_free_call", nullable = false)
    private Boolean isFreCall = false;

    @Column(nullable = false)
    private Integer coinsPerMinute = 10;

    @Column(nullable = false)
    private Integer durationSeconds = 0;

    @Column(nullable = false)
    private Integer coinsCharged = 0;

    @Column(length = 255)
    private String agoraChannelId;

    @Column(length = 500)
    private String agoraToken;

    private LocalDateTime callStartTime;

    private LocalDateTime callEndTime;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public enum CallType {
        AUDIO, VIDEO
    }

    public enum CallStatus {
        INITIATED, RINGING, ACCEPTED, ENDED, MISSED, DECLINED
    }
}
