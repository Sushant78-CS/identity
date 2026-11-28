package com.identity.backend.student.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateStudentRequest(

        @NotBlank
        @Size(max = 50)
        String studentId,

        @NotBlank
        @Size(max = 150)
        String fullName,

        @Email
        @Size(max = 150)
        String email,

        @Pattern(regexp = "^$|^\\+?[0-9]{10,15}$")
        String phoneNumber,

        @NotNull
        @Min(1900)
        Integer admissionYear,

        @NotNull
        @Min(1)
        Long departmentId,

        @NotNull
        @Min(1)
        Long courseId,

        @NotNull
        @Min(1)
        Integer academicYear,

        @NotNull
        @Min(1)
        Integer semester,

        LocalDate startDate

) {
}