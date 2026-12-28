package com.nhom09.backend.modules.manager;

import com.nhom09.backend.common.identity.auth.dto.request.LoginRequest;
import com.nhom09.backend.common.identity.auth.service.AuthService;
import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** PostgreSQL-specific SQL, request-scoped authorization and the full JWT filter chain. */
@SpringBootTest(properties={"manager.s1.url=","manager.s1.token=","app.bootstrap.manager.password="})
@EnabledIfEnvironmentVariable(named="RUN_MANAGER_DB_CHECK",matches="true")
@EnabledIfEnvironmentVariable(named="SPRING_DATASOURCE_URL",matches="jdbc:postgresql://(127[.]0[.]0[.]1|localhost):[0-9]+/.*")
@AutoConfigureMockMvc
@Transactional
class ManagerWorkflowTest {
    private static final String ROOT="/api/v1/manager/";
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate db;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder encoder;
    @Autowired AuthService auth;
    String token;

    @BeforeEach
    void setup() {
        var actor=accounts.saveAndFlush(new Account("ut.manager","Quản lý mẫu",encoder.encode("test-only"),Role.QUAN_LY));
        db.update("""
            insert into "QUANLY" ("idNguoiDung","maQuanLy","phamViQuanLy") values (?,'UTMANAGER','UT1')
            """,actor.getNguoiDung().getIdNguoiDung());
        token=auth.login(new LoginRequest("ut.manager","test-only")).token();
        db.execute("""
            insert into "TRAMYTE" ("maTram","tenTram","khuVuc") values ('UT1','Trạm 1','Khu 1'),('UT2','Trạm 2','Khu 2');
            insert into "CHITIEUKHAM" ("maTram","kyApDung","soLuongToiDa","soLuongDaDat","ngayBatDau","ngayKetThuc")
              values ('UT1','Năm 2026',5,0,'2026-01-01','2026-12-31');
            insert into "GOIKHAM" ("maGoi","tenGoi","trangThai","dinhMucChiTra","gioiTinhApDung","doTuoiApDung","chuKy")
              values ('UTX','Gói thử','Đang áp dụng',120000,'Nam/Nữ','18+',12);
            insert into "DANHMUCCHIDINH" ("maDichVu","tenChiDinh","kieuKetQua","dangApDung") values
                ('DV03','Đo điện tim ECG','TEXT',true), ('DV09','Đo huyết áp','UNSPECIFIED',true)
                on conflict ("maDichVu") do update set "dangApDung"=true;
            insert into "CHIDINHGOIKHAM" ("maChiDinh","maGoi","tenChiDinh","donGia","batBuoc") values ('UTCD','UTX','Mẫu',10000,true);
            """);
        var doctor=accounts.saveAndFlush(new Account("ut.doctor","Bác sĩ thử",encoder.encode("test-only"),Role.BAC_SI));
        db.update("""
            insert into "BACSI" ("idNguoiDung","maTram","maBacSi","soChungChi","chuyenKhoa","trangThaiHanhNghe")
              values (?,'UT1','UTBS','UTCC','Nội','Đang hoạt động')
            """,doctor.getNguoiDung().getIdNguoiDung());
        db.execute("""
            DO $$
            DECLARE
             b uuid; q uuid; shift uuid; account uuid; patient uuid;
            BEGIN
             select "idNguoiDung" into b from "BACSI" where "maBacSi"='UTBS';
             select "maChiTieu" into q from "CHITIEUKHAM" where "maTram"='UT1';
             insert into "CAKHAM" ("maTram","idBacSi","ngayKham","gioBatDau","gioKetThuc","soLuotDaDat")
             values ('UT1',b,'2026-12-01','00:00','09:00',3) returning "idCaKham" into shift;
             for i in 1..3 loop
             insert into "TAIKHOAN" ("tenDangNhap","matKhauHash","trangThai","vaiTro") values ('ut-citizen-'||i,'disabled','Khóa','NGUOI_DAN') returning "idTaiKhoan" into account;
             insert into "NGUOIDUNG" ("hoTen","idTaiKhoan","ngaySinh","gioiTinh") values ('Người thử '||i,account,'1990-09-08','Nam') returning "idNguoiDung" into patient;
             insert into "NGUOIDAN" ("idNguoiDung","cccd","diaChiThuongTru") values (patient,'91929010000'||i,'Thôn Mẫu');
             insert into "SOSUCKHOE" ("idNguoiDan","maSo") values (patient,'UTSO'||i);
             insert into "PHIEUDANGKY" ("idNguoiDan","maPhieuDK","trangThai","maGoi","idCaKham","maChiTieu")
             values (patient,'UTDK'||i,'DA_KHAM','UTX',shift,q);
             insert into "PHIEUKHAM" ("maPhieuKham","maPhieuDK","maTram","idBacSi","maGoi","maSo","trangThai","ngayKham","mucNguyCoXacNhan","chanDoanSoBo","ketLuan")
             values ('UTPK'||i,'UTDK'||i,'UT1',b,'UTX','UTSO'||i,'HOAN_TAT','2026-12-01 00:05+07',case when i=1 then 3 else 4 end,'Nhóm mẫu '||i,'Kết luận mẫu');
             end loop;
             insert into "PHIEUKHAM" ("maPhieuKham","maTram","idBacSi","maGoi","maSo","trangThai","ngayKham","mucNguyCoXacNhan")
             values ('UTLATE','UT1',b,'UTX','UTSO3','HOAN_TAT','2026-12-02 10:00+07',1),
             ('UTPRIOR','UT2',b,'UTX','UTSO3','HOAN_TAT','2026-04-02 10:00+07',2);
            END $$;
            """);
    }

