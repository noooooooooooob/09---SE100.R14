package com.nhom09.backend.common.scheduling;

import com.nhom09.backend.common.model.entity.DinhMucBacSi;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Giới hạn lượt khám theo bác sĩ theo ngày (UC20): tối đa 50 lượt/bác sĩ/ngày,
 * quản lý có thể đặt thấp hơn cho từng ngày. Dùng chung cho đặt lịch (UC05) và điều phối (UC20).
 */
@Service
public class DoctorCapacityService {
    public static final int MAX_DAILY = 50;

    private final DinhMucBacSiRepository limitRepository;
    private final DoctorLoadRepository loadRepository;

    public DoctorCapacityService(DinhMucBacSiRepository limitRepository, DoctorLoadRepository loadRepository) {
        this.limitRepository = limitRepository;
        this.loadRepository = loadRepository;
    }

    public int dailyLimit(UUID doctorId, LocalDate date) {
        return limitRepository.findByIdBacSiAndNgayKham(doctorId, date)
                .map(DinhMucBacSi::getSoLuotToiDa)
                .map(v -> Math.min(v, MAX_DAILY))
                .orElse(MAX_DAILY);
    }

    public int bookedOnDay(UUID doctorId, LocalDate date) {
        return (int) loadRepository.sumBooked(doctorId, date);
    }

    /** Ném lỗi 400 nếu thêm {@code extra} lượt sẽ vượt định mức ngày của bác sĩ. */
    public void assertCanBook(UUID doctorId, LocalDate date, int extra, String message) {
        if (doctorId == null || date == null) {
            return;
        }
        if (bookedOnDay(doctorId, date) + extra > dailyLimit(doctorId, date)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
    }
}
