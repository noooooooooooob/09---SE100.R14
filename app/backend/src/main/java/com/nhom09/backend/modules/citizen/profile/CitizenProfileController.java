package com.nhom09.backend.modules.citizen.profile;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/citizen/profile")
@PreAuthorize("hasRole('NGUOI_DAN')")
public class CitizenProfileController {
    private final CitizenProfileService profile;

    public CitizenProfileController(CitizenProfileService profile) {
        this.profile = profile;
    }

    @GetMapping
    public CitizenProfileResponse getProfile(@AuthenticationPrincipal AccountPrincipal principal) {
        return profile.getProfile(principal.getNguoiDungId());
    }

    @PutMapping
    public CitizenProfileResponse updateProfile(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody UpdateCitizenProfileRequest request
    ) {
        return profile.updateProfile(principal.getNguoiDungId(), principal.getAccountId(), request);
    }
}
