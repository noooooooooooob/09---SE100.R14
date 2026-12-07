package com.nhom09.backend.modules.manager.controller;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.modules.manager.service.ManagerWorkService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/manager")
@PreAuthorize("hasRole('QUAN_LY')")
public class ManagerWorkController {
    private final ManagerWorkService service;

    public ManagerWorkController(ManagerWorkService service) {
        this.service = service;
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
    public Map<String, Object> approveUnflagged(@PathVariable String maDot) {
        return Map.of("updated", service.approveUnflagged(maDot));
    }

    @PutMapping("/review/results/{id}")
    public Map<String, Object> updateReview(
            @PathVariable UUID id,
            @Valid @RequestBody ReviewDecision request
    ) {
        service.updateReview(id, request.result(), request.reason());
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
        return Map.of("message", "Đã phê duyệt quyết toán; trạng thái gửi BHYT vẫn chờ xử lý");
    }

    @PostMapping("/settlements/{maDot}/reject")
    public Map<String, Object> rejectSettlement(@PathVariable String maDot, @Valid @RequestBody ReasonRequest request) {
        service.decideSettlement(maDot, false, request.reason());
        return Map.of("message", "Đã từ chối quyết toán");
    }

    @GetMapping("/risks")
    public Object getRiskList(
            @RequestParam(required = false) String region,
            @RequestParam(required = false) String station,
            @RequestParam(required = false) Integer ageFrom,
            @RequestParam(required = false) Integer ageTo
    ) {
        return service.getRiskList(region, station, ageFrom, ageTo);
    }

    @GetMapping("/risks/filters")
    public Object getRiskFilters() {
        return service.getRiskFilters();
    }

    @GetMapping("/reports")
    public Object getReport(
            @RequestParam String type,
            @RequestParam LocalDate from,
            @RequestParam LocalDate to,
            @RequestParam(required = false) String region
    ) {
        return service.getReport(type, from, to, region);
    }

    @PostMapping("/reports/history")
    public Map<String, Object> saveReport(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody SaveReportRequest request
    ) {
        service.saveReport(request.type(), request.period(), principal.getNguoiDungId());
        return Map.of("message", "Đã lưu thông tin lập báo cáo");
    }

    public record ReviewDecision(@NotBlank String result, String reason) { }
    public record ReasonRequest(@NotBlank String reason) { }
    public record SaveReportRequest(@NotBlank String type, @NotBlank String period) { }
}
