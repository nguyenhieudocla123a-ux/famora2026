package com.famora.calendar.event;

/** Published when someone adds an event; the rest of the family hears about it after commit. */
public record EventCreated(long eventId, long createdBy) {
}
