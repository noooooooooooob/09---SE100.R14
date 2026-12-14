package com.nhom09.backend.modules.citizen.share;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/citizen/share-code")
@PreAuthorize("hasRole('NGUOI_DAN')")
public class ShareCodeController {
    private final ShareCodeService service;
    public ShareCodeController(ShareCodeService service) { this.service = service; }

    @GetMapping
    public ShareCodeResponse getActive(@AuthenticationPrincipal AccountPrincipal principal) {
        return service.getActive(principal.getNguoiDungId());
    }

    @PostMapping
    public ShareCodeResponse create(@AuthenticationPrincipal AccountPrincipal principal,
                                    @Valid @RequestBody CreateShareCodeRequest request) {
        return service.create(principal.getNguoiDungId(), request.type());
    }

    @DeleteMapping
    public void revoke(@AuthenticationPrincipal AccountPrincipal principal) {
        service.revoke(principal.getNguoiDungId());
    }
}
