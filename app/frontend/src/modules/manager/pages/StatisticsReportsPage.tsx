import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, BarChart3, FileSearch, RefreshCw } from "lucide-react";
import { managerApi, type ManagerReport, type ReportRow, type ReportType } from "../services/managerApi";
import "../manager.css";

const REPORTS: { id: ReportType; label: string; description: string }[] = [
  { id: "coverage", label: "Bao phủ theo khu vực / tuổi", description: "Số người và số lượt khám, nhóm theo khu vực và tuổi." },
  { id: "disease", label: "Cơ cấu bệnh", description: "Tổng hợp chẩn đoán sơ bộ theo khu vực." },
  { id: "settlement", label: "Quyết toán kinh phí", description: "Tổng kinh phí, BHYT, ngân sách và số phiếu xuất toán." },
  { id: "referrals", label: "Chuyển tuyến", description: "Thống kê theo lý do chuyển tuyến và chẩn đoán." },
  { id: "capacity", label: "Công suất trạm / bác sĩ", description: "Số phiếu khám và phiếu hoàn tất theo trạm, bác sĩ." },
];

function localDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function valueFor(row: ReportRow, type: ReportType) {
  if (type === "settlement") return row.amount ?? 0;
  if (type === "capacity") return row.total ?? 0;
  return row.primaryValue ?? 0;
}

function number(value: number | undefined) {
  return new Intl.NumberFormat("vi-VN").format(value ?? 0);
}

function currency(value: number | undefined) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value ?? 0);
}

function ReportDataTable({ report }: { report: ManagerReport }) {
  if (!report.rows.length) return <div className="manager-empty compact"><FileSearch size={26} /><h3>Không có dữ liệu trong khoảng đã chọn</h3><p>Thử mở rộng thời gian hoặc đổi loại báo cáo.</p></div>;
  if (report.type === "settlement") return <div className="manager-table-wrap"><table className="manager-table"><thead><tr><th>Kỳ quyết toán</th><th>Trạng thái</th><th>Tổng kinh phí</th><th>Quỹ BHYT</th><th>Ngân sách</th><th>Hồ sơ / xuất toán</th></tr></thead><tbody>{report.rows.map((row, index) => <tr key={`${row.group}-${index}`}><td><strong>{row.group}</strong></td><td>{row.category}</td><td>{currency(row.amount)}</td><td>{currency(row.bhyt)}</td><td>{currency(row.budget)}</td><td>{number(row.totalCases)} / {number(row.excludedCases)}</td></tr>)}</tbody></table></div>;
  if (report.type === "capacity") return <div className="manager-table-wrap"><table className="manager-table"><thead><tr><th>Trạm y tế</th><th>Bác sĩ</th><th>Lượt khám</th><th>Hoàn tất</th><th>Đang xử lý</th><th>Đã hủy</th><th>Vắng mặt*</th></tr></thead><tbody>{report.rows.map((row, index) => <tr key={`${row.group}-${row.category}-${index}`}><td><strong>{row.group}</strong></td><td>{row.category || "Chưa gán"}</td><td>{number(row.total)}</td><td>{number(row.completed)}</td><td>{number(row.inProgress)}</td><td>{number(row.cancelled)}</td><td>{number(row.noShow)}</td></tr>)}</tbody></table></div>;
  return <div className="manager-table-wrap"><table className="manager-table"><thead><tr><th>{report.type === "coverage" ? "Khu vực" : report.type === "disease" ? "Chẩn đoán" : "Lý do chuyển tuyến"}</th><th>{report.type === "coverage" ? "Nhóm tuổi" : report.type === "referrals" ? "Chẩn đoán" : "Khu vực"}</th><th>{report.type === "coverage" ? "Người đã khám" : "Số lượt"}</th><th>{report.type === "coverage" ? "Tổng lượt khám" : "Người dân"}</th></tr></thead><tbody>{report.rows.map((row, index) => <tr key={`${row.group}-${row.category}-${index}`}><td><strong>{row.group}</strong></td><td>{row.category}</td><td>{number(row.primaryValue)}</td><td>{number(row.secondaryValue)}</td></tr>)}</tbody></table></div>;
}

