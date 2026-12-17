package com.nhom09.backend.modules.manager.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class ManagerWorkService {
    private static final String PENDING_REVIEW = "CHO_XU_LY";
    private static final String VALID_REVIEW = "HOP_LE";
    private static final String EXCLUDED_REVIEW = "XUAT_TOAN";
    private static final String REVIEWED_BATCH = "DA_GIAM_DINH";
    private static final String APPROVED_PENDING_BHYT = "DA_DUYET_CHO_GUI";
    private static final String REJECTED_SETTLEMENT = "TU_CHOI";

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getReviewBatches() {
        List<Object[]> rows = entityManager.createNativeQuery("""
                SELECT d."maDot", d."kyGiamDinh", d."ngayBatDau", d."ngayKetThuc", d."trangThai",
                       COUNT(k."maKetQua") AS "tongHoSo",
                       COUNT(k."maKetQua") FILTER (WHERE k."ketQua" = 'CHO_XU_LY') AS "choGiamDinh",
                       COUNT(k."maKetQua") FILTER (WHERE k."ketQua" = 'HOP_LE') AS "hopLe",
                       COUNT(k."maKetQua") FILTER (WHERE k."ketQua" = 'XUAT_TOAN') AS "xuatToan"
                FROM public."DOTGIAMDINH" d
                LEFT JOIN public."KETQUAGIAMDINH" k ON k."maDot" = d."maDot"
                GROUP BY d."maDot"
                ORDER BY d."ngayBatDau" DESC, d."maDot" DESC
                """).getResultList();
        return mapRows(rows, "maDot", "kyGiamDinh", "ngayBatDau", "ngayKetThuc", "trangThai",
                "tongHoSo", "choGiamDinh", "hopLe", "xuatToan");
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getReviewRecords(String maDot) {
        requireBatch(maDot);
        List<Object[]> rows = entityManager.createNativeQuery("""
                SELECT k."maKetQua", k."maPhieuKham", k."ketQua", k."biGanCo", k."lyDoGanCo", k."lyDoXuatToan",
                       p."ngayKham", p."chanDoanSoBo", p."mucNguyCoXacNhan", p."maGoi",
                       nd."hoTen", nd."ngaySinh", ngd."cccd", t."tenTram",
                       CASE WHEN p."maSo" IS NOT NULL AND EXISTS (
                           SELECT 1 FROM public."PHIEUKHAM" prior
                           JOIN public."GOIKHAM" g ON g."maGoi" = p."maGoi"
                           WHERE prior."maSo" = p."maSo" AND prior."maGoi" = p."maGoi"
                             AND prior."trangThai" = 'HOAN_TAT'
                             AND prior."maPhieuKham" <> p."maPhieuKham"
                             AND g."chuKy" > 0
                             AND prior."ngayKham" >= p."ngayKham" - (g."chuKy" * INTERVAL '1 month')
                             AND prior."ngayKham" < p."ngayKham"
                       ) THEN TRUE ELSE FALSE END AS "trungGoi",
                       CASE WHEN p."maPhieuDK" IS NOT NULL AND EXISTS (
                           SELECT 1 FROM public."PHIEUDANGKY" r
                           WHERE r."maPhieuDK" = p."maPhieuDK" AND r."maGoi" <> p."maGoi"
                       ) THEN TRUE ELSE FALSE END AS "saiGoi"
                FROM public."KETQUAGIAMDINH" k
                JOIN public."PHIEUKHAM" p ON p."maPhieuKham" = k."maPhieuKham"
                LEFT JOIN public."SOSUCKHOE" s ON s."maSo" = p."maSo"
                LEFT JOIN public."NGUOIDAN" ngd ON ngd."idNguoiDung" = s."idNguoiDan"
                LEFT JOIN public."NGUOIDUNG" nd ON nd."idNguoiDung" = ngd."idNguoiDung"
                LEFT JOIN public."TRAMYTE" t ON t."maTram" = p."maTram"
                WHERE k."maDot" = :maDot
                ORDER BY p."ngayKham" DESC, p."maPhieuKham"
                """).setParameter("maDot", maDot).getResultList();
        return mapRows(rows, "id", "maPhieuKham", "ketQua", "biGanCo", "lyDoGanCo", "lyDoXuatToan",
                "ngayKham", "chanDoan", "mucNguyCo", "maGoi", "hoTen", "ngaySinh", "cccd",
                "tram", "trungGoi", "saiGoi");
    }

    @Transactional
    public int loadCompletedRecords(String maDot) {
        Object[] batch = requireEditableBatch(maDot);
        Query query = entityManager.createNativeQuery("""
                INSERT INTO public."KETQUAGIAMDINH"
                    ("maKetQua", "biGanCo", "ketQua", "maDot", "maPhieuKham")
                SELECT gen_random_uuid(), FALSE, :pending, :maDot, p."maPhieuKham"
                FROM public."PHIEUKHAM" p
                WHERE p."trangThai" = 'HOAN_TAT'
                  AND CAST(p."ngayKham" AS date) BETWEEN :fromDate AND :toDate
                  AND NOT EXISTS (
                      SELECT 1 FROM public."KETQUAGIAMDINH" existing
                      WHERE existing."maPhieuKham" = p."maPhieuKham"
                  )
                ON CONFLICT ("maPhieuKham") DO NOTHING
                """)
                .setParameter("pending", PENDING_REVIEW)
                .setParameter("maDot", maDot)
                .setParameter("fromDate", batch[0])
                .setParameter("toDate", batch[1]);
        return query.executeUpdate();
    }

    @Transactional
    public int approveUnflagged(String maDot) {
        requireEditableBatch(maDot);
        return entityManager.createNativeQuery("""
                UPDATE public."KETQUAGIAMDINH"
                SET "ketQua" = :valid
                WHERE "maDot" = :maDot AND "ketQua" = :pending AND "biGanCo" = FALSE
                  AND COALESCE("lyDoXuatToan", '') = ''
                  AND NOT EXISTS (
                      SELECT 1 FROM public."PHIEUKHAM" p
                      WHERE p."maPhieuKham" = "KETQUAGIAMDINH"."maPhieuKham"
                        AND p."maSo" IS NOT NULL AND EXISTS (
                            SELECT 1 FROM public."PHIEUKHAM" prior
                            JOIN public."GOIKHAM" g ON g."maGoi" = p."maGoi"
                            WHERE prior."maSo" = p."maSo" AND prior."maGoi" = p."maGoi"
                              AND prior."trangThai" = 'HOAN_TAT'
                              AND prior."maPhieuKham" <> p."maPhieuKham"
                              AND g."chuKy" > 0
                              AND prior."ngayKham" >= p."ngayKham" - (g."chuKy" * INTERVAL '1 month')
                              AND prior."ngayKham" < p."ngayKham"
                        )
                  )
                  AND NOT EXISTS (
                      SELECT 1 FROM public."PHIEUKHAM" p
                      JOIN public."PHIEUDANGKY" r ON r."maPhieuDK" = p."maPhieuDK"
                      WHERE p."maPhieuKham" = "KETQUAGIAMDINH"."maPhieuKham" AND r."maGoi" <> p."maGoi"
                  )
                """)
                .setParameter("valid", VALID_REVIEW)
                .setParameter("maDot", maDot)
                .setParameter("pending", PENDING_REVIEW)
                .executeUpdate();
    }

    @Transactional
    public void updateReview(UUID id, String result, String reason) {
        String normalized = result == null ? "" : result.trim().toUpperCase(Locale.ROOT);
        if (!VALID_REVIEW.equals(normalized) && !EXCLUDED_REVIEW.equals(normalized)) {
            throw badRequest("Kết quả chỉ có thể là HOP_LE hoặc XUAT_TOAN");
        }
        Object[] row = firstRow(entityManager.createNativeQuery("""
                SELECT k."maDot", k."biGanCo", d."trangThai",
                       CASE WHEN p."maSo" IS NOT NULL AND EXISTS (
                           SELECT 1 FROM public."PHIEUKHAM" prior
                           JOIN public."GOIKHAM" g ON g."maGoi" = p."maGoi"
                           WHERE prior."maSo" = p."maSo" AND prior."maGoi" = p."maGoi"
                             AND prior."trangThai" = 'HOAN_TAT'
                             AND prior."maPhieuKham" <> p."maPhieuKham"
                             AND g."chuKy" > 0
                             AND prior."ngayKham" >= p."ngayKham" - (g."chuKy" * INTERVAL '1 month')
                             AND prior."ngayKham" < p."ngayKham"
                       ) THEN TRUE ELSE FALSE END,
                       CASE WHEN p."maPhieuDK" IS NOT NULL AND EXISTS (
                           SELECT 1 FROM public."PHIEUDANGKY" r
                           WHERE r."maPhieuDK" = p."maPhieuDK" AND r."maGoi" <> p."maGoi"
                       ) THEN TRUE ELSE FALSE END
                FROM public."KETQUAGIAMDINH" k
                JOIN public."DOTGIAMDINH" d ON d."maDot" = k."maDot"
                JOIN public."PHIEUKHAM" p ON p."maPhieuKham" = k."maPhieuKham"
                WHERE k."maKetQua" = :id
                """).setParameter("id", id).getResultList());
        if (row == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy kết quả giám định");
        String maDot = String.valueOf(row[0]);
        requireEditableBatch(maDot);
        boolean flagged = Boolean.TRUE.equals(row[1]);
        boolean duplicate = Boolean.TRUE.equals(row[3]);
        boolean wrongPackage = Boolean.TRUE.equals(row[4]);
        boolean requiresExplanation = flagged || duplicate || wrongPackage;
        String explanation = reason == null ? "" : reason.trim();
        if (EXCLUDED_REVIEW.equals(normalized) && explanation.isBlank()) {
            throw badRequest("Cần ghi lý do xuất toán");
        }
        if (VALID_REVIEW.equals(normalized) && requiresExplanation && explanation.isBlank()) {
            throw badRequest("Hồ sơ bị gắn cờ cần có giải trình nếu vẫn xác nhận hợp lệ");
        }
        entityManager.createNativeQuery("""
                UPDATE public."KETQUAGIAMDINH"
                SET "ketQua" = :result,
                    "biGanCo" = CASE WHEN :derivedFlag = TRUE THEN TRUE ELSE "biGanCo" END,
                    "lyDoXuatToan" = CASE WHEN :result = :excluded THEN :reason ELSE NULL END,
                    "lyDoGanCo" = CASE WHEN :derivedFlag = TRUE OR "biGanCo" = TRUE THEN :reason ELSE "lyDoGanCo" END
                WHERE "maKetQua" = :id
                """)
                .setParameter("result", normalized)
                .setParameter("excluded", EXCLUDED_REVIEW)
                .setParameter("valid", VALID_REVIEW)
                .setParameter("derivedFlag", duplicate || wrongPackage)
                .setParameter("reason", explanation.isBlank() ? null : explanation)
                .setParameter("id", id)
                .executeUpdate();
    }

    @Transactional
    public void completeReview(String maDot) {
        requireEditableBatch(maDot);
        Number count = (Number) entityManager.createNativeQuery("""
                SELECT COUNT(*) FROM public."KETQUAGIAMDINH"
                WHERE "maDot" = :maDot AND (
                    "ketQua" NOT IN (:valid, :excluded)
                    OR ("ketQua" = :excluded AND COALESCE("lyDoXuatToan", '') = '')
                    OR ("biGanCo" = TRUE AND COALESCE("lyDoGanCo", '') = '')
                    OR ("ketQua" IN (:valid, :excluded) AND EXISTS (
                        SELECT 1 FROM public."PHIEUKHAM" p
                        WHERE p."maPhieuKham" = "KETQUAGIAMDINH"."maPhieuKham"
                          AND ((p."maSo" IS NOT NULL AND EXISTS (
                              SELECT 1 FROM public."PHIEUKHAM" prior
                              JOIN public."GOIKHAM" g ON g."maGoi" = p."maGoi"
                              WHERE prior."maSo" = p."maSo" AND prior."maGoi" = p."maGoi"
                                AND prior."trangThai" = 'HOAN_TAT'
                                AND prior."maPhieuKham" <> p."maPhieuKham"
                                AND g."chuKy" > 0
                                AND prior."ngayKham" >= p."ngayKham" - (g."chuKy" * INTERVAL '1 month')
                                AND prior."ngayKham" < p."ngayKham"
                          )) OR (p."maPhieuDK" IS NOT NULL AND EXISTS (
                              SELECT 1 FROM public."PHIEUDANGKY" r
                              WHERE r."maPhieuDK" = p."maPhieuDK" AND r."maGoi" <> p."maGoi"
                          )))
                    ) AND COALESCE("lyDoGanCo", '') = '')
                )
                """)
                .setParameter("maDot", maDot)
                .setParameter("valid", VALID_REVIEW)
                .setParameter("excluded", EXCLUDED_REVIEW)
                .getSingleResult();
        Number total = (Number) entityManager.createNativeQuery("SELECT COUNT(*) FROM public.\"KETQUAGIAMDINH\" WHERE \"maDot\" = :maDot")
                .setParameter("maDot", maDot).getSingleResult();
        if (total.longValue() == 0) throw badRequest("Đợt chưa có hồ sơ để hoàn tất");
        if (count.longValue() > 0) throw badRequest("Còn hồ sơ chưa có kết quả hoặc thiếu lý do");
        entityManager.createNativeQuery("UPDATE public.\"DOTGIAMDINH\" SET \"trangThai\" = :status WHERE \"maDot\" = :maDot")
                .setParameter("status", REVIEWED_BATCH)
                .setParameter("maDot", maDot)
                .executeUpdate();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getSettlements() {
        List<Object[]> rows = entityManager.createNativeQuery("""
                SELECT q."maQuyetToan", q."maDot", d."kyGiamDinh", d."trangThai" AS "trangThaiGiamDinh",
                       q."trangThai", q."tongKinhPhi", q."phanBHYT", q."phanNganSach", q."lyDoTuChoi",
                       COUNT(k."maKetQua") AS "tongHoSo",
                       COUNT(k."maKetQua") FILTER (WHERE k."ketQua" = 'XUAT_TOAN') AS "xuatToan",
                       d."ngayBatDau", d."ngayKetThuc"
                FROM public."QUYETTOAN" q
                JOIN public."DOTGIAMDINH" d ON d."maDot" = q."maDot"
                LEFT JOIN public."KETQUAGIAMDINH" k ON k."maDot" = d."maDot"
                GROUP BY q."maQuyetToan", d."maDot"
                ORDER BY d."ngayBatDau" DESC, q."maQuyetToan" DESC
                """).getResultList();
        return mapRows(rows, "maQuyetToan", "maDot", "kyGiamDinh", "trangThaiGiamDinh", "trangThai",
                "tongKinhPhi", "phanBHYT", "phanNganSach", "lyDoTuChoi", "tongHoSo", "xuatToan",
                "ngayBatDau", "ngayKetThuc");
    }

    @Transactional
    public void decideSettlement(String maDot, boolean approve, String reason) {
        Object[] row = firstRow(entityManager.createNativeQuery("""
                SELECT d."trangThai", q."trangThai"
                FROM public."DOTGIAMDINH" d
                JOIN public."QUYETTOAN" q ON q."maDot" = d."maDot"
                WHERE d."maDot" = :maDot
                FOR UPDATE OF q
                """).setParameter("maDot", maDot).getResultList());
        if (row == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy quyết toán");
        if (!REVIEWED_BATCH.equals(String.valueOf(row[0]))) {
            throw badRequest("Chỉ ra quyết định sau khi đợt giám định hoàn tất");
        }
        String status = String.valueOf(row[1]);
        if (status.startsWith("DA_DUYET") || REJECTED_SETTLEMENT.equals(status) || "DA_GUI".equals(status)) {
            throw badRequest("Quyết toán này đã có quyết định");
        }
        String cleanReason = reason == null ? "" : reason.trim();
        if (!approve && cleanReason.isBlank()) throw badRequest("Cần ghi lý do từ chối");
        entityManager.createNativeQuery("""
                UPDATE public."QUYETTOAN"
                SET "trangThai" = :status, "lyDoTuChoi" = :reason
                WHERE "maDot" = :maDot
                """)
                .setParameter("status", approve ? APPROVED_PENDING_BHYT : REJECTED_SETTLEMENT)
                .setParameter("reason", approve ? null : cleanReason)
                .setParameter("maDot", maDot)
                .executeUpdate();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getRiskList(String region, String station, Integer ageFrom, Integer ageTo) {
        if (ageFrom != null && ageFrom < 0 || ageTo != null && ageTo < 0 || ageFrom != null && ageTo != null && ageFrom > ageTo) {
            throw badRequest("Khoảng tuổi không hợp lệ");
        }
        List<Object[]> rows = entityManager.createNativeQuery("""
                WITH latest AS (
                    SELECT DISTINCT ON (p."maSo") p."maPhieuKham", p."maSo", p."ngayKham", p."chanDoanSoBo",
                           p."mucNguyCoXacNhan", p."maTram", p."idBacSi"
                    FROM public."PHIEUKHAM" p
                    WHERE p."mucNguyCoXacNhan" IN (3, 4) AND p."maSo" IS NOT NULL
                    ORDER BY p."maSo", p."ngayKham" DESC
                )
                SELECT l."maPhieuKham", l."maSo", nd."hoTen", nd."ngaySinh",
                       DATE_PART('year', AGE(CURRENT_DATE, nd."ngaySinh"))::int AS "tuoi",
                       ngd."cccd", ngd."nhomDoiTuong", COALESCE(NULLIF(ngd."diaChiTamTru", ''), ngd."diaChiThuongTru") AS "diaChi",
                       l."ngayKham", l."chanDoanSoBo", l."mucNguyCoXacNhan", t."tenTram", t."khuVuc",
                       followup."ngayTaiKham", followup."loiDan" AS "loiDanTaiKham", prescription."ngayKe", prescription."trangThai" AS "trangThaiDonThuoc"
                FROM latest l
                JOIN public."SOSUCKHOE" s ON s."maSo" = l."maSo"
                JOIN public."NGUOIDAN" ngd ON ngd."idNguoiDung" = s."idNguoiDan"
                JOIN public."NGUOIDUNG" nd ON nd."idNguoiDung" = ngd."idNguoiDung"
                LEFT JOIN public."TRAMYTE" t ON t."maTram" = l."maTram"
                LEFT JOIN LATERAL (
                    SELECT x."ngayTaiKham", x."loiDan" FROM public."LICHTAIKHAM" x
                    WHERE x."maPhieuKham" = l."maPhieuKham" ORDER BY x."ngayTaiKham" DESC LIMIT 1
                ) followup ON TRUE
                LEFT JOIN LATERAL (
                    SELECT d."ngayKe", d."trangThai" FROM public."DONTHUOC" d
                    WHERE d."maPhieuKham" = l."maPhieuKham" ORDER BY d."ngayKe" DESC LIMIT 1
                ) prescription ON TRUE
                WHERE (:region = '' OR t."khuVuc" = :region)
                  AND (:station = '' OR t."maTram" = :station)
                  AND (:ageFrom < 0 OR DATE_PART('year', AGE(CURRENT_DATE, nd."ngaySinh")) >= :ageFrom)
                  AND (:ageTo < 0 OR DATE_PART('year', AGE(CURRENT_DATE, nd."ngaySinh")) <= :ageTo)
                ORDER BY l."mucNguyCoXacNhan" DESC, l."ngayKham" DESC
                """)
                .setParameter("region", blankToEmpty(region))
                .setParameter("station", blankToEmpty(station))
                .setParameter("ageFrom", ageFrom == null ? -1 : ageFrom)
                .setParameter("ageTo", ageTo == null ? -1 : ageTo)
                .getResultList();
        return mapRows(rows, "maPhieuKham", "maSo", "hoTen", "ngaySinh", "tuoi", "cccd", "nhomDoiTuong",
                "diaChi", "ngayKham", "chanDoan", "mucNguyCo", "tram", "khuVuc", "ngayTaiKham",
                "loiDanTaiKham", "ngayKe", "trangThaiDonThuoc");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getRiskFilters() {
        List<Object[]> rows = entityManager.createNativeQuery("""
                SELECT DISTINCT t."khuVuc", t."maTram", t."tenTram"
                FROM public."TRAMYTE" t
                ORDER BY t."khuVuc", t."tenTram"
                """).getResultList();
        List<Map<String, Object>> stations = mapRows(rows, "region", "code", "name");
        List<String> regions = stations.stream().map(row -> row.get("region"))
                .filter(value -> value != null).map(String::valueOf).distinct().toList();
        return Map.of("regions", regions, "stations", stations);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getReport(String type, LocalDate from, LocalDate to, String region) {
        if (from == null || to == null || from.isAfter(to)) throw badRequest("Khoảng thời gian không hợp lệ");
        if (to.isAfter(LocalDate.now().plusDays(1))) throw badRequest("Ngày kết thúc không được ở tương lai");
        String normalized = type == null ? "" : type.trim().toLowerCase(Locale.ROOT);
        String sql = switch (normalized) {
            case "coverage" -> """
                    SELECT COALESCE(t."khuVuc", 'Chưa phân vùng') AS "nhom",
                           CASE WHEN nd."ngaySinh" IS NULL THEN 'Chưa rõ tuổi'
                                WHEN DATE_PART('year', AGE(CURRENT_DATE, nd."ngaySinh")) < 18 THEN 'Dưới 18'
                                WHEN DATE_PART('year', AGE(CURRENT_DATE, nd."ngaySinh")) < 40 THEN '18–39'
                                WHEN DATE_PART('year', AGE(CURRENT_DATE, nd."ngaySinh")) < 60 THEN '40–59'
                                ELSE 'Từ 60' END AS "phanLoai",
                           COUNT(DISTINCT p."maSo") AS "soLuotNguoi", COUNT(*) AS "soLuotKham"
                    FROM public."PHIEUKHAM" p
                    LEFT JOIN public."SOSUCKHOE" s ON s."maSo" = p."maSo"
                    LEFT JOIN public."NGUOIDAN" ngd ON ngd."idNguoiDung" = s."idNguoiDan"
                    LEFT JOIN public."NGUOIDUNG" nd ON nd."idNguoiDung" = ngd."idNguoiDung"
                    LEFT JOIN public."TRAMYTE" t ON t."maTram" = p."maTram"
                    WHERE CAST(p."ngayKham" AS date) BETWEEN :from AND :to AND (:region = '' OR t."khuVuc" = :region)
                    GROUP BY 1, 2 ORDER BY 1, 2
                    """;
            case "disease" -> """
                    SELECT COALESCE(NULLIF(BTRIM(p."chanDoanSoBo"), ''), 'Chưa ghi chẩn đoán') AS "nhom",
                           COALESCE(t."khuVuc", 'Chưa phân vùng') AS "phanLoai",
                           COUNT(*) AS "soLuotNguoi", COUNT(DISTINCT p."maSo") AS "soLuotKham"
                    FROM public."PHIEUKHAM" p LEFT JOIN public."TRAMYTE" t ON t."maTram" = p."maTram"
                    WHERE CAST(p."ngayKham" AS date) BETWEEN :from AND :to AND (:region = '' OR t."khuVuc" = :region)
                    GROUP BY 1, 2 ORDER BY COUNT(*) DESC, 1 LIMIT 100
                    """;
            case "settlement" -> """
                    SELECT d."kyGiamDinh" AS "nhom", q."trangThai" AS "phanLoai",
                           COALESCE(q."tongKinhPhi", 0) AS "soLuotNguoi", COALESCE(q."phanBHYT", 0) AS "soLuotKham",
                           COALESCE(q."phanNganSach", 0) AS "nganSach", COUNT(k."maKetQua") AS "tongHoSo",
                           COUNT(k."maKetQua") FILTER (WHERE k."ketQua" = 'XUAT_TOAN') AS "xuatToan"
                    FROM public."QUYETTOAN" q JOIN public."DOTGIAMDINH" d ON d."maDot" = q."maDot"
                    LEFT JOIN public."KETQUAGIAMDINH" k ON k."maDot" = d."maDot"
                    WHERE d."ngayBatDau" <= :to AND d."ngayKetThuc" >= :from
                      AND (:region = '' OR EXISTS (
                          SELECT 1 FROM public."KETQUAGIAMDINH" k2
                          JOIN public."PHIEUKHAM" p2 ON p2."maPhieuKham" = k2."maPhieuKham"
                          JOIN public."TRAMYTE" t2 ON t2."maTram" = p2."maTram"
                          WHERE k2."maDot" = d."maDot" AND t2."khuVuc" = :region
                      ))
                    GROUP BY q."maQuyetToan", d."maDot" ORDER BY d."ngayBatDau" DESC
                    """;
            case "referrals" -> """
                    SELECT COALESCE(NULLIF(BTRIM(h."lyDo"), ''), 'Chưa ghi lý do') AS "nhom",
                           COALESCE(NULLIF(BTRIM(p."chanDoanSoBo"), ''), 'Chưa ghi chẩn đoán') AS "phanLoai",
                           COUNT(*) AS "soLuotNguoi", COUNT(DISTINCT p."maSo") AS "soLuotKham"
                    FROM public."HOSOCHUYENTUYEN" h JOIN public."PHIEUKHAM" p ON p."maPhieuKham" = h."maPhieuKham"
                    LEFT JOIN public."TRAMYTE" t ON t."maTram" = p."maTram"
                    WHERE h."ngayLap" BETWEEN :from AND :to AND (:region = '' OR t."khuVuc" = :region)
                    GROUP BY 1, 2 ORDER BY COUNT(*) DESC, 1
                    """;
            case "capacity" -> """
                    WITH exams AS (
                        SELECT p."maTram", p."idBacSi", COUNT(*) AS "tong",
                               COUNT(*) FILTER (WHERE p."trangThai" = 'HOAN_TAT') AS "hoanTat",
                               COUNT(*) FILTER (WHERE p."trangThai" <> 'HOAN_TAT') AS "dangXuLy"
                        FROM public."PHIEUKHAM" p
                        WHERE CAST(p."ngayKham" AS date) BETWEEN :from AND :to
                        GROUP BY p."maTram", p."idBacSi"
                    ), bookings AS (
                        SELECT c."maTram", c."idBacSi",
                               COUNT(*) FILTER (WHERE r."trangThai" = 'DA_HUY') AS "daHuy",
                               COUNT(*) FILTER (WHERE r."trangThai" = 'DA_DAT' AND c."ngayKham" < CURRENT_DATE
                                   AND NOT EXISTS (SELECT 1 FROM public."PHIEUKHAM" p WHERE p."maPhieuDK" = r."maPhieuDK")) AS "vangMat"
                        FROM public."CAKHAM" c
                        JOIN public."PHIEUDANGKY" r ON r."idCaKham" = c."idCaKham"
                        WHERE c."ngayKham" BETWEEN :from AND :to
                        GROUP BY c."maTram", c."idBacSi"
                    ), combined AS (
                        SELECT COALESCE(e."maTram", b."maTram") AS "maTram",
                               COALESCE(e."idBacSi", b."idBacSi") AS "idBacSi",
                               COALESCE(e."tong", 0) AS "tong", COALESCE(e."hoanTat", 0) AS "hoanTat",
                               COALESCE(e."dangXuLy", 0) AS "dangXuLy", COALESCE(b."daHuy", 0) AS "daHuy",
                               COALESCE(b."vangMat", 0) AS "vangMat"
                        FROM exams e FULL OUTER JOIN bookings b
                          ON b."maTram" = e."maTram" AND b."idBacSi" = e."idBacSi"
                    )
                    SELECT t."tenTram" AS "nhom", nd."hoTen" AS "phanLoai", c."tong" AS "soLuotNguoi",
                           c."hoanTat" AS "soLuotKham", c."dangXuLy", c."daHuy", c."vangMat"
                    FROM combined c JOIN public."TRAMYTE" t ON t."maTram" = c."maTram"
                    LEFT JOIN public."BACSI" b ON b."idNguoiDung" = c."idBacSi"
                    LEFT JOIN public."NGUOIDUNG" nd ON nd."idNguoiDung" = b."idNguoiDung"
                    WHERE (:region = '' OR t."khuVuc" = :region)
                    ORDER BY t."tenTram", c."tong" DESC
                    """;
            default -> throw badRequest("Loại báo cáo không hợp lệ");
        };
        List<Object[]> results = entityManager.createNativeQuery(sql)
                .setParameter("from", from)
                .setParameter("to", to)
                .setParameter("region", blankToEmpty(region))
                .getResultList();
        List<Map<String, Object>> mapped = mapReportRows(results, normalized);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("type", normalized);
        response.put("from", from);
        response.put("to", to);
        response.put("rows", mapped);
        response.put("totalRows", mapped.size());
        response.put("note", normalized.equals("capacity")
                ? "Đã tổng hợp lượt khám, lượt hủy và trường hợp quá ngày hẹn chưa tiếp nhận. Lược đồ chưa lưu giờ đến thực tế nên chưa thể tính tỷ lệ đúng giờ."
                : normalized.equals("referrals")
                ? "Cơ sở tiếp nhận không có trường riêng trong lược đồ hiện tại; báo cáo phân nhóm theo lý do và chẩn đoán."
                : normalized.equals("coverage")
                ? "Lược đồ chưa có mẫu số dân số mục tiêu theo khu vực và nhóm tuổi; các số liệu thể hiện lượt/người đã khám, không phải tỷ lệ phần trăm bao phủ."
                : null);
        return response;
    }

    @Transactional
    public void saveReport(String type, String period, UUID managerId) {
        if (managerId == null) throw badRequest("Không xác định được tài khoản quản lý");
        entityManager.createNativeQuery("""
                INSERT INTO public."BAOCAOTHONGKE" ("maBaoCao", "loaiBaoCao", "kyBaoCao", "idQuanLy")
                VALUES (:id, :type, :period, :managerId)
                """)
                .setParameter("id", "BC-" + UUID.randomUUID())
                .setParameter("type", type)
                .setParameter("period", period)
                .setParameter("managerId", managerId)
                .executeUpdate();
    }

    private Object[] requireBatch(String maDot) {
        Object[] row = firstRow(entityManager.createNativeQuery("""
                SELECT "ngayBatDau", "ngayKetThuc", "trangThai" FROM public."DOTGIAMDINH" WHERE "maDot" = :maDot
                """).setParameter("maDot", maDot).getResultList());
        if (row == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đợt giám định");
        return row;
    }

    private Object[] requireEditableBatch(String maDot) {
        Object[] row = requireBatch(maDot);
        if (REVIEWED_BATCH.equals(String.valueOf(row[2]))) {
            throw badRequest("Đợt giám định đã hoàn tất nên không thể sửa");
        }
        return row;
    }

    private static Object[] firstRow(List<?> rows) {
        return rows.isEmpty() ? null : (Object[]) rows.get(0);
    }

    private static List<Map<String, Object>> mapRows(List<Object[]> rows, String... keys) {
        List<Map<String, Object>> result = new ArrayList<>(rows.size());
        for (Object[] row : rows) {
            Map<String, Object> item = new LinkedHashMap<>();
            for (int i = 0; i < keys.length && i < row.length; i++) item.put(keys[i], row[i]);
            result.add(item);
        }
        return result;
    }

    private static List<Map<String, Object>> mapReportRows(List<Object[]> rows, String type) {
        List<Map<String, Object>> mapped = new ArrayList<>(rows.size());
        for (Object[] row : rows) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("group", row[0]);
            item.put("category", row[1]);
            if ("settlement".equals(type)) {
                item.put("amount", row[2]);
                item.put("bhyt", row[3]);
                item.put("budget", row[4]);
                item.put("totalCases", row[5]);
                item.put("excludedCases", row[6]);
            } else if ("capacity".equals(type)) {
                item.put("total", row[2]);
                item.put("completed", row[3]);
                item.put("inProgress", row[4]);
                item.put("cancelled", row[5]);
                item.put("noShow", row[6]);
            } else {
                item.put("primaryValue", row[2]);
                item.put("secondaryValue", row[3]);
            }
            mapped.add(item);
        }
        return mapped;
    }

    private static String blankToEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
