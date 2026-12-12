package com.example.userservice.selection.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/** Sends the admission notifications once the action that caused them is committed. */
@Component
@RequiredArgsConstructor
public class AdmissionNotifications {

    private final NotificationSender sender;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void on(AdmissionEvent event) {
        sender.send(event.freelancerId(), event.type(), event.link(), event.promotionName());
    }
}