export default function StatisticsReportsPage() {
  const today = useMemo(() => localDate(new Date()), []);
  const monthStart = useMemo(() => { const date = new Date(); date.setDate(1); return localDate(date); }, []);
  const [type, setType] = useState<ReportType>("coverage");
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [region, setRegion] = useState("");
  const [regions, setRegions] = useState<string[]>([]);
  const [report, setReport] = useState<ManagerReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => { void managerApi.riskFilters().then((result) => setRegions(result.regions)).catch(() => setRegions([])); }, []);

  const runReport = async (saveHistory: boolean) => {
    if (loading) return;
    if (!from || !to || from > to || to > today) {
      setError("Chọn khoảng ngày hợp lệ và không vượt quá ngày hôm nay.");
      return;
    }
    setLoading(true); setError(""); setNotice("");
    try {
      const result = await managerApi.report({ type, from, to, region });
      setReport(result);
      if (!saveHistory) return;
      try {
        await managerApi.saveReportHistory(type, `${from} đến ${to}`);
        setNotice("Đã tổng hợp dữ liệu và lưu kỳ báo cáo vào lịch sử.");
      } catch (err) {
        setError(err instanceof Error ? `Báo cáo đã tải nhưng không lưu được lịch sử: ${err.message}` : "Báo cáo đã tải nhưng không lưu được lịch sử.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tạo được báo cáo");
    } finally { setLoading(false); }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runReport(true);
  };

  const clearReport = () => {
    setReport(null);
    setError("");
    setNotice("");
  };

  const maxValue = Math.max(1, ...(report?.rows.map((row) => valueFor(row, type)) ?? []));
  const totalValue = report?.rows.reduce((sum, row) => sum + valueFor(row, type), 0) ?? 0;
  const currentType = REPORTS.find((item) => item.id === type)!;

  return <section className="manager-page">
    <div className="manager-page-heading">
      <div><h1>Báo cáo thống kê</h1>
        <p>Chọn chỉ tiêu, khoảng thời gian và khu vực để tổng hợp trực tiếp từ dữ liệu hệ thống.</p></div>
      <button className="manager-button secondary" type="button" onClick={() => void runReport(false)} disabled={loading || !report}><RefreshCw size={16} /> Cập nhật báo cáo</button>
    </div>

    {error && <div className="manager-alert error" role="alert"><AlertTriangle size={18} />{error}</div>}
    {notice && <div className="manager-alert success" role="status"><BarChart3 size={18} />{notice}</div>}
    <form className="manager-report-filters" onSubmit={submit}>
      <label className="manager-field report-type-field">Loại báo cáo<select value={type} disabled={loading} onChange={(event) => { setType(event.target.value as ReportType); clearReport(); }}>
        {REPORTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select><small>{currentType.description}</small></label>
      <label className="manager-field">Từ ngày<input type="date" value={from} max={to || today} required disabled={loading} onChange={(event) => { setFrom(event.target.value); clearReport(); }} /></label>
      <label className="manager-field">Đến ngày<input type="date" value={to} min={from} max={today} required disabled={loading} onChange={(event) => { setTo(event.target.value); clearReport(); }} /></label>
      <label className="manager-field">Khu vực<select value={region} disabled={loading} onChange={(event) => { setRegion(event.target.value); clearReport(); }}><option value="">Tất cả khu vực</option>{regions.map((value) => <option key={value}>{value}</option>)}</select></label>
      <button className="manager-button primary report-submit" type="submit" disabled={loading}><BarChart3 size={16} />{loading ? "Đang tổng hợp…" : "Lập báo cáo"}</button>
    </form>

    {!report ? <div className="manager-empty report-empty"><BarChart3 size={30} /><h2>Chưa lập báo cáo</h2><p>Chọn điều kiện rồi bấm “Lập báo cáo” để truy vấn dữ liệu hiện có.</p></div> : <>
      <div className="manager-stat-grid three">
        <div className="manager-stat-card"><span>Nhóm dữ liệu</span><strong>{number(report.totalRows)}</strong><small>{currentType.label}</small></div>
        <div className="manager-stat-card"><span>{type === "settlement" ? "Tổng kinh phí" : type === "capacity" ? "Tổng lượt khám" : type === "coverage" ? "Người/lượt khám" : "Giá trị tổng hợp"}</span><strong>{type === "settlement" ? currency(totalValue) : number(totalValue)}</strong><small>{report.from} — {report.to}</small></div>
        <div className="manager-stat-card"><span>Phạm vi</span><strong className="scope-value">{region || "Toàn bộ khu vực"}</strong><small>{report.rows.length ? "Dữ liệu từ cơ sở dữ liệu" : "Chưa có bản ghi khớp bộ lọc"}</small></div>
      </div>

      {report.rows.length > 0 && <section className="manager-card manager-chart-card">
        <div className="manager-card-heading"><div><h2>Phân bố theo nhóm</h2><p>{currentType.description}</p></div></div>
        <div className="manager-bars">{report.rows.slice(0, 12).map((row, index) => <div className="manager-bar-row" key={`${row.group}-${row.category}-${index}`}>
          <div className="manager-bar-label"><strong>{row.group}</strong><span>{row.category}</span></div>
          <div className="manager-bar-track"><span style={{ width: `${Math.max(2, valueFor(row, type) / maxValue * 100)}%` }} /></div>
          <strong className="manager-bar-value">{type === "settlement" ? currency(valueFor(row, type)) : number(valueFor(row, type))}</strong>
        </div>)}</div>
      </section>}
      <section className="manager-card manager-table-card">
        <div className="manager-card-heading"><div><h2>Chi tiết báo cáo</h2><p>{report.rows.length} dòng dữ liệu</p></div></div>
        <ReportDataTable report={report} />
      </section>
      {report.note && <div className="manager-callout warning"><AlertTriangle size={18} /><span>{report.note}</span></div>}
    </>}
  </section>;
}
