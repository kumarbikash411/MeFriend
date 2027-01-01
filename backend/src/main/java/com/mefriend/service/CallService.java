package com.mefriend.service;

import com.mefriend.dto.CallResponse;
import com.mefriend.entity.Call;
import com.mefriend.entity.User;
import com.mefriend.exception.ResourceNotFoundException;
import com.mefriend.repository.CallRepository;
import com.mefriend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;
import java.util.List;
import io.agora.media.RtcTokenBuilder2;

@Service
@RequiredArgsConstructor
public class CallService {

    private final CallRepository callRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;

    @Value("${call.audio.rate.per.minute:10}")
    private int audioRatePerMinute;

    @Value("${call.video.rate.per.minute:20}")
    private int videoRatePerMinute;

    @Value("${call.free.duration.minutes:5}")
    private int freeDurationMinutes;

    @Value("${agora.app.id:}")
    private String agoraAppId;

    @Value("${agora.app.certificate:}")
    private String agoraAppCertificate;

    @Transactional
    public Call initiateCall(UUID callerId, UUID calleeId, Call.CallType callType) {
        User caller = userRepository.findById(callerId)
                .orElseThrow(() -> new ResourceNotFoundException("Caller not found"));
        User callee = userRepository.findById(calleeId)
                .orElseThrow(() -> new ResourceNotFoundException("Callee not found"));

        int coinsPerMinute = callType == Call.CallType.video ? videoRatePerMinute : audioRatePerMinute;
        if (agoraAppId == null || agoraAppId.isBlank()
                || agoraAppCertificate == null || agoraAppCertificate.isBlank()) {
            throw new IllegalStateException("Agora App ID and App Certificate are not configured.");
        }
        String channelId = "mefriend-" + UUID.randomUUID();
        int callerUid = Math.max(1, Math.abs(callerId.hashCode()) % 100000000);
        String agoraToken = new RtcTokenBuilder2().buildTokenWithUid(
                agoraAppId,
                agoraAppCertificate,
                channelId,
                callerUid,
                RtcTokenBuilder2.Role.ROLE_PUBLISHER,
                3600,
                3600
        );
        int calleeUid = Math.max(1, Math.abs(calleeId.hashCode()) % 100000000);
        String calleeToken = new RtcTokenBuilder2().buildTokenWithUid(
                agoraAppId,
                agoraAppCertificate,
                channelId,
                calleeUid,
                RtcTokenBuilder2.Role.ROLE_PUBLISHER,
                3600,
                3600
        );

        Call call = Call.builder()
                .caller(caller)
                .callee(callee)
                .callType(callType)
                .status(Call.CallStatus.initiated)
                .isFreCall(false)
                .coinsPerMinute(coinsPerMinute)
                .durationSeconds(0)
                .coinsCharged(0)
                .agoraChannelId(channelId)
                .agoraToken(agoraToken)
                .build();

        return callRepository.save(call);
    }

    @Transactional
    public Call acceptCall(UUID callId) {
        Call call = callRepository.findById(callId)
                .orElseThrow(() -> new ResourceNotFoundException("Call not found"));

        call.setStatus(Call.CallStatus.accepted);
        call.setCallStartTime(LocalDateTime.now());
        return callRepository.save(call);
    }

    @Transactional(readOnly = true)
    public List<CallResponse> getIncomingCalls(UUID calleeId) {
        return callRepository.findByCalleeIdAndStatus(calleeId, Call.CallStatus.initiated)
                .stream()
                .map(this::toCallResponse)
                .toList();
    }

    @Transactional
    public void endCall(UUID callId, int durationSeconds) {
        Call call = callRepository.findById(callId)
                .orElseThrow(() -> new ResourceNotFoundException("Call not found"));

        call.setStatus(Call.CallStatus.ended);
        call.setCallEndTime(LocalDateTime.now());
        call.setDurationSeconds(durationSeconds);

        // Calculate coins to charge
        if (!call.getIsFreCall()) {
            int minutes = (durationSeconds + 59) / 60;  // Round up
            int coinsToCharge = minutes * call.getCoinsPerMinute();
            call.setCoinsCharged(coinsToCharge);

            // Deduct coins from caller
            walletService.deductCoins(
                    call.getCaller().getId(),
                    coinsToCharge,
                    "call_debit",
                    "Call charges - " + call.getCallType(),
                    call.getId().toString()
            );
        }

        callRepository.save(call);
    }

    @Transactional
    public void declineCall(UUID callId) {
        Call call = callRepository.findById(callId)
                .orElseThrow(() -> new ResourceNotFoundException("Call not found"));

        call.setStatus(Call.CallStatus.declined);
        callRepository.save(call);
    }

    public CallResponse toCallResponse(Call call) {
        int calleeUid = Math.max(1, Math.abs(call.getCallee().getId().hashCode()) % 100000000);
        String calleeToken = new RtcTokenBuilder2().buildTokenWithUid(
                agoraAppId,
                agoraAppCertificate,
                call.getAgoraChannelId(),
                calleeUid,
                RtcTokenBuilder2.Role.ROLE_PUBLISHER,
                3600,
                3600
        );
        return CallResponse.builder()
                .id(call.getId())
                .callerId(call.getCaller().getId())
                .calleeId(call.getCallee().getId())
                .callType(call.getCallType().toString().toUpperCase())
                .status(call.getStatus().toString().toUpperCase())
                .isFreCall(call.getIsFreCall())
                .durationSeconds(call.getDurationSeconds())
                .coinsCharged(call.getCoinsCharged())
                .callStartTime(call.getCallStartTime())
                .callEndTime(call.getCallEndTime())
                .createdAt(call.getCreatedAt())
                .agoraChannelId(call.getAgoraChannelId())
                .agoraToken(call.getAgoraToken())
                .callerUid(Math.max(1, Math.abs(call.getCaller().getId().hashCode()) % 100000000))
                .calleeToken(calleeToken)
                .calleeUid(calleeUid)
                .build();
    }
}
