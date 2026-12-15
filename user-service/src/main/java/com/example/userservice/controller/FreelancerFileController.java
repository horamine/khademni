package com.example.userservice.controller;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Realisation;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.repository.FreelancerRepository;
import com.example.userservice.security.OwnershipGuard;
import com.example.userservice.service.FreelancerService;
import com.example.userservice.service.RealisationService;
import com.example.userservice.storage.FileStorageService;
import com.example.userservice.storage.FileStorageService.Kind;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

/**
 * Photo, CV and realisation images of a freelancer.
 * Photos and realisation images are public (shown in img tags);
 * the CV is only for companies (and the owner, and admins).
 */
@RestController
@RequestMapping("/api/freelancers/{id}")
@RequiredArgsConstructor
public class FreelancerFileController {

    private final FreelancerService freelancerService;
    private final FreelancerRepository freelancerRepository;
    private final RealisationService realisationService;
    private final FileStorageService storage;
    private final OwnershipGuard ownershipGuard;

    // ---- photo ----

    @PostMapping(path = "/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Freelancer> uploadPhoto(@PathVariable Long id, @RequestParam("file") MultipartFile file,
                                                  Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        Freelancer freelancer = freelancerService.getFreelancerById(id);
        String name = storage.storeImage(file, Kind.PHOTO);
        String old = freelancer.getPhotoFile();
        freelancer.setPhotoFile(name);
        Freelancer saved = freelancerRepository.save(freelancer);
        storage.delete(Kind.PHOTO, old);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/photo")
    public ResponseEntity<Freelancer> deletePhoto(@PathVariable Long id, Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        Freelancer freelancer = freelancerService.getFreelancerById(id);
        String old = freelancer.getPhotoFile();
        freelancer.setPhotoFile(null);
        Freelancer saved = freelancerRepository.save(freelancer);
        storage.delete(Kind.PHOTO, old);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/photo")
    public ResponseEntity<byte[]> getPhoto(@PathVariable Long id) {
        Freelancer freelancer = freelancerService.getFreelancerById(id);
        if (freelancer.getPhotoFile() == null) {
            throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        }
        return image(storage.load(Kind.PHOTO, freelancer.getPhotoFile()));
    }

    // ---- CV ----

    @PostMapping(path = "/cv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Freelancer> uploadCv(@PathVariable Long id, @RequestParam("file") MultipartFile file,
                                               Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        Freelancer freelancer = freelancerService.getFreelancerById(id);
        String name = storage.storeCv(file);
        String old = freelancer.getCvFile();
        freelancer.setCvFile(name);
        Freelancer saved = freelancerRepository.save(freelancer);
        storage.delete(Kind.CV, old);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/cv")
    public ResponseEntity<Freelancer> deleteCv(@PathVariable Long id, Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        Freelancer freelancer = freelancerService.getFreelancerById(id);
        String old = freelancer.getCvFile();
        freelancer.setCvFile(null);
        Freelancer saved = freelancerRepository.save(freelancer);
        storage.delete(Kind.CV, old);
        return ResponseEntity.ok(saved);
    }

    /** Companies download the CV; the freelancer sees their own; admins see all. */
    @GetMapping("/cv")
    public ResponseEntity<byte[]> getCv(@PathVariable Long id, Authentication authentication) {
        if (!hasRole(authentication, "ROLE_CLIENT")) {
            try {
                ownershipGuard.checkSelfOrAdmin(id, authentication);
            } catch (ApiException e) {
                throw new ApiException(ErrorCode.CV_RESERVED_TO_COMPANIES);
            }
        }
        Freelancer freelancer = freelancerService.getFreelancerById(id);
        if (freelancer.getCvFile() == null) {
            throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        }
        String fileName = "CV-" + freelancer.getName().replaceAll("[^\\p{L}\\p{N}]+", "-") + ".pdf";
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(fileName, StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore())
                .body(storage.load(Kind.CV, freelancer.getCvFile()));
    }

    // ---- realisation images ----

    @PostMapping(path = "/realisations/{realisationId}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Realisation> uploadRealisationImage(@PathVariable Long id, @PathVariable Long realisationId,
                                                              @RequestParam("file") MultipartFile file,
                                                              Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        Realisation realisation = realisationService.get(id, realisationId);
        String name = storage.storeImage(file, Kind.REALISATION);
        String old = realisation.getImageFile();
        realisation.setImageFile(name);
        Realisation saved = realisationService.save(realisation);
        storage.delete(Kind.REALISATION, old);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/realisations/{realisationId}/image")
    public ResponseEntity<byte[]> getRealisationImage(@PathVariable Long id, @PathVariable Long realisationId) {
        Realisation realisation = realisationService.get(id, realisationId);
        if (realisation.getImageFile() == null) {
            throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        }
        return image(storage.load(Kind.REALISATION, realisation.getImageFile()));
    }

    // ---- realisation screenshots (the main one, then two more) ----

    /** Adds a screenshot: the first one becomes the main image. 3 at most. */
    @PostMapping(path = "/realisations/{realisationId}/captures", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Realisation> addCapture(@PathVariable Long id, @PathVariable Long realisationId,
                                                  @RequestParam("file") MultipartFile file,
                                                  Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        Realisation realisation = realisationService.get(id, realisationId);
        if (realisation.getCaptureFiles().size() >= Realisation.MAX_CAPTURES) {
            throw new ApiException(ErrorCode.REALISATION_CAPTURES_FULL);
        }
        String name = storage.storeImage(file, Kind.REALISATION);
        if (realisation.getImageFile() == null) {
            realisation.setImageFile(name);
        } else {
            realisation.getExtraCaptureFiles().add(name);
        }
        return ResponseEntity.ok(realisationService.save(realisation));
    }

    /** Removes a screenshot; when the main one goes, the next one takes its place. */
    @DeleteMapping("/realisations/{realisationId}/captures/{index}")
    public ResponseEntity<Realisation> deleteCapture(@PathVariable Long id, @PathVariable Long realisationId,
                                                     @PathVariable int index, Authentication authentication) {
        ownershipGuard.checkSelfOrAdmin(id, authentication);
        Realisation realisation = realisationService.get(id, realisationId);
        String removed = captureFile(realisation, index);
        if (index == 0) {
            List<String> extras = realisation.getExtraCaptureFiles();
            realisation.setImageFile(extras.isEmpty() ? null : extras.remove(0));
        } else {
            realisation.getExtraCaptureFiles().remove(index - 1);
        }
        Realisation saved = realisationService.save(realisation);
        storage.delete(Kind.REALISATION, removed);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/realisations/{realisationId}/captures/{index}")
    public ResponseEntity<byte[]> getCapture(@PathVariable Long id, @PathVariable Long realisationId,
                                             @PathVariable int index) {
        Realisation realisation = realisationService.get(id, realisationId);
        return image(storage.load(Kind.REALISATION, captureFile(realisation, index)));
    }

    private static String captureFile(Realisation realisation, int index) {
        List<String> files = realisation.getCaptureFiles();
        if (index < 0 || index >= files.size()) {
            throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        }
        return files.get(index);
    }

    private static ResponseEntity<byte[]> image(byte[] bytes) {
        // The URL carries ?v=<file name>, so a new upload gets a new URL
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                .body(bytes);
    }

    private static boolean hasRole(Authentication authentication, String role) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> role.equals(a.getAuthority()));
    }
}
