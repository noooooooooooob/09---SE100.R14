package com.nhom09.backend.modules.manager.controller;

import com.nhom09.backend.modules.manager.service.ManagerWorkService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;
import com.nhom09.backend.modules.manager.service.ManagerReports;
import org.springframework.web.bind.annotation.ModelAttribute;

@RestController
@RequestMapping("/api/v1/manager")
@PreAuthorize("hasRole('QUAN_LY')")
public class ManagerWorkController {
    private final ManagerWorkService service;

    private final ManagerReports reports;

    public ManagerWorkController(ManagerWorkService service, ManagerReports reports) {
        this.reports = reports;
        this.service = service;
    }

    public record Batch(String station, LocalDate from, LocalDate to, String name) {}

    @PostMapping("/review/batches")
    public Object create(@RequestBody Batch b) {
        return Map.of("maDot", service.create(b.station(),b.from(),b.to(),b.name()));
    }

    @GetMapping("/review/pending")
    public Object pending() {
        return service.pendingReviews();
    }

    @GetMapping("/review/batches")
    public Object getReviewBatches() {
        return service.getReviewBatches();
    }

    @GetMapping("/review/batches/{maDot}/records")
    public Object getReviewRecords(@PathVariable String maDot) {
        return service.getReviewRecords(maDot);
    }

    @PostMapping("/review/batches/{maDot}/load-records")
    public Map<String, Object> loadCompletedRecords(@PathVariable String maDot) {
        return Map.of("added", service.loadCompletedRecords(maDot));
    }

    @PostMapping("/review/batches/{maDot}/approve-unflagged")
    public Map<String, Object> approveUnflagged(@PathVariable String maDot, @RequestBody java.util.List<UUID> ids) {
        return Map.of("updated", service.approveUnflagged(maDot, ids));
    }

    @PutMapping("/review/results/{id}")
    public Map<String, Object> updateReview(
            @PathVariable UUID id,
            @Valid @RequestBody ManagerWorkService.Decision request
    ) {
        service.updateReview(id, request);
        return Map.of("message", "Đã lưu kết quả giám định");
    }

    @PostMapping("/review/batches/{maDot}/complete")
    public Map<String, Object> completeReview(@PathVariable String maDot) {
        service.completeReview(maDot);
        return Map.of("message", "Đợt giám định đã hoàn tất");
    }

    @GetMapping("/settlements")
    public Object getSettlements() {
        return service.getSettlements();
    }

    @PostMapping("/settlements/{maDot}/approve")
    public Map<String, Object> approveSettlement(@PathVariable String maDot) {
        service.decideSettlement(maDot, true, null);
        return Map.of("message", "Đã phê duyệt quyết toán. Đang chờ gửi BHYT");
    }

    @PostMapping("/settlements/{maDot}/reject")
    public Map<String, Object> rejectSettlement(@PathVariable String maDot, @Valid @RequestBody ReasonRequest request) {
        service.decideSettlement(maDot, false, request.reason());
        return Map.of("message", "Đã từ chối quyết toán");
    }

    @GetMapping("/settlements/{maDot}")
    public Object detail(@PathVariable String maDot) { return service.details(maDot); }

    @PostMapping("/settlements/{maDot}/send")
    public void send(@PathVariable String maDot) { service.send(maDot); }

    @GetMapping("/risks")
    public Object risks(@ModelAttribute ManagerReports.Filters filters) { return reports.risks(filters); }

    @GetMapping("/risks/filters")
    public Object filters() { return reports.options(); }

    @GetMapping("/reports")
    public Object report(@ModelAttribute ManagerReports.Filters filters) { return reports.report(filters); }

    @PostMapping("/reports/history")
    public Object save(@RequestBody ManagerReports.Filters filters) { return reports.save(filters); }

    public record ReasonRequest(@NotBlank String reason) {}
}
