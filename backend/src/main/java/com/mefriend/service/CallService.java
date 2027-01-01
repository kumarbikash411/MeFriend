package com.mefriend.service;

import com.mefriend.dto.CallResponse;
import com.mefriend.dto.CallTokenResponse;
import com.mefriend.entity.Call;
import com.mefriend.entity.User;
import com.mefriend.exception.InsufficientCoinsException;
import com.mefriend.exception.ResourceNotFoundException;
import com.mefriend.repository.CallRepository;
import com.mefriend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CallService {

    private final CallRepository callRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;
    private final AgoraTokenService agoraTokenService;

    @Value("${call.audio.rate.per.minute:10}")
    private int audioRatePerMinute;

    @Value("${call.video.rate.per.minute:20}")
    private int videoRatePerMinute;

    @Value("${call.free.duration.minutes:5}")
    private int freeDurationMinutes;

    static final int RING_SECONDS = 45;
    private static final int MAX_TOKEN_SECONDS = 3600;

    @Transactional
    public CallResponse initiateCall(UUID callerId, UUID calleeId, Call.CallType callType) {
        agoraTokenService.requireConfigured();
        if (callerId.equals(calleeId)) {
            throw new IllegalArgumentException("You cannot call yourself");
        }
        User caller = userRepository.findById(callerId)
                .orElseThrow(() -> new ResourceNotFoundException("Caller not found"));
        User callee = userRepository.findById(calleeId)
                .orElseThrow(() -> new ResourceNotFoundException("Callee not found"));

        int coinsPerMinute = callType == Call.CallType.video ? videoRatePerMinute : audioRatePerMinute;
        if (balanceOf(callerId) < coinsPerMinute) {
            throw new InsufficientCoinsException("You need at least " + coinsPerMinute + " coins for this call");
        }

        Call call = Call.builder()
                .caller(caller)
                .callee(callee)
                .callType(callType)
                .status(Call.CallStatus.initiated)
                .isFreCall(false)
                .coinsPerMinute(coinsPerMinute)
                .durationSeconds(0)
                .coinsCharged(0)
                .build();

        return toCallResponse(callRepository.save(call));
    }

    @Transactional(readOnly = true)
    public Optional<CallResponse> findIncoming(UUID userId) {
        return callRepository.findFirstByCalleeIdAndStatusAndCreatedAtAfterOrderByCreatedAtDesc(
                        userId, Call.CallStatus.initiated, LocalDateTime.now().minusSeconds(RING_SECONDS))
                .map(this::toCallResponse);
    }

    @Transactional(readOnly = true)
    public CallResponse getCall(UUID userId, UUID callId) {
        Call call = callRepository.findById(callId)
                .orElseThrow(() -> new ResourceNotFoundException("Call not found"));
        requireParticipant(call, userId);
        return toCallResponse(call);
    }

    /**
     * A token lasts no longer than the caller's coins pay for, so Agora drops the
     * call when they run out even if neither phone ends it.
     */
    @Transactional(readOnly = true)
    public CallTokenResponse createToken(UUID userId, UUID callId) {
        Call call = callRepository.findById(callId)
                .orElseThrow(() -> new ResourceNotFoundException("Call not found"));
        requireParticipant(call, userId);
        if (call.getStatus() != Call.CallStatus.initiated && call.getStatus() != Call.CallStatus.accepted) {
            throw conflict("This call has ended");
        }

        long affordable = (long) (balanceOf(call.getCaller().getId()) / call.getCoinsPerMinute()) * 60;
        if (call.getCallStartTime() != null) {
            affordable -= Duration.between(call.getCallStartTime(), LocalDateTime.now()).toSeconds();
        }
        int expiresIn = (int) Math.min(affordable, MAX_TOKEN_SECONDS);
        if (expiresIn <= 0) {
            throw new InsufficientCoinsException("The caller is out of coins");
        }

        // The channel is private to this call; 1 is the caller's media id, 2 the callee's.
        String channel = call.getId().toString();
        int uid = call.getCaller().getId().equals(userId) ? 1 : 2;
        return new CallTokenResponse(agoraTokenService.appId(), channel, uid,
                agoraTokenService.buildToken(channel, uid, expiresIn), expiresIn);
    }

    @Transactional
    public CallResponse acceptCall(UUID userId, UUID callId) {
        Call call = lock(callId);
        requireCallee(call, userId);
        if (call.getStatus() != Call.CallStatus.initiated
                || call.getCreatedAt().isBefore(LocalDateTime.now().minusSeconds(RING_SECONDS))) {
            throw conflict("This call is no longer ringing");
        }

        call.setStatus(Call.CallStatus.accepted);
        call.setCallStartTime(LocalDateTime.now());
        return toCallResponse(callRepository.save(call));
    }

    /** Safe to repeat: both phones may end a call, and only the first one charges. */
    @Transactional
    public CallResponse endCall(UUID userId, UUID callId) {
        Call call = lock(callId);
        requireParticipant(call, userId);

        if (call.getStatus() == Call.CallStatus.initiated) {
            call.setStatus(Call.CallStatus.missed);
            call.setCallEndTime(LocalDateTime.now());
        } else if (call.getStatus() == Call.CallStatus.accepted) {
            LocalDateTime now = LocalDateTime.now();
            // Timed by the server; a phone cannot choose what it pays.
            int seconds = (int) Duration.between(call.getCallStartTime(), now).toSeconds();
            call.setStatus(Call.CallStatus.ended);
            call.setCallEndTime(now);
            call.setDurationSeconds(seconds);

            if (!call.getIsFreCall()) {
                int minutes = (seconds + 59) / 60;  // Round up
                int coins = Math.min(minutes * call.getCoinsPerMinute(), balanceOf(call.getCaller().getId()));
                call.setCoinsCharged(coins);
                if (coins > 0) {
                    walletService.deductCoins(
                            call.getCaller().getId(),
                            coins,
                            "call_debit",
                            "Call charges - " + call.getCallType(),
                            call.getId().toString()
                    );
                }
            }
        }

        return toCallResponse(callRepository.save(call));
    }

    @Transactional
    public CallResponse declineCall(UUID userId, UUID callId) {
        Call call = lock(callId);
        requireCallee(call, userId);
        if (call.getStatus() == Call.CallStatus.initiated) {
            call.setStatus(Call.CallStatus.declined);
        }
        return toCallResponse(callRepository.save(call));
    }

    private Call lock(UUID callId) {
        return callRepository.findByIdForUpdate(callId)
                .orElseThrow(() -> new ResourceNotFoundException("Call not found"));
    }

    private int balanceOf(UUID userId) {
        return walletService.getWalletByUserId(userId).getCoinBalance();
    }

    private void requireParticipant(Call call, UUID userId) {
        if (!call.getCaller().getId().equals(userId) && !call.getCallee().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is not your call");
        }
    }

    private void requireCallee(Call call, UUID userId) {
        if (!call.getCallee().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the person being called can do that");
        }
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    public CallResponse toCallResponse(Call call) {
        return CallResponse.builder()
                .id(call.getId())
                .callerId(call.getCaller().getId())
                .calleeId(call.getCallee().getId())
                .callerName(call.getCaller().getName())
                .callType(call.getCallType().toString().toUpperCase())
                .status(call.getStatus().toString().toUpperCase())
                .isFreCall(call.getIsFreCall())
                .durationSeconds(call.getDurationSeconds())
                .coinsCharged(call.getCoinsCharged())
                .callStartTime(call.getCallStartTime())
                .callEndTime(call.getCallEndTime())
                .createdAt(call.getCreatedAt())
                .build();
    }
}
