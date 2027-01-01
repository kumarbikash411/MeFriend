package com.mefriend.service;

import io.agora.media.RtcTokenBuilder2;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AgoraTokenService {

    @Value("${agora.app.id:}")
    private String appId;

    @Value("${agora.app.certificate:}")
    private String appCertificate;

    public void requireConfigured() {
        if (appId.isBlank() || appCertificate.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Calling is not configured on the server");
        }
    }

    public String appId() {
        return appId;
    }

    public String buildToken(String channel, int uid, int expiresInSeconds) {
        requireConfigured();
        String token = new RtcTokenBuilder2().buildTokenWithUid(appId, appCertificate, channel, uid,
                RtcTokenBuilder2.Role.ROLE_PUBLISHER, expiresInSeconds, expiresInSeconds);
        if (token.isEmpty()) {
            // The builder returns an empty string for a malformed App ID or certificate.
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Calling is misconfigured on the server");
        }
        return token;
    }
}
