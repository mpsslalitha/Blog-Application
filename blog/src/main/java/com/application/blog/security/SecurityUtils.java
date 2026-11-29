package com.application.blog.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {
    private SecurityUtils() {}
    public static CustomUserDetails getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if(authentication == null || !(authentication.getPrincipal() instanceof CustomUserDetails)){
            throw new IllegalStateException("No authenticated user found");
        }
        return (CustomUserDetails) authentication.getPrincipal();
    }
    public static Long getCurrentUserId() {
        return getCurrentUser().getUserId();
    }
}