    private JsonNode call(MockHttpServletRequestBuilder request,int code) throws Exception {
        var response=mvc.perform(request.header("Authorization","Bearer "+token).contentType("application/json"))
                .andExpect(status().is(code)).andReturn().getResponse();
        return json.readTree(response.getContentAsByteArray());
    }

    @Test void missingProfileDeniesManagerEvenWithAValidSession() throws Exception {
        db.update("delete from \"QUANLY\" where \"maQuanLy\"='UTMANAGER'");
        for (String route : new String[]{"health-stations","screening-packages","exam-quotas",
                "review/batches","settlements","risks/filters"})
            call(get(ROOT+route),403);
        call(post(ROOT+"reports/history").content("""
            {"type":"coverage","station":"UT1","from":"2026-12-01","to":"2026-12-01"}
            """),403);
        call(post(ROOT+"review/batches").content("""
            {"station":"UT1","from":"2026-12-01","to":"2026-12-01","name":"UT"}
            """),403);
    }

    @Test void globalProfileOwnsBothBatchAndReportHistory() throws Exception {
        db.update("update \"QUANLY\" set \"phamViQuanLy\"='Toàn hệ thống' where \"maQuanLy\"='UTMANAGER'");
        assertTrue(call(get(ROOT+"health-stations"),200).size()>=2);
        var id=batch();
        call(post(ROOT+"reports/history").content("""
            {"type":"coverage","station":"UT1","from":"2026-12-01","to":"2026-12-01"}
            """),200);
        assertEquals(1,db.queryForObject("""
            select count(*) from "QUANLY" q
            join "DOTGIAMDINH" d on d."idQuanLy"=q."idNguoiDung"
            join "BAOCAOTHONGKE" b on b."idQuanLy"=q."idNguoiDung"
            where q."maQuanLy"='UTMANAGER' and d."maDot"=? and b."loaiBaoCao"='coverage'
            """,Integer.class,id));
    }

