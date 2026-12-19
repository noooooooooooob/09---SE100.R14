package com.nhom09.backend.modules.manager.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import java.util.Map;

/** Provisional adapter. Enable only for an endpoint implementing this contract. */
@Component
public class SettlementGateway {
    @Value("${manager.s1.url:}") private String url;
    @Value("${manager.s1.token:}") private String token;

    public record Receipt(String status, String reference, String reason) {}

    public boolean configured() {
        return !token.isBlank() && (url.startsWith("https://") || url.startsWith("http://127.0.0.1:"));
    }

    public Receipt submit(Map<String,Object> summary) {
        if (!configured()) throw new IllegalArgumentException("Chưa cấu hình kết nối S1");
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        try {
            var result = RestClient.builder().requestFactory(factory).build().post().uri(url)
                    .header("Idempotency-Key",summary.get("maQuyetToan").toString())
                    .headers(h -> h.setBearerAuth(token)).body(summary).retrieve().body(Receipt.class);
            if (result != null && ("TIEP_NHAN".equals(result.status()) && result.reference()!=null && !result.reference().isBlank()
                    || "TU_CHOI".equals(result.status()) && result.reason()!=null && !result.reason().isBlank())) return result;
        } catch (org.springframework.web.client.RestClientException e) {
            return new Receipt("LOI",null,"Chưa nhận được xác nhận từ S1");
        }
        return new Receipt("LOI",null,"Phản hồi S1 thiếu thông tin");
    }
}
