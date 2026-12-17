import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, CircleHelp, FileCheck2, FilePlus2, RefreshCw, ShieldAlert, X } from "lucide-react";
import { managerApi, type ReviewBatch, type ReviewRecord } from "../services/managerApi";
import "../manager.css";

function dateLabel(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("vi-VN");
}

function statusLabel(status: string) {
  if (status === "HOP_LE") return "Hợp lệ";
  if (status === "XUAT_TOAN") return "Xuất toán";
  if (status === "DA_GIAM_DINH") return "Đã hoàn tất";
  return "Chờ xử lý";
}

export default function ReviewManagementPage() {
  const [batches, setBatches] = useState<ReviewBatch[]>([]);
  const [batchId, setBatchId] = useState("");
  const [recordLoad, setRecordLoad] = useState<{ batchId: string; items: ReviewRecord[]; error?: string } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const [reasonDraft, setReasonDraft] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const batch = batches.find((item) => item.maDot === batchId);
  const currentRecords = recordLoad?.batchId === batchId ? recordLoad : null;
  const records = currentRecords?.items ?? [];
  const recordsLoading = Boolean(batchId && !currentRecords);
  const selected = records.find((item) => item.id === selectedId) ?? records[0];
  const reason = reasonDraft ?? selected?.lyDoXuatToan ?? selected?.lyDoGanCo ?? "";
  const flaggedCount = records.filter((item) => item.biGanCo || item.trungGoi || item.saiGoi).length;
  const pendingCount = records.filter((item) => item.ketQua === "CHO_XU_LY" || item.ketQua === "CHO_GIAM_DINH").length;
  const isClosed = batch?.trangThai === "DA_GIAM_DINH";
  const needsReason = Boolean(selected && (selected.biGanCo || selected.trungGoi || selected.saiGoi));

  const loadBatches = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await managerApi.reviewBatches();
      setBatches(result);
      setBatchId((current) => result.some((item) => item.maDot === current) ? current : result[0]?.maDot ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được đợt giám định");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadBatches(); }, [loadBatches]);
  useEffect(() => {
    if (!batchId) return;
    const controller = new AbortController();
    void managerApi.reviewRecords(batchId, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setRecordLoad({ batchId, items });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setRecordLoad({ batchId, items: [], error: err instanceof Error ? err.message : "Không tải được hồ sơ giám định" });
        }
      });
    return () => controller.abort();
  }, [batchId, reloadKey]);

  const refresh = () => {
    setRecordLoad(null);
    setReloadKey((key) => key + 1);
    void loadBatches();
  };

  const runAction = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      setReasonDraft(null);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Thao tác không thành công");
    } finally {
      setBusy(false);
    }
  };

  const handleDecision = (result: "HOP_LE" | "XUAT_TOAN") => {
    if (!selected) return;
    if ((result === "XUAT_TOAN" || needsReason) && !reason.trim()) {
      setError(result === "XUAT_TOAN" ? "Nhập lý do xuất toán trước khi lưu." : "Hồ sơ có dấu hiệu cần giải trình nếu vẫn xác nhận hợp lệ.");
      return;
    }
    void runAction(
      () => managerApi.updateReview(selected.id, result, reason.trim()),
      result === "HOP_LE" ? "Đã xác nhận hồ sơ hợp lệ." : "Đã ghi nhận hồ sơ xuất toán."
    );
  };

  return (
    <section className="manager-page">
      <div className="manager-page-heading">
        <div><h1>Giám định hồ sơ khám</h1>
          <p>Rà soát phiếu khám hoàn tất, ghi nhận kết quả hợp lệ hoặc xuất toán kèm lý do.</p></div>
        <button className="manager-button secondary" type="button" onClick={refresh} disabled={loading || recordsLoading || busy}><RefreshCw size={16} /> Làm mới</button>
      </div>

      {(error || currentRecords?.error) && <div className="manager-alert error" role="alert"><AlertTriangle size={18} />{error || currentRecords?.error}</div>}
      {notice && <div className="manager-alert success" role="status"><Check size={18} />{notice}</div>}

      <div className="manager-toolbar-card">
        <label className="manager-field manager-batch-field">Đợt giám định
          <select value={batchId} onChange={(event) => {
            setBatchId(event.target.value);
            setRecordLoad(null);
            setSelectedId("");
            setReasonDraft(null);
            setNotice("");
            setError("");
          }} disabled={loading || busy || batches.length === 0}>
            {batches.length === 0 && <option value="">Chưa có đợt giám định</option>}
            {batches.map((item) => <option value={item.maDot} key={item.maDot}>{item.kyGiamDinh} · {item.maDot}</option>)}
          </select>
        </label>
        {batch && <div className="manager-batch-meta"><span className={`manager-status ${isClosed ? "positive" : "warning"}`}>{statusLabel(batch.trangThai)}</span>
          <span>{dateLabel(batch.ngayBatDau)} – {dateLabel(batch.ngayKetThuc)}</span></div>}
        {batch && !isClosed && <div className="manager-toolbar-actions">
          <button type="button" className="manager-button secondary" disabled={busy || recordsLoading} onClick={() => void runAction(async () => {
            const result = await managerApi.loadCompletedRecords(batchId);
            setNotice(`Đã nạp ${result.added} phiếu khám hoàn tất chưa được giám định.`);
          }, "Đã nạp hồ sơ khám hoàn tất.") }><FilePlus2 size={16} /> Nạp phiếu hoàn tất</button>
          <button type="button" className="manager-button secondary" disabled={busy || pendingCount === 0} onClick={() => void runAction(async () => {
            const result = await managerApi.approveUnflagged(batchId);
            setNotice(`Đã xác nhận ${result.updated} hồ sơ không gắn cờ là hợp lệ.`);
          }, "Đã xử lý các hồ sơ không gắn cờ.") }><Check size={16} /> Duyệt nhanh hồ sơ sạch</button>
          <button type="button" className="manager-button primary" disabled={busy || records.length === 0 || pendingCount > 0} onClick={() => {
            if (window.confirm("Hoàn tất đợt giám định? Sau khi hoàn tất, các kết quả trong đợt sẽ bị khóa.")) {
              void runAction(() => managerApi.completeReview(batchId), "Đợt giám định đã hoàn tất.");
            }
          }}><FileCheck2 size={16} /> Hoàn tất đợt</button>
        </div>}
      </div>

      <div className="manager-stat-grid three">
        <div className="manager-stat-card"><span>Tổng hồ sơ</span><strong>{records.length}</strong><small>Đang thuộc đợt đã chọn</small></div>
        <div className="manager-stat-card"><span>Chờ xử lý</span><strong>{pendingCount}</strong><small>Cần có kết quả trước khi hoàn tất</small></div>
        <div className="manager-stat-card"><span>Có dấu hiệu cần xem</span><strong>{flaggedCount}</strong><small>Trùng gói, sai gói hoặc cờ giám định</small></div>
      </div>

      {loading || recordsLoading ? <p role="status">Đang tải hồ sơ giám định…</p> : currentRecords?.error ? null : !batch ? (
        !error && <div className="manager-empty"><CircleHelp size={28} /><h2>Chưa có đợt giám định</h2><p>Đợt giám định cần được khai báo trước khi nạp và rà soát hồ sơ.</p></div>
      ) : (
        <div className="manager-review-grid">
          <section className="manager-card manager-record-list">
            <div className="manager-card-heading"><div><h2>Hồ sơ trong đợt</h2><p>{records.length} phiếu khám</p></div></div>
            {records.length === 0 ? <div className="manager-empty compact"><FilePlus2 size={25} /><h3>Chưa có hồ sơ trong đợt</h3><p>Dùng “Nạp phiếu hoàn tất” để lấy các phiếu khám trong khoảng ngày của đợt.</p></div> :
              <div className="manager-record-buttons">{records.map((item) => {
                const flagged = item.biGanCo || item.trungGoi || item.saiGoi;
                return <button type="button" key={item.id} disabled={busy} className={`manager-record-option${selected?.id === item.id ? " selected" : ""}`} onClick={() => { setSelectedId(item.id); setReasonDraft(null); setError(""); }}>
                  <span className="manager-record-option-top"><strong>{item.hoTen || "Chưa có thông tin người dân"}</strong><span className={`manager-status ${item.ketQua === "HOP_LE" ? "positive" : item.ketQua === "XUAT_TOAN" ? "negative" : "warning"}`}>{statusLabel(item.ketQua)}</span></span>
                  <span>{item.maPhieuKham} · {dateLabel(item.ngayKham)}</span>
                  {flagged && <small className="manager-flag-line"><ShieldAlert size={13} /> Có dấu hiệu cần kiểm tra</small>}
                </button>;
              })}</div>}
          </section>

          <section className="manager-card manager-review-detail">
            {!selected ? <div className="manager-empty compact"><FileCheck2 size={25} /><h3>Chọn một hồ sơ</h3><p>Chi tiết giám định sẽ hiển thị tại đây.</p></div> : <>
              <div className="manager-card-heading"><div><span className="manager-eyebrow">CHI TIẾT PHIẾU KHÁM</span><h2>{selected.hoTen || "Người dân"}</h2></div>
                <span className={`manager-status ${selected.ketQua === "HOP_LE" ? "positive" : selected.ketQua === "XUAT_TOAN" ? "negative" : "warning"}`}>{statusLabel(selected.ketQua)}</span></div>
              <div className="manager-detail-grid">
                <div><span>Mã phiếu khám</span><strong>{selected.maPhieuKham}</strong></div>
                <div><span>Ngày khám</span><strong>{dateLabel(selected.ngayKham)}</strong></div>
                <div><span>CCCD</span><strong>{selected.cccd || "—"}</strong></div>
                <div><span>Ngày sinh</span><strong>{dateLabel(selected.ngaySinh)}</strong></div>
                <div><span>Trạm y tế</span><strong>{selected.tram || "—"}</strong></div>
                <div><span>Gói khám</span><strong>{selected.maGoi || "—"}</strong></div>
                <div><span>Mức nguy cơ đã xác nhận</span><strong>{selected.mucNguyCo ?? "—"}</strong></div>
                <div><span>Chẩn đoán sơ bộ</span><strong>{selected.chanDoan || "Chưa ghi"}</strong></div>
              </div>
              {(selected.biGanCo || selected.trungGoi || selected.saiGoi) && <div className="manager-flag-box"><ShieldAlert size={17} /><div><strong>Cần rà soát dấu hiệu</strong>
                {selected.biGanCo && <span>Hồ sơ đã được gắn cờ: {selected.lyDoGanCo || "chưa có diễn giải"}</span>}
                {selected.trungGoi && <span>Có lượt cùng mã sức khỏe trong chu kỳ áp dụng của gói khám.</span>}
                {selected.saiGoi && <span>Mã gói trên phiếu khám không trùng với phiếu đăng ký.</span>}
              </div></div>}
              {selected.lyDoXuatToan && <div className="manager-reason-box"><strong>Lý do xuất toán đã ghi</strong><span>{selected.lyDoXuatToan}</span></div>}
              {!isClosed && <div className="manager-decision-panel">
                <label className="manager-field">Giải trình / lý do xuất toán{(needsReason || selected.ketQua === "XUAT_TOAN") && <em> Bắt buộc</em>}
                  <textarea value={reason} onChange={(event) => setReasonDraft(event.target.value)} disabled={busy} rows={3} placeholder={needsReason ? "Giải trình căn cứ xác nhận hoặc nêu lý do loại hồ sơ" : "Nhập lý do nếu loại hồ sơ khỏi quyết toán"} />
                </label>
                <div className="manager-decision-actions">
                  <button className="manager-button primary" type="button" disabled={busy} onClick={() => handleDecision("HOP_LE")}><Check size={16} /> Xác nhận hợp lệ</button>
                  <button className="manager-button danger" type="button" disabled={busy} onClick={() => handleDecision("XUAT_TOAN")}><X size={16} /> Xuất toán</button>
                </div>
              </div>}
            </>}
          </section>
        </div>
      )}
    </section>
  );
}
