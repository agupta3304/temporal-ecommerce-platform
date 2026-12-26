package com.code.api;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.code.api.dto.RegisterDTO;
import com.code.api.entity.Users;
import com.code.api.repositories.UserRepository;
import com.code.api.services.AuthenticationService;

@ExtendWith(MockitoExtension.class)
class AuthenticationServiceTest {
    @Mock private UserRepository userRepository;
    @Mock private AuthenticationManager authenticationManager;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Test
    void signupStoresEncodedPasswordAndCustomerRole() {
        AuthenticationService service = new AuthenticationService(
                userRepository, authenticationManager, passwordEncoder);
        RegisterDTO request = new RegisterDTO();
        request.setEmail("customer@example.com");
        request.setPassword("LongSecurePass123!");
        request.setFname("Test");
        request.setLname("Customer");

        when(userRepository.findByEmailid("customer@example.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(Users.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Users created = service.signup(request);

        assertNotEquals(request.getPassword(), created.getPassword());
        assertTrue(passwordEncoder.matches(request.getPassword(), created.getPassword()));
        assertTrue(created.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER")));
    }
}