    @Test void sessionAndStationBoundary() throws Exception {
        assertEquals(1,call(get(ROOT+"health-stations"),200).size());
        call(get(ROOT+"risks?station=UT2"),403);
        call(get(ROOT+"exam-shifts?date=2026-12-01&stationCode=UT2"),403);
        db.update("update \"QUANLY\" set \"phamViQuanLy\"='khong-ton-tai' where \"maQuanLy\"='UTMANAGER'");
        call(get(ROOT+"settlements"),403);
        call(post("/api/v1/auth/logout"),204);
        accounts.flush();
        call(get(ROOT+"risks"),401);
    }

    @Test void passwordChangeInvalidatesOldToken() throws Exception {
        call(post("/api/v1/auth/change-password").content("""
            {"currentPassword":"test-only","newPassword":"new-test-only"}
            """),200);
        accounts.flush();
        call(get(ROOT+"health-stations"),401);
    }

    @Test void editDoctorAndAssignUnassignedOnlyAsGlobalManager() throws Exception {
        db.update("update \"BACSI\" set \"maTram\"=null where \"maBacSi\"='UTBS'");
        assertTrue(call(get(ROOT+"doctor-accounts?keyword=UTBS"),200).get("content").isEmpty());
        db.update("update \"QUANLY\" set \"phamViQuanLy\"='*' where \"maQuanLy\"='UTMANAGER'");
        var row=call(get(ROOT+"doctor-accounts?keyword=UTBS&status=HOAT_DONG"),200).get("content").get(0);
        String url=ROOT+"doctor-accounts/"+row.get("id").asString();
        String body="""
            {"fullName":"Cập nhật","phoneNumber":"84900123456","ngaySinh":"1991-11-20","gioiTinh":"NU",
             "maTram":"UT2","chuyenKhoa":"Nội","soChungChi":"UTNEW","reason":"Gán trạm"}
            """;
        call(patch(url).content(body.replace("Gán trạm","")),400);
        var saved=call(patch(url).content(body),200);
        assertEquals("UT2",saved.get("maTram").asString());
        assertEquals("0900123456",saved.get("phoneNumber").asString());
        assertEquals("NU",saved.get("gioiTinh").asString());
        assertEquals("1991-11-20",saved.get("ngaySinh").asString());
        assertEquals("UTNEW",saved.get("soChungChi").asString());
        assertEquals("Cập nhật",saved.get("fullName").asString());
        call(patch(url).content(body.replace("1991-11-20","2099-11-20")),400);
    }

    @Test void doctorWithFutureShiftsCannotBeLocked() throws Exception {
        String body="""
            {"fullName":"Bác sĩ thử","phoneNumber":"0901110002","ngaySinh":"1990-10-01","gioiTinh":"NAM",
             "identifier":"test.bacsi","maBacSi":"UTNEWDOC","password":"test-only","maTram":"UT1",
             "soChungChi":"UTTESTCERT","chuyenKhoa":"Nội"}
            """;
        call(post(ROOT+"doctor-accounts").content(body.replace("\"NAM\"","null")),400);
        var created=call(post(ROOT+"doctor-accounts").content(body),201);
        var key=db.queryForObject("select \"idNguoiDung\" from \"BACSI\" where \"maBacSi\"='UTNEWDOC'",java.util.UUID.class);
        String slot="""
            {"stationCode":"UT1","doctorId":"%s","date":"%s","startTime":"07:30","endTime":"09:00"}
            """.formatted(key,java.time.LocalDate.now().plusDays(3));
        call(post(ROOT+"exam-shifts").content(slot.replace("07:30","07:35")),400);
        call(post(ROOT+"exam-shifts").content(slot),201);
        call(post(ROOT+"exam-shifts").content(slot),409);
        call(post(ROOT+"exam-shifts").content(slot.replace("07:30","09:00").replace("\"endTime\":\"09:00\"","\"endTime\":\"10:30\"")),201);
        call(patch(ROOT+"doctor-accounts/"+created.get("id").asString()+"/lock").content("{\"reason\":\"Test\"}"),400);
    }

