package com.code.api.entity;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class Users implements UserDetails {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @Column(name = "fname", length = 50, nullable = false)
    private String fname;

    @Column(name = "lname", length = 50, nullable = false)
    private String lname;

//	/*
//	 * @Column(name = "country", length = 50) private String country;
//	 * 
//	 * @Column(name = "gender", length = 50) private String gender;
//	 * 
//	 * @JdbcTypeCode(SqlTypes.JSON)
//	 * 
//	 * @Column(name = "language", columnDefinition = "json") private String[]
//	 * language;
//	 */
    @Column(name = "emailid", length = 254, nullable = false, unique = true)
    private String emailid;

    @Column(name = "role", length = 30, nullable = false)
    private String role = "CUSTOMER";

    @JsonIgnore
    @Column(name = "password", length = 100, nullable = false)
    private String password;

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        String normalizedRole = role == null ? "CUSTOMER" : role.trim().toUpperCase();
        if (normalizedRole.startsWith("ROLE_")) {
            return List.of(new SimpleGrantedAuthority(normalizedRole));
        }
        return List.of(new SimpleGrantedAuthority("ROLE_" + normalizedRole));
    }

    @Override
    public String getUsername() {
        return emailid;
    }

    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return true; }
}
