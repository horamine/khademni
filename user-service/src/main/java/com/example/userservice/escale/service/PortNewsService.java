package com.example.userservice.escale.service;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.User;
import com.example.userservice.escale.dto.Arrival;
import com.example.userservice.escale.dto.NewsRequest;
import com.example.userservice.escale.dto.NewsView;
import com.example.userservice.escale.entity.PortNews;
import com.example.userservice.escale.entity.PortNewsKind;
import com.example.userservice.escale.repository.PortNewsRepository;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.PromotionRepository;
import com.example.userservice.selection.repository.TradeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** « Nouvelles du port »: what the admin announces in the feed, and « Arrivés au port ». */
@Service
@RequiredArgsConstructor
public class PortNewsService {

    private final PortNewsRepository newsRepository;
    private final PromotionRepository promotionRepository;
    private final MembershipRepository membershipRepository;
    private final TradeRepository tradeRepository;
    private final UserRepository userRepository;

    @Transactional
    public PortNews create(User admin, NewsRequest request) {
        PortNews news = new PortNews();
        news.setKind(request.kind());
        news.setTitleFr(EscaleTexts.optional(request.titleFr(), true, 140));
        news.setTitleAr(EscaleTexts.optional(request.titleAr(), true, 140));
        news.setTextFr(EscaleTexts.optional(request.textFr(), false, 700));
        news.setTextAr(EscaleTexts.optional(request.textAr(), false, 700));
        news.setLink(request.link() == null || request.link().isBlank() ? null : request.link().strip());
        if (request.promotionId() != null) {
            promotionRepository.findById(request.promotionId())
                    .orElseThrow(() -> new ApiException(ErrorCode.PROMOTION_NOT_FOUND));
            news.setPromotionId(request.promotionId());
        }
        if (request.kind() == PortNewsKind.ARRIVEES) {
            if (news.getPromotionId() == null) {
                throw new ApiException(ErrorCode.NEWS_INVALID);
            }
        } else if (news.getTitleFr() == null || news.getTitleAr() == null) {
            throw new ApiException(ErrorCode.NEWS_INVALID);
        }
        news.setAuthorId(admin.getId());
        return newsRepository.save(news);
    }

    @Transactional
    public void delete(Long id) {
        newsRepository.delete(newsRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.NEWS_NOT_FOUND)));
    }

    public List<NewsView> all() {
        return newsRepository.findAllByOrderByCreatedAtDescIdDesc().stream().map(this::view).toList();
    }

    /** The news published after {@code from} (excluded; null: since the start) up to {@code to} (included). */
    public List<PortNews> between(LocalDateTime from, LocalDateTime to) {
        return newsRepository.findByCreatedAtGreaterThanAndCreatedAtLessThanEqualOrderByCreatedAtDesc(
                from == null ? LocalDateTime.of(2000, 1, 1, 0, 0) : from, to);
    }

    public NewsView view(PortNews n) {
        String promotion = n.getPromotionId() == null ? null
                : promotionRepository.findById(n.getPromotionId()).map(Promotion::getName).orElse(null);
        List<Arrival> arrivals = n.getKind() == PortNewsKind.ARRIVEES && n.getPromotionId() != null
                ? arrivals(n.getPromotionId()) : null;
        return new NewsView(n.getId(), n.getKind(), n.getTitleFr(), n.getTitleAr(), n.getTextFr(), n.getTextAr(),
                n.getLink(), promotion, n.getCreatedAt(), arrivals);
    }

    /** The members admitted in a promotion, in the order of their arrival. */
    public List<Arrival> arrivals(Long promotionId) {
        List<Membership> members = membershipRepository.findByPromotionId(promotionId).stream()
                .sorted(Comparator.comparing(Membership::getAdmittedOn).thenComparing(Membership::getId))
                .toList();
        Map<Long, Trade> trades = tradeRepository.findAll().stream().collect(Collectors.toMap(Trade::getId, Function.identity()));
        Map<Long, User> users = userRepository.findAllById(members.stream().map(Membership::getUserId).toList()).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return members.stream()
                .filter(m -> users.containsKey(m.getUserId()))
                .map(m -> {
                    User u = users.get(m.getUserId());
                    Trade t = m.getTradeId() == null ? null : trades.get(m.getTradeId());
                    Freelancer f = u instanceof Freelancer fr ? fr : null;
                    return new Arrival(u.getId(), u.getName(), f == null ? null : f.getPhotoUrl(),
                            t == null ? null : t.getNameFr(), t == null ? null : t.getNameAr(),
                            f == null || f.getCity() == null ? null : f.getCity().name());
                })
                .toList();
    }
}
