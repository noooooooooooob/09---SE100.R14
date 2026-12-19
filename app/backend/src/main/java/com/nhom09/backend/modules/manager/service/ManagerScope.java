package com.nhom09.backend.modules.manager.service;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.annotation.RequestScope;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@Component
@RequestScope
public class ManagerScope {
    private final UUID actor;
    private final List<String> stations;
    private final boolean review;
    private final boolean approve;
    private final boolean global;

    public ManagerScope(JdbcTemplate jdbc) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof AccountPrincipal p)
                || p.getRole() != Role.QUAN_LY || p.getNguoiDungId() == null)
            throw denied();
        actor = p.getNguoiDungId();
        var permissions = jdbc.queryForList("""
            SELECT q."phamViQuanLy",
                   coalesce((to_jsonb(q)->>'duocGiamDinh')::boolean,true) review,
                   coalesce((to_jsonb(q)->>'duocPheDuyet')::boolean,true) approve
            FROM "QUANLY" q WHERE "idNguoiDung"=?
            """, actor).stream().findFirst().orElse(Map.of());
        // Deny missing profiles at the method boundary, outside request bean creation.
        review = Boolean.TRUE.equals(permissions.get("review"));
        approve = Boolean.TRUE.equals(permissions.get("approve"));
        String area = Objects.toString(permissions.get("phamViQuanLy"), "").trim();
        global = area.equals("*") || area.equalsIgnoreCase("Toàn hệ thống");
        stations = area.isBlank() ? List.of() : jdbc.queryForList("""
            SELECT "maTram" FROM "TRAMYTE" WHERE ? OR "maTram" IN
              (SELECT trim(x) FROM regexp_split_to_table(?, '[,;]') x WHERE trim(x) <> '')
            """, String.class, global, area);
    }

    private static ResponseStatusException denied() {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, "Chưa có quyền thực hiện thao tác trong phạm vi này");
    }

    public UUID actor() {
        stations();
        return actor;
    }

    public List<String> stations() {
        if (!global && stations.isEmpty()) throw denied();
        return stations;
    }
    public void check(String code) { if (code==null || !stations().contains(code)) throw denied(); }
    public boolean isGlobal() { return global; }
    public void requireGlobal() { if (!global) throw denied(); }
    public void requireReview() { if (!review) throw denied(); }
    public void requireApproval() { if (!approve) throw denied(); }
}
