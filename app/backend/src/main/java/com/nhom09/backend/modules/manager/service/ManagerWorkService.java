package com.nhom09.backend.modules.manager.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
@Transactional
public class ManagerWorkService {
    private final ManagerScope scope;
    private final JdbcTemplate db;
    private final SettlementGateway gateway;

    public ManagerWorkService(ManagerScope scope, JdbcTemplate db, SettlementGateway gateway) {
        this.scope = scope;
        this.db = db;
        this.gateway = gateway;
    }

    private static void check(boolean ok, String message) {
        if (!ok) throw new IllegalArgumentException(message);
    }

    // DOTGIAMDINH has no station column. Derive scope before applying a user's filter.
    // Never allocate an entire mixed/unknown batch to one station.
    static final String REVIEW_STATIONS = """
        review_stations as (
          select d.*, min(p."maTram") as "maTram"
          from "DOTGIAMDINH" d join "KETQUAGIAMDINH" k using ("maDot")
          join "PHIEUKHAM" p using ("maPhieuKham")
          group by d."maDot"
          having count(p."maTram")=count(*) and count(distinct p."maTram")=1
        )
        """;

    private List<Map<String,Object>> scoped(String sql) {
        if (scope.stations().isEmpty()) return List.of();
        return new NamedParameterJdbcTemplate(db).queryForList("with " + REVIEW_STATIONS + sql,
                Map.of("stations",scope.stations()));
    }

    @Transactional(readOnly=true)
    public Object getReviewBatches() {
        scope.requireReview();
        return scoped("""
            select d."maDot", d."kyGiamDinh", d."maTram", d."ngayBatDau"::text, d."ngayKetThuc"::text,
              d."trangThai", count(*) "tongHoSo",
              count(*) filter(where k."ketQua"='CHO_XU_LY') "choGiamDinh",
              count(*) filter(where k."ketQua"='HOP_LE') "hopLe",
              count(*) filter(where k."ketQua"='XUAT_TOAN') "xuatToan", q."lyDoTuChoi"
            from review_stations d join "KETQUAGIAMDINH" k using ("maDot")
            left join "QUYETTOAN" q using ("maDot")
            where d."maTram" in (:stations)
            group by d."maDot",d."kyGiamDinh",d."maTram",d."ngayBatDau",d."ngayKetThuc",d."trangThai",q."lyDoTuChoi"
            order by d."ngayKetThuc" desc, d."maDot"
            """);
    }

    @Transactional(readOnly=true)
    public Object pendingReviews() {
        scope.requireReview();
        return scoped("""
            , waiting as (
              select p."maTram", (p."ngayKham" at time zone 'Asia/Ho_Chi_Minh')::date examined,
                count(*) quantity
              from "PHIEUKHAM" p
              where p."maTram" in (:stations) and p."trangThai"='HOAN_TAT'
                and (p."ngayKham" at time zone 'Asia/Ho_Chi_Minh')::date <= (now() at time zone 'Asia/Ho_Chi_Minh')::date
                and not exists (select 1 from "KETQUAGIAMDINH" k where k."maPhieuKham"=p."maPhieuKham")
              group by 1,2
            )
            select w."maTram",t."tenTram",w.examined::text "ngayKham",w.quantity "soPhieu",
                   d."maDot",d."kyGiamDinh",d."trangThai"
            from waiting w join "TRAMYTE" t using ("maTram")
            left join review_stations d on d."maTram"=w."maTram" and w.examined between d."ngayBatDau" and d."ngayKetThuc"
            order by w.examined desc,t."tenTram",w."maTram"
            """);
    }

    public String create(String station, LocalDate from, LocalDate to, String name) {
        scope.requireReview();
        scope.check(station);
        ManagerReports.period(from,to);
        check(name != null && !name.isBlank() && name.length() <= 100,"Tên đợt cần từ 1 đến 100 ký tự");
        db.queryForList("select 1 from \"TRAMYTE\" where \"maTram\"=? for update", station);
        check(db.queryForList("with " + REVIEW_STATIONS + """
            select 1 from review_stations where "maTram"=? and "ngayBatDau"<=? and "ngayKetThuc">=?
            """,station,to,from).isEmpty(),"Trạm đã có đợt giao với khoảng ngày này");
        String id = "GD-" + UUID.randomUUID();
        db.update("""
            insert into "DOTGIAMDINH" ("maDot","kyGiamDinh","ngayBatDau","ngayKetThuc","idQuanLy","trangThai")
            values (?,?,?,?,?,'DANG_GIAM_DINH')
            """,id,name.trim(),from,to,scope.actor());
        check(load(id,station)>0,"Không có phiếu hoàn tất chưa giám định trong kỳ của trạm này");
        return id;
    }

