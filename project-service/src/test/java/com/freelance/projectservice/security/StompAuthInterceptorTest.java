package com.freelance.projectservice.security;

import com.freelance.projectservice.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

class StompAuthInterceptorTest {

    private StompAuthInterceptor interceptor;
    private final MessageChannel channel = mock(MessageChannel.class);

    @BeforeEach
    void setUp() {
        JwtService jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "SECRET_KEY", TestTokens.SECRET);
        interceptor = new StompAuthInterceptor(jwtService);
    }

    private static Message<byte[]> frame(StompCommand command, String authorization, String destination,
                                         StompAuthInterceptor.StompUser user) {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(command);
        if (authorization != null) accessor.addNativeHeader("Authorization", authorization);
        if (destination != null) accessor.setDestination(destination);
        if (user != null) accessor.setUser(user);
        accessor.setLeaveMutable(true);
        return MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders());
    }

    @Test
    void connectWithAValidTokenSetsTheUserId() {
        Message<?> out = interceptor.preSend(
                frame(StompCommand.CONNECT, TestTokens.bearer(7, "FREELANCER"), null, null), channel);
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(out);
        assertThat(accessor.getUser()).isNotNull();
        assertThat(accessor.getUser().getName()).isEqualTo("7");
    }

    @Test
    void connectWithoutOrWithABadTokenIsRefused() {
        assertThatThrownBy(() -> interceptor.preSend(frame(StompCommand.CONNECT, null, null, null), channel))
                .isInstanceOf(MessagingException.class);
        assertThatThrownBy(() -> interceptor.preSend(
                frame(StompCommand.CONNECT, "Bearer pas.un.jeton", null, null), channel))
                .isInstanceOf(MessagingException.class);
    }

    @Test
    void onlyTheUsersOwnQueueCanBeSubscribed() {
        var user = new StompAuthInterceptor.StompUser("7", "FREELANCER");
        interceptor.preSend(frame(StompCommand.SUBSCRIBE, null, "/user/queue/events", user), channel);

        assertThatThrownBy(() -> interceptor.preSend(
                frame(StompCommand.SUBSCRIBE, null, "/queue/events", user), channel))
                .isInstanceOf(MessagingException.class);
        assertThatThrownBy(() -> interceptor.preSend(
                frame(StompCommand.SUBSCRIBE, null, "/user/6/queue/events", user), channel))
                .isInstanceOf(MessagingException.class);
        assertThatThrownBy(() -> interceptor.preSend(
                frame(StompCommand.SUBSCRIBE, null, "/user/queue/events", null), channel))
                .isInstanceOf(MessagingException.class);
    }

    @Test
    void nothingCanBeSentOverStomp() {
        var user = new StompAuthInterceptor.StompUser("7", "FREELANCER");
        assertThatThrownBy(() -> interceptor.preSend(
                frame(StompCommand.SEND, null, "/app/anything", user), channel))
                .isInstanceOf(MessagingException.class);
    }
}
