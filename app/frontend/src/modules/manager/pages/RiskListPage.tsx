import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Activity, AlertTriangle, CalendarClock, RefreshCw, Search } from "lucide-react";
import { managerApi, type RiskFilters, type RiskRecord } from "../services/managerApi";
import "../manager.css";

const dateLabel = (value: string | null | undefined) => value ? new Date(value).toLocaleDateString("vi-VN") : "Chưa có lịch";

export default function RiskListPage() {
  const [filters, setFilters] = useState<RiskFilters>({ regions: [], stations: [] });
  const [records, setRecords] = useState<RiskRecord[]>([]);
  const [region, setRegion] = useState("");
  const [station, setStation] = useState("");
  const [ageFrom, setAgeFrom] = useState("");
  const [ageTo, setAgeTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const visibleStations = useMemo(() => filters.stations.filter((item) => !region || item.region === region), [filters.stations, region]);

  const load = async (nextRegion = region, nextStation = station, from = ageFrom, to = ageTo) => {
    setLoading(true); setError("");
    try {
      const result = await managerApi.risks({ region: nextRegion, station: nextStation, ageFrom: from, ageTo: to });
      setRecords(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được danh sách nguy cơ");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    void managerApi.riskFilters().then(setFilters).catch((err: unknown) => setError(err instanceof Error ? err.message : "Không tải được bộ lọc"));
    void load("", "", "", "");
  }, []);

  const apply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (ageFrom && ageTo && Number(ageFrom) > Number(ageTo)) { setError("Tuổi từ phải nhỏ hơn hoặc bằng tuổi đến."); return; }
    void load();
  };

  return <section className="manager-page">
    <div className="manager-page-heading">
      <div><span className="manager-eyebrow">UC23 · THEO DÕI LÂM SÀNG</span><h1>Danh sách nguy cơ</h1>
        <p>Danh sách chỉ lấy mức nguy cơ đã được bác sĩ xác nhận là 3 hoặc 4.</p></div>
      <button className="manager-button secondary" type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={16} /> Làm mới</button>
    </div>

    {error && <div className="manager-alert error" role="alert"><AlertTriangle size={18} />{error}</div>}
    <form className="manager-filter-card" onSubmit={apply}>
      <label className="manager-field">Khu vực<select value={region} onChange={(event) => { setRegion(event.target.value); setStation(""); }}><option value="">Tất cả khu vực</option>{filters.regions.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label className="manager-field">Trạm y tế<select value={station} onChange={(event) => setStation(event.target.value)}><option value="">Tất cả trạm</option>{visibleStations.map((item) => <option value={item.code} key={item.code}>{item.name}</option>)}</select></label>
      <label className="manager-field age-field">Tuổi từ<input type="number" min="0" max="120" value={ageFrom} onChange={(event) => setAgeFrom(event.target.value)} placeholder="Tất cả" /></label>
      <label className="manager-field age-field">Đến tuổi<input type="number" min="0" max="120" value={ageTo} onChange={(event) => setAgeTo(event.target.value)} placeholder="Tất cả" /></label>
      <button className="manager-button primary filter-submit" type="submit" disabled={loading}><Search size={16} /> Lọc danh sách</button>
    </form>

    <div className="manager-stat-grid three">
      <div className="manager-stat-card"><span>Người cần theo dõi</span><strong>{records.length}</strong><small>Mỗi người lấy lần khám xác nhận gần nhất</small></div>
      <div className="manager-stat-card"><span>Nguy cơ mức 4</span><strong>{records.filter((item) => item.mucNguyCo === 4).length}</strong><small>Ưu tiên theo dõi sát</small></div>
      <div className="manager-stat-card"><span>Đã có lịch tái khám</span><strong>{records.filter((item) => item.ngayTaiKham).length}</strong><small>Dựa trên lịch tái khám đã lưu</small></div>
    </div>

    <section className="manager-card manager-table-card">
      <div className="manager-card-heading"><div><h2>Hồ sơ người dân nguy cơ cao</h2><p>{loading ? "Đang tải dữ liệu…" : `${records.length} kết quả`}</p></div></div>
      {records.length === 0 && !loading ? <div className="manager-empty compact"><Activity size={26} /><h3>Không có hồ sơ phù hợp</h3><p>Thử đổi bộ lọc hoặc kiểm tra dữ liệu mức nguy cơ đã xác nhận.</p></div> : <div className="manager-table-wrap">
        <table className="manager-table"><thead><tr><th>Người dân</th><th>Mức nguy cơ</th><th>Chẩn đoán gần nhất</th><th>Trạm / khu vực</th><th>Tái khám</th><th>Đơn thuốc</th></tr></thead>
          <tbody>{records.map((item) => <tr key={item.maPhieuKham}>
            <td><strong>{item.hoTen}</strong><small>{item.cccd} · {item.tuoi == null ? "Chưa rõ tuổi" : `${item.tuoi} tuổi`}</small></td>
            <td><span className={`manager-status risk-${item.mucNguyCo}`}>Mức {item.mucNguyCo}</span></td>
            <td><strong>{item.chanDoan || "Chưa ghi chẩn đoán"}</strong><small>Khám {dateLabel(item.ngayKham)}</small></td>
            <td><strong>{item.tram || "—"}</strong><small>{item.khuVuc || "Chưa phân vùng"}</small></td>
            <td><span className="manager-inline-icon"><CalendarClock size={15} />{dateLabel(item.ngayTaiKham)}</span><small>{item.loiDanTaiKham || ""}</small></td>
            <td>{item.ngayKe ? <><strong>{dateLabel(item.ngayKe)}</strong><small>{item.trangThaiDonThuoc || "Đã kê"}</small></> : <span className="manager-muted">Chưa có dữ liệu</span>}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
  </section>;
}
