package com.example.userservice.social.service;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Realisation;
import com.example.userservice.entity.User;
import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.repository.FreelancerRepository;
import com.example.userservice.repository.RealisationRepository;
import com.example.userservice.selection.dto.DossierView;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.TradeRepository;
import com.example.userservice.selection.service.SelectionUsers;
import com.example.userservice.social.dto.Author;
import com.example.userservice.social.dto.OfferRequest;
import com.example.userservice.social.dto.OfferView;
import com.example.userservice.social.entity.Offer;
import com.example.userservice.social.entity.SavedOffer;
import com.example.userservice.social.repository.OfferRepository;
import com.example.userservice.social.repository.SavedOfferRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** « Offres des membres »: only admitted members (and founders) offer a service; everybody reads them. */
@Service
@RequiredArgsConstructor
public class OfferService {

    public static final int DEFAULT_SIZE = 8;
    public static final int MAX_SIZE = 40;
    /** « Je crée… », « J'écris… » or, in Arabic, « أنا… ». */
    private static final Pattern FIRST_PERSON = Pattern.compile("^(je\\s|j['’]|أنا\\s).*", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);

    private final OfferRepository offerRepository;
    private final SavedOfferRepository savedOfferRepository;
    private final TradeRepository tradeRepository;
    private final MembershipRepository membershipRepository;
    private final FreelancerRepository freelancerRepository;
    private final RealisationRepository realisationRepository;
    private final SocialPeople people;

    /**
     * Offers, the best rated members first, then the newest; filtered by métier (code) and by
     * words of the title or of the métier.
     */
    public List<OfferView> list(String tradeCode, String query, Integer size, Optional<User> reader) {
        int limit = size == null ? DEFAULT_SIZE : Math.max(1, Math.min(size, MAX_SIZE));
        Map<Long, Trade> trades = tradeRepository.findAll().stream()
                .collect(Collectors.toMap(Trade::getId, Function.identity()));
        Long tradeId = null;
        if (tradeCode != null && !tradeCode.isBlank()) {
            tradeId = trades.values().stream().filter(t -> t.getCode().equalsIgnoreCase(tradeCode.strip()))
                    .map(Trade::getId).findFirst().orElse(-1L);
        }
        String words = query == null ? "" : query.strip().toLowerCase(Locale.ROOT);
        Long wanted = tradeId;
        List<Offer> offers = offerRepository.findAllByOrderByIdDesc().stream()
                .filter(o -> wanted == null || o.getTradeId().equals(wanted))
                .filter(o -> words.isEmpty() || matches(o, trades.get(o.getTradeId()), words))
                .toList();
        List<OfferView> views = views(offers, trades, SocialPeople.idOf(reader));
        return views.stream()
                .sorted((a, b) -> Double.compare(score(b), score(a)))
                .limit(limit)
                .toList();
    }

    public List<OfferView> mine(User user) {
        Map<Long, Trade> trades = tradeRepository.findAll().stream()
                .collect(Collectors.toMap(Trade::getId, Function.identity()));
        return views(offerRepository.findByFreelancerIdOrderByIdDesc(user.getId()), trades, user.getId());
    }

    public OfferView create(OfferRequest request, User user) {
        if (!membershipRepository.existsByUserId(user.getId())) {
            throw new ApiException(ErrorCode.NOT_A_MEMBER);
        }
        String title = request.title().strip().replaceAll("\\s+", " ");
        if (!FIRST_PERSON.matcher(title).matches()) {
            throw new ApiException(ErrorCode.OFFER_TITLE_INVALID);
        }
        Trade trade = tradeRepository.findById(request.tradeId())
                .orElseThrow(() -> new ApiException(ErrorCode.TRADE_NOT_FOUND));
        if (offerRepository.countByFreelancerId(user.getId()) >= Offer.MAX_PER_MEMBER) {
            throw new ApiException(ErrorCode.OFFER_LIMIT_REACHED);
        }
        Offer offer = new Offer();
        offer.setFreelancerId(user.getId());
        offer.setTitle(title);
        offer.setTradeId(trade.getId());
        offer.setPriceFrom(request.priceFrom());
        return views(List.of(offerRepository.save(offer)), Map.of(trade.getId(), trade), user.getId()).get(0);
    }