    private String batch(String id, boolean editing) {
        if (editing) {
            scope.requireReview();
            var statuses = db.queryForList("""
                select "trangThai" from "DOTGIAMDINH" where "maDot"=? for update
                """,String.class,id);
            check(statuses.equals(List.of("DANG_GIAM_DINH")), "Đợt đã khóa hoặc không tồn tại");
        }
        var stations = db.queryForList("with " + REVIEW_STATIONS +
                "select \"maTram\" from review_stations where \"maDot\"=?",String.class,id);
        check(!stations.isEmpty(),"Đợt không tồn tại hoặc chưa xác định được một trạm duy nhất");
        scope.check(stations.getFirst());
        return stations.getFirst();
    }

    @Transactional(readOnly=true)
    public Object getReviewRecords(String id) {
        scope.requireReview();
        return records(id,batch(id,false));
    }

    private static final String ELIGIBLE = """
        from "DOTGIAMDINH" d join "PHIEUKHAM" p on p."maTram"=?
          and (p."ngayKham" at time zone 'Asia/Ho_Chi_Minh')::date between d."ngayBatDau" and d."ngayKetThuc"
        where d."maDot"=? and p."trangThai"='HOAN_TAT'
        """;

    private int load(String id, String station) {
        return db.update("""
            insert into "KETQUAGIAMDINH" ("maKetQua","maDot","maPhieuKham","ketQua","biGanCo","lyDoGanCo")
            select gen_random_uuid(),d."maDot",p."maPhieuKham",'CHO_XU_LY',true,
              'Cần đối chiếu gói tại ngày khám, chi phí thực tế và tỷ lệ BHYT với chứng từ'
            """ + ELIGIBLE + """
            and not exists(select 1 from "KETQUAGIAMDINH" k where k."maPhieuKham"=p."maPhieuKham")
            on conflict ("maPhieuKham") do nothing
            """,station,id);
    }

    public int loadCompletedRecords(String id) {
        return load(id,batch(id,true));
    }

