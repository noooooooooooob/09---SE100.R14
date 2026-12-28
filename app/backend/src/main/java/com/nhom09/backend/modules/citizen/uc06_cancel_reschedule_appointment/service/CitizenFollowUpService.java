package com.nhom09.backend.modules.citizen.uc06_cancel_reschedule_appointment.service;

import com.nhom09.backend.modules.citizen.uc06_cancel_reschedule_appointment.dto.response.FollowUpAppointmentResponse;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenFollowUpRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CitizenFollowUpService {
    private final CitizenFollowUpRepository followUps;

    public List<FollowUpAppointmentResponse> list(UUID citizenId) {
        return followUps.findForCitizen(citizenId).stream()
                .map(followUp -> new FollowUpAppointmentResponse(
                        followUp.getIdTaiKham(), followUp.getMaPhieuKham(), followUp.getNgayTaiKham(), followUp.getGioTaiKham(),
                        followUp.getLoiDan(), followUp.getTrangThai()))
                .toList();
    }
}