    @Test void preserveIndicationKeysAndRejectEmptyActivation() throws Exception {
        db.update("update \"QUANLY\" set \"phamViQuanLy\"='*' where \"maQuanLy\"='UTMANAGER'");
        var path=ROOT+"screening-packages/UTX";
        String body="""
            {"name":"Gói thử","gender":"ALL","cycleMonths":12,"coverageLimit":50000,"indications":[%s]}
            """;
        String item="""
            {"id":"UTCD","name":"Mẫu","price":20000,"mandatory":false}
            """;
        call(put(path).content(body.formatted(item+","+item)),400);
        call(put(path).content(body.formatted(item.replace("UTCD","wrong"))),400);
        call(put(path).content(body.formatted("")),400);
        var saved=call(put(path).content(body.formatted(item)),200).get("indications").get(0);
        assertEquals("UTCD",saved.get("id").asString());
        assertEquals(20000,saved.get("price").asInt());
        call(patch(path+"/deactivate"),200);
        call(put(path).content(body.formatted("")),200);
        call(patch(path+"/activate"),400);
        assertTrue(call(get(ROOT+"screening-packages/catalog"),200).get("groups").size()>=7);
    }

    @Test void doctorStatusAndStation() throws Exception {
        var row=call(get(ROOT+"doctor-accounts"),200).get("content").get(0);
        var url=ROOT+"doctor-accounts/"+row.get("id").asString();
        for (String change:new String[]{"lock","unlock"}) {
            var updated=call(patch(url+"/"+change).content("{\"reason\":\"Kiểm thử\"}"),200);
            assertEquals(change.equals("lock")?"KHOA":"HOAT_DONG",updated.get("status").asString());
        }
        db.update("update \"QUANLY\" set \"phamViQuanLy\"='UT1,UT2' where \"maQuanLy\"='UTMANAGER'");
        var moved=call(patch(url+"/station").content("""
            {"stationCode":"UT2","reason":"Điều chuyển sau khi hết ca"}
            """),200);
        assertEquals("UT2",moved.get("maTram").asString());
        call(patch(url+"/lock").content("{\"reason\":\"\"}"),400);
    }

    @Test void noBulkApprovalOfIncompleteEvidence() throws Exception {
        var path=ROOT+"review/batches/"+batch();
        var results=call(get(path+"/records"),200);
        for (var row:results) assertTrue(row.get("biGanCo").asBoolean());
        call(post(path+"/approve-unflagged").content(json.writeValueAsString(
                java.util.List.of(results.get(0).get("id").asString()))),400);
    }

    @Test void latestRiskVietnamDateAndDistinctCoverage() throws Exception {
        var list=call(get(ROOT+"risks?station=UT1"),200);
        assertEquals(2,list.size());
        assertFalse(list.get(0).has("cccd"));
        assertEquals("UTPK2",call(get(ROOT+"risks?level=4"),200).get(0).get("maPhieuKham").asString());
        var query=ROOT+"reports?station=UT1&from=2026-12-01&to=2026-12-01&type=";
        for (var type:new String[]{"disease","capacity","settlement","referrals","errors"}) call(get(query+type),200);
        var row=call(get(query+"coverage"),200).get("rows").get(0);
        assertFalse(row.has("rate"));
        assertEquals(3,row.get("primaryValue").asInt());
        call(get(ROOT+"reports?type=disease&from=2026-01-01&to=2099-01-01"),400);
    }

    @Test void quotaAndScheduleUseActualBookings() throws Exception {
        var q=call(get(ROOT+"exam-quotas"),200).get(0);
        assertEquals(3,q.get("actual").asInt());
        var schedule=call(get(ROOT+"schedule-coordination?date=2026-12-01"),200);
        assertEquals(3,schedule.get("summary").get("booked").asInt());
        call(put(ROOT+"exam-quotas/"+q.get("id").asString()).content("""
            {"period":"Năm 2026","stationCode":"UT1","area":"","limit":4,"startDate":"2026-01-01","endDate":"2026-10-31"}
            """),400);
    }

