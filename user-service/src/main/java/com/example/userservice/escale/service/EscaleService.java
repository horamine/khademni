package com.example.userservice.escale.service;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.User;
import com.example.userservice.escale.dto.EscaleAuthor;
import com.example.userservice.escale.dto.EscaleView;
import com.example.userservice.escale.dto.FeedItem;
import com.example.userservice.escale.dto.FeedPage;
import com.example.userservice.escale.entity.Escale;
import com.example.userservice.escale.entity.PortNews;
import com.example.userservice.escale.entity.EscaleInspiration;
import com.example.userservice.escale.repository.EscaleInspirationRepository;
import org.springframework.dao.DataIntegrityViolationException;
import com.example.userservice.escale.repository.EscaleRepository;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.dto.MembershipView;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.service.MembershipService;
import com.example.userservice.selection.service.SelectionUsers;
import com.example.userservice.storage.FileStorageService;
import com.example.userservice.storage.FileStorageService.Kind;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Writing and reading the escales of the members. */
@Service
@RequiredArgsConstructor
public class EscaleService {

    /** Rhythm of reading: escales per page of the feed. */
    public static final int PAGE_SIZE = 5;

    private final EscaleRepository escaleRepository;
    private final MembershipRepository membershipRepository;
    private final MembershipService membershipService;
    private final UserRepository userRepository;
    private final FileStorageService storage;
    private final PortNewsService newsService;
    private final EscaleInspirationRepository inspirationRepository;

    // ---- writing ----

    /** An admitted member tells a mission: the three parts and an image are required. */
    @Transactional
    public Escale create(User author, String request, String answer, String lesson, boolean publicEscale,
                         MultipartFile image) {
        checkMember(author);
        Escale escale = new Escale();
        escale.setAuthorId(author.getId());
        escale.setRequest(EscaleTexts.request(request));
        escale.setAnswer(EscaleTexts.answer(answer));
        escale.setLesson(EscaleTexts.lesson(lesson));
        escale.setPublicEscale(publicEscale);
        // Checked like every upload: real type read from the bytes, re-encoded as a clean JPEG
        escale.setImageFile(storage.storeImage(image, Kind.ESCALE));
        return escaleRepository.save(escale);
    }

    /** The author (or an admin) corrects the texts; a new image replaces the old one. */
    @Transactional
    public Escale update(User user, Long id, String request, String answer, String lesson, boolean publicEscale,
                         MultipartFile image) {
        Escale escale = get(id);
        checkAuthorOrAdmin(user, escale);
        escale.setRequest(EscaleTexts.request(request));
        escale.setAnswer(EscaleTexts.answer(answer));
        escale.setLesson(EscaleTexts.lesson(lesson));
        escale.setPublicEscale(publicEscale);
        String old = null;
        if (image != null && !image.isEmpty()) {
            old = escale.getImageFile();
            escale.setImageFile(storage.storeImage(image, Kind.ESCALE));
        }
        escale.setUpdatedAt(LocalDateTime.now());
        Escale saved = escaleRepository.save(escale);
        storage.delete(Kind.ESCALE, old);
        return saved;
    }

    @Transactional
    public void delete(User user, Long id) {
        Escale escale = get(id);
        checkAuthorOrAdmin(user, escale);
        inspirationRepository.deleteByEscaleId(escale.getId());
        escaleRepository.delete(escale);
        storage.delete(Kind.ESCALE, escale.getImageFile());
    }

    // ---- reading ----

