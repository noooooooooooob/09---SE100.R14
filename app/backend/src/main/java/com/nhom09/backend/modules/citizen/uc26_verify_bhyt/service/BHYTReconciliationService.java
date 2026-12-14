package com.nhom09.backend.modules.citizen.uc26_verify_bhyt.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.UUID;

/**
 * UC26 boundary for the S1 insurance gateway.
 *
 * The project does not yet have the S1 endpoint/contract or credentials, so this
 * implementation fails closed. Replace this method with the real gateway call
 * when the integration details are supplied; never treat a local card row as a
 * successful S1 reconciliation.
 */
@Service
public class BHYTReconciliationService {

    public void requireReconciled(UUID citizenId, LocalDate appointmentDate) {
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Chưa thể đối soát BHYT với Gateway S1. Hệ thống chưa tạo phiếu; vui lòng thử lại sau hoặc xác nhận tại trạm y tế.");
    }
}
