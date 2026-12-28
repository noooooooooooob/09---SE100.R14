package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.identity.auth.dto.request.LoginRequest;
import com.nhom09.backend.common.identity.auth.service.AuthService;
import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.BacSi;
import com.nhom09.backend.common.model.entity.CaKham;
import com.nhom09.backend.common.model.entity.ChiDinhGoiKham;
import com.nhom09.backend.common.model.entity.GoiKham;
import com.nhom09.backend.common.model.entity.NguoiDan;
import com.nhom09.backend.common.model.entity.PhieuDangKy;
import com.nhom09.backend.common.model.entity.SoSucKhoe;
import com.nhom09.backend.common.model.entity.ThamSo;
import com.nhom09.backend.common.model.entity.TheBHYT;
import com.nhom09.backend.common.model.entity.ThuocBHYT;
import com.nhom09.backend.common.model.entity.TramYTe;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.CatalogRepository;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.PackageServiceRepository;
import com.nhom09.backend.modules.citizen.dashboard.CitizenInsuranceRepository;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenMedicineRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.CaKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.PhieuDangKyRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.repository.BacSiRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalTime;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:doctorworkflow;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "app.bhyt.gateway-mode=S1",
        "app.bootstrap.manager.identifier=",
        "app.jwt.secret=AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8="
})
@AutoConfigureMockMvc
class DoctorWorkflowTest {
    private static final String DOCTOR = "/api/v1/doctor";
    private static final String PASSWORD = "MatKhauKiemThu123!";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired DoctorContext context;
    @Autowired PasswordEncoder encoder;
    @Autowired AuthService auth;
    @Autowired AccountRepository accounts;
    @Autowired BacSiRepository doctors;
    @Autowired NguoiDanRepository citizens;
    @Autowired SoSucKhoeRepository records;
    @Autowired CatalogRepository catalog;
    @Autowired PackageServiceRepository indications;
    @Autowired CaKhamRepository shifts;
    @Autowired TramYTeRepository stations;
    @Autowired PhieuDangKyRepository bookings;
    @Autowired DoctorExamRepository exams;
    @Autowired CitizenInsuranceRepository insurance;
    @Autowired CitizenMedicineRepository medicines;
    @Autowired DoctorParameterRepository parameters;
    @Autowired JdbcTemplate db;

