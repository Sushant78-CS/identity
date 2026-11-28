package com.identity.backend.collegeadmin;

import com.identity.backend.auth.security.AuthenticatedUser;
import com.identity.backend.college.CollegeAdminAcademicService;
import com.identity.backend.course.dto.CourseOptionResponse;
import com.identity.backend.department.dto.DepartmentOptionResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/college-admin")
@RequiredArgsConstructor
public class CollegeAdminAcademicController {

    private final CollegeAdminAcademicService academicService;

    @GetMapping("/departments")
    public ResponseEntity<List<DepartmentOptionResponse>> getDepartments(
            @AuthenticationPrincipal Jwt jwt
    ) {

        AuthenticatedUser authenticatedUser =
                AuthenticatedUser.from(jwt);

        return ResponseEntity.ok(
                academicService.getDepartments(authenticatedUser)
        );
    }

    @GetMapping("/departments/{departmentId}/courses")
    public ResponseEntity<List<CourseOptionResponse>> getCourses(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long departmentId
    ) {

        AuthenticatedUser authenticatedUser =
                AuthenticatedUser.from(jwt);

        return ResponseEntity.ok(
                academicService.getCourses(
                        authenticatedUser,
                        departmentId
                )
        );
    }
}