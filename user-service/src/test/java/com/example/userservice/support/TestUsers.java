package com.example.userservice.support;

import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.JwtService;

import java.util.UUID;

/** Creates accounts and their bearer tokens for the MockMvc tests. */
public final class TestUsers {

    private TestUsers() {
    }

    public static Freelancer freelancer(UserRepository repo, String name) {
        Freelancer f = new Freelancer();
        fill(f, name, Role.FREELANCER);
        return repo.save(f);
    }

    public static Client client(UserRepository repo, String name, String company) {
        Client c = new Client();
        fill(c, name, Role.CLIENT);
        c.setCompany(company);
        return repo.save(c);
    }

    public static User admin(UserRepository repo, String name) {
        User u = new User();
        fill(u, name, Role.ADMIN);
        return repo.save(u);
    }

    public static String bearer(JwtService jwt, User user) {
        return "Bearer " + jwt.generateToken(user.getEmail(), user.getRole().name(), user.getId(), user.getName());
    }

    private static void fill(User u, String name, Role role) {
        u.setName(name);
        u.setEmail(name.toLowerCase().replace(' ', '.') + "-" + UUID.randomUUID() + "@khademni.test");
        u.setPassword("x");
        u.setRole(role);
    }
}
