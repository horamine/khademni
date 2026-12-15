package com.example.userservice.service;

import com.example.userservice.dto.RealisationRequest;
import com.example.userservice.entity.Realisation;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.repository.RealisationRepository;
import com.example.userservice.storage.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RealisationService {

    private final RealisationRepository realisationRepository;
    private final FreelancerService freelancerService;
    private final FileStorageService storage;

    public List<Realisation> list(Long freelancerId) {
        return realisationRepository.findByFreelancerIdOrderByCreatedAtAsc(freelancerId);
    }

    public Realisation get(Long freelancerId, Long id) {
        return realisationRepository.findByIdAndFreelancerId(id, freelancerId)
                .orElseThrow(() -> new ApiException(ErrorCode.REALISATION_NOT_FOUND));
    }

    /** The caller has checked the owner; 6 realisations at most. */
    @Transactional
    public Realisation create(Long freelancerId, RealisationRequest req) {
        freelancerService.getFreelancerById(freelancerId);
        if (realisationRepository.countByFreelancerId(freelancerId) >= Realisation.MAX_PER_FREELANCER) {
            throw new ApiException(ErrorCode.REALISATION_LIMIT_REACHED);
        }
        Realisation realisation = new Realisation();
        realisation.setFreelancerId(freelancerId);
        apply(realisation, req);
        return realisationRepository.save(realisation);
    }

    public Realisation update(Long freelancerId, Long id, RealisationRequest req) {
        Realisation realisation = get(freelancerId, id);
        apply(realisation, req);
        return realisationRepository.save(realisation);
    }

    public Realisation save(Realisation realisation) {
        return realisationRepository.save(realisation);
    }

    public void delete(Realisation realisation) {
        realisationRepository.delete(realisation);
        realisation.getCaptureFiles().forEach(file -> storage.delete(FileStorageService.Kind.REALISATION, file));
    }

    private static void apply(Realisation realisation, RealisationRequest req) {
        realisation.setTitle(req.getTitle().trim());
        realisation.setObjective(blankToNull(req.getObjective()));
        realisation.setDescription(blankToNull(req.getDescription()));
        realisation.setResult(blankToNull(req.getResult()));
        realisation.setLink(blankToNull(req.getLink()));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
