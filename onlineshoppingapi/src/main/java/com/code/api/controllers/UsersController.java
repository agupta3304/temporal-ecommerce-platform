package com.code.api.controllers;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.code.api.entity.Users;
import com.code.api.responses.UserResponse;

@RestController
@RequestMapping("/api/users")
public class UsersController {
    @GetMapping("/me")
    public UserResponse getCurrentUser(@AuthenticationPrincipal Users user) {
        return new UserResponse(user.getId(), user.getFname(), user.getLname(),
                user.getEmailid(), user.getRole());
    }
}
