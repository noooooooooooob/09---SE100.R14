package com.nhom09.backend.modules.bhyt.uc26_verify_bhyt.gateway;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.UUID;

/** Demo-only S1 simulator. It approves authenticated booking checks without contacting an insurer. */
@Component
@ConditionalOnProperty(prefix = "app.bhyt", name = "gateway-mode", havingValue = "MOCK", matchIfMissing = true)
public class MockBHYTGatewayClient implements BHYTGatewayClient {
    @Override
    public GatewayDecision reconcile(UUID citizenId, LocalDate serviceDate) {
        if (citizenId == null || serviceDate == null) {
            return new GatewayDecision(false, true, "Thiếu thông tin để mô phỏng đối soát BHYT.");
        }
        return new GatewayDecision(true, true, "Đối soát BHYT mô phỏng thành công (chế độ demo). Không xác minh quyền lợi thật.");
    }
}
