package com.code.api.services;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.code.api.dto.LoginDTO;
import com.code.api.dto.RegisterDTO;
import com.code.api.entity.Users;
import com.code.api.repositories.UserRepository;

@Service
public class AuthenticationService {
    private final UserRepository usersRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;

    public AuthenticationService(UserRepository usersRepository,
            AuthenticationManager authenticationManager, PasswordEncoder passwordEncoder) {
        this.usersRepository = usersRepository;
        this.authenticationManager = authenticationManager;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Users signup(RegisterDTO input) {
        String email = input.getEmail().trim().toLowerCase();
        if (usersRepository.findByEmailid(email).isPresent()) {
            throw new IllegalArgumentException("An account with this email already exists");
        }

        Users customer = new Users();
        customer.setFname(input.getFname().trim());
        customer.setLname(input.getLname().trim());
        customer.setEmailid(email);
        customer.setRole("CUSTOMER");
        customer.setPassword(passwordEncoder.encode(input.getPassword()));

        try {
            return usersRepository.save(customer);
        } catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("An account with this email already exists");
        }
    }

    public Users authenticate(LoginDTO input) {
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(
                input.getEmail().trim().toLowerCase(), input.getPassword()));
        return usersRepository.findByEmailid(input.getEmail().trim().toLowerCase())
                .orElseThrow(() -> new IllegalStateException("Authenticated user record was not found"));
    }
}
