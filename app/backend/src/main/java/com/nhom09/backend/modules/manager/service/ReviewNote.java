package com.nhom09.backend.modules.manager.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * The original ERD has a text explanation for flagged reviews, no line-item billing fields.
 * Keep the flag and its resolution together in a readable note. Unrecognized free text is
 * displayed verbatim and is never interpreted as a verified amount.
 */
record ReviewNote(String flag, String reason, String evidence, BigDecimal cost, BigDecimal rate, BigDecimal excluded) {
    private static final String NUMBER = "([0-9]{1,10}(?:\\.[0-9]{1,2})?)";
    private static final Pattern FORM = Pattern.compile(
            "(?s)(.+)\\nĐối chiếu chi phí " + NUMBER + " đ, BHYT " + NUMBER + "%, loại " + NUMBER +
            " đ\\nCăn cứ ([^\\r\\n]+)\\nGiải trình ([^\\r\\n]+)");

    String format() {
        return flag + "\nĐối chiếu chi phí " + cost.toPlainString() + " đ, BHYT " + rate.toPlainString()
                + "%, loại " + excluded.toPlainString() + " đ\nCăn cứ " + evidence + "\nGiải trình " + reason;
    }

    private static String line(String value) {
        if (value == null || value.isBlank() || value.length()>500)
            throw new IllegalArgumentException("Nhập nguồn chứng từ và lý do xử lý, mỗi mục từ 1 đến 500 ký tự");
        return value.strip().replaceAll("\\R"," ");
    }

    private static void amount(BigDecimal n) {
        if (n==null || n.signum()<0 || n.scale()>2 || n.precision()-n.scale()>10)
            throw new IllegalArgumentException("Số tiền hoặc tỷ lệ không hợp lệ, tối đa 2 chữ số thập phân");
    }

    static ReviewNote decide(ManagerWorkService.Decision d, Map<String,Object> row) {
        amount(d.cost());
        amount(d.rate());
        if (d.rate().compareTo(BigDecimal.valueOf(100))>0)
            throw new IllegalArgumentException("Tỷ lệ BHYT không vượt quá 100%");
        BigDecimal removed = BigDecimal.ZERO;
        if ("XUAT_TOAN".equals(d.result())) {
            if ("TOAN_BO".equals(d.exclusion())) removed = d.cost();
            else {
                removed = d.excluded();
                amount(removed);
                if (!"MOT_PHAN".equals(d.exclusion()) || removed.signum()==0 || removed.compareTo(d.cost())>=0)
                    throw new IllegalArgumentException("Tiền loại một phần phải lớn hơn 0 và nhỏ hơn chi phí");
            }
        } else if (!"HOP_LE".equals(d.result())) {
            throw new IllegalArgumentException("Kết quả không hợp lệ");
        }
        var accepted = d.cost().subtract(removed);
        if (accepted.signum()>0 && (!(row.get("cap") instanceof BigDecimal cap) || accepted.compareTo(cap)>0))
            throw new IllegalArgumentException("Thiếu định mức hoặc chi phí được chấp nhận vượt định mức gói");
        String flag = Objects.toString(row.get("lyDoGanCo"),"").strip();
        if (flag.isEmpty()) flag = "Thiếu chứng từ chi phí trên phiếu nguồn";
        return new ReviewNote(flag,line(d.reason()),line(d.evidence()),d.cost(),d.rate(),removed);
    }

    static void describe(Map<String,Object> row) {
        var flag = Objects.toString(row.get("lyDoGanCo"),"");
        var match = FORM.matcher(flag);
        row.put("tienLoai", BigDecimal.ZERO);
        String warnings = Objects.toString(row.remove("warnings"),"");
        if (match.matches() && !"CHO_XU_LY".equals(row.get("ketQua"))) {
            flag = match.group(1);
            var cost = new BigDecimal(match.group(2));
            var removed = new BigDecimal(match.group(4));
            row.put("chiPhi",cost);
            var rate = new BigDecimal(match.group(3));
            var accepted = cost.subtract(removed);
            var insurance = accepted.multiply(rate).movePointLeft(2).setScale(2, RoundingMode.HALF_UP);
            row.put("tyLeBHYT",rate);
            row.put("chapNhan",accepted);
            row.put("phanBHYT",insurance);
            row.put("phanNganSach",accepted.subtract(insurance));
            row.put("tienLoai",removed);
            row.put("phamViXuatToan",removed.compareTo(cost)==0?"TOAN_BO":"MOT_PHAN");
            row.put("canCu",match.group(5));
            row.put("giaiTrinh",match.group(6));
        } else {
            row.put("thieuDuLieu","chi phí và tỷ lệ BHYT theo chứng từ");
            row.put("giaiTrinh",row.get("lyDoXuatToan"));
        }
        row.put("canhBao", warnings);
        if (!warnings.isBlank() && !flag.contains(warnings)) flag = flag.isBlank() ? warnings : flag+" · "+warnings;
        row.put("lyDoGanCo",flag);
    }

    static ReviewNote verified(Map<String,Object> row) {
        if (row.get("chiPhi")==null || "CHO_XU_LY".equals(row.get("ketQua")))
            throw new IllegalArgumentException("Còn phiếu chưa có kết quả hoặc chưa đối chiếu chi phí");
        var decision = new ManagerWorkService.Decision((String)row.get("ketQua"),(String)row.get("giaiTrinh"),
                (String)row.get("phamViXuatToan"),(BigDecimal)row.get("tienLoai"),(BigDecimal)row.get("chiPhi"),
                (BigDecimal)row.get("tyLeBHYT"),(String)row.get("canCu"));
        var note = decide(decision,row);
        if (note.excluded.compareTo(decision.excluded())!=0 || ("XUAT_TOAN".equals(decision.result())
                && !note.reason.equals(row.get("lyDoXuatToan"))))
            throw new IllegalArgumentException("Chi phí hoặc lý do xuất toán chưa khớp");
        return note;
    }
}
