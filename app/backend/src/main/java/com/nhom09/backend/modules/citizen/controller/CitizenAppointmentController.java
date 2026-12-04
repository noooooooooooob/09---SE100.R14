package com.nhom09.backend.modules.citizen.controller;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.CreateAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.RescheduleAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.AppointmentResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.service.AppointmentService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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

    @PostMapping
    public AppointmentResponse createAppointment(
            @AuthenticationPrincipal AccountPrincipal principal,
            @RequestBody CreateAppointmentRequest request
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
            @RequestBody RescheduleAppointmentRequest request
    ) {
        return appointmentService.rescheduleAppointment(principal.getNguoiDungId(), code, request);
    }
}