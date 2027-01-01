package com.mefriend.controller;

import com.mefriend.dto.CallInitiateRequest;
import com.mefriend.dto.CallResponse;
import com.mefriend.dto.CallTokenResponse;
import com.mefriend.entity.Call;
import com.mefriend.service.CallService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/** Every route acts as the signed-in user; ids of the caller are never taken from the request. */
@RestController
@RequestMapping("/v1/calls")
@RequiredArgsConstructor
public class CallController {

    private final CallService callService;

    @PostMapping("/initiate")
    public ResponseEntity<CallResponse> initiateCall(
            @AuthenticationPrincipal UUID userId,
            @Valid @RequestBody CallInitiateRequest request) {
        Call.CallType type = switch (request.getCallType().toUpperCase()) {
            case "VIDEO" -> Call.CallType.video;
            default -> Call.CallType.audio;
        };
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(callService.initiateCall(userId, request.getCalleeId(), type));
    }

    /** The call currently ringing for this user, or 204. */
    @GetMapping("/incoming")
    public ResponseEntity<CallResponse> incomingCall(@AuthenticationPrincipal UUID userId) {
        return callService.findIncoming(userId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/{callId}")
    public CallResponse getCall(@AuthenticationPrincipal UUID userId, @PathVariable UUID callId) {
        return callService.getCall(userId, callId);
    }

    @GetMapping("/{callId}/token")
    public CallTokenResponse token(@AuthenticationPrincipal UUID userId, @PathVariable UUID callId) {
        return callService.createToken(userId, callId);
    }

    @PostMapping("/{callId}/accept")
    public CallResponse acceptCall(@AuthenticationPrincipal UUID userId, @PathVariable UUID callId) {
        return callService.acceptCall(userId, callId);
    }

    @PostMapping("/{callId}/end")
    public CallResponse endCall(@AuthenticationPrincipal UUID userId, @PathVariable UUID callId) {
        return callService.endCall(userId, callId);
    }

    @PostMapping("/{callId}/decline")
    public CallResponse declineCall(@AuthenticationPrincipal UUID userId, @PathVariable UUID callId) {
        return callService.declineCall(userId, callId);
    }
}
