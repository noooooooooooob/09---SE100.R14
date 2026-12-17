package com.nhom09.backend.modules.manager.controller;

import com.nhom09.backend.modules.manager.shiftmanagement.ExamShiftRequest;
import com.nhom09.backend.modules.manager.shiftmanagement.ExamShiftResponse;
import com.nhom09.backend.modules.manager.shiftmanagement.ExamShiftService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/manager/exam-shifts")
@PreAuthorize("hasRole('QUAN_LY')")
public class ExamShiftController {
    private final ExamShiftService service;

    public ExamShiftController(ExamShiftService service) {
        this.service = service;
    }

    @GetMapping
    public List<ExamShiftResponse> list(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(defaultValue = "") String stationCode) {
        return service.list(date, stationCode);
    }

    @GetMapping("/doctors")
    public List<ExamShiftResponse.DoctorOption> doctors(@RequestParam String stationCode) {
        return service.doctorOptions(stationCode);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ExamShiftResponse create(@Valid @RequestBody ExamShiftRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public ExamShiftResponse update(@PathVariable UUID id, @Valid @RequestBody ExamShiftRequest request) {
        return service.update(id, request);
    }
}
