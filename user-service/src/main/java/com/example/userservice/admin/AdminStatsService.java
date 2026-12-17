package com.example.userservice.admin;

import com.example.userservice.config.TunisTime;
import com.example.userservice.entity.Client;
import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Dossier;
import com.example.userservice.selection.entity.DossierStatus;
import com.example.userservice.selection.entity.Review;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.DossierRepository;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.ReviewRepository;
import com.example.userservice.selection.repository.TradeRepository;
import com.example.userservice.social.entity.Post;
import com.example.userservice.social.entity.PostReport;
import com.example.userservice.social.repository.PostReportRepository;
import com.example.userservice.social.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Figures of the live admin dashboard: user-service's own, plus project-service's through its internal API. */
@Service
@RequiredArgsConstructor
public class AdminStatsService {

    /** A dossier or an examination waiting longer than this goes to « À traiter ». */
    public static final int LATE_HOURS = 48;
    public static final int EVENTS = 20;
    /** Lines of each list of « À traiter ». */
    public static final int ALERTS = 10;
    private static final int EXCERPT = 120;

    private static final Set<DossierStatus> WAITING = Set.of(DossierStatus.DEPOSE, DossierStatus.EN_EXAMEN);

    private final UserRepository userRepository;
    private final DossierRepository dossierRepository;
    private final ReviewRepository reviewRepository;
    private final MembershipRepository membershipRepository;
    private final TradeRepository tradeRepository;
    private final PostRepository postRepository;
    private final PostReportRepository reportRepository;
    private final ProjectStatsClient projectStats;

    @Transactional(readOnly = true)
    public AdminStats stats(Period period) {
        LocalDate today = TunisTime.today();
        LocalDate firstDay = period.firstDay(today);
        LocalDateTime since = utc(firstDay);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime late = now.minusHours(LATE_HOURS);

        Optional<ProjectFigures> projects = projectStats.figures(since);

        List<User> signedUp = userRepository.findByCreatedAtGreaterThanEqual(since).stream()
                .filter(u -> u.getRole() == Role.FREELANCER || u.getRole() == Role.CLIENT)
                .toList();
        LocalDateTime startOfToday = utc(today);
        long freelancersToday = signedUp.stream()
                .filter(u -> u.getRole() == Role.FREELANCER && !u.getCreatedAt().isBefore(startOfToday)).count();
        long companiesToday = signedUp.stream()
                .filter(u -> u.getRole() == Role.CLIENT && !u.getCreatedAt().isBefore(startOfToday)).count();

        List<Dossier> waiting = dossierRepository.findByStatusIn(WAITING);
        List<Dossier> lateDossiers = waiting.stream()
                .filter(d -> d.getSubmittedAt() != null && d.getSubmittedAt().isBefore(late))
                .sorted(Comparator.comparing(Dossier::getSubmittedAt))
                .toList();

        AdminStats.Tiles tiles = new AdminStats.Tiles(
                projects.map(ProjectFigures::connectedNow).orElse(null),
                freelancersToday, companiesToday,
                membershipRepository.count(),
                waiting.size(), lateDossiers.size(),
                projects.map(ProjectFigures::openProjects).orElse(null),
                projects.map(ProjectFigures::contractsInProgress).orElse(null),
                projects.map(ProjectFigures::protectedAmount).orElse(null));

        return new AdminStats(
                period.code(), now, projects.isPresent(), tiles,
                signupSeries(signedUp, firstDay, today),
                funnel(signedUp),
                projects.map(p -> projectsByTrade(p.projectsByTrade())).orElse(List.of()),
                events(projects.map(ProjectFigures::events).orElse(List.of())),
                alerts(lateDossiers, late));
    }

    /** Midnight of a day in Tunis, as a stored (UTC) time. */
    private static LocalDateTime utc(LocalDate day) {
        return day.atStartOfDay(TunisTime.TUNIS).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime();
    }

    private static LocalDate tunisDay(LocalDateTime utc) {
        return utc.atOffset(ZoneOffset.UTC).atZoneSameInstant(TunisTime.TUNIS).toLocalDate();
    }

