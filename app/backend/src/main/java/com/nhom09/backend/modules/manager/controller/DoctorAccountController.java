package com.nhom09.backend.modules.manager.controller;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.user.model.enums.AccountStatus;
import com.nhom09.backend.modules.manager.shared.PageResponse;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto.CreateDoctorAccountRequest;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto.UpdateDoctorAccountRequest;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto.DoctorAccountResponse;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.service.DoctorAccountService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** UC17 – Quản lý tài khoản bác sĩ (chỉ vai trò QUAN_LY). */
@RestController
@RequestMapping("/api/v1/manager/doctor-accounts")
@PreAuthorize("hasRole('QUAN_LY')")
public class DoctorAccountController {
    private final DoctorAccountService service;

    public DoctorAccountController(DoctorAccountService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<PageResponse<DoctorAccountResponse>> list(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) AccountStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(service.search(keyword, status, page, size));
    }

    @PostMapping
    public ResponseEntity<DoctorAccountResponse> create(@Valid @RequestBody CreateDoctorAccountRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    public record Change(String reason, String stationCode) {}

    @PatchMapping("/{id}")
    public DoctorAccountResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateDoctorAccountRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/station")
    public DoctorAccountResponse move(@PathVariable UUID id, @RequestBody Change change) {
        return service.move(id, change.stationCode(), change.reason());
    }

    @PatchMapping("/{id}/lock")
    public ResponseEntity<DoctorAccountResponse> lock(
            @PathVariable UUID id,
            @RequestBody Change change, @AuthenticationPrincipal AccountPrincipal principal
    ) {
        return ResponseEntity.ok(service.lock(id, principal, change.reason()));
    }

    @PatchMapping("/{id}/unlock")
    public ResponseEntity<DoctorAccountResponse> unlock(
            @PathVariable UUID id,
            @RequestBody Change change, @AuthenticationPrincipal AccountPrincipal principal
    ) {
        return ResponseEntity.ok(service.unlock(id, principal, change.reason()));
    }
}
