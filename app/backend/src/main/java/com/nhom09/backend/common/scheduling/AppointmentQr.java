package com.nhom09.backend.common.scheduling;

import java.security.SecureRandom;
import java.util.Base64;

public final class AppointmentQr {
    private static final SecureRandom RANDOM = new SecureRandom();

    private AppointmentQr() {}

    public static String issue() {
        // Sixteen ASCII characters fit the version 1 QR encoder used on the appointment page.
        byte[] token = new byte[12];
        RANDOM.nextBytes(token);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(token);
    }
}