    @Test void readApisWorkWithoutExtensions() throws Exception {
        var packages=call(get(ROOT+"screening-packages"),200);
        assertFalse(packages.isEmpty());
        assertTrue(call(get(ROOT+"screening-packages?keyword=NO_MATCH_U9"),200).isEmpty());
        var empty=call(get(ROOT+"schedule-coordination?date=2001-01-01"),200);
        assertTrue(empty.get("doctors").isEmpty());
        call(get(ROOT+"review/batches"),200);
        call(get(ROOT+"settlements"),200);
        call(post(ROOT+"reports/history").content("""
            {"type":"coverage","station":"UT1","from":"2026-12-01","to":"2026-12-01"}
            """),200);
    }

    @Test void catalogCodesAreSharedButPackageIndicationIdsStayIndependent() throws Exception {
        db.update("update \"QUANLY\" set \"phamViQuanLy\"='*' where \"maQuanLy\"='UTMANAGER'");
        var path = ROOT+"screening-packages";
        var catalog = call(get(path+"/catalog"),200);
        var services = catalog.get("services");
        var codes = new java.util.HashSet<String>();
        for (var service : services) {
            assertTrue(codes.add(service.get("code").asString()));
            assertNotEquals("Mẫu",service.get("name").asString());
        }
        assertTrue(codes.containsAll(java.util.List.of("DV03","DV09")));
        String body = """
            {"code":"UTY","name":"Gói DV","gender":"ALL","cycleMonths":6,"coverageLimit":50000,
             "indications":[%s]}
            """;
        String ecg = """
            {"name":"do dien tim ecg","serviceCode":"DV03","price":12000,"mandatory":true}
            """;
        call(post(path).content(body.formatted(ecg.replace("DV03","DV99"))),400);
        call(post(path).content(body.formatted(ecg.replace("DV03","DV01"))),400);
        call(post(path).content(body.formatted(ecg+","+ecg.replace("do dien tim ecg","Đo điện tim ECG"))),400);
        call(post(path).content(body.formatted("{\"name\":\"Mẫu\",\"price\":1}")),400);
        assertTrue(call(get(path+"?keyword=UTY"),200).isEmpty());
        var a = call(post(path).content(body.formatted(ecg)),201).get("indications").get(0);
        assertEquals("Đo điện tim ECG",a.get("name").asString());
        assertEquals("DV03",a.get("serviceCode").asString());
        var b = call(post(path).content(body.replace("UTY","UTZ").replace("Gói DV","Gói thứ hai")
                .formatted(ecg)),201).get("indications").get(0);
        assertEquals("DV03",b.get("serviceCode").asString());
        assertNotEquals(a.get("id").asString(),b.get("id").asString());
        String edit = ecg.replace("{","{\"id\":\""+a.get("id").asString()+"\",").replace("12000","23000");
        call(put(path+"/UTY").content(body.formatted(edit.replace("DV03","DV04"))),400);
        var reloaded = call(get(path+"?keyword=UTY"),200).get(0).get("indications").get(0);
        assertEquals(12000,reloaded.get("price").asInt());
        var updated = call(put(path+"/UTY").content(body.formatted(edit)),200).get("indications").get(0);
        assertEquals(a.get("id").asString(),updated.get("id").asString());
        assertEquals(23000,updated.get("price").asInt());
        assertEquals(12000,call(get(path+"?keyword=UTZ"),200).get(0).get("indications").get(0).get("price").asInt());
    }

