package com.nhom09.backend.modules.manager.controller;

import com.nhom09.backend.modules.manager.uc18_manage_screening_packages.service.IndicationCatalog;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/manager/indications")
@PreAuthorize("hasRole('QUAN_LY')")
public class ManagerIndicationController {
    private final IndicationCatalog catalog;

    public ManagerIndicationController(IndicationCatalog catalog) { this.catalog = catalog; }

    @GetMapping public IndicationCatalog.Listing list() { return catalog.list(); }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public IndicationCatalog.Entry create(@Valid @RequestBody IndicationCatalog.Save body) {
        return catalog.save(null,body);
    }

    @PutMapping("/{code}")
    public IndicationCatalog.Entry update(@PathVariable String code,@Valid @RequestBody IndicationCatalog.Save body) {
        return catalog.save(code,body);
    }

    public record Status(@jakarta.validation.constraints.NotNull Boolean active) {}
    @PatchMapping("/{code}/status")
    public java.util.Map<String,Boolean> status(@PathVariable String code,@Valid @RequestBody Status body) {
        catalog.setActive(code,body.active());
        return java.util.Map.of("active",body.active());
    }
}
