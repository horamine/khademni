package com.example.userservice.social;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.social.repository.FollowRepository;
import com.example.userservice.social.repository.OfferRepository;
import com.example.userservice.social.repository.PostCommentRepository;
import com.example.userservice.social.repository.PostLikeRepository;
import com.example.userservice.social.repository.PostReportRepository;
import com.example.userservice.social.repository.PostRepository;
import com.example.userservice.social.repository.SavedOfferRepository;
import com.example.userservice.social.une.BannerRepository;
import com.example.userservice.support.TestUsers;
import org.springframework.context.ApplicationContext;

import java.time.LocalDate;
import java.util.UUID;

/** Test data of the feed, follows and offers; reset() empties them. */
final class SocialData {

    private final ApplicationContext context;

    SocialData(ApplicationContext context) {
        this.context = context;
    }

    void reset() {
        context.getBean(PostCommentRepository.class).deleteAll();
        context.getBean(PostLikeRepository.class).deleteAll();
        context.getBean(PostReportRepository.class).deleteAll();
        context.getBean(PostRepository.class).deleteAll();
        context.getBean(FollowRepository.class).deleteAll();
        context.getBean(BannerRepository.class).deleteAll();
        context.getBean(SavedOfferRepository.class).deleteAll();
        context.getBean(OfferRepository.class).deleteAll();
    }

    /** A freelancer admitted to Khademni (a founder when tradeId is null). */
    Freelancer member(String name, Long tradeId) {
        Freelancer f = TestUsers.freelancer(context.getBean(UserRepository.class), name);
        Membership m = new Membership();
        m.setUserId(f.getId());
        m.setMemberNumber("KH-S-" + UUID.randomUUID().toString().substring(0, 8));
        m.setTradeId(tradeId);
        m.setFounder(tradeId == null);
        m.setAdmittedOn(LocalDate.of(2026, 6, 1));
        context.getBean(MembershipRepository.class).save(m);
        return f;
    }
}
