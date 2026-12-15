package com.example.userservice.escale.service;

import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import com.example.userservice.escale.dto.PhareView;
import com.example.userservice.escale.dto.PhareView.PhareStage;
import com.example.userservice.selection.entity.DossierStatus;
import com.example.userservice.selection.repository.DossierRepository;
import com.example.userservice.selection.repository.MembershipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/** The stage of the journey of a person, which picks « le mot du phare ». */
@Service
@RequiredArgsConstructor
public class PhareService {

    private final MembershipRepository membershipRepository;
    private final DossierRepository dossierRepository;

    public PhareView phare(User user) {
        return new PhareView(stage(user));
    }

    PhareStage stage(User user) {
        if (user.getRole() == Role.ADMIN) {
            return null;
        }
        if (user.getRole() == Role.CLIENT) {
            return PhareStage.ENTREPRISE;
        }
        if (membershipRepository.existsByUserId(user.getId())) {
            return PhareStage.ILE;
        }
        // Deposited or under examination: the dossier is at the lighthouse.
        // A draft, a "not yet" or no dossier at all: back to the shore, the portfolio goes on.
        boolean atTheLighthouse = dossierRepository.findByFreelancerIdOrderByCreatedAtDesc(user.getId()).stream()
                .anyMatch(d -> d.getStatus() == DossierStatus.DEPOSE || d.getStatus() == DossierStatus.EN_EXAMEN);
        return atTheLighthouse ? PhareStage.PHARE : PhareStage.RIVAGE;
    }
}