    @Test void databaseCatalogCanBeManagedOnlyByGlobalManager() throws Exception {
        var path=ROOT+"indications";
        String body="""
            {"code":"UT-NEW","name":"Chỉ định kiểm thử mới","resultType":"TEXT"}
            """;
        assertFalse(call(get(path),200).get("canEdit").asBoolean());
        call(post(path).content(body),403);
        db.update("update \"QUANLY\" set \"phamViQuanLy\"='*' where \"maQuanLy\"='UTMANAGER'");
        assertTrue(call(get(path),200).get("canEdit").asBoolean());
        assertEquals("UT-NEW",call(post(path).content(body),201).get("code").asString());
        call(post(path).content(body),400);
        assertEquals("NUMBER",call(put(path+"/UT-NEW").content(body.replace("TEXT","NUMBER")),200).get("resultType").asString());
        assertFalse(call(patch(path+"/UT-NEW/status").content("{\"active\":false}"),200).get("active").asBoolean());
        var services=call(get(ROOT+"screening-packages/catalog"),200).get("services");
        for (var item:services) assertNotEquals("UT-NEW",item.get("code").asString());
        assertTrue(call(patch(path+"/UT-NEW/status").content("{\"active\":true}"),200).get("active").asBoolean());
    }

    @Test void packageRulesAndIndications() throws Exception {
        db.update("update \"QUANLY\" set \"phamViQuanLy\"='*' where \"maQuanLy\"='UTMANAGER'");
        var created=call(post(ROOT+"screening-packages").content("""
            {"code":"UTY","name":"Gói tuổi","ageRange":"từ 18 tuổi trở lên","cycleMonths":12,"gender":"KHAC",
             "coverageLimit":125000,"active":false,"indications":[{"name":"Đo huyết áp","price":12000,"mandatory":true}]}
            """),201);
        assertEquals(">= 18",created.get("ageRange").asString());
        assertEquals("KHAC",created.get("gender").asString());
        assertFalse(created.get("active").asBoolean());
        assertEquals(1,created.get("indications").size());
        assertEquals(1,call(get(ROOT+"screening-packages?keyword=UTY"),200).size());
    }

    @Test void pendingReviewsAreScopedAndShowLateArrivals() throws Exception {
        var pending=ROOT+"review/pending";
        var rows=call(get(pending),200);
        assertEquals(2,rows.size());
        assertEquals(3,rows.get(1).get("soPhieu").asInt());
        assertEquals("UT1",rows.get(1).get("maTram").asString());
        assertFalse(rows.get(1).has("hoTen"));
        var id=batch();
        assertEquals(1,call(get(pending),200).size());
        db.update("""
          update "PHIEUKHAM" set "ngayKham"='2026-12-01 06:00+07' where "maPhieuKham"='UTLATE'
          """);
        var late=call(get(pending),200).get(0);
        assertEquals(id,late.get("maDot").asString());
        assertEquals(1,late.get("soPhieu").asInt());
        call(post(ROOT+"review/batches/"+id+"/load-records"),200);
        assertTrue(call(get(pending),200).isEmpty());
    }