    public void delete(Long id, User user) {
        Offer offer = offerRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.OFFER_NOT_FOUND));
        if (!offer.getFreelancerId().equals(user.getId()) && !SelectionUsers.isAdmin(user)) {
            throw new ApiException(ErrorCode.OFFER_NOT_YOURS);
        }
        savedOfferRepository.deleteByOfferId(offer.getId());
        offerRepository.delete(offer);
    }

    /** Keeps an offer (the heart): twice is the same as once. */
    public boolean save(Long id, User user) {
        offerRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.OFFER_NOT_FOUND));
        if (!savedOfferRepository.existsByOfferIdAndUserId(id, user.getId())) {
            try {
                savedOfferRepository.save(new SavedOffer(id, user.getId()));
            } catch (DataIntegrityViolationException e) {
                // Kept at the same moment from another tab: already done
            }
        }
        return true;
    }

    public boolean unsave(Long id, User user) {
        offerRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.OFFER_NOT_FOUND));
        savedOfferRepository.deleteByOfferIdAndUserId(id, user.getId());
        return false;
    }

    /** The offers someone kept, the last kept first. */
    public List<OfferView> saved(User user) {
        List<Long> ids = savedOfferRepository.findByUserIdOrderByIdDesc(user.getId()).stream()
                .map(SavedOffer::getOfferId).toList();
        Map<Long, Offer> offers = offerRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Offer::getId, Function.identity()));
        Map<Long, Trade> trades = tradeRepository.findAll().stream()
                .collect(Collectors.toMap(Trade::getId, Function.identity()));
        return views(ids.stream().map(offers::get).filter(java.util.Objects::nonNull).toList(), trades, user.getId());
    }

    private static boolean matches(Offer offer, Trade trade, String words) {
        String text = (offer.getTitle() + " " + (trade == null ? "" : trade.getNameFr() + " " + trade.getNameAr()))
                .toLowerCase(Locale.ROOT);
        for (String word : words.split("\\s+")) {
            if (!text.contains(word)) {
                return false;
            }
        }
        return true;
    }

    /** Order of the cards: rating weighted by the number of reviews; unrated offers keep their date order. */
    private static double score(OfferView v) {
        if (v.ratingAverage() == null || v.ratingCount() == 0) {
            return 0;
        }
        return v.ratingAverage() * Math.min(v.ratingCount(), 10) / 10.0;
    }

    /** FOUNDER, CONFIRMED (5 reviews or more, 4.5 on average) or MEMBER. */
    static String level(Author author, Double average, int count) {
        if (author != null && author.founder()) {
            return "FOUNDER";
        }
        return average != null && count >= 5 && average >= 4.5 ? "CONFIRMED" : "MEMBER";
    }

    private List<OfferView> views(List<Offer> offers, Map<Long, Trade> trades, Long readerId) {
        if (offers.isEmpty()) {
            return List.of();
        }
        List<Long> freelancerIds = offers.stream().map(Offer::getFreelancerId).distinct().toList();
        Map<Long, Author> authors = people.authors(freelancerIds);
        Map<Long, Freelancer> freelancers = freelancerRepository.findAllById(freelancerIds).stream()
                .collect(Collectors.toMap(Freelancer::getId, Function.identity()));
        Set<Long> kept = readerId == null ? Set.of() : savedOfferRepository
                .findByUserIdAndOfferIdIn(readerId, offers.stream().map(Offer::getId).toList()).stream()
                .map(SavedOffer::getOfferId).collect(Collectors.toSet());
        Map<Long, String> images = new HashMap<>();
        for (Long id : freelancerIds) {
            realisationRepository.findByFreelancerIdOrderByCreatedAtAsc(id).stream()
                    .map(Realisation::getImageUrl)
                    .filter(java.util.Objects::nonNull)
                    .findFirst()
                    .ifPresent(url -> images.put(id, url));
        }
        return offers.stream().map(o -> {
            Trade t = trades.get(o.getTradeId());
            Freelancer f = freelancers.get(o.getFreelancerId());
            Double average = f == null ? null : f.getRatingAverage();
            int count = f == null || f.getRatingCount() == null ? 0 : f.getRatingCount();
            Author author = authors.get(o.getFreelancerId());
            return new OfferView(o.getId(), o.getTitle(), o.getPriceFrom(),
                    t == null ? null : new DossierView.TradeRef(t.getId(), t.getCode(), t.getNameFr(), t.getNameAr()),
                    author, level(author, average, count), average, count,
                    images.get(o.getFreelancerId()), o.getCreatedAt(), o.getFreelancerId().equals(readerId),
                    kept.contains(o.getId()));
        }).toList();
    }
}
