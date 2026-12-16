package com.nhom09.backend.modules.citizen.uc04_view_screening_packages.service;

import com.nhom09.backend.common.model.entity.GoiKham;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.dto.response.CatalogResponse;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.service.CatalogEligibility;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class CatalogEligibilityTest {
    private final CatalogResponse.Profile woman = new CatalogResponse.Profile(45, "NU", "Người trưởng thành", List.of());
    @ParameterizedTest
    @CsvSource({"40-49,40,true", "40–49,49,true", "40-49,50,false", "18-39,45,false",
        "60+,60,true", "60+,59,false", ">=40,40,true", "Dưới 18,18,false", "Dưới 18,17,true",
        "Từ 40 đến 49 tuổi,45,true", "Từ 18 tuổi trở lên,18,true", "<=18,18,true", ">40,40,false",
        "Mọi lứa tuổi,90,true", "49-40,45,false", "Theo chỉ định,45,false"})
    void checksAgeBoundariesAndUnknownRules(String rule, int age, boolean expected) {
        assertEquals(expected, CatalogEligibility.ageMatches(rule, age));
    }
    @Test void missingAgeDoesNotPassARestrictedPackage() {
        assertFalse(CatalogEligibility.ageMatches("40-49", null));
        assertTrue(CatalogEligibility.ageMatches(null, null));
    }
    @Test void checksAllEligibilityDimensionsAndNormalizesVietnameseGroups() {
        var item = item();
        item.setNhomDoiTuongApDung("Người cao tuổi; NGƯỜI TRƯỞNG THÀNH");
        assertTrue(CatalogEligibility.matches(item, woman));
        item.setNhomDoiTuongApDung("Người cao tuổi");
        assertFalse(CatalogEligibility.matches(item, woman));
        item.setNhomDoiTuongApDung(null);
        item.setGioiTinhApDung("Nam");
        assertFalse(CatalogEligibility.matches(item, woman));
        item.setGioiTinhApDung("NAM_NU");
        assertTrue(CatalogEligibility.matches(item, woman));
        item.setGioiTinhApDung("không xác định");
        assertFalse(CatalogEligibility.matches(item, woman));
    }
    @Test void inactiveUnknownStatusesAndMissingProfileAreNotTreatedAsEligible() {
        var item = item();
        item.setTrangThai("NGUNG_AP_DUNG");
        assertFalse(CatalogEligibility.matches(item, woman));
        item.setTrangThai(null);
        assertFalse(CatalogEligibility.matches(item, woman));
        item.setTrangThai("Đang áp dụng");
        assertTrue(CatalogEligibility.matches(item, woman));
        var unknown = new CatalogResponse.Profile(null, null, null, List.of("ngày sinh", "giới tính", "nhóm đối tượng"));
        assertFalse(CatalogEligibility.matches(item, unknown));
        item.setDoTuoiApDung(null); item.setGioiTinhApDung(null);
        assertTrue(CatalogEligibility.matches(item, unknown));
        item.setNhomDoiTuongApDung("Người trưởng thành");
        assertFalse(CatalogEligibility.matches(item, unknown));
    }
    private GoiKham item() {
        var item = new GoiKham(); item.setMaGoi("GENERAL"); item.setTrangThai("DANG_AP_DUNG");
        item.setDoTuoiApDung("40-49"); item.setGioiTinhApDung("Nữ"); return item;
    }
}
