package com.nhom09.backend.modules.doctor.controller;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.dto.response.HealthRecordResponse;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.request.LookupSharedRecordRequest;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response.SharedHealthRecordResponse;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.service.ShareCodeService;
import com.nhom09.backend.modules.doctor.DoctorContext;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Completion;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Conclusion;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.ConclusionDraft;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.ExamDetail;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.ExamSummary;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Medicine;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Prescription;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Referral;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.ReferralRequest;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.RiskRuleStatus;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Vitals;
import com.nhom09.backend.modules.doctor.DoctorExamService;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.Appointment;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.Lookup;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.Schedule;
import com.nhom09.backend.modules.doctor.DoctorReceptionService;
import com.nhom09.backend.modules.doctor.DoctorRiskService;
import com.nhom09.backend.modules.manager.shared.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/doctor")
@RequiredArgsConstructor
public class DoctorController {
    private final DoctorReceptionService reception;
    private final DoctorExamService exams;
    private final DoctorRiskService risk;
    private final DoctorContext doctorContext;
    private final ShareCodeService shareCodeService;

    @GetMapping("/risk-rules/status")
    public RiskRuleStatus riskRuleStatus() {
        return new RiskRuleStatus(risk.configuredMetrics());
    }

    @GetMapping("/appointments/today")
    public Schedule today(@AuthenticationPrincipal AccountPrincipal principal) {
        return reception.today(principal);
    }

    @PostMapping("/reception/lookup")
    public Appointment lookup(@AuthenticationPrincipal AccountPrincipal principal, @Valid @RequestBody Lookup input) {
        return reception.lookup(principal, input);
    }

    @PostMapping("/reception/check-in")
    public Appointment checkIn(@AuthenticationPrincipal AccountPrincipal principal, @Valid @RequestBody Lookup input) {
        return reception.checkIn(principal, input);
    }

    @GetMapping("/exams")
    public PageResponse<ExamSummary> exams(@AuthenticationPrincipal AccountPrincipal principal,
                                          @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "20") int size) {
        return response(exams.list(principal, pageRequest(page, size)));
    }

    @GetMapping("/exams/{code}")
    public ExamDetail exam(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code) {
        return exams.get(principal, code);
    }

    @GetMapping("/exams/{code}/history")
    public HealthRecordResponse history(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code) {
        return exams.history(principal, code);
    }

    @PutMapping("/exams/{code}/vitals")
    public ExamDetail vitals(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code,
                             @Valid @RequestBody Vitals input) {
        return exams.saveVitals(principal, code, input);
    }

    @PutMapping("/exams/{code}/conclusion")
    public ExamDetail conclusion(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code,
                                 @Valid @RequestBody Conclusion input) {
        return exams.saveConclusion(principal, code, input);
    }

    @PutMapping("/exams/{code}/conclusion/draft")
    public ExamDetail conclusionDraft(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code,
                                      @Valid @RequestBody ConclusionDraft input) {
        return exams.saveConclusionDraft(principal, code, input);
    }

    @GetMapping("/medicines")
    public List<Medicine> medicines(@AuthenticationPrincipal AccountPrincipal principal,
                                    @RequestParam(defaultValue = "") @Size(max = 150) String query) {
        return exams.medicineCatalog(principal, query);
    }

    @PutMapping("/exams/{code}/prescription")
    public ExamDetail prescription(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code,
                                   @Valid @RequestBody Prescription input) {
        return exams.prescribe(principal, code, input);
    }

    @GetMapping("/referrals")
    public PageResponse<Referral> referrals(@AuthenticationPrincipal AccountPrincipal principal,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "20") int size) {
        return response(exams.listReferrals(principal, pageRequest(page, size)));
    }

    @GetMapping("/referrals/{code}")
    public Referral referralDetail(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code) {
        return exams.referralDetail(principal, code);
    }

    @PutMapping("/exams/{code}/referral")
    public Referral referral(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code,
                             @Valid @RequestBody ReferralRequest input) {
        return exams.saveReferral(principal, code, input);
    }

    @PostMapping("/exams/{code}/complete")
    public ExamDetail complete(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String code,
                               @Valid @RequestBody Completion input) {
        return exams.complete(principal, code, input);
    }

    @PostMapping("/shared-records/lookup")
    public SharedHealthRecordResponse lookupSharedRecord(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody LookupSharedRecordRequest input
    ) {
        doctorContext.requireDoctor(principal);
        return shareCodeService.consumeByDoctor(principal.getNguoiDungId(), input.code());
    }

    private static PageRequest pageRequest(int page, int size) {
        if (page < 0 || size < 1 || size > 100) throw new IllegalArgumentException("Trang bắt đầu từ 0 và kích thước từ 1 đến 100.");
        return PageRequest.of(page, size);
    }

    private static <T> PageResponse<T> response(Page<T> page) {
        return PageResponse.from(page);
    }
}
