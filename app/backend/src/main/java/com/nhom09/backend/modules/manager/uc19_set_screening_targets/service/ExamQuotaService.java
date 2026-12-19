package com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.service;

import com.nhom09.backend.common.model.entity.ChiTieuKham;
import com.nhom09.backend.common.model.entity.TramYTe;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.dto.ExamQuotaResponse;
import com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.dto.SaveExamQuotaRequest;
import com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.repository.ExamQuotaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

/** UC19 – Thiết lập chỉ tiêu khám: hạn ngạch khám miễn phí theo trạm và khoảng ngày. */
@Service
public class ExamQuotaService {
    @org.springframework.beans.factory.annotation.Autowired
    private com.nhom09.backend.modules.manager.service.ManagerScope scope;

    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbc;

    private static final UUID NO_ID = new UUID(0L, 0L);

    private final ExamQuotaRepository quotaRepository;
    private final TramYTeRepository stationRepository;

    public ExamQuotaService(ExamQuotaRepository quotaRepository, TramYTeRepository stationRepository) {
        this.quotaRepository = quotaRepository;
        this.stationRepository = stationRepository;
    }

    @Transactional(readOnly = true)
    public List<ExamQuotaResponse> list() {
        return quotaRepository.findAllDetails().stream().filter(q -> scope.stations().contains(q.stationCode())).toList();
    }

    @Transactional
    public ExamQuotaResponse create(SaveExamQuotaRequest request) {
        TramYTe station = validate(request, NO_ID);

        ChiTieuKham quota = new ChiTieuKham();
        quota.setSoLuongDaDat(0);
        apply(quota, request, station);
        ChiTieuKham saved = quotaRepository.save(quota);
        return loadDetail(saved.getMaChiTieu());
    }

    @Transactional
    public ExamQuotaResponse update(UUID id, SaveExamQuotaRequest request) {
        jdbc.queryForList("select 1 from \"CHITIEUKHAM\" where \"maChiTieu\"=? for update", id);
        ChiTieuKham quota = quotaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy chỉ tiêu khám"));
        scope.check(quota.getMaTram());
        TramYTe station = validate(request, id);
        var current = loadDetail(id);
        if (current.actual() > 0) {
            if (!request.startDate().equals(current.startDate()) || !request.endDate().equals(current.endDate())
                    || !area(request).equals(java.util.Objects.toString(current.area(), "")))
                throw new IllegalArgumentException("Không thể đổi kỳ ngày hoặc địa bàn khi đã có lịch");
        }
        if (current.actual() > request.limit()) throw new IllegalArgumentException("Hạn ngạch thấp hơn số phiếu thực tế");

        int used = Math.toIntExact(current.actual());
        quota.setSoLuongDaDat(used);
        if (request.limit() < used) {
            throw new IllegalArgumentException(
                    "Hạn ngạch không được nhỏ hơn số lượt đã dùng (" + used + ")");
        }
        if (used > 0 && !request.stationCode().trim().equals(quota.getMaTram())) {
            throw new IllegalArgumentException("Không thể đổi trạm của chỉ tiêu đã có lượt đặt lịch");
        }

        apply(quota, request, station);
        quotaRepository.save(quota);
        return loadDetail(id);
    }

    /** Kiểm tra dữ liệu dùng chung, trả về trạm y tế đã chọn. */
    private TramYTe validate(SaveExamQuotaRequest request, UUID excludeId) {
        if (request.startDate().isAfter(request.endDate())) {
            throw new IllegalArgumentException("Từ ngày phải trước hoặc bằng Đến ngày");
        }
        String stationCode = request.stationCode().trim();
        scope.check(stationCode);
        jdbc.queryForList("select 1 from \"TRAMYTE\" where \"maTram\"=? for update", stationCode);
        if (request.period().trim().isEmpty()) throw new IllegalArgumentException("Cần nhập kỳ áp dụng");
        var years = java.util.regex.Pattern.compile("(?<![0-9])(?:19|20)[0-9]{2}(?![0-9])").matcher(request.period());
        while (years.find()) {
            int year = Integer.parseInt(years.group());
            if (year < request.startDate().getYear() || year > request.endDate().getYear())
                throw new IllegalArgumentException("Năm trong tên kỳ nằm ngoài khoảng ngày");
        }
        TramYTe station = stationRepository.findById(stationCode)
                .orElseThrow(() -> new IllegalArgumentException("Trạm y tế không tồn tại"));
        long overlapping = quotaRepository.countOverlapping(
                stationCode, area(request).equals(station.getKhuVuc()) ? "" : area(request), station.getKhuVuc(), excludeId, request.startDate(), request.endDate());
        if (overlapping > 0) {
            throw new IllegalArgumentException(
                    "Trạm này đã có chỉ tiêu trùng khoảng thời gian. Hãy sửa chỉ tiêu đó hoặc chọn khoảng ngày khác");
        }
        return station;
    }

    private static String area(SaveExamQuotaRequest request) {
        return java.util.Objects.toString(request.area(), "").trim();
    }

    private static void apply(ChiTieuKham quota, SaveExamQuotaRequest r, TramYTe station) {
        quota.setKyApDung(r.period().trim());
        quota.setMaTram(station.getMaTram());
        quota.setKhuVuc(area(r));
        quota.setSoLuongToiDa(r.limit());
        quota.setNgayBatDau(r.startDate());
        quota.setNgayKetThuc(r.endDate());
    }

    private ExamQuotaResponse loadDetail(UUID id) {
        return quotaRepository.findDetailById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy chỉ tiêu khám"));
    }
}
