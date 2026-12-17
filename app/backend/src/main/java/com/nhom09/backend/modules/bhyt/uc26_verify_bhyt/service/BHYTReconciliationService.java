package com.nhom09.backend.modules.bhyt.uc26_verify_bhyt.service;

import com.nhom09.backend.modules.bhyt.uc26_verify_bhyt.gateway.BHYTGatewayClient;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.UUID;

/** UC26: coordinate eligibility reconciliation through the configured BHYT gateway. */
@Service
public class BHYTReconciliationService {
    private final BHYTGatewayClient gateway;

    public BHYTReconciliationService(BHYTGatewayClient gateway) {
        this.gateway = gateway;
    }

    public BHYTGatewayClient.GatewayDecision requireReconciled(UUID citizenId, LocalDate serviceDate) {
        BHYTGatewayClient.GatewayDecision decision = gateway.reconcile(citizenId, serviceDate);
        if (!decision.approved()) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    decision.message() == null ? "Không xác minh được quyền lợi BHYT." : decision.message());
        }
        return decision;
    }
}
