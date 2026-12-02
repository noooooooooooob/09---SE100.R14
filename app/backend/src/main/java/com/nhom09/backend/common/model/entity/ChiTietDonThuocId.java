package com.nhom09.backend.common.model.entity;

import java.io.Serializable;
import java.util.Objects;

public class ChiTietDonThuocId implements Serializable {
    private String maDonThuoc;
    private String maThuoc;

    public ChiTietDonThuocId() {
    }

    public ChiTietDonThuocId(String maDonThuoc, String maThuoc) {
        this.maDonThuoc = maDonThuoc;
        this.maThuoc = maThuoc;
    }

    @Override
    public boolean equals(Object object) {
        if (this == object) return true;
        if (!(object instanceof ChiTietDonThuocId that)) return false;
        return Objects.equals(maDonThuoc, that.maDonThuoc)
                && Objects.equals(maThuoc, that.maThuoc);
    }

    @Override
    public int hashCode() {
        return Objects.hash(maDonThuoc, maThuoc);
    }
}
