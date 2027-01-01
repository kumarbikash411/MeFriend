package com.mefriend.controller;

import com.mefriend.dto.CallInitiateRequest;
import com.mefriend.dto.CallEndRequest;
import com.mefriend.dto.CallResponse;
import com.mefriend.entity.Call;
import com.mefriend.service.CallService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import java.util.List;

@RestController
@RequestMapping("/v1/calls")
@RequiredArgsConstructor
public class CallController {

    private final CallService callService;

    @PostMapping("/initiate")
    public ResponseEntity<CallResponse> initiateCall(
            @Valid @RequestBody CallInitiateRequest request) {
        Call.CallType type = switch (request.getCallType().toUpperCase()) {
            case "VIDEO" -> Call.CallType.video;
            default -> Call.CallType.audio;
        };
        Call call = callService.initiateCall(request.getCallerId(), request.getCalleeId(), type);
        return ResponseEntity.status(HttpStatus.CREATED).body(callService.toCallResponse(call));
    }

    @GetMapping("/incoming/{calleeId}")
    public ResponseEntity<List<CallResponse>> getIncomingCalls(@PathVariable UUID calleeId) {
        return ResponseEntity.ok(callService.getIncomingCalls(calleeId));
    }

    @PostMapping("/{callId}/accept")
    public ResponseEntity<CallResponse> acceptCall(@PathVariable UUID callId) {
        Call call = callService.acceptCall(callId);
        return ResponseEntity.ok(callService.toCallResponse(call));
    }

    @PostMapping("/{callId}/end")
    public ResponseEntity<Void> endCall(
            @PathVariable UUID callId,
            @Valid @RequestBody CallEndRequest request) {
        callService.endCall(callId, request.getDurationSeconds());
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{callId}/decline")
    public ResponseEntity<Void> declineCall(@PathVariable UUID callId) {
        callService.declineCall(callId);
        return ResponseEntity.ok().build();
    }
}