    private List<Map<String,Object>> records(String id, String station) {
        var rows = db.queryForList("""
            select k."maKetQua" id,k."maPhieuKham",k."ketQua",k."biGanCo",k."lyDoGanCo",k."lyDoXuatToan",
              p."maGoi",p."maPhieuDK",p."ketLuan",p."chanDoanSoBo" "chanDoan",p."mucNguyCoXacNhan" "mucNguyCo",
              (p."ngayKham" at time zone 'Asia/Ho_Chi_Minh')::date::text "ngayKham",n."hoTen",t."tenTram" tram,
              g."dinhMucChiTra" cap,g."tenGoi",doctor."hoTen" "bacSi",
              (to_jsonb(r)->>'laKhamMienPhi')::boolean "mienPhi",
              (select string_agg(c."tenChiDinh" || case when c."batBuoc" then ' (bắt buộc)' else ' (khuyến nghị)' end,
                       ', ' order by c."tenChiDinh") from "CHIDINHGOIKHAM" c
                 where c."maGoi"=p."maGoi" and c."dangApDung") "danhMuc",
              (select string_agg(distinct l."tenXetNghiem",', ' order by l."tenXetNghiem")
                 from "KETQUACANLAMSANG" l where l."maPhieuKham"=p."maPhieuKham"
                 and not exists (select 1 from "CHIDINHGOIKHAM" c where c."maGoi"=p."maGoi"
                   and (c."maChiDinh"=l."maChiDinh" or
                        (l."maChiDinh" is null and lower(trim(c."tenChiDinh"))=lower(trim(l."tenXetNghiem")))))) "canDoiChieu",
              concat_ws(' · ', case when p."maPhieuDK" is null then 'Chưa có phiếu đăng ký'
                when r."maGoi" is distinct from p."maGoi" then 'Khác gói đăng ký' end,
                case when (to_jsonb(r)->>'laKhamMienPhi')::boolean and exists(
                  select 1 from "PHIEUKHAM" o join "SOSUCKHOE" h on h."maSo"=o."maSo"
                  join "PHIEUDANGKY" earlier on earlier."maPhieuDK"=o."maPhieuDK" and (to_jsonb(earlier)->>'laKhamMienPhi')::boolean
                  where h."idNguoiDan"=s."idNguoiDan" and o."maPhieuDK" is not null and o."trangThai"='HOAN_TAT'
                  and (o."ngayKham",o."maPhieuKham") < (p."ngayKham",p."maPhieuKham")
                  and date_trunc('year',o."ngayKham" at time zone 'Asia/Ho_Chi_Minh') =
                      date_trunc('year',p."ngayKham" at time zone 'Asia/Ho_Chi_Minh'))
                then 'Nghi trùng lượt miễn phí trong năm' end) warnings,
              concat('Gói đăng ký ',coalesce(r."maGoi",'chưa ghi'),' · Định mức danh mục hiện tại ',
                coalesce(g."dinhMucChiTra"::text,'chưa ghi'),' · Dịch vụ ',
                coalesce((select string_agg(distinct l."tenXetNghiem",', ') from "KETQUACANLAMSANG" l
                  where l."maPhieuKham"=p."maPhieuKham"),'chưa ghi')) "bangChung"
            from "KETQUAGIAMDINH" k join "PHIEUKHAM" p using ("maPhieuKham")
            join "TRAMYTE" t on t."maTram"=p."maTram"
            left join "PHIEUDANGKY" r on r."maPhieuDK"=p."maPhieuDK"
            left join "GOIKHAM" g on g."maGoi"=p."maGoi"
            left join "NGUOIDUNG" doctor on doctor."idNguoiDung"=p."idBacSi"
            left join "SOSUCKHOE" s on s."maSo"=p."maSo"
            left join "NGUOIDUNG" n on n."idNguoiDung"=s."idNguoiDan"
            where k."maDot"=? and p."maTram"=? order by k."biGanCo" desc,p."ngayKham",k."maPhieuKham"
            """,id,station);
        // Current package pricing is a reference, never a historical invoice.
        var costs = db.queryForList("""
            with reviewed as (
              select p."maPhieuKham",p."maGoi"
              from "KETQUAGIAMDINH" k join "PHIEUKHAM" p using ("maPhieuKham")
              where k."maDot"=? and p."maTram"=?
            ), planned as (
              select r."maPhieuKham",lower(trim(c."tenChiDinh")) name_key,
                min(c."tenChiDinh") name,
                case when count(*)=count(c."donGia") and count(distinct c."donGia")=1
                  then min(c."donGia") end price,
                bool_or(c."batBuoc") mandatory
              from reviewed r join "CHIDINHGOIKHAM" c using ("maGoi")
              where c."dangApDung" or exists (
                select 1 from "KETQUACANLAMSANG" l
                where l."maPhieuKham"=r."maPhieuKham" and l."maChiDinh"=c."maChiDinh")
              group by 1,2
            ), raw_evidence as (
              select r."maPhieuKham",
                case when l."maChiDinh" is not null and c."maChiDinh" is null
                  then 'unmatched:' || l."maChiDinh"
                  else lower(trim(coalesce(c."tenChiDinh",l."tenXetNghiem"))) end name_key,
                coalesce(c."tenChiDinh",l."tenXetNghiem") name
              from reviewed r join "KETQUACANLAMSANG" l using ("maPhieuKham")
              left join "CHIDINHGOIKHAM" c on c."maGoi"=r."maGoi" and c."maChiDinh"=l."maChiDinh"
              where nullif(trim(l."tenXetNghiem"),'') is not null
              union all
              select p."maPhieuKham",p.name_key,p.name
              from planned p join "SINHHIEU" s using ("maPhieuKham")
              where (p.name_key='đo sinh hiệu' and s."huyetApTamThu" is not null
                and s."huyetApTamTruong" is not null and s."nhipTim" is not null and s."nhietDoC" is not null)
                 or (p.name_key='đo huyết áp' and s."huyetApTamThu" is not null and s."huyetApTamTruong" is not null)
                 or (p.name_key='đánh giá bmi' and s."bmi" is not null)
            ), evidence as (
              select "maPhieuKham",name_key,min(name) name,count(*) "resultCount"
              from raw_evidence group by 1,2
            )
            select coalesce(p."maPhieuKham",e."maPhieuKham") "maPhieuKham",
              coalesce(p.name,e.name) name,p.price,p.mandatory,
              p.name_key is not null "inPackage",coalesce(e."resultCount",0) "resultCount"
            from planned p full join evidence e using ("maPhieuKham",name_key)
            order by 1,2
            """,id,station);
        var byRecord = new HashMap<Object,List<Map<String,Object>>>();
        for (var item : costs)
            byRecord.computeIfAbsent(item.get("maPhieuKham"),key -> new ArrayList<>()).add(item);
        for (var row : rows) {
            ReviewNote.describe(row);
            var items = byRecord.getOrDefault(row.get("maPhieuKham"),List.of());
            row.put("costItems",items);
            // Each evidenced service once; multiple result values do not imply multiple charges.
            var priced = items.stream().filter(i -> ((Number)i.get("resultCount")).longValue()>0
                    && i.get("price") instanceof Number).toList();
            row.put("referenceCost",priced.isEmpty()?null:priced.stream()
                    .map(i -> new BigDecimal(i.get("price").toString())).reduce(BigDecimal.ZERO,BigDecimal::add));
        }
        return rows;
    }

