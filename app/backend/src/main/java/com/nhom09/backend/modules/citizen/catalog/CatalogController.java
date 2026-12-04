package com.nhom09.backend.modules.citizen.catalog;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/citizen/packages")
@PreAuthorize("hasRole('NGUOI_DAN')")
public class CatalogController {
    private final CatalogService catalog;
    public CatalogController(CatalogService catalog) { this.catalog = catalog; }

    @GetMapping
    public CatalogResponse list(@AuthenticationPrincipal AccountPrincipal principal) {
        return catalog.list(principal.getNguoiDungId());
    }
    @GetMapping("/{code}")
    public CatalogResponse.Detail detail(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code) {
        return catalog.detail(principal.getNguoiDungId(), code);
    }
}
