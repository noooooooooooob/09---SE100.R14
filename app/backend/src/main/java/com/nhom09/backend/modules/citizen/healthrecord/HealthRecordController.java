package com.nhom09.backend.modules.citizen.healthrecord;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/citizen/health-record")
@PreAuthorize("hasRole('NGUOI_DAN')")
public class HealthRecordController {
    private final HealthRecordService service;
    public HealthRecordController(HealthRecordService service) { this.service = service; }

    @GetMapping
    public HealthRecordResponse getMine(@AuthenticationPrincipal AccountPrincipal principal) {
        return service.getMyRecord(principal.getNguoiDungId());
    }
}
