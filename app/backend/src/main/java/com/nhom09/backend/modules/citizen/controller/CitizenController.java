package com.nhom09.backend.modules.citizen.controller;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.dto.response.CatalogResponse;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.service.CatalogService;
import com.nhom09.backend.modules.citizen.dashboard.CitizenDashboardResponse;
import com.nhom09.backend.modules.citizen.dashboard.CitizenDashboardService;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.dto.response.HealthRecordResponse;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.service.HealthRecordService;
import com.nhom09.backend.modules.citizen.uc03_update_personal_info.dto.response.CitizenProfileResponse;
import com.nhom09.backend.modules.citizen.uc03_update_personal_info.service.CitizenProfileService;
import com.nhom09.backend.modules.citizen.uc03_update_personal_info.dto.request.UpdateCitizenProfileRequest;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.request.CreateShareCodeRequest;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response.ShareCodeHistoryItemResponse;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response.ShareCodeResponse;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.service.ShareCodeService;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.CreateAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc06_cancel_reschedule_appointment.dto.request.RescheduleAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc06_cancel_reschedule_appointment.dto.response.FollowUpAppointmentResponse;
import com.nhom09.backend.modules.citizen.uc06_cancel_reschedule_appointment.service.CitizenFollowUpService;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.AppointmentOptionsResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.AppointmentResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.service.AppointmentService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/citizen")
@PreAuthorize("hasRole('NGUOI_DAN')")
public class CitizenController {

    private final AppointmentService appointmentService;
    private final CatalogService catalogService;
    private final CitizenDashboardService dashboardService;
    private final HealthRecordService healthRecordService;
    private final CitizenProfileService profileService;
    private final ShareCodeService shareCodeService;
    private final CitizenFollowUpService followUpService;

    public CitizenController(
            AppointmentService appointmentService,
            CatalogService catalogService,
            CitizenDashboardService dashboardService,
            HealthRecordService healthRecordService,
            CitizenProfileService profileService,
            ShareCodeService shareCodeService,
            CitizenFollowUpService followUpService
    ) {
        this.appointmentService = appointmentService;
        this.catalogService = catalogService;
        this.dashboardService = dashboardService;
        this.healthRecordService = healthRecordService;
        this.profileService = profileService;
        this.shareCodeService = shareCodeService;
        this.followUpService = followUpService;
    }

    @GetMapping("/appointments")
    public List<AppointmentResponse> getMyAppointments(@AuthenticationPrincipal AccountPrincipal principal) {
        return appointmentService.getMyAppointments(principal.getNguoiDungId());
    }

    @GetMapping("/follow-ups")
    public List<FollowUpAppointmentResponse> getMyFollowUps(@AuthenticationPrincipal AccountPrincipal principal) {
        return followUpService.list(principal.getNguoiDungId());
    }

    @GetMapping("/appointments/options")
    public AppointmentOptionsResponse getAppointmentOptions(
            @AuthenticationPrincipal AccountPrincipal principal,
            @RequestParam String packageCode,
            @RequestParam(required = false) LocalDate fromDate,
            @RequestParam(required = false) String excludeBookingCode
    ) {
        return appointmentService.getOptions(principal.getNguoiDungId(), packageCode, fromDate, excludeBookingCode);
    }

    @PostMapping("/appointments")
    public AppointmentResponse createAppointment(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody CreateAppointmentRequest request
    ) {
        return appointmentService.createAppointment(principal.getNguoiDungId(), request);
    }

    @PatchMapping("/appointments/{code}/cancel")
    public AppointmentResponse cancelAppointment(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable String code
    ) {
        return appointmentService.cancelAppointment(principal.getNguoiDungId(), code);
    }

    @PatchMapping("/appointments/{code}/reschedule")
    public AppointmentResponse rescheduleAppointment(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable String code,
            @Valid @RequestBody RescheduleAppointmentRequest request
    ) {
        return appointmentService.rescheduleAppointment(principal.getNguoiDungId(), code, request);
    }

    @GetMapping("/packages")
    public CatalogResponse listPackages(@AuthenticationPrincipal AccountPrincipal principal) {
        return catalogService.list(principal.getNguoiDungId());
    }

    @GetMapping("/packages/{code}")
    public CatalogResponse.Detail getPackageDetail(
            @AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable String code
    ) {
        return catalogService.detail(principal.getNguoiDungId(), code);
    }

    @GetMapping("/profile")
    public CitizenProfileResponse getProfile(@AuthenticationPrincipal AccountPrincipal principal) {
        return profileService.getProfile(principal.getNguoiDungId());
    }

    @PutMapping("/profile")
    public CitizenProfileResponse updateProfile(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody UpdateCitizenProfileRequest request
    ) {
        return profileService.updateProfile(principal.getNguoiDungId(), principal.getAccountId(), request);
    }

    @GetMapping("/health-record")
    public HealthRecordResponse getHealthRecord(@AuthenticationPrincipal AccountPrincipal principal) {
        return healthRecordService.getMyRecord(principal.getNguoiDungId());
    }

    @GetMapping("/share-code")
    public ShareCodeResponse getActiveShareCode(@AuthenticationPrincipal AccountPrincipal principal) {
        return shareCodeService.getActive(principal.getNguoiDungId());
    }

    @GetMapping("/share-code/history")
    public List<ShareCodeHistoryItemResponse> getShareCodeHistory(@AuthenticationPrincipal AccountPrincipal principal) {
        return shareCodeService.getHistory(principal.getNguoiDungId());
    }

    @PostMapping("/share-code")
    public ShareCodeResponse createShareCode(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody CreateShareCodeRequest request
    ) {
        return shareCodeService.create(principal.getNguoiDungId(), request.type());
    }

    @DeleteMapping("/share-code")
    public void revokeShareCode(@AuthenticationPrincipal AccountPrincipal principal) {
        shareCodeService.revoke(principal.getNguoiDungId());
    }

    @GetMapping("/dashboard")
    public CitizenDashboardResponse getDashboard(@AuthenticationPrincipal AccountPrincipal principal) {
        return dashboardService.getDashboard(
                principal.getNguoiDungId(), principal.getFullName(), principal.getPhoneNumber());
    }
}
