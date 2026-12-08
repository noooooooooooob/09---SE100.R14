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
    private static final UUID NO_ID = new UUID(0L, 0L);

    private final ExamQuotaRepository quotaRepository;
    private final TramYTeRepository stationRepository;

    public ExamQuotaService(ExamQuotaRepository quotaRepository, TramYTeRepository stationRepository) {
        this.quotaRepository = quotaRepository;
        this.stationRepository = stationRepository;
    }

    @Transactional(readOnly = true)
    public List<ExamQuotaResponse> list() {
        return quotaRepository.findAllDetails();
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
        ChiTieuKham quota = quotaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy chỉ tiêu khám"));
        TramYTe station = validate(request, id);

        int used = quota.getSoLuongDaDat() != null ? quota.getSoLuongDaDat() : 0;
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
        TramYTe station = stationRepository.findById(stationCode)
                .orElseThrow(() -> new IllegalArgumentException("Trạm y tế không tồn tại"));
        long overlapping = quotaRepository.countOverlapping(
                stationCode, excludeId, request.startDate(), request.endDate());
        if (overlapping > 0) {
            throw new IllegalArgumentException(
                    "Trạm này đã có chỉ tiêu trùng khoảng thời gian. Hãy sửa chỉ tiêu đó hoặc chọn khoảng ngày khác");
        }
        return station;
    }

    private static void apply(ChiTieuKham quota, SaveExamQuotaRequest r, TramYTe station) {
        quota.setKyApDung(r.period().trim());
        quota.setMaTram(station.getMaTram());
        quota.setKhuVuc(station.getKhuVuc());
        quota.setSoLuongToiDa(r.limit());
        quota.setNgayBatDau(r.startDate());
        quota.setNgayKetThuc(r.endDate());
    }

    private ExamQuotaResponse loadDetail(UUID id) {
        return quotaRepository.findDetailById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy chỉ tiêu khám"));
    }
}