    @Test void doctorDataIsVisibleInReviewRiskAndReport() throws Exception {
        db.execute("""
          insert into "KETQUACANLAMSANG" ("tenXetNghiem","maPhieuKham","thoiDiem","giaTri") values
           ('Mẫu','UTPK1',now(),'Bình thường'),('Mẫu','UTPK1',now(),'Âm tính'),
           ('Điện tim (ECG)','UTPK1',now(),'Nhịp xoang'),('Mẫu','UTPK2',now(),' ');
          insert into "HOSOCHUYENTUYEN" ("maChuyenTuyen","maPhieuKham","lyDo","ngayLap","trangThaiGui","noiTiepNhan")
           values ('CT_TEST','UTPK1','Kiểm tra mẫu','2026-12-01','CHO_GUI','Bệnh viện thử');
          insert into "LICHTAIKHAM" ("maPhieuKham","ngayTaiKham","gioTaiKham","trangThai","loiDan")
           values ('UTPK1','2027-01-02','09:15','DA_LEN_LICH','Lời dặn thử');
          insert into "DONTHUOC" ("maDonThuoc","maPhieuKham","ngayKe","trangThai")
           values ('DT_TEST','UTPK1','2026-12-01','DA_KE');
          update "PHIEUKHAM" set "trangThai"='DANG_KHAM',"mucNguyCoXacNhan"=1,"maSo"='UTSO1'
            where "maPhieuKham"='UTLATE';
          """);
        var list=call(get(ROOT+"risks").param("locality","thôn mẫu").param("level","3"),200);
        assertEquals(1,list.size());
        var patient=list.get(0);
        assertEquals("Bệnh viện thử",patient.get("noiTiepNhan").asString());
        assertEquals("09:15",patient.get("gioTaiKham").asString());
        assertEquals("DA_KE",patient.get("trangThaiDonThuoc").asString());
        assertFalse(patient.has("diaChiThuongTru"));
        assertTrue(call(get(ROOT+"risks").param("locality","Thôn khác"),200).isEmpty());
        var refs=call(get(ROOT+"reports?type=referrals&from=2026-12-01&to=2026-12-01"),200).get("rows");
        assertEquals("CHO_GUI",refs.get(0).get("sendStatus").asString());
        assertEquals("Bệnh viện thử",refs.get(0).get("group").asString());
        var records=call(get(ROOT+"review/batches/"+batch()+"/records"),200);
        var record=records.get(0);
        assertEquals("Điện tim (ECG)",record.get("canDoiChieu").asString());
        assertEquals("Bác sĩ thử",record.get("bacSi").asString());
        assertTrue(record.get("danhMuc").asString().contains("Mẫu"));
        assertEquals(10000,record.get("referenceCost").asInt());
        assertEquals(2,record.get("costItems").size());
        var blankResult=records.get(1);
        assertEquals("UTPK2",blankResult.get("maPhieuKham").asString());
        assertFalse(blankResult.hasNonNull("referenceCost"));
        assertFalse(blankResult.hasNonNull("canDoiChieu"));
        assertEquals(10000,blankResult.get("costItems").get(0).get("price").asInt());
        var errors=call(get(ROOT+"reports?type=errors&station=UT1&from=2026-12-01&to=2026-12-01"),200).get("rows");
        assertEquals("Xét nghiệm chưa khớp danh mục hiện tại",errors.get(0).get("group").asString());
        assertEquals(1,errors.get(0).get("primaryValue").asInt());
    }

    private String batch() throws Exception {
        return call(post(ROOT+"review/batches").content("""
            {"station":"UT1","from":"2026-12-01","to":"2026-12-01","name":"UT"}
            """),200).get("maDot").asString();
    }

    @Test void reviewCountsOneServiceForMultipleResultsOfAnArchivedIndication() throws Exception {
        db.update("update \"CHIDINHGOIKHAM\" set \"dangApDung\"=false where \"maChiDinh\"='UTCD'");
        db.execute("""
            insert into "KETQUACANLAMSANG" ("tenXetNghiem","maPhieuKham","thoiDiem","maChiDinh","maThanhPhan","giaTri") values
              ('Mẫu · Thông số 1','UTPK1',now(),'UTCD','component-1','Âm tính'),
              ('Mẫu · Thông số 2','UTPK1',now(),'UTCD','component-2','Bình thường');
            """);
        var rows=call(get(ROOT+"review/batches/"+batch()+"/records"),200);
        var exam=java.util.stream.StreamSupport.stream(rows.spliterator(),false)
                .filter(row -> "UTPK1".equals(row.get("maPhieuKham").asString())).findFirst().orElseThrow();
        assertFalse(exam.hasNonNull("canDoiChieu"));
        assertEquals(10000,exam.get("referenceCost").asInt());
        assertEquals(1,exam.get("costItems").size());
        assertEquals(2,exam.get("costItems").get(0).get("resultCount").asInt());
        assertEquals("MATCHED",exam.get("costItems").get(0).get("evidenceStatus").asString());
        var report=call(get(ROOT+"reports?type=errors&station=UT1&from=2026-12-01&to=2026-12-01"),200).get("rows");
        assertFalse(java.util.stream.StreamSupport.stream(report.spliterator(),false)
                .anyMatch(row -> "Xét nghiệm chưa khớp danh mục hiện tại".equals(row.get("group").asString())));
    }

