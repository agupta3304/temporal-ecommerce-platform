package com.code.api.responses;

public record LoginResponse(String token, long expiresIn, UserResponse user) {
}
