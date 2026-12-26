package com.nhom09.backend.modules.bhyt.uc26_verify_bhyt.gateway;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.UUID;

/** Placeholder for S1 until the provider contract and credentials are configured. */
@Component
@ConditionalOnProperty(prefix = "app.bhyt", name = "gateway-mode", havingValue = "S1")
public class UnavailableBHYTGatewayClient implements BHYTGatewayClient {
    @Override
    public GatewayDecision reconcile(UUID citizenId, LocalDate serviceDate) {
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Gateway S1 chưa được tích hợp. Không thể xác minh quyền lợi BHYT thực tế.");
    }
}
