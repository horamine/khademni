package com.example.userservice.social.une;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** « À la une »: the admin writes the banners and chooses which ones the home page shows. */
@Service
@RequiredArgsConstructor
public class BannerService {

    private final BannerRepository bannerRepository;

    /** The banners of the home page, in the admin's order. */
    public List<BannerView> shown() {
        return bannerRepository.findByActiveTrueOrderByPositionAscIdAsc().stream().map(BannerView::of).toList();
    }

    public List<BannerView> all() {
        return bannerRepository.findAllByOrderByPositionAscIdAsc().stream().map(BannerView::of).toList();
    }

    @Transactional
    public BannerView create(BannerRequest request) {
        Banner banner = new Banner();
        if (request.active()) {
            checkRoom();
        }
        return BannerView.of(bannerRepository.save(fill(banner, request)));
    }

    @Transactional
    public BannerView update(Long id, BannerRequest request) {
        Banner banner = get(id);
        if (request.active() && !banner.isActive()) {
            checkRoom();
        }
        return BannerView.of(bannerRepository.save(fill(banner, request)));
    }

    public void delete(Long id) {
        bannerRepository.delete(get(id));
    }

    private Banner get(Long id) {
        return bannerRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.BANNER_NOT_FOUND));
    }

    private void checkRoom() {
        if (bannerRepository.countByActiveTrue() >= Banner.MAX_ACTIVE) {
            throw new ApiException(ErrorCode.BANNER_LIMIT_REACHED);
        }
    }

    private static Banner fill(Banner b, BannerRequest r) {
        b.setTone(r.tone());
        b.setKickerFr(r.kickerFr().strip());
        b.setKickerAr(blankToNull(r.kickerAr()));
        b.setTitleFr(r.titleFr().strip());
        b.setTitleAr(blankToNull(r.titleAr()));
        b.setTextFr(r.textFr().strip());
        b.setTextAr(blankToNull(r.textAr()));
        b.setCtaFr(r.ctaFr().strip());
        b.setCtaAr(blankToNull(r.ctaAr()));
        b.setLink(r.link());
        b.setPosition(r.position());
        b.setActive(r.active());
        return b;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