    @Test
    void usernameLoginAndEncounterFromCheckInToPublishedRecord() throws Exception {
        Fixture fixture = fixture("100000000001", true);
        String token = loginThroughHttp(fixture.doctorName().toUpperCase(java.util.Locale.ROOT));
        String citizenToken = auth.login(new LoginRequest(fixture.cccd(), PASSWORD)).token();
        String qrLookup = lookup("QR", fixture.qr());
        String cccdLookup = lookup("CCCD", fixture.cccd());

        mvc.perform(get(DOCTOR + "/appointments/today").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appointments[0].id").value(fixture.bookingCode()))
                .andExpect(jsonPath("$.appointments[0].status").value("WAITING"))
                .andExpect(jsonPath("$.appointments[0].cccd").doesNotExist());
        send(post(DOCTOR + "/reception/lookup"), token, cccdLookup)
                .andExpect(status().isOk()).andExpect(jsonPath("$.queueNumber").doesNotExist());
        send(post(DOCTOR + "/reception/lookup"), token, qrLookup)
                .andExpect(status().isOk()).andExpect(jsonPath("$.insuranceStatus").value("VERIFIED"));

        String checkedIn = send(post(DOCTOR + "/reception/check-in"), token, qrLookup)
                .andExpect(status().isOk()).andExpect(jsonPath("$.queueNumber").value(1))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andReturn().getResponse().getContentAsString();
        String code = json.readTree(checkedIn).get("examCode").asText();
        String exam = DOCTOR + "/exams/" + code;
        send(post(DOCTOR + "/reception/check-in"), token, cccdLookup)
                .andExpect(status().isOk()).andExpect(jsonPath("$.examCode").value(code))
                .andExpect(jsonPath("$.queueNumber").value(1));
        mvc.perform(get(exam + "/history").header("Authorization", bearer(token)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.bloodType").value("O+"))
                .andExpect(jsonPath("$.exams").isEmpty());

        ThamSo rules = new ThamSo();
        rules.setMaThamSo("UC27_RULES");
        rules.setTinhTrang(true);
        rules.setGiaTri("""
                [{"metric":"BMI","minInclusive":1,"riskLevel":2,"message":"Quy tắc giả lập."}]
                """);
        parameters.save(rules);
        send(put(exam + "/vitals"), token, """
                {"heightCm":160,"weightKg":64,"labResults":{"fasting-glucose":"5,5","ecg":"Mẫu"}}
                """)
                .andExpect(status().isOk()).andExpect(jsonPath("$.vitals.bmi").value(25))
                .andExpect(jsonPath("$.suggestedRiskLevel").value(2))
                .andExpect(jsonPath("$.labResults.length()").value(2));
        String unconfirmed = """
                {"riskLevel":3,"conclusion":"Kết luận nháp"}
                """;
        send(put(exam + "/conclusion/draft"), token, unconfirmed)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exam.riskLevel").doesNotExist())
                .andExpect(jsonPath("$.conclusion").doesNotExist())
                .andExpect(jsonPath("$.conclusionDraft.riskLevel").value(3));
        mvc.perform(get(exam).header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.conclusionDraft.conclusion").value("Kết luận nháp"));
        mvc.perform(get(DOCTOR + "/exams").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].riskLevel").doesNotExist());

        send(put(exam + "/prescription"), token, """
                {"items":[{"medicineCode":"THUOC-MAU","quantity":2,"dosage":"Mẫu","usage":"Mẫu","days":2}]}
                """).andExpect(status().isConflict());
        send(put(exam + "/referral"), token, """
                {"receivingFacility":"Nơi nhận mẫu","referralReason":"Lý do kiểm thử"}
                """).andExpect(status().isConflict());
        send(post(exam + "/complete"), token, """
                {"advice":"Tư vấn mẫu","confirmed":true,"noPrescription":true,"noReferral":true}
                """).andExpect(status().isConflict());
        send(put(exam + "/conclusion"), token, unconfirmed).andExpect(status().isBadRequest());

        String confirmed = """
                {"riskLevel":3,"adjustmentReason":"Đánh giá kiểm thử","conclusion":"Kết luận kiểm thử"}
                """;
        send(put(exam + "/conclusion"), token, confirmed)
                .andExpect(status().isOk()).andExpect(jsonPath("$.exam.riskLevel").value(3))
                .andExpect(jsonPath("$.conclusionDraft").doesNotExist());
        send(put(exam + "/conclusion/draft"), token, """
                {"riskLevel":4,"conclusion":"Bản nháp sửa lại"}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.exam.riskLevel").value(3))
                .andExpect(jsonPath("$.conclusion").value("Kết luận kiểm thử"))
                .andExpect(jsonPath("$.conclusionDraft.riskLevel").value(4));
        send(post(exam + "/complete"), token, """
                {"advice":"Tư vấn mẫu","confirmed":true,"noPrescription":true,"noReferral":true}
                """).andExpect(status().isConflict());
        send(put(exam + "/conclusion"), token, confirmed)
                .andExpect(status().isOk()).andExpect(jsonPath("$.conclusionDraft").doesNotExist());

        ThuocBHYT medicine = new ThuocBHYT();
        medicine.setMaThuoc("THUOC-MAU");
        medicine.setTenThuoc("Thuốc thử nghiệm");
        medicine.setDonViTinh("Viên");
        medicine.setDuocPhepKe(true);
        medicines.save(medicine);
        mvc.perform(get(DOCTOR + "/medicines").param("query", "thử").header("Authorization", bearer(token)))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].code").value("THUOC-MAU"));
        send(put(exam + "/prescription"), token, """
                {"items":[{"medicineCode":"THUOC-MAU","quantity":2,"dosage":"Mẫu","usage":"Mẫu","days":2}],
                  "instructions":"Đơn kiểm thử"}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.prescription.medicines[0].code").value("THUOC-MAU"));
        send(put(exam + "/referral"), token, """
                {"receivingFacility":"Nơi nhận mẫu","referralReason":"Lý do kiểm thử","clinicalProgress":"Diễn biến mẫu"}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.sendStatus").value("PENDING"));
        mvc.perform(get(DOCTOR + "/referrals").header("Authorization", bearer(token)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].examCode").value(code));
        mvc.perform(get("/api/v1/citizen/health-record").header("Authorization", bearer(citizenToken)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.exams").isEmpty());

        String completion = """
                {"advice":"Lời dặn kiểm thử","followUpScheduled":true,"followUpDate":"%s","followUpTime":"09:15","confirmed":true}
                """.formatted(context.today().plusDays(1));
        send(post(exam + "/complete"), token, completion)
                .andExpect(status().isOk()).andExpect(jsonPath("$.exam.status").value("HOAN_TAT"))
                .andExpect(jsonPath("$.followUps[0].time").value("09:15:00"));
        send(post(exam + "/complete"), token, completion)
                .andExpect(status().isOk()).andExpect(jsonPath("$.followUps.length()").value(1));
        assertThat(bookings.findById(fixture.bookingCode()).orElseThrow().getTrangThai()).isEqualTo("DA_KHAM");
        mvc.perform(get("/api/v1/citizen/health-record").header("Authorization", bearer(citizenToken)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.exams[0].code").value(code))
                .andExpect(jsonPath("$.exams[0].advice").value("Lời dặn kiểm thử"));
        mvc.perform(get("/api/v1/citizen/follow-ups").header("Authorization", bearer(citizenToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].examCode").value(code))
                .andExpect(jsonPath("$[0].date").value(context.today().plusDays(1).toString()))
                .andExpect(jsonPath("$[0].time").value("09:15:00"));
        send(put(exam + "/vitals"), token, "{\"heightCm\":161}")
                .andExpect(status().isConflict());

        var legacyExam = exams.findById(code).orElseThrow();
        legacyExam.setTrangThai("Đã khám");
        exams.save(legacyExam);
        mvc.perform(get("/api/v1/citizen/health-record").header("Authorization", bearer(citizenToken)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.exams[0].code").value(code));
    }

    @Test
    void generalScreeningSavesTypedResultsWithThePackageIndicationId() throws Exception {
        db.execute("""
            create table "DANHMUCCHIDINH" (
              "maDichVu" varchar(16) primary key, "tenChiDinh" varchar(150) not null,
              "kieuKetQua" varchar(20) not null, "dangApDung" boolean not null)
            """);
        db.update("""
            insert into "DANHMUCCHIDINH" values
              ('DV15', 'Xét nghiệm cơ bản', 'TEXT', true),
              ('DV10', 'Đo sinh hiệu', 'TEXT', true),
              ('DV11', 'Khám tổng quát', 'TEXT', true),
              ('DV13', 'Tư vấn sức khỏe', 'TEXT', true),
              ('DV09', 'Đo huyết áp', 'MULTI_VALUE', true),
              ('DV17', 'Xét nghiệm mỡ máu', 'MULTI_VALUE', true),
              ('DV01', 'Xét nghiệm đường huyết mao mạch', 'NUMBER', true),
              ('DV05', 'Xét nghiệm tìm máu ẩn trong phân', 'CHOICE', true),
              ('DV02', 'Tổng phân tích nước tiểu 10 thông số', 'MULTI_VALUE', true)
            """);
        Fixture fixture = fixture("100000000006", true);
        String packageCode = bookings.findById(fixture.bookingCode()).orElseThrow().getMaGoi();
        var general = catalog.findById(packageCode).orElseThrow();
        general.setTenGoi("Gói khám sức khỏe tổng quát");
        catalog.save(general);
        saveIndication(packageCode, "TQ-01", "Khám tổng quát");
        saveIndication(packageCode, "TQ-02", "Đo sinh hiệu");
        saveIndication(packageCode, "TQ-03", "Xét nghiệm cơ bản");
        saveIndication(packageCode, "TQ-04", "Tư vấn sức khỏe");
        var otherPackage = new GoiKham();
        otherPackage.setMaGoi("TQ-OUTSIDE");
        otherPackage.setTenGoi("Gói khác");
        catalog.save(otherPackage);
        saveIndication(otherPackage.getMaGoi(), "TQ-OUT", "Xét nghiệm cơ bản");

        String token = loginThroughHttp(fixture.doctorName());
        String received = send(post(DOCTOR + "/reception/check-in"), token, lookup("CCCD", fixture.cccd()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String path = DOCTOR + "/exams/" + json.readTree(received).get("examCode").asText();
        mvc.perform(get(path).header("Authorization", bearer(token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.indications.length()").value(4))
                .andExpect(jsonPath("$.indications[1].resultType").value("TEXT"))
                .andExpect(jsonPath("$.indications[2].maChiDinh").value("TQ-03"))
                .andExpect(jsonPath("$.indications[2].resultType").value("TEXT"));

        String basicResult = """
                {"heightCm":165,"weightKg":60,"indicationResults":{"TQ-03":{"result":"Kết quả kiểm thử tổng quát"}}}
                """;
        send(put(path + "/vitals"), token, basicResult).andExpect(status().isOk())
                .andExpect(jsonPath("$.labResults[0].maChiDinh").value("TQ-03"))
                .andExpect(jsonPath("$.labResults[0].fieldCode").value("result"));
        send(put(path + "/vitals"), token, basicResult).andExpect(status().isOk())
                .andExpect(jsonPath("$.labResults.length()").value(1));
        send(put(path + "/vitals"), token, """
                {"heightCm":170,"indicationResults":{"TQ-03":{"result":"Không được ghi"},"TQ-OUT":{"result":"Sai gói"}}}
                """).andExpect(status().isBadRequest());
        mvc.perform(get(path).header("Authorization", bearer(token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.vitals.heightCm").value(165))
                .andExpect(jsonPath("$.labResults[0].value").value("Kết quả kiểm thử tổng quát"));

        saveIndication(packageCode, "TQ-05", "Xét nghiệm đường huyết mao mạch");
        saveIndication(packageCode, "TQ-06", "Xét nghiệm tìm máu ẩn trong phân");
        saveIndication(packageCode, "TQ-07", "Tổng phân tích nước tiểu 10 thông số");
        send(put(path + "/vitals"), token, """
                {"indicationResults":{"TQ-05":{"result":"văn bản"},"TQ-06":{"result":"Âm tính"}}}
                """).andExpect(status().isBadRequest());
        send(put(path + "/vitals"), token, """
                {"indicationResults":{"TQ-06":{"result":"Không có trong danh sách"}}}
                """).andExpect(status().isBadRequest());
        send(put(path + "/vitals"), token, """
                {"heightCm":165,"weightKg":60,"indicationResults":{
                "TQ-05":{"result":"5,2"},"TQ-06":{"result":"Âm tính"},"TQ-07":{"ph":"6","leukocytes":"Âm tính"}}}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.labResults.length()").value(5));
        send(put(path + "/vitals"), token, """
                {"heightCm":165,"weightKg":60,"indicationResults":{"TQ-07":{"ph":"6,5"},"TQ-06":null}}
                """).andExpect(status().isOk()).andExpect(jsonPath("$.labResults.length()").value(3));

        db.update("update \"DANHMUCCHIDINH\" set \"kieuKetQua\"='NUMBER' where \"maDichVu\"='DV15'");
        mvc.perform(get(path).header("Authorization", bearer(token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.indications[2].resultType").value("NUMBER"));
        send(put(path + "/vitals"), token, basicResult).andExpect(status().isBadRequest());

        var archived = indications.findById("TQ-03").orElseThrow();
        archived.setDangApDung(false);
        indications.save(archived);
        mvc.perform(get(path).header("Authorization", bearer(token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.indications.length()").value(6))
                .andExpect(jsonPath("$.labResults[?(@.maChiDinh == 'TQ-03')].value").value("Kết quả kiểm thử tổng quát"));

        saveIndication(packageCode, "TQ-08", "Đo huyết áp");
        saveIndication(packageCode, "TQ-09", "Xét nghiệm mỡ máu");
        mvc.perform(get(path).header("Authorization", bearer(token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.indications[6].fields[0].code").value("systolic"))
                .andExpect(jsonPath("$.indications[6].fields[1].unit").value("mmHg"))
                .andExpect(jsonPath("$.indications[7].fields[3].code").value("triglycerides"));
        send(put(path + "/vitals"), token, """
                {"indicationResults":{"TQ-08":{"systolic":"văn bản"}}}
                """).andExpect(status().isBadRequest());
        send(put(path + "/vitals"), token, """
                {"indicationResults":{"TQ-08":{"systolic":"120","diastolic":"80"},
                 "TQ-09":{"total-cholesterol":"4,2","hdl":"1,6","ldl":"2,1","triglycerides":"1,0"}}}
                """).andExpect(status().isOk());
        mvc.perform(get(path).header("Authorization", bearer(token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.labResults[?(@.maChiDinh == 'TQ-08' && @.fieldCode == 'diastolic')].value").value("80"))
                .andExpect(jsonPath("$.labResults[?(@.maChiDinh == 'TQ-09' && @.fieldCode == 'hdl')].value").value("1.6"));
    }

    private void saveIndication(String packageCode, String id, String name) {
        var item = new ChiDinhGoiKham();
        item.setMaGoi(packageCode);
        item.setMaChiDinh(id);
        item.setTenChiDinh(name);
        indications.save(item);
    }

    @Test
    void staleQrAndOutOfScopeAccessDoNotChangeBooking() throws Exception {
        Fixture fixture = fixture("100000000002", false);
        Fixture otherDoctor = fixture("100000000003", true);
        String token = auth.login(new LoginRequest(fixture.doctorName(), PASSWORD)).token();
        String outsiderToken = auth.login(new LoginRequest(otherDoctor.doctorName(), PASSWORD)).token();
        String citizenToken = auth.login(new LoginRequest(fixture.cccd(), PASSWORD)).token();

        mvc.perform(get(DOCTOR + "/appointments/today").header("Authorization", bearer(citizenToken)))
                .andExpect(status().isForbidden());
        send(post(DOCTOR + "/reception/lookup"), outsiderToken, lookup("QR", fixture.qr()))
                .andExpect(status().isNotFound());
        send(post(DOCTOR + "/reception/check-in"), token, lookup("QR", fixture.qr()))
                .andExpect(status().isServiceUnavailable());

        PhieuDangKy appointment = bookings.findById(fixture.bookingCode()).orElseThrow();
        appointment.setMaQRHenKham("new-" + fixture.qr());
        bookings.save(appointment);
        send(post(DOCTOR + "/reception/check-in"), token, lookup("QR", fixture.qr()))
                .andExpect(status().isNotFound());
        PhieuDangKy unchanged = bookings.findById(fixture.bookingCode()).orElseThrow();
        assertThat(unchanged.getTrangThai()).isEqualTo("DA_DAT");
        assertThat(unchanged.getSoThuTu()).isNull();
    }

    @Test
    void simultaneousCheckInsInOneStationReceiveDifferentQueueNumbers() throws Exception {
        Fixture first = fixture("100000000004", true);
        Fixture second = fixture("100000000005", true);
        PhieuDangKy firstBooking = bookings.findById(first.bookingCode()).orElseThrow();
        PhieuDangKy secondBooking = bookings.findById(second.bookingCode()).orElseThrow();
        secondBooking.setIdCaKham(firstBooking.getIdCaKham());
        bookings.save(secondBooking);
        String token = auth.login(new LoginRequest(first.doctorName(), PASSWORD)).token();
        CountDownLatch start = new CountDownLatch(1);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var firstResult = workers.submit(() -> checkInAndReadQueue(token, first.qr(), start));
            var secondResult = workers.submit(() -> checkInAndReadQueue(token, second.qr(), start));
            start.countDown();
            assertThat(java.util.List.of(firstResult.get(15, TimeUnit.SECONDS), secondResult.get(15, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(1, 2);
        }
    }

    private int checkInAndReadQueue(String token, String qr, CountDownLatch start) throws Exception {
        if (!start.await(5, TimeUnit.SECONDS)) throw new IllegalStateException("Check-in test did not start");
        String body = send(post(DOCTOR + "/reception/check-in"), token, lookup("QR", qr))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("queueNumber").asInt();
    }

    private Fixture fixture(String cccd, boolean verifiedInsurance) {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        TramYTe station = new TramYTe();
        station.setMaTram("TRAM-" + suffix);
        station.setTenTram("Trạm thử nghiệm");
        stations.save(station);
        String doctorName = "bacsi-" + suffix;
        Account doctorAccount = accounts.save(new Account(doctorName, "Bác sĩ thử nghiệm", encoder.encode(PASSWORD), Role.BAC_SI));
        BacSi doctor = new BacSi();
        doctor.setIdNguoiDung(doctorAccount.getNguoiDung().getIdNguoiDung());
        doctor.setMaBacSi("BS-" + suffix);
        doctor.setMaTram(station.getMaTram());
        doctors.save(doctor);

        Account citizenAccount = accounts.save(new Account(cccd, "Người dân thử nghiệm", encoder.encode(PASSWORD), Role.NGUOI_DAN));
        UUID patientId = citizenAccount.getNguoiDung().getIdNguoiDung();
        NguoiDan patient = new NguoiDan();
        patient.setIdNguoiDung(patientId);
        patient.setCccd(cccd);
        citizens.save(patient);
        SoSucKhoe record = new SoSucKhoe();
        record.setMaSo("SSK-" + cccd);
        record.setIdNguoiDan(patientId);
        record.setNhomMau("O+");
        records.save(record);
        if (verifiedInsurance) {
            TheBHYT card = new TheBHYT();
            card.setIdNguoiDan(patientId);
            card.setMaTheBHYT("THE-" + suffix);
            card.setNgayHetHan(context.today().plusDays(10));
            card.setTrangThaiDoiSoat("Đã đối soát hợp lệ");
            insurance.save(card);
        }

        CaKham shift = new CaKham();
        shift.setIdBacSi(doctor.getIdNguoiDung());
        shift.setMaTram(station.getMaTram());
        shift.setNgayKham(context.today());
        shift.setGioBatDau(LocalTime.of(9, 0));
        shift.setGioKetThuc(LocalTime.of(10, 0));
        shifts.save(shift);
        GoiKham screening = new GoiKham();
        screening.setMaGoi("GOI-" + suffix);
        screening.setTenGoi("Gói thử nghiệm");
        catalog.save(screening);
        PhieuDangKy booking = new PhieuDangKy();
        booking.setMaPhieuDK("DK-" + suffix);
        booking.setMaQRHenKham("QR-" + suffix);
        booking.setNgayTao(context.now());
        booking.setMaGoi(screening.getMaGoi());
        booking.setIdCaKham(shift.getIdCaKham());
        booking.setIdNguoiDan(patientId);
        booking.setTrangThai("DA_DAT");
        bookings.save(booking);
        return new Fixture(doctorName, cccd, booking.getMaPhieuDK(), booking.getMaQRHenKham());
    }

    private String loginThroughHttp(String username) throws Exception {
        String body = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new LoginRequest(username, PASSWORD))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("BAC_SI"))
                .andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }

    private String lookup(String method, String value) {
        return json.writeValueAsString(new DoctorReceptionDtos.Lookup(DoctorReceptionDtos.LookupMethod.valueOf(method), value));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, String body) throws Exception {
        return mvc.perform(request.header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private record Fixture(String doctorName, String cccd, String bookingCode, String qr) {}
}
