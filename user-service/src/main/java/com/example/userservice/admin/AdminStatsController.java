package com.example.userservice.admin;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.social.repository.PostReportRepository;
import com.example.userservice.social.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The live admin dashboard (/admin/tableau-de-bord): admins only. */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminStatsController {

    private final AdminStatsService statsService;
    private final PostRepository postRepository;
    private final PostReportRepository reportRepository;

    /** periode: 7j, 30j or 6m. */
    @GetMapping("/stats")
    public AdminStats stats(@RequestParam(defaultValue = "7j") String periode) {
        return statsService.stats(Period.of(periode));
    }

    /** « Garder » a reported publication: its reports are cleared, it leaves « À traiter ». */
    @DeleteMapping("/reported-posts/{postId}")
    public ResponseEntity<Void> keepReportedPost(@PathVariable Long postId) {
        if (!postRepository.existsById(postId)) throw new ApiException(ErrorCode.POST_NOT_FOUND);
        reportRepository.deleteByPostId(postId);
        return ResponseEntity.noContent().build();
    }
}
