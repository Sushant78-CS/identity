package com.identity.backend.college;

import com.identity.backend.auth.security.AuthenticatedUser;
import com.identity.backend.course.CourseRepository;
import com.identity.backend.course.dto.CourseOptionResponse;
import com.identity.backend.department.Department;
import com.identity.backend.department.DepartmentRepository;
import com.identity.backend.department.dto.DepartmentOptionResponse;
import com.identity.backend.user.AccountStatus;
import com.identity.backend.user.User;
import com.identity.backend.user.UserRepository;
import com.identity.backend.user.UserRole;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CollegeAdminAcademicService {

    private final DepartmentRepository departmentRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<DepartmentOptionResponse> getDepartments(
            AuthenticatedUser authenticatedUser
    ) {

        AuthenticatedUser admin = validateAdmin(authenticatedUser);

        return departmentRepository
                .findAllByCollegeIdAndActiveTrue(admin.collegeId())
                .stream()
                .map(department -> new DepartmentOptionResponse(
                        department.getId(),
                        department.getCode(),
                        department.getName()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CourseOptionResponse> getCourses(
            AuthenticatedUser authenticatedUser,
            Long departmentId
    ) {

        AuthenticatedUser admin = validateAdmin(authenticatedUser);

        Department department = departmentRepository
                .findByIdAndCollegeId(
                        departmentId,
                        admin.collegeId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Department not found"
                ));

        if (!Boolean.TRUE.equals(department.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Department not found"
            );
        }

        return courseRepository
                .findAllByDepartmentIdAndActiveTrue(departmentId)
                .stream()
                .map(course -> new CourseOptionResponse(
                        course.getId(),
                        course.getCode(),
                        course.getName(),
                        course.getDurationYears()
                ))
                .toList();
    }

    private AuthenticatedUser validateAdmin(
            AuthenticatedUser authenticatedUser
    ) {

        if (authenticatedUser.role() != UserRole.COLLEGE_ADMIN
                || authenticatedUser.collegeId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only college administrators can access academic data"
            );
        }

        User admin = userRepository.findById(
                authenticatedUser.userId()
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Administrator account not found"
        ));

        if (admin.getRole() != UserRole.COLLEGE_ADMIN
                || admin.getStatus() != AccountStatus.ACTIVE
                || admin.getCollege() == null
                || !admin.getCollege().getId().equals(
                authenticatedUser.collegeId()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator account is not authorized"
            );
        }

        return authenticatedUser;
    }
}