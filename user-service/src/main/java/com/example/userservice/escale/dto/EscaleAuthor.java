package com.example.userservice.escale.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Who tells the escale: photo, métier (selection trade, else the job title), city and promotion. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record EscaleAuthor(Long id, String name, String photoUrl, String tradeFr, String tradeAr,
                           String jobTitle, String city, String promotion, boolean founder) {
}
