package com.mefriend.dto;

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
public class CallResponse {

    private UUID id;
    private UUID callerId;
    private UUID calleeId;
    private String callType;
    private String status;
    private Boolean isFreCall;
    private Integer durationSeconds;
    private Integer coinsCharged;
    private LocalDateTime callStartTime;
    private LocalDateTime callEndTime;
    private LocalDateTime createdAt;
    private String agoraChannelId;
    private String agoraToken;
    private Integer callerUid;
    private String calleeToken;
    private Integer calleeUid;
}