    public Escale get(Long id) {
        return escaleRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.ESCALE_NOT_FOUND));
    }

    /**
     * The feed of a signed-in reader, newest first: the escales, and between them the news of
     * the port published in the same period.
     */
    public FeedPage feed(User viewer) {
        boolean admin = SelectionUsers.isAdmin(viewer);
        PageRequest page = PageRequest.of(0, PAGE_SIZE);
        // The admin also sees the hidden escales, to show them again
        List<Escale> escales = admin ? escaleRepository.findByFeaturedFalseOrderByIdDesc(page)
                : escaleRepository.findByHiddenFalseAndFeaturedFalseOrderByIdDesc(page);
        boolean full = escales.size() == PAGE_SIZE;
        LocalDateTime from = full ? escales.get(escales.size() - 1).getCreatedAt() : null;
        List<PortNews> news = newsService.between(from, LocalDateTime.now().plusMinutes(1));
        EscaleView featured = escaleRepository.findFirstByFeaturedTrueAndHiddenFalse().map(e -> view(e, viewer)).orElse(null);
        return new FeedPage(featured, merge(escales, news, viewer), null);
    }

    /** Escales and news in one line, newest first. */
    private List<FeedItem> merge(List<Escale> escales, List<PortNews> news, User viewer) {
        List<FeedItem> items = new ArrayList<>();
        int n = 0;
        for (Escale e : escales) {
            while (n < news.size() && news.get(n).getCreatedAt().isAfter(e.getCreatedAt())) {
                items.add(FeedItem.news(newsService.view(news.get(n++))));
            }
            items.add(FeedItem.escale(view(e, viewer)));
        }
        while (n < news.size()) {
            items.add(FeedItem.news(newsService.view(news.get(n++))));
        }
        return items;
    }

    /** The image of an escale; {@code key} comes from its URL, so only its readers know it. */
    public byte[] image(Long id, String key) {
        Escale escale = get(id);
        if (escale.getImageFile() == null || key == null || !key.equals(imageKey(escale.getImageFile()))) {
            throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        }
        return storage.load(Kind.ESCALE, escale.getImageFile());
    }

    public EscaleView view(Escale e, User viewer) {
        boolean mine = viewer != null && viewer.getId().equals(e.getAuthorId());
        boolean inspiredByMe = viewer != null && !mine && inspirationRepository.existsByEscaleIdAndUserId(e.getId(), viewer.getId());
        // How many were inspired: for the author only, never for the other readers
        Integer inspiredCount = mine ? (int) inspirationRepository.countByEscaleId(e.getId()) : null;
        String imageUrl = e.getImageFile() == null ? null
                : "/api/escales/" + e.getId() + "/image?v=" + imageKey(e.getImageFile());
        return new EscaleView(e.getId(), e.getRequest(), e.getAnswer(), e.getLesson(), imageUrl,
                e.isPublicEscale(), e.isFeatured(), e.isHidden(), e.getCreatedAt(), author(e.getAuthorId()),
                mine, inspiredByMe, inspiredCount);
    }

    // ---- « Ça m'inspire » ----

    /** A member is inspired by the escale of another member (idempotent). */
    @Transactional
    public Escale inspire(User user, Long id, boolean inspired) {
        Escale escale = readable(id, user);
        checkMember(user);
        if (user.getId().equals(escale.getAuthorId())) {
            throw new ApiException(ErrorCode.ESCALE_OWN_INSPIRATION);
        }
        if (!inspired) {
            inspirationRepository.deleteByEscaleIdAndUserId(id, user.getId());
        } else if (!inspirationRepository.existsByEscaleIdAndUserId(id, user.getId())) {
            try {
                inspirationRepository.saveAndFlush(new EscaleInspiration(id, user.getId()));
            } catch (DataIntegrityViolationException alreadyThere) {
                // Two clicks at once: the other one won, which is the same result
            }
        }
        return escale;
    }

    // ---- moderation (admin) ----

    /** Hidden: out of the feed and off « la une ». */
    @Transactional
    public Escale hide(Long id, boolean hidden) {
        Escale escale = get(id);
        escale.setHidden(hidden);
        if (hidden) {
            escale.setFeatured(false);
        }
        return escaleRepository.save(escale);
    }

    /** « À la une »: one escale at a time, never a hidden one. */
    @Transactional
    public Escale feature(Long id, boolean featured) {
        Escale escale = get(id);
        if (featured) {
            if (escale.isHidden()) {
                throw new ApiException(ErrorCode.ESCALE_HIDDEN);
            }
            escaleRepository.findByFeaturedTrue().stream()
                    .filter(other -> !other.getId().equals(id))
                    .forEach(other -> {
                        other.setFeatured(false);
                        escaleRepository.save(other);
                    });
        }
        escale.setFeatured(featured);
        return escaleRepository.save(escale);
    }

    /** A hidden escale is not found, except by the admin. */
    Escale readable(Long id, User viewer) {
        Escale escale = get(id);
        if (escale.isHidden() && !SelectionUsers.isAdmin(viewer)) {
            throw new ApiException(ErrorCode.ESCALE_NOT_FOUND);
        }
        return escale;
    }

    EscaleAuthor author(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return new EscaleAuthor(userId, null, null, null, null, null, null, null, false);
        }
        MembershipView membership = membershipService.find(userId).orElse(null);
        String photoUrl = null;
        String jobTitle = null;
        String city = null;
        if (user instanceof Freelancer f) {
            photoUrl = f.getPhotoUrl();
            jobTitle = f.getJobTitle();
            city = f.getCity() == null ? null : f.getCity().name();
        }
        return new EscaleAuthor(user.getId(), user.getName(), photoUrl,
                membership == null || membership.trade() == null ? null : membership.trade().nameFr(),
                membership == null || membership.trade() == null ? null : membership.trade().nameAr(),
                jobTitle, city,
                membership == null || membership.promotion() == null ? null : membership.promotion().name(),
                membership != null && membership.founder());
    }

    // ---- rights ----

    public boolean isMember(User user) {
        return user != null && membershipRepository.existsByUserId(user.getId());
    }

    void checkMember(User user) {
        if (!isMember(user)) {
            throw new ApiException(ErrorCode.NOT_A_MEMBER);
        }
    }

    private static void checkAuthorOrAdmin(User user, Escale escale) {
        if (!SelectionUsers.isAdmin(user) && !user.getId().equals(escale.getAuthorId())) {
            throw new ApiException(ErrorCode.ESCALE_NOT_YOURS);
        }
    }

    /** 16 characters of the stored name: changes with each image, unknown to who never read the escale. */
    static String imageKey(String file) {
        return file.replace("-", "").substring(0, 16);
    }
}
