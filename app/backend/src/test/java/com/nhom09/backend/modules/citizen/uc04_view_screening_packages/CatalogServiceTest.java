package com.nhom09.backend.modules.citizen.uc04_view_screening_packages;

import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.model.entity.*;
import com.nhom09.backend.common.model.enums.Gender;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.dto.response.CatalogResponse;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.CatalogRepository;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.PackageServiceRepository;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.service.CatalogService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CatalogServiceTest {
    @Mock CatalogRepository packages;
    @Mock PackageServiceRepository instructions;
    @Mock NguoiDungRepository users;
    @Mock NguoiDanRepository citizens;
    CatalogService service;
    UUID userId = UUID.randomUUID();
    @BeforeEach void setup() {
        service = new CatalogService(packages, instructions, users, citizens);
        var user = new NguoiDung(); user.setIdNguoiDung(userId);
        user.setNgaySinh(LocalDate.now().minusYears(45)); user.setGioiTinh(Gender.NU);
        var citizen = new NguoiDan(); citizen.setNhomDoiTuong("Người trưởng thành");
        when(users.findById(userId)).thenReturn(Optional.of(user));
        when(citizens.findById(userId)).thenReturn(Optional.of(citizen));
    }
    @Test void listOnlyReturnsActiveEligiblePackagesWithInstructionSummary() {
        var active = item("GENERAL"); var inactive = item("STOPPED"); inactive.setTrangThai("NGUNG_AP_DUNG");
        var male = item("MALE"); male.setGioiTinhApDung("NAM");
        when(packages.findAll(any(Sort.class))).thenReturn(List.of(active, inactive, male));
        when(instructions.findByMaGoiInOrderByMaChiDinhAsc(List.of("GENERAL"))).thenReturn(List.of(instruction()));
        var result = service.list(userId);
        assertEquals(1, result.packages().size());
        var summary = result.packages().getFirst();
        assertEquals("GENERAL", summary.code()); assertEquals(1, summary.serviceCount());
        assertEquals(List.of("Khám tổng quát"), summary.servicePreview());
        assertEquals(new BigDecimal("220000"), summary.coverageLimit());
    }
    @Test void detailIncludesMandatoryFlagAndPrice() {
        when(packages.findById("GENERAL")).thenReturn(Optional.of(item("GENERAL")));
        when(instructions.findByMaGoiInOrderByMaChiDinhAsc(List.of("GENERAL"))).thenReturn(List.of(instruction()));
        var detail = service.detail(userId, "GENERAL");
        assertEquals(1, detail.services().size()); assertTrue(detail.services().getFirst().mandatory());
        assertEquals(new BigDecimal("80000"), detail.services().getFirst().price());
    }
    @Test void blocksAnotherBookingButAllowsReschedulingTheCurrentOne() {
        when(packages.findById("GENERAL")).thenReturn(Optional.of(item("GENERAL")));
        when(packages.countActiveBookings(userId, "GENERAL", null)).thenReturn(1L);
        when(packages.countActiveBookings(userId, "GENERAL", "DK-CURRENT")).thenReturn(0L);

        assertTrue(service.detail(userId, "GENERAL").packageInfo().bookingPending());
        var blocked = assertThrows(ResponseStatusException.class, () -> service.requireCycleAvailable(userId, "GENERAL"));
        assertEquals(400, blocked.getStatusCode().value());
        assertDoesNotThrow(() -> service.requireCycleAvailable(userId, "GENERAL", "DK-CURRENT"));
    }
    @Test void directDetailOfAnIneligibleOrInactivePackageReturns404() {
        var wrongAge = item("YOUNG"); wrongAge.setDoTuoiApDung("0-17");
        when(packages.findById("YOUNG")).thenReturn(Optional.of(wrongAge));
        assertEquals(404, assertThrows(ResponseStatusException.class, () -> service.detail(userId, "YOUNG")).getStatusCode().value());
        var stopped = item("STOPPED"); stopped.setTrangThai("NGUNG_AP_DUNG");
        when(packages.findById("STOPPED")).thenReturn(Optional.of(stopped));
        assertEquals(404, assertThrows(ResponseStatusException.class, () -> service.detail(userId, "STOPPED")).getStatusCode().value());
        verifyNoInteractions(instructions);
    }
    @Test void unknownCodeReturns404WithoutReadingInstructions() {
        when(packages.findById("MISSING")).thenReturn(Optional.empty());
        assertEquals(404, assertThrows(ResponseStatusException.class, () -> service.detail(userId, "MISSING")).getStatusCode().value());
        verifyNoInteractions(instructions);
    }
    @Test void emptyCatalogDoesNotExecuteAnEmptyInQuery() {
        when(packages.findAll(any(Sort.class))).thenReturn(List.of());
        assertTrue(service.list(userId).packages().isEmpty()); verifyNoInteractions(instructions);
    }
    private GoiKham item(String code) {
        var item = new GoiKham(); item.setMaGoi(code); item.setTenGoi("Gói khám tổng quát");
        item.setTrangThai("DANG_AP_DUNG"); item.setDoTuoiApDung("40-49"); item.setGioiTinhApDung("NU");
        item.setNhomDoiTuongApDung("Người trưởng thành"); item.setChuKy(12); item.setDinhMucChiTra(new BigDecimal("220000")); return item;
    }
    private ChiDinhGoiKham instruction() {
        var item = new ChiDinhGoiKham(); item.setMaGoi("GENERAL"); item.setMaChiDinh("CD01"); item.setTenChiDinh("Khám tổng quát");
        item.setDonGia(new BigDecimal("80000")); item.setBatBuoc(true); return item;
    }
}
