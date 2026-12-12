package com.freelance.projectservice.controller;

import com.freelance.projectservice.entity.Notification;
import com.freelance.projectservice.entity.NotificationType;
import com.freelance.projectservice.repository.NotificationRepository;
import com.freelance.projectservice.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.concurrent.atomic.AtomicLong;

import static com.freelance.projectservice.security.TestTokens.bearer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Each user sees and marks only their own notifications; « tout marquer comme lu ». */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class NotificationAccessTest {

    private static final AtomicLong IDS = new AtomicLong(3000);

    @Autowired
    MockMvc mockMvc;
    @Autowired
    NotificationService notificationService;
    @Autowired
    NotificationRepository notificationRepository;

    long owner;
    long other;

    @BeforeEach
    void setUp() {
        owner = IDS.incrementAndGet();
        other = IDS.incrementAndGet();
        notificationService.notify(owner, NotificationType.NEW_APPLICATION, "/client/projects/4", "Site vitrine", "Karim");
        notificationService.notify(owner, NotificationType.CONTRACT_ACCEPTED, "/client/contracts", "Site vitrine", "Karim");
        notificationService.notify(other, NotificationType.NEW_RATING, "/freelancers/" + other, "Logo", "Dar Sfax");
    }

    private Notification firstOf(long userId) {
        return notificationRepository.findAll().stream().filter(n -> n.getUserId() == userId).findFirst().orElseThrow();
    }

    @Test
    void theListOnlyHoldsMyNotificationsNewestFirst() throws Exception {
        mockMvc.perform(get("/api/notifications").header(HttpHeaders.AUTHORIZATION, bearer(owner, "CLIENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].type").value("CONTRACT_ACCEPTED"))
                .andExpect(jsonPath("$.items[1].link").value("/client/projects/4"))
                .andExpect(jsonPath("$.unreadCount").value(2));
        mockMvc.perform(get("/api/notifications/unread-count").header(HttpHeaders.AUTHORIZATION, bearer(other, "FREELANCER")))
                .andExpect(jsonPath("$.count").value(1));
    }

    @Test
    void nobodyCanMarkSomeoneElsesNotification() throws Exception {
        Notification notOwned = firstOf(other);
        mockMvc.perform(put("/api/notifications/" + notOwned.getId() + "/read")
                        .header(HttpHeaders.AUTHORIZATION, bearer(owner, "CLIENT")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOTIFICATION_NOT_FOUND"));
        assertThat(notificationRepository.findById(notOwned.getId()).orElseThrow().getReadAt()).isNull();
    }

    @Test
    void markOneThenAllAsRead() throws Exception {
        Notification mine = firstOf(owner);
        mockMvc.perform(put("/api/notifications/" + mine.getId() + "/read")
                        .header(HttpHeaders.AUTHORIZATION, bearer(owner, "CLIENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.readAt").exists());
        mockMvc.perform(get("/api/notifications/unread-count").header(HttpHeaders.AUTHORIZATION, bearer(owner, "CLIENT")))
                .andExpect(jsonPath("$.count").value(1));

        mockMvc.perform(put("/api/notifications/read-all").header(HttpHeaders.AUTHORIZATION, bearer(owner, "CLIENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updated").value(1));
        mockMvc.perform(get("/api/notifications/unread-count").header(HttpHeaders.AUTHORIZATION, bearer(owner, "CLIENT")))
                .andExpect(jsonPath("$.count").value(0));
        // The other user's notification is untouched
        mockMvc.perform(get("/api/notifications/unread-count").header(HttpHeaders.AUTHORIZATION, bearer(other, "FREELANCER")))
                .andExpect(jsonPath("$.count").value(1));
    }

    @Test
    void messagesOfOneConversationShareOneUnreadNotification() throws Exception {
        notificationService.notifyMessage(owner, 55L, "Site vitrine", "Karim");
        notificationService.notifyMessage(owner, 55L, "Site vitrine", "Karim");
        notificationService.notifyMessage(owner, 56L, "Logo", "Yasmine");
        long forConversation55 = notificationRepository.findAll().stream()
                .filter(n -> n.getUserId() == owner && "/messages/55".equals(n.getLink())).count();
        assertThat(forConversation55).isEqualTo(1);
        mockMvc.perform(get("/api/notifications").header(HttpHeaders.AUTHORIZATION, bearer(owner, "CLIENT")))
                .andExpect(jsonPath("$.items[0].link").value("/messages/56"))
                .andExpect(jsonPath("$.unreadCount").value(4));
    }
}
