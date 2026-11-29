//package com.application.blog.config;
//
//import com.application.blog.model.User;
//import com.application.blog.repository.PostRepository;
//import com.application.blog.repository.UserRepository;
//import org.springframework.boot.CommandLineRunner;
//import org.springframework.context.annotation.Bean;
//import org.springframework.context.annotation.Configuration;
//
//@Configuration
//public class DataInitializer {
//    @Bean
//    CommandLineRunner initDatabase(UserRepository userRepository){
//        return args -> {
//            if(!userRepository.existsByEmail("demo@blog.com")){
//                User  user = new User();
//                user.setName("Demo User");
//                user.setName("demo@blog.com");
//                user.setRole("USER");
//                userRepository.save(user);
//            }
//        };
//    }
//}
