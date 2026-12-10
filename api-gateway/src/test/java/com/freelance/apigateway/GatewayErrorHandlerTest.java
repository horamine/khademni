package com.freelance.apigateway;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.ConnectException;
import java.net.UnknownHostException;
import java.util.concurrent.TimeoutException;

import static org.assertj.core.api.Assertions.assertThat;

class GatewayErrorHandlerTest {

    private final GatewayErrorHandler handler = new GatewayErrorHandler();

    private MockServerWebExchange handle(Throwable error) {
        MockServerWebExchange exchange = MockServerWebExchange.from(MockServerHttpRequest.get("/api/projects/my"));
        handler.handle(exchange, error).block();
        return exchange;
    }

    private static String body(MockServerWebExchange exchange) {
        return exchange.getResponse().getBodyAsString().block();
    }

    @Test
    void unreachableServiceGives503() {
        MockServerWebExchange exchange = handle(new ConnectException("Connection refused: project-service/172.18.0.4:8082"));

        assertThat(exchange.getResponse().getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(exchange.getResponse().getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_JSON);
        assertThat(body(exchange))
                .contains("\"status\":503")
                .contains("\"code\":\"SERVICE_UNAVAILABLE\"")
                .contains("Service momentanément indisponible");
    }

    @Test
    void causeChainIsSearchedForTheConnectionError() {
        Throwable wrapped = new IllegalStateException("routing failed", new IOException("io", new UnknownHostException("user-service")));
        assertThat(handle(wrapped).getResponse().getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);

        assertThat(handle(new TimeoutException()).getResponse().getStatusCode())
                .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
    }

    @Test
    void unknownRouteGives404WithAJsonBody() {
        MockServerWebExchange exchange = handle(new ResponseStatusException(HttpStatus.NOT_FOUND));

        assertThat(exchange.getResponse().getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(body(exchange))
                .contains("\"status\":404")
                .contains("\"code\":\"NOT_FOUND\"")
                .contains("\"message\":\"Ressource introuvable.\"")
                .contains("\"timestamp\":");
    }

    @Test
    void otherStatusKeepsItsReasonEscaped() {
        MockServerWebExchange exchange = handle(new ResponseStatusException(HttpStatus.METHOD_NOT_ALLOWED, "Méthode \"PATCH\" refusée"));

        assertThat(exchange.getResponse().getStatusCode()).isEqualTo(HttpStatus.METHOD_NOT_ALLOWED);
        assertThat(body(exchange))
                .contains("\"code\":\"METHOD_NOT_ALLOWED\"")
                .contains("\"message\":\"Méthode \\\"PATCH\\\" refusée\"");
    }

    @Test
    void unexpectedErrorGives500() {
        MockServerWebExchange exchange = handle(new IllegalStateException("boom"));

        assertThat(exchange.getResponse().getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(body(exchange)).contains("\"status\":500").contains("\"code\":\"SERVER_ERROR\"").doesNotContain("boom");
    }
}