    public int approveUnflagged(String id, List<UUID> selected) {
        batch(id,true);
        throw new IllegalArgumentException("Cần đối chiếu chứng từ trên từng phiếu trước khi duyệt");
    }

    public record Decision(String result,String reason,String exclusion,BigDecimal excluded,
                           BigDecimal cost,BigDecimal rate,String evidence) {}

    public void updateReview(UUID key, Decision decision) {
        var ids = db.queryForList("select \"maDot\" from \"KETQUAGIAMDINH\" where \"maKetQua\"=?",String.class,key);
        check(!ids.isEmpty(),"Không tìm thấy phiếu");
        String id = ids.getFirst();
        var station = batch(id,true);
        var row = records(id, station).stream().filter(r -> key.equals(r.get("id"))).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Phiếu đã chuyển trạm"));
        var note = ReviewNote.decide(decision, row);
        db.update("""
            update "KETQUAGIAMDINH" set "ketQua"=?, "biGanCo"=true,"lyDoGanCo"=?, "lyDoXuatToan"=?
            where "maKetQua"=? and "maDot"=?
            """,decision.result(),note.format(),"XUAT_TOAN".equals(decision.result()) ? note.reason() : null,key,id);
    }

    private record Totals(BigDecimal amount, BigDecimal insurance) {}

    private Totals totals(String id, String station) {
        var expected = db.queryForList("select p.\"maPhieuKham\" " + ELIGIBLE, String.class,station,id);
        var records = records(id, station);
        var pending = new HashSet<>(expected);
        check(!records.isEmpty() && expected.size()==records.size(),"Còn thiếu phiếu. Hãy nạp lại và đối chiếu toàn bộ đợt");
        BigDecimal total=BigDecimal.ZERO, insurance=BigDecimal.ZERO;
        for (var r:records) {
            check(pending.remove((String)r.get("maPhieuKham")), "Phiếu đã thay đổi ngày hoặc trạng thái");
            ReviewNote.verified(r);
            total = total.add((BigDecimal) r.get("chapNhan"));
            insurance = insurance.add((BigDecimal) r.get("phanBHYT"));
        }
        return new Totals(total,insurance);
    }

    public void completeReview(String id) {
        var totals = totals(id,batch(id,true));
        var amount = totals.amount();
        var insurance = totals.insurance();
        String code = db.queryForObject("""
            insert into "QUYETTOAN" ("maQuyetToan","maDot","tongKinhPhi","phanBHYT","phanNganSach","trangThai")
            values (?,?,?,?,?,'CHO_DUYET') on conflict ("maDot") do update set
              "tongKinhPhi"=excluded."tongKinhPhi","phanBHYT"=excluded."phanBHYT","phanNganSach"=excluded."phanNganSach",
              "trangThai"='CHO_DUYET' where "QUYETTOAN"."trangThai"='TU_CHOI' returning "maQuyetToan"
            """,String.class,"QT-"+UUID.randomUUID(),id,amount,insurance,amount.subtract(insurance));
        db.update("update \"KETQUAGIAMDINH\" set \"maQuyetToan\"=? where \"maDot\"=?",code,id);
        db.update("update \"DOTGIAMDINH\" set \"trangThai\"='DA_GIAM_DINH' where \"maDot\"=?",id);
    }

