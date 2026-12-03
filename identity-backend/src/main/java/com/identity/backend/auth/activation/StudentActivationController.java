package com.identity.backend.auth.activation;
import com.identity.backend.auth.activation.dto.ActivateStudentRequest;
import com.identity.backend.auth.activation.dto.ActivationResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth/student")
@RequiredArgsConstructor
public class StudentActivationController {

    private final StudentActivationService activationService;

    @PostMapping("/activate")
    public ResponseEntity<ActivationResponse> activateStudent(
            @Valid @RequestBody ActivateStudentRequest request
    ) {

        return ResponseEntity.ok(
                activationService.activateStudent(request)
        );
    }
}
