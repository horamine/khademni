package com.example.userservice.controller;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.entity.User;
import com.example.userservice.service.UserService;
import lombok.RequiredArgsConstructor;
import com.example.userservice.security.OwnershipGuard;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final OwnershipGuard ownershipGuard;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    /**
     * Names of several users in one call: GET /api/users/names?ids=4,5 -> {"4":"Sami","5":"Lina"}.
     * Used by project-service to show names on contracts and applications.
     */
    @GetMapping("/names")
    public ResponseEntity<Map<Long, String>> getNames(@RequestParam(required = false) List<Long> ids) {
        if (ids != null && ids.size() > 200) {
            throw new ApiException(ErrorCode.TOO_MANY_IDS);
        }
        return ResponseEntity.ok(userService.getNames(ids));
    }

    /**
     * Names to show for companies in reviews: GET /api/users/companies?ids=4,5 -> {"4":"Sfax Digital"}.
     * The company name of a client, or their own name when they gave none.
     */
    @GetMapping("/companies")
    public ResponseEntity<Map<Long, String>> getCompanies(@RequestParam(required = false) List<Long> ids) {
        if (ids != null && ids.size() > 200) {
            throw new ApiException(ErrorCode.TOO_MANY_IDS);
        }
        return ResponseEntity.ok(userService.getCompanies(ids));
    }

    /**
     * Ids of users from their emails: {"sami@x.tn": 4}. Unknown emails are left out.
     * Reserved to internal calls (role SERVICE, token signed with the shared JWT secret):
     * project-service uses it once to migrate projects that stored the client email.
     */
    @PostMapping("/ids-by-email")
    @PreAuthorize("hasRole('SERVICE')")
    public ResponseEntity<Map<String, Long>> getIdsByEmail(@RequestBody List<String> emails) {
        if (emails.size() > 500) {
            throw new ApiException(ErrorCode.TOO_MANY_EMAILS);
        }
        return ResponseEntity.ok(userService.getIdsByEmail(emails));
    }

    @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<User> updateUser(@PathVariable Long id, @RequestBody User user,
                                       Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        return ResponseEntity.ok(userService.updateUser(id, user));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}
