package com.freelance.apigateway;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebExceptionHandler;
import reactor.core.publisher.Mono;

import java.net.ConnectException;
import java.net.UnknownHostException;
import java.nio.channels.ClosedChannelException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.concurrent.TimeoutException;

/**
 * Errors raised by the gateway itself, in the same JSON format as the services:
 * { "status": 503, "code": "SERVICE_UNAVAILABLE", "message": "...", "timestamp": "..." }.
 * "code" is stable: the frontend shows its translation (ERRORS.<CODE>).
 *
 * - a service that does not answer (stopped, starting, crashed): 503 instead of 500
 * - a URL that matches no route: 404 with a JSON body instead of an empty one
 *
 * Runs before Spring Boot's default handler (order -1).
 */
@Component
@Order(-2)
public class GatewayErrorHandler implements WebExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GatewayErrorHandler.class);

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, Throwable ex) {
        ServerHttpResponse response = exchange.getResponse();
        if (response.isCommitted()) {
            return Mono.error(ex);
        }

        HttpStatusCode status;
        String code;
        String message;
        if (isServiceUnavailable(ex)) {
            status = HttpStatus.SERVICE_UNAVAILABLE;
            code = "SERVICE_UNAVAILABLE";
            message = "Service momentanément indisponible. Veuillez réessayer dans quelques instants.";
            log.warn("Service unavailable for {} {}: {}",
                    exchange.getRequest().getMethod(), exchange.getRequest().getPath(), ex.toString());
        } else if (ex instanceof ResponseStatusException rse) {
            status = rse.getStatusCode();
            code = codeFor(status.value());
            message = status.value() == 404 ? "Ressource introuvable." : messageFor(rse);
        } else {
            status = HttpStatus.INTERNAL_SERVER_ERROR;
            code = "SERVER_ERROR";
            message = "Erreur serveur. Veuillez réessayer.";
            log.error("Unexpected gateway error", ex);
        }

        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        String body = "{\"status\":" + status.value()
                + ",\"code\":\"" + code + "\""
                + ",\"message\":\"" + escape(message)
                + "\",\"timestamp\":\"" + LocalDateTime.now() + "\"}";
        DataBuffer buffer = response.bufferFactory().wrap(body.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }

    /** True when the target service could not be reached or dropped the connection. */
    private static boolean isServiceUnavailable(Throwable ex) {
        for (Throwable t = ex; t != null; t = t.getCause()) {
            if (t instanceof ConnectException
                    || t instanceof UnknownHostException
                    || t instanceof ClosedChannelException
                    || t instanceof TimeoutException
                    || t.getClass().getName().equals("reactor.netty.http.client.PrematureCloseException")) {
                return true;
            }
            if (t.getCause() == t) {
                break;
            }
        }
        return false;
    }

    /** Same generic codes as the services' ErrorCode.forStatus. */
    static String codeFor(int status) {
        return switch (status) {
            case 400 -> "BAD_REQUEST";
            case 401 -> "UNAUTHORIZED";
            case 403 -> "ACCESS_DENIED";
            case 404 -> "NOT_FOUND";
            case 405 -> "METHOD_NOT_ALLOWED";
            case 409 -> "CONFLICT";
            case 415 -> "UNSUPPORTED_MEDIA_TYPE";
            case 503 -> "SERVICE_UNAVAILABLE";
            default -> status >= 500 ? "SERVER_ERROR" : "BAD_REQUEST";
        };
    }

    private static String messageFor(ResponseStatusException ex) {
        return ex.getReason() != null ? ex.getReason() : "Requête invalide.";
    }

    private static String escape(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
