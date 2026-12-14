package com.nhom09.backend.modules.citizen.controller;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.CreateAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.RescheduleAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.AppointmentResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.AppointmentOptionsResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.service.AppointmentService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/citizen/appointments")
@PreAuthorize("hasRole('NGUOI_DAN')")
public class CitizenAppointmentController {

    private final AppointmentService appointmentService;

    public CitizenAppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @GetMapping
    public List<AppointmentResponse> getMyAppointments(@AuthenticationPrincipal AccountPrincipal principal) {
        return appointmentService.getMyAppointments(principal.getNguoiDungId());
    }

    @GetMapping("/options")
    public AppointmentOptionsResponse getOptions(
            @AuthenticationPrincipal AccountPrincipal principal,
            @RequestParam String packageCode,
            @RequestParam(required = false) LocalDate fromDate
    ) {
        return appointmentService.getOptions(principal.getNguoiDungId(), packageCode, fromDate);
    }

    @PostMapping
    public AppointmentResponse createAppointment(
            @AuthenticationPrincipal AccountPrincipal principal,
            @jakarta.validation.Valid @RequestBody CreateAppointmentRequest request
    ) {
        return appointmentService.createAppointment(principal.getNguoiDungId(), request);
    }

    @PatchMapping("/{code}/cancel")
    public AppointmentResponse cancelAppointment(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable String code
    ) {
        return appointmentService.cancelAppointment(principal.getNguoiDungId(), code);
    }

    @PatchMapping("/{code}/reschedule")
    public AppointmentResponse rescheduleAppointment(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable String code,
            @jakarta.validation.Valid @RequestBody RescheduleAppointmentRequest request
    ) {
        return appointmentService.rescheduleAppointment(principal.getNguoiDungId(), code, request);
    }
}