    private static List<AdminStats.SignupDay> signupSeries(List<User> signedUp, LocalDate firstDay, LocalDate today) {
        Map<LocalDate, long[]> days = new LinkedHashMap<>();
        for (LocalDate d = firstDay; !d.isAfter(today); d = d.plusDays(1)) {
            days.put(d, new long[2]);
        }
        for (User u : signedUp) {
            long[] day = days.get(tunisDay(u.getCreatedAt()));
            if (day != null) day[u.getRole() == Role.FREELANCER ? 0 : 1]++;
        }
        return days.entrySet().stream()
                .map(e -> new AdminStats.SignupDay(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();
    }

    /** The freelances who signed up during the period: how many started, deposited, got admitted. */
    private AdminStats.Funnel funnel(List<User> signedUp) {
        List<Long> freelancers = signedUp.stream().filter(u -> u.getRole() == Role.FREELANCER).map(User::getId).toList();
        if (freelancers.isEmpty()) return new AdminStats.Funnel(0, 0, 0, 0);
        List<Dossier> dossiers = dossierRepository.findByFreelancerIdIn(freelancers);
        Set<Long> started = new HashSet<>();
        Set<Long> deposited = new HashSet<>();
        Set<Long> admitted = new HashSet<>();
        for (Dossier d : dossiers) {
            started.add(d.getFreelancerId());
            if (d.getSubmittedAt() != null) deposited.add(d.getFreelancerId());
            if (d.getStatus() == DossierStatus.ADMIS) admitted.add(d.getFreelancerId());
        }
        return new AdminStats.Funnel(freelancers.size(), started.size(), deposited.size(), admitted.size());
    }

    private List<AdminStats.TradeProjects> projectsByTrade(List<ProjectFigures.TradeCount> counts) {
        Map<String, Trade> trades = tradeRepository.findAll().stream()
                .collect(Collectors.toMap(Trade::getCode, Function.identity(), (a, b) -> a));
        return counts.stream()
                .map(c -> {
                    Trade t = c.tradeCode() == null ? null : trades.get(c.tradeCode());
                    return new AdminStats.TradeProjects(c.tradeCode(), t == null ? null : t.getNameFr(),
                            t == null ? null : t.getNameAr(), c.count());
                })
                .sorted(Comparator.comparingLong(AdminStats.TradeProjects::count).reversed())
                .toList();
    }

    private List<AdminStats.Event> events(List<ProjectFigures.Event> projectEvents) {
        PageRequest latest = PageRequest.of(0, EVENTS);
        List<User> users = userRepository.findByRoleInOrderByCreatedAtDesc(List.of(Role.FREELANCER, Role.CLIENT), latest);
        List<Dossier> deposited = dossierRepository.findBySubmittedAtNotNullOrderBySubmittedAtDesc(latest);
        List<Dossier> admitted = dossierRepository.findByStatusAndDecidedAtNotNullOrderByDecidedAtDesc(DossierStatus.ADMIS, latest);
        List<PostReport> reports = reportRepository.findAllByOrderByCreatedAtDesc(latest);

        Set<Long> people = new HashSet<>();
        deposited.forEach(d -> people.add(d.getFreelancerId()));
        admitted.forEach(d -> people.add(d.getFreelancerId()));
        reports.forEach(r -> people.add(r.getReporterId()));
        projectEvents.forEach(e -> people.add(e.actorId()));
        Map<Long, String> names = names(people);
        Map<Long, Trade> trades = tradeRepository.findAll().stream().collect(Collectors.toMap(Trade::getId, Function.identity()));

        List<AdminStats.Event> events = new ArrayList<>();
        users.forEach(u -> events.add(new AdminStats.Event(
                u.getRole() == Role.FREELANCER ? "SIGNUP_FREELANCER" : "SIGNUP_COMPANY",
                u.getCreatedAt(), displayName(u), null, null, null)));
        deposited.forEach(d -> events.add(new AdminStats.Event("DOSSIER_DEPOSITED", d.getSubmittedAt(),
                names.get(d.getFreelancerId()), tradeName(trades.get(d.getTradeId()), false), tradeName(trades.get(d.getTradeId()), true), "/admin/selection/dossiers/" + d.getId())));
        admitted.forEach(d -> events.add(new AdminStats.Event("MEMBER_ADMITTED", d.getDecidedAt(),
                names.get(d.getFreelancerId()), tradeName(trades.get(d.getTradeId()), false), tradeName(trades.get(d.getTradeId()), true), "/admin/selection/dossiers/" + d.getId())));
        reports.forEach(r -> events.add(new AdminStats.Event("POST_REPORTED", r.getCreatedAt(),
                names.get(r.getReporterId()), null, null, null)));
        projectEvents.stream().filter(e -> e.at() != null).forEach(e -> events.add(new AdminStats.Event(e.type(),
                e.at().withOffsetSameInstant(ZoneOffset.UTC).toLocalDateTime(), names.get(e.actorId()), e.title(), null,
                e.projectId() == null ? null : "/admin/projects")));
        return events.stream()
                .filter(e -> e.at() != null)
                .sorted(Comparator.comparing(AdminStats.Event::at).reversed())
                .limit(EVENTS)
                .toList();
    }

    private AdminStats.Alerts alerts(List<Dossier> lateDossiers, LocalDateTime late) {
        List<Review> lateReviews = reviewRepository.findBySubmittedAtIsNullAndAssignedAtBefore(late).stream()
                .sorted(Comparator.comparing(Review::getAssignedAt))
                .toList();
        Map<Long, Dossier> reviewDossiers = dossierRepository
                .findAllById(lateReviews.stream().map(Review::getDossierId).distinct().toList()).stream()
                .filter(d -> d.getStatus() == DossierStatus.EN_EXAMEN)
                .collect(Collectors.toMap(Dossier::getId, Function.identity()));
        lateReviews = lateReviews.stream().filter(r -> reviewDossiers.containsKey(r.getDossierId())).toList();

        Map<Long, List<PostReport>> reportsByPost = reportRepository.findAll().stream()
                .collect(Collectors.groupingBy(PostReport::getPostId));
        Map<Long, Post> posts = postRepository.findAllById(reportsByPost.keySet()).stream()
                .collect(Collectors.toMap(Post::getId, Function.identity()));

        Map<Long, String> names = names(Stream.of(
                        lateDossiers.stream().map(Dossier::getFreelancerId),
                        lateReviews.stream().map(Review::getExaminerId),
                        reviewDossiers.values().stream().map(Dossier::getFreelancerId),
                        posts.values().stream().map(Post::getAuthorId))
                .flatMap(Function.identity()).collect(Collectors.toSet()));

        List<AdminStats.ReportedPost> reported = reportsByPost.entrySet().stream()
                .filter(e -> posts.containsKey(e.getKey()))
                .map(e -> {
                    Post post = posts.get(e.getKey());
                    LocalDateTime last = e.getValue().stream().map(PostReport::getCreatedAt)
                            .max(Comparator.naturalOrder()).orElse(null);
                    return new AdminStats.ReportedPost(post.getId(), names.get(post.getAuthorId()),
                            excerpt(post.getContent()), e.getValue().size(), last);
                })
                .sorted(Comparator.comparingLong(AdminStats.ReportedPost::reports).reversed()
                        .thenComparing(AdminStats.ReportedPost::lastReportAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(ALERTS)
                .toList();

        return new AdminStats.Alerts(
                lateDossiers.stream().limit(ALERTS).map(d -> new AdminStats.LateDossier(d.getId(),
                        names.get(d.getFreelancerId()), d.getStatus().name(), d.getSubmittedAt())).toList(),
                lateReviews.stream().limit(ALERTS).map(r -> new AdminStats.LateExamination(r.getDossierId(),
                        names.get(r.getExaminerId()), names.get(reviewDossiers.get(r.getDossierId()).getFreelancerId()),
                        r.getAssignedAt())).toList(),
                reported);
    }

    private Map<Long, String> names(Collection<Long> ids) {
        List<Long> known = ids.stream().filter(Objects::nonNull).distinct().toList();
        if (known.isEmpty()) return Map.of();
        return userRepository.findAllById(known).stream()
                .collect(Collectors.toMap(User::getId, AdminStatsService::displayName));
    }

    /** A company is named by its company, everybody else by their name. */
    private static String displayName(User u) {
        if (u instanceof Client c && c.getCompany() != null && !c.getCompany().isBlank()) return c.getCompany();
        return u.getName();
    }

    private static String tradeName(Trade t, boolean arabic) {
        return t == null ? null : arabic ? t.getNameAr() : t.getNameFr();
    }

    private static String excerpt(String content) {
        String flat = content.replaceAll("\\s+", " ").trim();
        return flat.length() <= EXCERPT ? flat : flat.substring(0, EXCERPT - 1).trim() + "…";
    }
}
