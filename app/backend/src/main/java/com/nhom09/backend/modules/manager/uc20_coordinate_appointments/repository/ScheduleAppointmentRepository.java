package com.nhom09.backend.modules.manager.uc20_coordinate_schedules.repository;

import com.nhom09.backend.common.model.entity.PhieuDangKy;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

/** Repository riêng cho điều phối lịch (khác PhieuDangKyRepository của phần người dân). */
public interface ScheduleAppointmentRepository extends JpaRepository<PhieuDangKy, String> {

    /** Phiếu của một ca theo trạng thái, đăng ký muộn nhất đứng trước. */
    List<PhieuDangKy> findByIdCaKhamAndTrangThaiOrderByNgayTaoDesc(UUID idCaKham, String trangThai);
}
