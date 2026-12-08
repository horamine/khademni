package com.example.userservice.controller;

import com.example.userservice.entity.Client;
import com.example.userservice.service.ClientService;
import lombok.RequiredArgsConstructor;
import com.example.userservice.security.OwnershipGuard;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clients")
@RequiredArgsConstructor
public class ClientController {

    private final ClientService clientService;
    private final OwnershipGuard ownershipGuard;

    @GetMapping
    public ResponseEntity<List<Client>> getAllClients() {
        return ResponseEntity.ok(clientService.getAllClients());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Client> getClientById(@PathVariable Long id) {
        return ResponseEntity.ok(clientService.getClientById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Client> updateClient(@PathVariable Long id, @RequestBody Client client,
                                       Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        return ResponseEntity.ok(clientService.updateClient(id, client));
    }
}
