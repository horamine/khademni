package com.example.userservice.escale.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Portrait of a new member, in « Arrivés au port ». */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record Arrival(Long userId, String name, String photoUrl, String tradeFr, String tradeAr, String city) {
}
