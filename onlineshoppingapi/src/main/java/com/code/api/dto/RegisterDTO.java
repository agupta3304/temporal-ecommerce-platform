package com.code.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegisterDTO {
    @NotBlank
    @Email
    @Size(max = 254)
    private String email;

    @NotBlank
    @Size(min = 12, max = 72, message = "Password must contain 12 to 72 characters")
    private String password;

    @NotBlank
    @Size(max = 50)
    private String fname;

    @NotBlank
    @Size(max = 50)
    private String lname;
}
