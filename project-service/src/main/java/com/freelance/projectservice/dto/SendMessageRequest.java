package com.freelance.projectservice.dto;

import lombok.Data;

/** Length and emptiness are checked in MessageService, with their own error codes. */
@Data
public class SendMessageRequest {
    private String content;
}
