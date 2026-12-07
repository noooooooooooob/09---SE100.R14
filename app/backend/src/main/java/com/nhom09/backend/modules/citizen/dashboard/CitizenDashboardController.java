package com.nhom09.backend.modules.citizen.dashboard;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/citizen/dashboard")
@PreAuthorize("hasRole('NGUOI_DAN')")
public class CitizenDashboardController {
    private final CitizenDashboardService dashboard;

    public CitizenDashboardController(CitizenDashboardService dashboard) {
        this.dashboard = dashboard;
    }

    @GetMapping
    public CitizenDashboardResponse getDashboard(@AuthenticationPrincipal AccountPrincipal principal) {
        return dashboard.getDashboard(
                principal.getNguoiDungId(), principal.getFullName(), principal.getPhoneNumber());
    }
}