    @Transactional(readOnly=true)
    public Object getSettlements() {
        scope.requireApproval();
        return scoped("""
            select q."maQuyetToan",q."maDot",q."tongKinhPhi",q."phanBHYT",q."phanNganSach",q."trangThai",
              q."lyDoTuChoi",
              case when q."trangThai"='DA_DUYET_CHO_GUI' then 'CHO_GUI'
                   when q."trangThai" in ('DA_DUYET','DA_GUI') then 'TIEP_NHAN' end "trangThaiGui",
              d."kyGiamDinh",d."trangThai" "trangThaiGiamDinh",d."ngayBatDau"::text,d."ngayKetThuc"::text,d."maTram",
              count(*) "tongHoSo",count(*) filter(where k."ketQua"='XUAT_TOAN') "xuatToan"
            from "QUYETTOAN" q join review_stations d using ("maDot")
            join "KETQUAGIAMDINH" k using ("maDot") where d."maTram" in (:stations)
            group by q."maQuyetToan", d."kyGiamDinh",d."trangThai",d."ngayBatDau",d."ngayKetThuc",d."maTram"
            order by d."ngayKetThuc" desc, q."maDot"
            """);
    }

    @Transactional(readOnly=true)
    public Object details(String id) {
        scope.requireApproval();
        String station = batch(id,false);
        var result = new LinkedHashMap<String,Object>();
        var items = records(id,station);
        result.put("records", items);
        result.put("configured",gateway.configured());
        var summaries = db.queryForList("select * from \"QUYETTOAN\" where \"maDot\"=?",id);
        check(!summaries.isEmpty(),"Không tìm thấy quyết toán");
        var summary = summaries.getFirst();
        if (Set.of("DA_DUYET_CHO_GUI","DA_DUYET","DA_GUI").contains(summary.get("trangThai"))) {
            var export = new LinkedHashMap<String,Object>();
            for (var field:List.of("maQuyetToan","maDot","tongKinhPhi","phanBHYT","phanNganSach","trangThai"))
                export.put(field,summary.get(field));
            export.put("chiTiet",items.stream().map(item -> {
                var row = new LinkedHashMap<String,Object>();
                for (var field:List.of("maPhieuKham","ketQua","chiPhi","tienLoai","tyLeBHYT","chapNhan","phanBHYT","phanNganSach","lyDoXuatToan"))
                    row.put(field,item.get(field));
                return row;
            }).toList());
            result.put("bienBan",new tools.jackson.databind.ObjectMapper().writeValueAsString(export));
        }
        return result;
    }

    public void decideSettlement(String id, boolean approve, String reason) {
        scope.requireApproval();
        var station = batch(id,false);
        var rows = db.queryForList("""
            select q.* from "QUYETTOAN" q join "DOTGIAMDINH" d using ("maDot")
            where q."maDot"=? and q."trangThai"='CHO_DUYET' and d."trangThai"='DA_GIAM_DINH' for update
            """,id);
        check(!rows.isEmpty(),"Đợt không còn chờ duyệt");
        var q = rows.getFirst();
        if (!approve) {
            check(reason!=null && !reason.isBlank(),"Cần nhập lý do từ chối");
            db.update("""
                update "QUYETTOAN" set "trangThai"='TU_CHOI',"lyDoTuChoi"=? where "maDot"=?
                """,reason.trim(),id);
            db.update("update \"DOTGIAMDINH\" set \"trangThai\"='DANG_GIAM_DINH' where \"maDot\"=?",id);
            return;
        }
        var calculated = totals(id,station);
        var total = calculated.amount();
        var insurance = calculated.insurance();
        check(total.compareTo((BigDecimal)q.get("tongKinhPhi"))==0 && insurance.compareTo((BigDecimal)q.get("phanBHYT"))==0
                && total.subtract(insurance).compareTo((BigDecimal)q.get("phanNganSach"))==0,
                "Kinh phí không khớp từng phiếu. Hãy trả lại đợt để đối chiếu");
        db.update("update \"QUYETTOAN\" set \"trangThai\"='DA_DUYET_CHO_GUI' where \"maDot\"=?",id);
    }

    public void send(String id) {
        scope.requireApproval();
        batch(id,false);
        var rows = db.queryForList("""
            select "maQuyetToan","phanBHYT","tongKinhPhi" from "QUYETTOAN"
            where "maDot"=? and "trangThai"='DA_DUYET_CHO_GUI' for update
            """,id);
        check(!rows.isEmpty(),"Không có quyết toán chờ gửi");
        var response = gateway.submit(rows.getFirst());
        check("TIEP_NHAN".equals(response.status()),response.reason());
        db.update("update \"QUYETTOAN\" set \"trangThai\"='DA_GUI' where \"maDot\"=?",id);
    }
}
