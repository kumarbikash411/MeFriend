package com.mefriend.dto;

/** What a phone needs to join a call's Agora channel. */
public record CallTokenResponse(String appId, String channel, int uid, String token, int expiresInSeconds) {
}
