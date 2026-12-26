package com.nhom09.backend.modules.manager.service;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class ManagerReports {
    private final ManagerScope scope;
    private final NamedParameterJdbcTemplate db;
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");

    public ManagerReports(ManagerScope scope, NamedParameterJdbcTemplate db) {
        this.scope = scope;
        this.db = db;
    }

    public record Filters(String type, LocalDate from, LocalDate to, String region, String station,
                          Integer ageFrom, Integer ageTo, Integer level, String ageGroup, String gender, String locality) {}

    static void period(LocalDate from, LocalDate to) {
        if (from==null || to==null || to.isBefore(from) || to.isAfter(LocalDate.now(VN)))
            throw new IllegalArgumentException("Chọn khoảng ngày hợp lệ đến hết hôm nay theo giờ Việt Nam");
    }

    public Object options() {
        List<Map<String,Object>> rows = scope.stations().isEmpty() ? List.of() : db.queryForList("""
            select "maTram" code, "tenTram" name, "khuVuc" region from "TRAMYTE"
            where "maTram" in (:stations) order by "tenTram"
            """,Map.of("stations",scope.stations()));
        return Map.of("stations",rows,"regions",rows.stream().map(r->r.get("region")).filter(Objects::nonNull).distinct().sorted().toList());
    }

    private Map<String,Object> parameters(Filters f) {
        if (f.station()!=null && !f.station().isBlank()) scope.check(f.station());
        var params = new HashMap<String,Object>();
        params.put("from", f.from());
        params.put("to", f.to());
        params.put("region", Objects.toString(f.region(),"").trim());
        params.put("station", Objects.toString(f.station(),"").trim());
        params.put("stations",scope.stations().isEmpty()?List.of(""):scope.stations());
        params.put("ageGroup", Objects.toString(f.ageGroup(),""));
        params.put("gender", Objects.toString(f.gender(),""));
        if (!List.of("","0-5","6-17","18-39","40-59","60+","Chưa rõ","0-17","18-59").contains(params.get("ageGroup"))
                || !List.of("","Nam","Nữ","Khác","Chưa rõ").contains(params.get("gender")))
            throw new IllegalArgumentException("Bộ lọc tuổi hoặc giới tính không hợp lệ");
        return params;
    }

    private static final String STATIONS = """
        with stations as (
          select * from "TRAMYTE" where "maTram" in (:stations)
            and (:region='' or "khuVuc"=:region) and (:station='' or "maTram"=:station)
        )
        """;

    public Object risks(Filters f) {
        if (f.from()!=null || f.to()!=null) period(f.from(),f.to());
        var params = parameters(f);
        int min = f.ageFrom()==null ? 0 : f.ageFrom(), max = f.ageTo()==null ? 130 : f.ageTo();
        if (min<0 || max>130 || min>max || f.level()!=null && f.level()!=3 && f.level()!=4)
            throw new IllegalArgumentException("Tuổi phải từ 0 đến 130 và mức nguy cơ là 3 hoặc 4");
        params.put("min",min);
        params.put("max",max);
        params.put("anyAge",f.ageFrom()==null && f.ageTo()==null);
        params.put("level",f.level()==null?0:f.level());
        String locality = Objects.toString(f.locality(), "").strip();
        if (locality.length()>100) throw new IllegalArgumentException("Thôn, tổ tối đa 100 ký tự");
        params.put("locality",locality);
        return db.queryForList(STATIONS + """
            , latest as (
              select distinct on (s."idNguoiDan") p.*,s."idNguoiDan",
                (p."ngayKham" at time zone 'Asia/Ho_Chi_Minh')::date examined
              from "PHIEUKHAM" p join "SOSUCKHOE" s using ("maSo")
              where p."mucNguyCoXacNhan" is not null and p."ngayKham" is not null and p."trangThai"='HOAN_TAT'
              order by s."idNguoiDan",p."ngayKham" desc,p."maPhieuKham" desc
            ), patients as (
              select p."maPhieuKham", n."hoTen",p.examined::text "ngayKham",
                date_part('year',age((now() at time zone 'Asia/Ho_Chi_Minh')::date,n."ngaySinh"))::int tuoi,
                p."chanDoanSoBo" "chanDoan",p."ketLuan",p."mucNguyCoXacNhan" "mucNguyCo",
                t."tenTram" tram, t."khuVuc",to_jsonb(p)->>'ngayXacNhan' "ngayXacNhan",
                l."ngayTaiKham"::text,l."loiDan" "loiDanTaiKham",m."ngayKe"::text,m."trangThai" "trangThaiDonThuoc",
                left(to_jsonb(l)->>'gioTaiKham',5) "gioTaiKham", l."trangThai" "trangThaiTaiKham",
                to_jsonb(p)->>'loiDanSauKham' "loiDanSauKham", doctor."hoTen" "bacSi", g."tenGoi",
                h."trangThaiGui",to_jsonb(h)->>'noiTiepNhan' "noiTiepNhan",h."ngayLap"::text "ngayChuyenTuyen",
                h."ngayHetHieuLuc"::text "hanChuyenTuyen", h."lyDo" "lyDoChuyenTuyen"
              from latest p join stations t using ("maTram")
              join "NGUOIDAN" citizen on citizen."idNguoiDung"=p."idNguoiDan"
              left join "NGUOIDUNG" doctor on doctor."idNguoiDung"=p."idBacSi"
              left join "GOIKHAM" g on g."maGoi"=p."maGoi"
              left join lateral (select * from "HOSOCHUYENTUYEN" where "maPhieuKham"=p."maPhieuKham"
                order by "ngayLap" desc nulls last,"maChuyenTuyen" desc limit 1) h on true
              join "NGUOIDUNG" n on n."idNguoiDung"=p."idNguoiDan"
              left join lateral (select * from "LICHTAIKHAM" where "maPhieuKham"=p."maPhieuKham"
                order by "ngayTaiKham" desc limit 1) l on true
              left join lateral (select * from "DONTHUOC" where "maPhieuKham"=p."maPhieuKham"
                order by "ngayKe" desc limit 1) m on true
              where p."mucNguyCoXacNhan" in (3,4) and (:level=0 or p."mucNguyCoXacNhan"=:level)
                and (:locality='' or exists (
                  select 1 from regexp_split_to_table(concat_ws(',',citizen."diaChiThuongTru",citizen."diaChiTamTru"),'[,;]') part
                  where lower(trim(part))=lower(:locality)))
                and (cast(:from as date) is null or p.examined between cast(:from as date) and cast(:to as date))
            ) select * from patients where :anyAge or tuoi between :min and :max
              order by "mucNguyCo" desc,"ngayKham" desc,"maPhieuKham"
            """,params);
    }

    private static final String VISITS = """
        , visits as (
          select p.*,s."idNguoiDan",t."tenTram",
            case when n."ngaySinh" is null then 'Chưa rõ'
              when n."ngaySinh" > cast(:to as date)-interval '6 years' then '0-5'
              when n."ngaySinh" > cast(:to as date)-interval '18 years' then '6-17'
              when n."ngaySinh" > cast(:to as date)-interval '40 years' then '18-39'
              when n."ngaySinh" > cast(:to as date)-interval '60 years' then '40-59' else '60+' end age_group,
            coalesce((select trim(part) from regexp_split_to_table(c."diaChiThuongTru",'[,;]') part
              where trim(part) ~* '^(thôn|ấp|tổ)([[:space:]]|$)' limit 1),'Chưa rõ') locality,
            case lower(n."gioiTinh") when 'nam' then 'Nam' when 'nu' then 'Nữ' when 'nữ' then 'Nữ'
              when 'khac' then 'Khác' when 'khác' then 'Khác' else 'Chưa rõ' end gender,
            coalesce(nullif(trim(p."chanDoanSoBo"),''),'Chưa ghi chẩn đoán') diagnosis
          from "PHIEUKHAM" p join stations t using ("maTram")
          join "SOSUCKHOE" s using ("maSo") join "NGUOIDUNG" n on n."idNguoiDung"=s."idNguoiDan"
          left join "NGUOIDAN" c on c."idNguoiDung"=s."idNguoiDan"
          where p."trangThai"='HOAN_TAT' and (p."ngayKham" at time zone 'Asia/Ho_Chi_Minh')::date between :from and :to
        ), filtered as (
          select * from visits where (:ageGroup='' or age_group=:ageGroup
            or (:ageGroup='0-17' and age_group in ('0-5','6-17'))
            or (:ageGroup='18-59' and age_group in ('18-39','40-59'))) and (:gender='' or gender=:gender)
        )
        """;

    private static final String COVERAGE = """
        select age_group "group",gender category,locality,count(distinct "idNguoiDan") "primaryValue"
        from filtered where "maPhieuDK" is not null
        group by 1,2,3 order by 1,2,3
        """;

    private static final String SETTLEMENT = """
        select t."tenTram" "group",d."kyGiamDinh" category,d."maDot" "batchId",q."trangThai" status,
          case when q."trangThai"<>'TU_CHOI' then q."tongKinhPhi" end amount,
          case when q."trangThai"<>'TU_CHOI' then q."phanBHYT" end bhyt,
          case when q."trangThai"<>'TU_CHOI' then q."phanNganSach" end budget,
          count(k."maKetQua") "totalCases",
          count(*) filter(where k."ketQua"='XUAT_TOAN') "excludedCases",
          string_agg(distinct nullif(trim(k."lyDoXuatToan"),''), '; ') "exclusionReason",
          to_jsonb(q)->>'lyDoTuChoi' "rejectionReason"
        from "QUYETTOAN" q join review_stations d using ("maDot") join stations t using ("maTram")
        left join "KETQUAGIAMDINH" k using ("maDot")
        where d."ngayBatDau">=:from and d."ngayKetThuc"<=:to and q."trangThai" in ('DA_DUYET_CHO_GUI','DA_DUYET','DA_GUI','TU_CHOI')
        group by t."tenTram",d."kyGiamDinh",d."maDot",q."maQuyetToan" order by 1,2
        """;

    private static final String CAPACITY = """
        , daily as (
          select c."ngayKham"::text "group",t."tenTram" || ' · ' || n."hoTen" category,
            c."idBacSi"::text "doctorKey",c."maTram" "stationKey",
            coalesce(m."soLuotToiDa",50) capacity,count(r."maPhieuDK") total,
            count(*) filter(where p."trangThai"='HOAN_TAT') completed,
            count(*) filter(where r."trangThai"='DA_HUY') cancelled,
            count(*) filter(where r."trangThai"='DA_DAT' and p."maPhieuKham" is null
              and c."ngayKham"+c."gioKetThuc"<now() at time zone 'Asia/Ho_Chi_Minh') "noShow",
            count(p."maPhieuKham") attended,
            count(*) filter(where p."ngayKham" at time zone 'Asia/Ho_Chi_Minh' >= c."ngayKham"+c."gioBatDau"
              and p."ngayKham" at time zone 'Asia/Ho_Chi_Minh' < c."ngayKham"+c."gioKetThuc") "onTime"
          from "CAKHAM" c join stations t using ("maTram") join "NGUOIDUNG" n on n."idNguoiDung"=c."idBacSi"
          left join "DINHMUCBACSI" m on m."idBacSi"=c."idBacSi" and m."ngayKham"=c."ngayKham"
          left join "PHIEUDANGKY" r using ("idCaKham") left join "PHIEUKHAM" p using ("maPhieuDK")
          where c."ngayKham" between :from and :to
          group by c."ngayKham",c."idBacSi",c."maTram",t."tenTram",n."hoTen",m."soLuotToiDa"
        )
        select *,round(100.0*(total-cancelled)/nullif(capacity,0),2) rate,
          round(100.0*"onTime"/nullif(attended,0),2) "onTimeRate",
          round(100.0*cancelled/nullif(total,0),2) "cancelRate",
          round(100.0*completed/nullif(capacity,0),2) "completionRate",
          round(100.0*"noShow"/nullif(total-cancelled,0),2) "absenceRate"
        from daily order by 1,2
        """;

    public Object report(Filters f) {
        period(f.from(),f.to());
        var params = parameters(f);
        if (f.type()==null) throw new IllegalArgumentException("Thiếu loại báo cáo");
        if (Set.of("capacity","settlement").contains(f.type()) &&
                (!params.get("gender").equals("") || !params.get("ageGroup").equals("")))
            throw new IllegalArgumentException("Loại báo cáo này chỉ lọc theo kỳ và địa bàn");
        String sql = switch(f.type()) {
            case "coverage" -> VISITS + COVERAGE;
            case "disease" -> VISITS + """
                select diagnosis "group",age_group||' · '||gender category,count(*) "primaryValue",
                  count(distinct "idNguoiDan") "secondaryValue",
                  round(100.0*count(*)/nullif(sum(count(*)) over (),0),2) "share"
                  from filtered group by 1,2 order by 3 desc,1,2
                """;
            case "referrals" -> VISITS + """
                select coalesce(nullif(trim(to_jsonb(h)->>'noiTiepNhan'),''),'Chưa ghi') "group",
                  f.diagnosis category,h."lyDo" reason,h."trangThaiGui" "sendStatus",
                  count(*) "primaryValue" from filtered f join "HOSOCHUYENTUYEN" h using ("maPhieuKham")
                  group by 1,2,3,4 order by 5 desc,1,2,3,4
                """;
            case "errors" -> VISITS + """
                , findings as (
                  select p."maPhieuKham",p."tenTram", issue.kind,k."ketQua"
                  from filtered p
                  left join "PHIEUDANGKY" r using ("maPhieuDK")
                  left join "KETQUAGIAMDINH" k using ("maPhieuKham")
                  cross join lateral (values
                    ('Thiếu phiếu đăng ký', r."maPhieuDK" is null),
                    ('Khác gói đăng ký', r."maPhieuDK" is not null and r."maGoi" is distinct from p."maGoi"),
                    ('Nghi trùng lượt miễn phí trong năm', coalesce((to_jsonb(r)->>'laKhamMienPhi')::boolean,false)
                      and exists(select 1 from "PHIEUKHAM" o join "SOSUCKHOE" h using ("maSo")
                        join "PHIEUDANGKY" earlier on earlier."maPhieuDK"=o."maPhieuDK"
                        where h."idNguoiDan"=p."idNguoiDan" and o."trangThai"='HOAN_TAT'
                          and coalesce((to_jsonb(earlier)->>'laKhamMienPhi')::boolean,false)
                          and (o."ngayKham",o."maPhieuKham") < (p."ngayKham",p."maPhieuKham")
                          and date_trunc('year',o."ngayKham" at time zone 'Asia/Ho_Chi_Minh') =
                              date_trunc('year',p."ngayKham" at time zone 'Asia/Ho_Chi_Minh'))),
                    ('Xét nghiệm chưa khớp danh mục hiện tại', exists(
                      select 1 from "KETQUACANLAMSANG" l where l."maPhieuKham"=p."maPhieuKham"
                        and not exists(select 1 from "CHIDINHGOIKHAM" c where c."maGoi"=p."maGoi"
                          and (c."maChiDinh"=l."maChiDinh" or
                            (l."maChiDinh" is null and lower(trim(c."tenChiDinh"))=lower(trim(l."tenXetNghiem"))))))),
                    ('Chưa ghi chẩn đoán sơ bộ', nullif(trim(p."chanDoanSoBo"),'') is null),
                    ('Đã xuất toán qua giám định', k."ketQua"='XUAT_TOAN')
                  ) issue(kind,flag) where issue.flag
                )
                select kind "group","tenTram" category,count(*) "primaryValue",
                  count(*) filter(where "ketQua" is null or "ketQua"='CHO_XU_LY') "pendingCases",
                  count(*) filter(where "ketQua"='HOP_LE') "acceptedCases",
                  count(*) filter(where "ketQua"='XUAT_TOAN') "excludedCases"
                from findings group by 1,2 order by 3 desc,1,2
                """;
            case "settlement" -> ", " + ManagerWorkService.REVIEW_STATIONS + SETTLEMENT;
            case "capacity" -> CAPACITY;
            default -> throw new IllegalArgumentException("Loại báo cáo không hợp lệ");
        };
        var rows = db.queryForList(STATIONS+sql,params);
        if ("settlement".equals(f.type()) && !rows.isEmpty()) enrichSettlementCosts(rows);
        return Map.of("type",f.type(),"from",f.from(),"to",f.to(),"rows",rows,"totalRows",rows.size(),
                "generatedAt",OffsetDateTime.now(VN));
    }

    private void enrichSettlementCosts(List<Map<String,Object>> rows) {
        var ids = rows.stream().map(r -> r.get("batchId")).toList();
        var items = db.queryForList("""
            select "maDot", "ketQua", "lyDoGanCo", "lyDoXuatToan"
            from "KETQUAGIAMDINH" where "maDot" in (:ids)
            """, Map.of("ids",ids));
        var totals = new HashMap<Object,BigDecimal>();
        var verified = new HashMap<Object,Integer>();
        for (var item : items) {
            ReviewNote.describe(item);
            if (item.get("chiPhi") instanceof BigDecimal cost) {
                totals.merge(item.get("maDot"),cost,BigDecimal::add);
                verified.merge(item.get("maDot"),1,Integer::sum);
            }
        }
        for (var row : rows) {
            Object id = row.get("batchId");
            long count = ((Number)row.get("totalCases")).longValue();
            int known = verified.getOrDefault(id,0);
            row.put("verifiedCases",known);
            BigDecimal total = count>0 && known==count ? totals.get(id) : null;
            row.put("actualCost",total);
            row.put("averageCost",total==null ? null : total.divide(BigDecimal.valueOf(count),2,RoundingMode.HALF_UP));
        }
    }

    @Transactional
    public Object save(Filters f) {
        report(f);
        db.getJdbcTemplate().update("""
            insert into "BAOCAOTHONGKE" ("maBaoCao","idQuanLy","loaiBaoCao","kyBaoCao","ngayLap")
            values (?,?,?,?,now())
            ""","BC-"+UUID.randomUUID(),scope.actor(),f.type(),f.from()+" – "+f.to());
        return Map.of("message","Đã lưu lịch sử báo cáo");
    }
}
