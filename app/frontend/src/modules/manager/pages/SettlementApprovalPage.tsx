import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, FileText, RefreshCw, Send, ShieldCheck, X } from "lucide-react";
import { managerApi, type Settlement } from "../services/managerApi";
import "../manager.css";

const money = (value: number | null | undefined) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value ?? 0);
const dateLabel = (value: string | null | undefined) => value ? new Date(value).toLocaleDateString("vi-VN") : "—";

function label(status: string) {
  if (status === "DA_DUYET_CHO_GUI") return "Đã duyệt · Chờ gửi BHYT";
  if (status === "DA_DUYET") return "Đã duyệt";
  if (status === "TU_CHOI") return "Từ chối";
  if (status === "DA_GUI") return "Đã gửi";
  return "Chờ phê duyệt";
}

function canDecideSettlement(item: Settlement) {
  return item.trangThaiGiamDinh === "DA_GIAM_DINH"
    && !item.trangThai.startsWith("DA_DUYET")
    && item.trangThai !== "TU_CHOI"
    && item.trangThai !== "DA_GUI";
}

export default function SettlementApprovalPage() {
  const [items, setItems] = useState<Settlement[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const selected = items.find((item) => item.maDot === selectedId) ?? items[0];
  const pending = useMemo(() => items.filter(canDecideSettlement).length, [items]);
  const canDecide = selected && canDecideSettlement(selected);

  const refresh = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await managerApi.settlements();
      setItems(result);
      setSelectedId((current) => result.some((item) => item.maDot === current) ? current : result[0]?.maDot ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được quyết toán");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void refresh(); }, []);

  const decide = async (approve: boolean) => {
    if (!selected || !canDecide || busy || loading) return;
    if (!approve && !reason.trim()) { setError("Nhập lý do từ chối trước khi lưu."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const response = approve
        ? await managerApi.approveSettlement(selected.maDot)
        : await managerApi.rejectSettlement(selected.maDot, reason.trim());
      setNotice(response.message);
      setReason("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không lưu được quyết định");
    } finally { setBusy(false); }
  };

  return <section className="manager-page">
    <div className="manager-page-heading">
      <div><h1>Phê duyệt quyết toán</h1>
        <p>Kiểm tra hồ sơ giám định hoàn tất, phần BHYT và phần ngân sách trước khi ra quyết định.</p></div>
      <button className="manager-button secondary" type="button" onClick={() => void refresh()} disabled={loading || busy}><RefreshCw size={16} /> Làm mới</button>
    </div>

    {error && <div className="manager-alert error" role="alert"><AlertTriangle size={18} />{error}</div>}
    {notice && <div className="manager-alert success" role="status"><Check size={18} />{notice}</div>}
    <div className="manager-stat-grid three">
      <div className="manager-stat-card"><span>Chờ quyết định</span><strong>{pending}</strong><small>Đợt đã giám định xong</small></div>
      <div className="manager-stat-card"><span>Tổng kinh phí đang xem</span><strong>{money(selected?.tongKinhPhi)}</strong><small>Theo số liệu đã lưu trong quyết toán</small></div>
      <div className="manager-stat-card"><span>Hồ sơ xuất toán</span><strong>{selected?.xuatToan ?? 0}</strong><small>Đã loại khỏi phần được thanh toán</small></div>
    </div>

    {items.length === 0 && !loading ? <div className="manager-empty"><FileText size={28} /><h2>Chưa có quyết toán</h2><p>Quyết toán được tạo theo đợt sau khi có dữ liệu kinh phí.</p></div> : <div className="manager-settlement-grid">
      <section className="manager-card manager-record-list">
        <div className="manager-card-heading"><div><h2>Các đợt quyết toán</h2><p>{items.length} đợt</p></div></div>
        <div className="manager-record-buttons">{items.map((item) => <button key={item.maDot} type="button" disabled={busy} onClick={() => { setSelectedId(item.maDot); setReason(""); setError(""); }} className={`manager-record-option${selected?.maDot === item.maDot ? " selected" : ""}`}>
          <span className="manager-record-option-top"><strong>{item.kyGiamDinh}</strong><span className={`manager-status ${item.trangThai.startsWith("DA_DUYET") ? "positive" : item.trangThai === "TU_CHOI" ? "negative" : "warning"}`}>{label(item.trangThai)}</span></span>
          <span>{item.maQuyetToan} · {item.tongHoSo} hồ sơ</span>
          <strong>{money(item.tongKinhPhi)}</strong>
        </button>)}</div>
      </section>

      {selected && <section className="manager-card manager-settlement-detail">
        <div className="manager-card-heading"><div><span className="manager-eyebrow">BIÊN BẢN QUYẾT TOÁN</span><h2>{selected.kyGiamDinh}</h2><p>{selected.maQuyetToan} · Đợt {selected.maDot}</p></div>
          <span className={`manager-status ${selected.trangThai.startsWith("DA_DUYET") ? "positive" : selected.trangThai === "TU_CHOI" ? "negative" : "warning"}`}>{label(selected.trangThai)}</span></div>
        <div className="manager-callout neutral"><ShieldCheck size={18} /><span>Chỉ cho phép quyết định sau khi toàn bộ hồ sơ trong đợt đã được giám định.</span></div>
        <div className="manager-money-breakdown">
          <div><span>Tổng kinh phí</span><strong>{money(selected.tongKinhPhi)}</strong></div>
          <div><span>Quỹ BHYT</span><strong>{money(selected.phanBHYT)}</strong></div>
          <div><span>Ngân sách nhà nước</span><strong>{money(selected.phanNganSach)}</strong></div>
        </div>
        <div className="manager-detail-grid">
          <div><span>Kỳ giám định</span><strong>{selected.kyGiamDinh}</strong></div>
          <div><span>Thời gian đợt</span><strong>{dateLabel(selected.ngayBatDau)} – {dateLabel(selected.ngayKetThuc)}</strong></div>
          <div><span>Tổng phiếu đã giám định</span><strong>{selected.tongHoSo}</strong></div>
          <div><span>Phiếu xuất toán</span><strong>{selected.xuatToan}</strong></div>
        </div>
        {selected.lyDoTuChoi && <div className="manager-reason-box"><strong>Lý do từ chối</strong><span>{selected.lyDoTuChoi}</span></div>}
        {selected.trangThai.startsWith("DA_DUYET") && <div className="manager-callout warning"><Send size={18} /><span>Đã phê duyệt nội bộ. Hệ thống chưa kết nối BHYT nên trạng thái gửi vẫn là chờ xử lý.</span></div>}
        {canDecide && <div className="manager-decision-panel">
          <label className="manager-field">Lý do từ chối <em>Bắt buộc khi từ chối</em>
            <textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Nêu nội dung cần bổ sung hoặc căn cứ từ chối" />
          </label>
          <div className="manager-decision-actions">
            <button className="manager-button primary" type="button" disabled={busy} onClick={() => void decide(true)}><Check size={16} /> Phê duyệt</button>
            <button className="manager-button danger" type="button" disabled={busy} onClick={() => void decide(false)}><X size={16} /> Từ chối</button>
          </div>
        </div>}
        {selected.trangThaiGiamDinh !== "DA_GIAM_DINH" && <div className="manager-callout warning"><AlertTriangle size={18} /><span>Đợt giám định chưa hoàn tất. Quyết toán đang ở chế độ chỉ xem.</span></div>}
      </section>}
    </div>}
  </section>;
}
