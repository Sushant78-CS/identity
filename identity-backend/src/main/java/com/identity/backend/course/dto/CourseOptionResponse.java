package com.identity.backend.course.dto;

public record CourseOptionResponse(
        Long id,
        String code,
        String name,
        Integer durationYears
) {
}