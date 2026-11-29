package com.application.blog.service;

import com.application.blog.dto.auth.AuthResponse;
import com.application.blog.dto.auth.LoginRequest;
import com.application.blog.dto.auth.RegisterRequest;
import com.application.blog.exception.DuplicateResourceException;
import com.application.blog.model.User;
import com.application.blog.repository.UserRepository;
import com.application.blog.security.CustomUserDetails;
import com.application.blog.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,  AuthenticationManager authenticationManager, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }
    public AuthResponse register(RegisterRequest request){
        if(userRepository.existsByEmail(request.getEmail())){
            throw new DuplicateResourceException("Email already exists");
        }
        User user = new User();
        user.setEmail(request.getEmail());
        user.setName(request.getName());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("USER");

        User savedUser = userRepository.save(user);
        return new AuthResponse(null, savedUser.getUserId(), savedUser.getName(), savedUser.getEmail(), savedUser.getRole());
    }
    public AuthResponse login(LoginRequest request){
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail().trim().toLowerCase(),
                        request.getPassword()
                )
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();

        String token = jwtService.generateToken(userDetails);
        return new AuthResponse(
                token,
                userDetails.getUserId(),
                userDetails.getName(),
                userDetails.getUsername(),
                userDetails.getAuthorities()
                        .iterator().next().getAuthority()
        );
    }
}
