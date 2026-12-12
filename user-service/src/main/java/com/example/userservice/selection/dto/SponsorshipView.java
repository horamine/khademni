package com.example.userservice.selection.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Whether the logged-in freelancer is sponsored, and by whom. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record SponsorshipView(boolean sponsored, String sponsorName) {
}
