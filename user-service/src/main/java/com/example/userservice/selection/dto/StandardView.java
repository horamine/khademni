package com.example.userservice.selection.dto;

import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.entity.Trade;

import java.util.List;

/** The standard of a métier: the métier and its criteria, in order. */
public record StandardView(Trade trade, List<Criterion> criteria) {
}
