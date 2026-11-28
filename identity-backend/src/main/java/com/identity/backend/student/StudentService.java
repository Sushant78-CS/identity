package com.identity.backend.student;

import com.identity.backend.auth.activation.StudentActivationService;
import com.identity.backend.auth.security.AuthenticatedUser;
import com.identity.backend.college.College;
import com.identity.backend.college.CollegeRepository;
import com.identity.backend.college.CollegeStatus;
import com.identity.backend.course.Course;
import com.identity.backend.course.CourseRepository;
import com.identity.backend.department.Department;
import com.identity.backend.department.DepartmentRepository;
import com.identity.backend.enrollment.EnrollmentStatus;
import com.identity.backend.enrollment.StudentEnrollment;
import com.identity.backend.enrollment.StudentEnrollmentRepository;
import com.identity.backend.student.dto.*;
import com.identity.backend.user.AccountStatus;
import com.identity.backend.user.User;
import com.identity.backend.user.UserRepository;
import com.identity.backend.user.UserRole;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.Year;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class StudentService {

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final StudentEnrollmentRepository studentEnrollmentRepository;
    private final CollegeRepository collegeRepository;
    private final DepartmentRepository departmentRepository;
    private final CourseRepository courseRepository;
    private final StudentActivationService studentActivationService;

    @Transactional(readOnly = true)
    public Page<StudentListResponse> getAllStudents(
            AuthenticatedUser authenticatedUser,
            int page,
            int size,
            String search,
            AccountStatus status
    ) {

        if (authenticatedUser.role() != UserRole.COLLEGE_ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only college administrators can view students"
            );
        }

        Long collegeId = authenticatedUser.collegeId();

        if (collegeId == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "College not assigned to administrator"
            );
        }

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination parameters"
            );
        }

        User admin = userRepository.findById(authenticatedUser.userId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Administrator account not found"
                ));

        if (admin.getRole() != UserRole.COLLEGE_ADMIN
                || admin.getStatus() != AccountStatus.ACTIVE
                || admin.getCollege() == null
                || !admin.getCollege().getId().equals(collegeId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator account is not authorized"
            );
        }

        String normalizedSearch = search == null
                ? ""
                : search.trim();

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.unsorted()
        );

        return studentRepository.searchStudents(
                collegeId,
                normalizedSearch,
                status,
                pageable
        );
    }

    @Transactional(readOnly = true)
    public StudentDetailsResponse getStudentById(
            AuthenticatedUser authenticatedUser,
            Long studentId
    ) {
        if (authenticatedUser.role() != UserRole.COLLEGE_ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only college administrators can view student details"
            );
        }

        Long collegeId = authenticatedUser.collegeId();

        if (collegeId == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "College not assigned to administrator"
            );
        }

        User admin = userRepository.findById(authenticatedUser.userId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Administrator account not found"
                ));

        if (admin.getRole() != UserRole.COLLEGE_ADMIN
                || admin.getStatus() != AccountStatus.ACTIVE
                || admin.getCollege() == null
                || !admin.getCollege().getId().equals(collegeId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator account is not authorized"
            );
        }

        Student student = studentRepository
                .findByIdAndCollegeId(studentId, collegeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student not found"
                ));

        StudentDetailsResponse.CurrentEnrollment currentEnrollment =
                studentEnrollmentRepository
                        .findFirstByStudent_IdAndStatusOrderByCreatedAtDesc(
                                student.getId(),
                                EnrollmentStatus.ACTIVE
                        )
                        .map(enrollment ->
                                new StudentDetailsResponse.CurrentEnrollment(
                                        enrollment.getId(),
                                        enrollment.getDepartment().getId(),
                                        enrollment.getDepartment().getName(),
                                        enrollment.getCourse().getId(),
                                        enrollment.getCourse().getName(),
                                        enrollment.getAcademicYear(),
                                        enrollment.getSemester(),
                                        enrollment.getAdmissionYear(),
                                        enrollment.getStatus().name(),
                                        enrollment.getStartDate() == null
                                                ? null
                                                : enrollment.getStartDate().toString(),
                                        enrollment.getEndDate() == null
                                                ? null
                                                : enrollment.getEndDate().toString()
                                )
                        )
                        .orElse(null);

        return new StudentDetailsResponse(
                student.getId(),
                student.getStudentId(),
                student.getUser().getFullName(),
                student.getUser().getEmail(),
                student.getUser().getPhoneNumber(),
                student.getUser().getStatus().name(),
                student.getAdmissionYear(),
                student.getProfileImageUrl(),
                student.getCreatedAt(),
                student.getUpdatedAt(),
                currentEnrollment
        );
    }

    @Transactional
    public StudentDetailsResponse createStudent(
            AuthenticatedUser authenticatedUser,
            CreateStudentRequest request
    ) {

        // 1. Validate College Admin
        if (authenticatedUser.role() != UserRole.COLLEGE_ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only college administrators can create students"
            );
        }

        Long collegeId = authenticatedUser.collegeId();

        if (collegeId == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "College not assigned to administrator"
            );
        }

        User admin = userRepository.findById(authenticatedUser.userId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Administrator account not found"
                ));

        if (admin.getRole() != UserRole.COLLEGE_ADMIN
                || admin.getStatus() != AccountStatus.ACTIVE
                || admin.getCollege() == null
                || !admin.getCollege().getId().equals(collegeId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator account is not authorized"
            );
        }

        // 2. Validate college
        College college = collegeRepository.findById(collegeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "College not found"
                ));

        if (college.getStatus() != CollegeStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "College must be active to create students"
            );
        }

        // 3. Normalize input
        String studentId = request.studentId()
                .trim()
                .toUpperCase(Locale.ROOT);

        String fullName = request.fullName()
                .trim()
                .replaceAll("\\s+", " ");

        String email = request.email() == null
                || request.email().isBlank()
                ? null
                : request.email().trim().toLowerCase(Locale.ROOT);

        String phoneNumber = request.phoneNumber() == null
                || request.phoneNumber().isBlank()
                ? null
                : request.phoneNumber().trim();

        // 4. Validate duplicate student ID
        if (studentRepository.existsByStudentIdAndCollegeId(
                studentId,
                collegeId
        )) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Student ID already exists in this college"
            );
        }

        // 5. Validate email uniqueness
        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        // 6. Validate phone uniqueness
        if (phoneNumber != null
                && userRepository.existsByPhoneNumber(phoneNumber)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Phone number is already registered"
            );
        }

        // 7. Validate department belongs to this college
        Department department = departmentRepository
                .findByIdAndCollegeId(
                        request.departmentId(),
                        collegeId
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Department not found in your college"
                ));

        if (!Boolean.TRUE.equals(department.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Selected department is inactive"
            );
        }

        // 8. Validate course belongs to selected department
        Course course = courseRepository
                .findByIdAndDepartmentId(
                        request.courseId(),
                        department.getId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Course does not belong to the selected department"
                ));

        if (!Boolean.TRUE.equals(course.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Selected course is inactive"
            );
        }

        // 9. Validate academic details
        Integer duration = course.getDurationYears();

        if (duration == null || duration < 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Selected course has an invalid duration"
            );
        }

        if (request.academicYear() > duration) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Academic year exceeds course duration"
            );
        }

        if (request.semester() > duration * 2) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Semester exceeds course duration"
            );
        }

        if (request.semester() != request.academicYear() * 2 - 1
                && request.semester() != request.academicYear() * 2) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Semester does not match academic year"
            );
        }

        if (request.admissionYear() < 1900
                || request.admissionYear() > Year.now().getValue() + 1) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid admission year"
            );
        }

        // 10. Create student user
        User user = User.builder()
                .fullName(fullName)
                .email(email)
                .phoneNumber(phoneNumber)
                .passwordHash(null)
                .role(UserRole.STUDENT)
                .status(AccountStatus.PENDING_ACTIVATION)
                .college(null)
                .build();

        user = userRepository.save(user);

        // 11. Create student profile
        Student student = Student.builder()
                .studentId(studentId)
                .user(user)
                .college(college)
                .admissionYear(request.admissionYear())
                .build();

        student = studentRepository.save(student);

        // 12. Create initial active enrollment
        StudentEnrollment enrollment = StudentEnrollment.builder()
                .student(student)
                .college(college)
                .department(department)
                .course(course)
                .admissionYear(request.admissionYear())
                .academicYear(request.academicYear())
                .semester(request.semester())
                .startDate(
                        request.startDate() == null
                                ? LocalDate.now()
                                : request.startDate()
                )
                .status(EnrollmentStatus.ACTIVE)
                .build();

        studentEnrollmentRepository.save(enrollment);

        // 13. Generate activation token and queue email
        studentActivationService.createActivationForStudent(student);

        // 14. Return created student details
        return getStudentById(authenticatedUser, student.getId());
    }

    @Transactional
    public ResendStudentActivationResponse resendStudentActivation(
            AuthenticatedUser authenticatedUser,
            Long studentId
    ) {

        // 1. Validate College Admin role
        if (authenticatedUser.role() != UserRole.COLLEGE_ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only college administrators can resend activation emails"
            );
        }

        Long collegeId = authenticatedUser.collegeId();

        if (collegeId == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "College not assigned to administrator"
            );
        }

        // 2. Validate administrator account
        User admin = userRepository.findById(authenticatedUser.userId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Administrator account not found"
                ));

        if (admin.getRole() != UserRole.COLLEGE_ADMIN
                || admin.getStatus() != AccountStatus.ACTIVE
                || admin.getCollege() == null
                || !admin.getCollege().getId().equals(collegeId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator account is not authorized"
            );
        }

        // 3. Find student within administrator's college
        Student student = studentRepository
                .findByIdAndCollegeId(studentId, collegeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student not found"
                ));

        User studentUser = student.getUser();

        // 4. Check activation status
        if (studentUser.getStatus() != AccountStatus.PENDING_ACTIVATION) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Activation email can only be resent to pending students"
            );
        }

        // 5. Ensure student has not already set a password
        if (studentUser.getPasswordHash() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Student already has a password configured"
            );
        }

        // 6. Check email availability
        if (studentUser.getEmail() == null
                || studentUser.getEmail().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Student does not have an email address"
            );
        }

        // 7. Generate a new activation token and queue email
        studentActivationService.createActivationForStudent(student);

        return new ResendStudentActivationResponse(
                "Activation email has been queued successfully"
        );
    }

    @Transactional
    public StudentDetailsResponse updateStudent(
            AuthenticatedUser authenticatedUser,
            Long studentId,
            UpdateStudentRequest request
    ) {

        // 1. Validate College Admin
        if (authenticatedUser.role() != UserRole.COLLEGE_ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only college administrators can update students"
            );
        }

        Long collegeId = authenticatedUser.collegeId();

        if (collegeId == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "College not assigned to administrator"
            );
        }

        User admin = userRepository.findById(authenticatedUser.userId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Administrator account not found"
                ));

        if (admin.getRole() != UserRole.COLLEGE_ADMIN
                || admin.getStatus() != AccountStatus.ACTIVE
                || admin.getCollege() == null
                || !admin.getCollege().getId().equals(collegeId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator account is not authorized"
            );
        }

        // 2. Find student within administrator's college
        Student student = studentRepository
                .findByIdAndCollegeId(studentId, collegeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student not found"
                ));

        User user = student.getUser();

        // 3. Normalize input
        String normalizedStudentId = request.studentId()
                .trim()
                .toUpperCase(Locale.ROOT);

        String normalizedName = request.fullName()
                .trim()
                .replaceAll("\\s+", " ");

        String normalizedEmail = request.email() == null
                || request.email().isBlank()
                ? null
                : request.email().trim().toLowerCase(Locale.ROOT);

        String normalizedPhone = request.phoneNumber() == null
                || request.phoneNumber().isBlank()
                ? null
                : request.phoneNumber().trim();

        // 4. Check student ID uniqueness
        if (studentRepository.existsByStudentIdAndCollegeIdAndIdNot(
                normalizedStudentId,
                collegeId,
                student.getId()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Student ID already exists in this college"
            );
        }

        // 5. Check email uniqueness
        if (normalizedEmail != null
                && userRepository.existsByEmailIgnoreCaseAndIdNot(
                normalizedEmail,
                user.getId()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        // 6. Check phone uniqueness
        if (normalizedPhone != null
                && userRepository.existsByPhoneNumberAndIdNot(
                normalizedPhone,
                user.getId()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Phone number is already registered"
            );
        }

        // 7. Validate department belongs to college
        Department department = departmentRepository
                .findByIdAndCollegeId(
                        request.departmentId(),
                        collegeId
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Department not found in your college"
                ));

        if (!Boolean.TRUE.equals(department.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Selected department is inactive"
            );
        }

        // 8. Validate course belongs to department
        Course course = courseRepository
                .findByIdAndDepartmentId(
                        request.courseId(),
                        department.getId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Course does not belong to the selected department"
                ));

        if (!Boolean.TRUE.equals(course.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Selected course is inactive"
            );
        }

        // 9. Validate academic details
        Integer duration = course.getDurationYears();

        if (duration == null || duration < 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Selected course has an invalid duration"
            );
        }

        if (request.academicYear() > duration) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Academic year exceeds course duration"
            );
        }

        if (request.semester() > duration * 2) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Semester exceeds course duration"
            );
        }

        if (request.semester() != request.academicYear() * 2 - 1
                && request.semester() != request.academicYear() * 2) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Semester does not match academic year"
            );
        }

        if (request.admissionYear() < 1900
                || request.admissionYear() > Year.now().getValue() + 1) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid admission year"
            );
        }

        // 10. Find current active enrollment
        StudentEnrollment enrollment =
                studentEnrollmentRepository
                        .findFirstByStudent_IdAndStatusOrderByCreatedAtDesc(
                                student.getId(),
                                EnrollmentStatus.ACTIVE
                        )
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Student does not have an active enrollment"
                        ));

        // 11. Update personal details
        student.setStudentId(normalizedStudentId);
        student.setAdmissionYear(request.admissionYear());

        user.setFullName(normalizedName);
        user.setEmail(normalizedEmail);
        user.setPhoneNumber(normalizedPhone);

        // 12. Update current academic enrollment
        enrollment.setDepartment(department);
        enrollment.setCourse(course);
        enrollment.setAdmissionYear(request.admissionYear());
        enrollment.setAcademicYear(request.academicYear());
        enrollment.setSemester(request.semester());

        // 13. Return updated details
        return getStudentById(authenticatedUser, student.getId());
    }
}
