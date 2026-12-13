package com.mefriend.controller;

import com.mefriend.dto.CallResponse;
import com.mefriend.entity.Call;
import com.mefriend.service.CallService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/v1/calls")
@RequiredArgsConstructor
public class CallController {

    private final CallService callService;

    @PostMapping("/initiate")
    public ResponseEntity<Void> initiateCall(
            @RequestParam UUID callerId,
            @RequestParam UUID calleeId,
            @RequestParam String callType) {
        Call.CallType type = Call.CallType.valueOf(callType.toUpperCase());
        callService.initiateCall(callerId, calleeId, type);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/{callId}/accept")
    public ResponseEntity<Void> acceptCall(@PathVariable UUID callId) {
        callService.acceptCall(callId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{callId}/end")
    public ResponseEntity<Void> endCall(
            @PathVariable UUID callId,
            @RequestParam int durationSeconds) {
        callService.endCall(callId, durationSeconds);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{callId}/decline")
    public ResponseEntity<Void> declineCall(@PathVariable UUID callId) {
        callService.declineCall(callId);
        return ResponseEntity.ok().build();
    }
}
