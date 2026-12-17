package com.nhom09.backend.modules.bhyt.uc26_verify_bhyt.gateway;

import java.time.LocalDate;
import java.util.UUID;

/** Boundary for the external S1 service or the explicitly configured demo simulator. */
public interface BHYTGatewayClient {
    GatewayDecision reconcile(UUID citizenId, LocalDate serviceDate);

    record GatewayDecision(boolean approved, boolean simulated, String message) {}
}
