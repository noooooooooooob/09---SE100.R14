package com.nhom09.backend.modules.manager.uc18_manage_screening_packages.service;

import com.nhom09.backend.common.model.IndicationResultTemplate.ResultType;
import com.nhom09.backend.modules.manager.service.ManagerScope;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Locale;

import static com.nhom09.backend.common.model.ScreeningTargetGroups.normalize;

/** Danh mục dịch vụ dùng chung; đơn giá vẫn thuộc từng gói khám. */
@Service
public class IndicationCatalog {
    public record Entry(String code, String name, ResultType resultType, boolean active) {}
    public record Save(@NotBlank @Pattern(regexp="[A-Za-z0-9_-]{1,16}") String code,
                       @NotBlank @Size(max=150) String name, @NotNull ResultType resultType) {}
    public record Listing(List<Entry> services, boolean canEdit) {}

    private final JdbcTemplate db;
    private final ManagerScope scope;

    public IndicationCatalog(JdbcTemplate db, ManagerScope scope) {
        this.db = db;
        this.scope = scope;
    }

    @Transactional(readOnly=true)
    public Listing list() {
        scope.stations();
        return new Listing(entries(), scope.isGlobal());
    }

    public List<Entry> entries() {
        return db.query("""
            select "maDichVu","tenChiDinh","kieuKetQua","dangApDung"
            from "DANHMUCCHIDINH" order by "maDichVu"
            """, (rs,i) -> new Entry(rs.getString(1),rs.getString(2),
                ResultType.valueOf(rs.getString(3)),rs.getBoolean(4)));
    }

    private void lock() {
        scope.requireGlobal();
        db.execute("lock table \"GOIKHAM\" in share row exclusive mode");
    }

    @Transactional
    public Entry save(String current, Save request) {
        lock();
        String code = request.code().toUpperCase(Locale.ROOT);
        String name = request.name().strip();
        var items = entries();
        if (items.stream().anyMatch(e -> !e.code().equals(current) &&
                (e.code().equalsIgnoreCase(code) || normalize(e.name()).equals(normalize(name)))))
            throw new IllegalArgumentException("Mã hoặc tên chỉ định đã tồn tại");
        if (current == null) {
            db.update("""
                insert into "DANHMUCCHIDINH" ("maDichVu","tenChiDinh","kieuKetQua") values (?,?,?)
                """,code,name,request.resultType().name());
            return new Entry(code,name,request.resultType(),true);
        }
        var old = items.stream().filter(e -> e.code().equals(current)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy chỉ định"));
        if (!current.equals(code)) throw new IllegalArgumentException("Không được đổi mã chỉ định");
        // Package assignments and clinical evidence are name-based in the current schema.
        if (!old.name().equals(name)) {
            var referenced = db.queryForList("""
                select "tenChiDinh" from "CHIDINHGOIKHAM"
                union select "tenXetNghiem" from "KETQUACANLAMSANG"
                """,String.class);
            if (referenced.stream().anyMatch(n -> normalize(n).equals(normalize(old.name()))))
                throw new IllegalArgumentException("Chỉ định đã được sử dụng; không thể đổi tên. Hãy tạo chỉ định mới.");
        }
        db.update("""
            update "DANHMUCCHIDINH" set "tenChiDinh"=?, "kieuKetQua"=? where "maDichVu"=?
            """,name,request.resultType().name(),code);
        return new Entry(code,name,request.resultType(),old.active());
    }

    @Transactional
    public void setActive(String code, boolean active) {
        lock();
        if (db.update("update \"DANHMUCCHIDINH\" set \"dangApDung\"=? where \"maDichVu\"=?",active,code)==0)
            throw new IllegalArgumentException("Không tìm thấy chỉ định");
    }
}
