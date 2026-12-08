package com.nhom09.backend.modules.manager.controller;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.AdjustDailyLimitRequest;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.ScheduleCoordinationResponse;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.TransferAppointmentsRequest;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.service.ScheduleCoordinationService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** UC20 – Điều phối lịch khám (chỉ vai trò QUAN_LY). Mọi thao tác ghi đều trả về tình hình mới của ngày đó. */
@RestController
@RequestMapping("/api/v1/manager/schedule-coordination")
@PreAuthorize("hasRole('QUAN_LY')")
public class ScheduleCoordinationController {
    private final ScheduleCoordinationService service;

    public ScheduleCoordinationController(ScheduleCoordinationService service) {
        this.service = service;
    }

    @GetMapping
    public ScheduleCoordinationResponse overview(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return service.overview(date);
    }

    @PutMapping("/daily-limit")
    public ScheduleCoordinationResponse adjustDailyLimit(
            @Valid @RequestBody AdjustDailyLimitRequest request,
            @AuthenticationPrincipal AccountPrincipal principal
    ) {
        return service.adjustDailyLimit(request, principal.getNguoiDungId());
    }

    @PostMapping("/transfer")
    public ScheduleCoordinationResponse transfer(@Valid @RequestBody TransferAppointmentsRequest request) {
        return service.transfer(request);
    }
}