    @Test void reviewDoesNotMatchByNameWhenIndicationCodeBelongsToAnotherPackage() throws Exception {
        db.execute("""
            insert into "GOIKHAM" ("maGoi","tenGoi","trangThai") values ('UTOTHER','Gói khác','Đang áp dụng');
            insert into "CHIDINHGOIKHAM" ("maChiDinh","maGoi","tenChiDinh","donGia","batBuoc")
              values ('UTOTHER-CD','UTOTHER','Mẫu',50000,true);
            insert into "KETQUACANLAMSANG" ("tenXetNghiem","maPhieuKham","thoiDiem","maChiDinh","maThanhPhan","giaTri")
              values ('Mẫu','UTPK1',now(),'UTOTHER-CD','result','Âm tính');
            """);
        var exam=call(get(ROOT+"review/batches/"+batch()+"/records"),200).get(0);
        assertEquals("UTPK1",exam.get("maPhieuKham").asString());
        assertEquals("Mẫu",exam.get("canDoiChieu").asString());
        assertFalse(exam.hasNonNull("referenceCost"));
        assertEquals(2,exam.get("costItems").size());
    }

    @Test void cannotCompleteWhileMissingResults() throws Exception {
        var path=ROOT+"review/batches/"+batch();
        call(post(path+"/complete"),400);
    }

    @Test void reviewPartialExclusionReopenAndApprove() throws Exception {
        var id=batch();
        var path=ROOT+"review/batches/"+id;
        var results=call(get(path+"/records"),200);
        assertEquals(3,results.size());
        for (var row:results) {
            var key=row.get("id").asString();
            assertTrue(row.get("biGanCo").asBoolean());
            if (row.get("maPhieuKham").asString().equals("UTPK1")) {
                call(put(ROOT+"review/results/"+key).content("""
                    {"result":"HOP_LE","cost":100000,"rate":80,"evidence":"Chứng từ 1","reason":"Đã kiểm tra"}
                    """),200);
            } else {
                boolean over=row.get("maPhieuKham").asString().equals("UTPK2");
                call(put(ROOT+"review/results/"+key).content("""
                    {"result":"XUAT_TOAN","exclusion":"%s","reason":"Đã đối chiếu","excluded":30000,
                     "cost":150000,"rate":80,"evidence":"Chứng từ 2"}
                    """.formatted(over?"MOT_PHAN":"TOAN_BO")),200);
            }
        }
        call(post(path+"/complete"),200);
        var bill=ROOT+"settlements/"+id;
        var detail=call(get(bill),200).get("records").get(1);
        assertEquals(120000,detail.get("chapNhan").asInt());
        assertEquals(96000,detail.get("phanBHYT").asInt());
        assertEquals(24000,detail.get("phanNganSach").asInt());
        call(post(bill+"/reject").content("{\"reason\":\"Rà soát lại\"}"),200);
        call(post(path+"/complete"),200);
        call(post(bill+"/approve"),200);
        var receipt=json.readTree(call(get(bill),200).get("bienBan").asString());
        assertEquals(220000,receipt.get("tongKinhPhi").asInt());
        assertEquals(176000,receipt.get("phanBHYT").asInt());
        assertEquals(44000,receipt.get("phanNganSach").asInt());
        db.update("update \"QUYETTOAN\" set \"trangThai\"='CHO_DUYET', \"phanBHYT\"=1 where \"maDot\"=?",id);
        call(post(bill+"/approve"),400);
    }
}
