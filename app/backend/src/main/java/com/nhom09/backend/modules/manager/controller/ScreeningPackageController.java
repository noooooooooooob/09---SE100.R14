package com.nhom09.backend.modules.manager.controller;

import com.nhom09.backend.modules.manager.uc18_manage_screening_packages.dto.SaveScreeningPackageRequest;
import com.nhom09.backend.modules.manager.uc18_manage_screening_packages.dto.ScreeningPackageResponse;
import com.nhom09.backend.modules.manager.uc18_manage_screening_packages.service.ScreeningPackageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Quản lý gói khám sàng lọc (chỉ vai trò QUAN_LY). */
@RestController
@RequestMapping("/api/v1/manager/screening-packages")
@PreAuthorize("hasRole('QUAN_LY')")
public class ScreeningPackageController {
    private final ScreeningPackageService service;

    public ScreeningPackageController(ScreeningPackageService service) {
        this.service = service;
    }

    @GetMapping
    public List<ScreeningPackageResponse> list(@RequestParam(required = false) String keyword) {
        return service.search(keyword);
    }

    @GetMapping("/catalog")
    public ScreeningPackageService.Catalog catalog() {
        return service.catalog();
    }

    @PostMapping
    public ResponseEntity<ScreeningPackageResponse> create(@Valid @RequestBody SaveScreeningPackageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{code}")
    public ScreeningPackageResponse update(
            @PathVariable String code,
            @Valid @RequestBody SaveScreeningPackageRequest request
    ) {
        return service.update(code, request);
    }

    @PatchMapping("/{code}/deactivate")
    public ScreeningPackageResponse deactivate(@PathVariable String code) {
        return service.deactivate(code);
    }

    @PatchMapping("/{code}/activate")
    public ScreeningPackageResponse activate(@PathVariable String code) {
        return service.activate(code);
    }
}
