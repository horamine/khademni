package com.example.userservice.service;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.entity.Client;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
    }

    /** Display names of the given users (id -> name); unknown ids are left out. */
    public Map<Long, String> getNames(Collection<Long> ids) {
        Map<Long, String> names = new HashMap<>();
        if (ids == null || ids.isEmpty()) {
            return names;
        }
        for (User user : userRepository.findAllById(ids)) {
            names.put(user.getId(), user.getName());
        }
        return names;
    }

    /** Company names of the given clients (id -> company, or name when empty); unknown ids are left out. */
    public Map<Long, String> getCompanies(Collection<Long> ids) {
        Map<Long, String> names = new HashMap<>();
        if (ids == null || ids.isEmpty()) {
            return names;
        }
        for (User user : userRepository.findAllById(ids)) {
            String company = user instanceof Client client ? client.getCompany() : null;
            names.put(user.getId(), company == null || company.isBlank() ? user.getName() : company.trim());
        }
        return names;
    }

    /** Ids of the users with these emails (email in lower case -> id); unknown emails are left out. */
    public Map<String, Long> getIdsByEmail(Collection<String> emails) {
        Map<String, Long> ids = new HashMap<>();
        for (String email : emails) {
            if (email == null || email.isBlank()) {
                continue;
            }
            userRepository.findByEmail(email.trim())
                    .or(() -> userRepository.findByEmailIgnoreCase(email.trim()))
                    .ifPresent(user -> ids.put(email.trim().toLowerCase(), user.getId()));
        }
        return ids;
    }

    public User updateUser(Long id, User updated) {
        User user = getUserById(id);
        user.setName(updated.getName());
        user.setEmail(updated.getEmail());
        return userRepository.save(user);
    }

    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }
}
