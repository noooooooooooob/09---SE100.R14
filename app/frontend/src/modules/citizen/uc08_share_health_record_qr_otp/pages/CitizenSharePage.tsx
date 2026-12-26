import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Download, History, RefreshCw, Share2, ShieldCheck, XCircle } from "lucide-react";
import axios from "axios";
import axiosClient from "../../../../services/api/axiosClient";
import { encodeShareQr } from "../share/qrCode";
import "../share/SharePage.css";

interface ShareCode {
  type: "QR" | "OTP";
  code: string;
  createdAt: string;
  expiresAt: string;
  expiresInSeconds: number;
}

interface ShareHistoryItem {
  id: string;
  type: "QR" | "OTP" | string;
  maskedCode: string;
  createdAt: string;
  expiresAt: string;
  status: "HIEU_LUC" | "DA_SU_DUNG" | "DA_THU_HOI" | "HET_HAN" | string;
}

const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const STATUS_META: Record<string, { label: string; className: string }> = {
  HIEU_LUC: { label: "Đang hiệu lực", className: "is-active" },
  DA_SU_DUNG: { label: "Đã sử dụng", className: "is-used" },
  DA_THU_HOI: { label: "Đã thu hồi", className: "is-revoked" },
  HET_HAN: { label: "Hết hạn", className: "is-expired" },
};

function messageFrom(error: unknown) {
  return axios.isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : "Không thể thực hiện yêu cầu. Hãy thử lại.";
}

function secondsUntil(expiresAt: string, fallbackSeconds: number): number {
  const parsed = Date.parse(expiresAt);
  if (Number.isNaN(parsed)) return Math.max(0, fallbackSeconds);
  return Math.max(0, Math.ceil((parsed - Date.now()) / 1000));
}

function formatDateTime(value: string) {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? "—" : dateTimeFormatter.format(new Date(parsed));
}

function downloadQrPng(matrix: boolean[][], code: string) {
  const quietZone = 3;
  const moduleSize = 14;
  const dimension = (matrix.length + quietZone * 2) * moduleSize;
  const canvas = document.createElement("canvas");
  canvas.width = dimension;
  canvas.height = dimension;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, dimension, dimension);
  ctx.fillStyle = "#14284a";
  matrix.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) {
        ctx.fillRect((x + quietZone) * moduleSize, (y + quietZone) * moduleSize, moduleSize, moduleSize);
      }
    });
  });
  const link = document.createElement("a");
  link.download = `so-suc-khoe-qr-${code}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export default function CitizenSharePage() {
  const [type, setType] = useState<"QR" | "OTP">("OTP");
  const [share, setShare] = useState<ShareCode | null>(null);
  const [history, setHistory] = useState<ShareHistoryItem[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);

  const loadShareState = useCallback(async (signal?: AbortSignal) => {
    const [activeRes, historyRes] = await Promise.all([
      axiosClient.get<ShareCode | null>("/api/v1/citizen/share-code", { signal }),
      axiosClient.get<ShareHistoryItem[]>("/api/v1/citizen/share-code/history", { signal }),
    ]);
    if (signal?.aborted) return;
    if (activeRes.data) {
      setShare(activeRes.data);
      setSeconds(secondsUntil(activeRes.data.expiresAt, activeRes.data.expiresInSeconds));
    } else {
      setShare(null);
      setSeconds(0);
    }
    setHistory(Array.isArray(historyRes.data) ? historyRes.data : []);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadShareState(controller.signal).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(messageFrom(cause));
    });
    return () => controller.abort();
  }, [attempt, loadShareState]);

  useEffect(() => {
    if (!share) return;
    const syncRemaining = () => {
      const next = secondsUntil(share.expiresAt, 0);
      setSeconds(next);
      if (next === 0) {
        setShare(null);
        void loadShareState().catch(() => undefined);
      }
    };
    syncRemaining();
    const timer = window.setInterval(syncRemaining, 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") syncRemaining();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [share, loadShareState]);

  const createCode = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await axiosClient.post<ShareCode>("/api/v1/citizen/share-code", { type });
      setShare(response.data);
      setSeconds(secondsUntil(response.data.expiresAt, response.data.expiresInSeconds));
      setNotice("Mã chia sẻ dùng một lần có hiệu lực tối đa 30 phút. Mã cũ (nếu có) đã được thu hồi.");
      const historyRes = await axiosClient.get<ShareHistoryItem[]>("/api/v1/citizen/share-code/history");
      setHistory(Array.isArray(historyRes.data) ? historyRes.data : []);
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async () => {
    setBusy(true);
    setError("");
    try {
      await axiosClient.delete("/api/v1/citizen/share-code");
      setShare(null);
      setSeconds(0);
      setNotice("Mã chia sẻ đã được thu hồi.");
      const historyRes = await axiosClient.get<ShareHistoryItem[]>("/api/v1/citizen/share-code/history");
      setHistory(Array.isArray(historyRes.data) ? historyRes.data : []);
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  };

  const refreshState = async () => {
    setRefreshing(true);
    setError("");
    try {
      await loadShareState();
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setRefreshing(false);
    }
  };

  const copyCode = async () => {
    if (!share) return;
    try {
      await navigator.clipboard.writeText(share.code);
      setNotice("Đã sao chép mã chia sẻ.");
    } catch {
      setError("Trình duyệt không cho phép sao chép tự động. Hãy chọn và sao chép mã.");
    }
  };

  const countdown = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const qrMatrix = share?.type === "QR" ? encodeShareQr(share.code) : null;

  return (
    <section className="share-page" aria-labelledby="share-page-title">
      <header>
        <div>
          <h1 id="share-page-title">Chia sẻ Sổ sức khỏe</h1>
          <p>Tạo mã dùng một lần để cấp quyền tra cứu hồ sơ trong tối đa 30 phút.</p>
        </div>
        <span className="share-page-badge">
          <ShieldCheck size={15} />
          Riêng tư, dùng một lần
        </span>
      </header>

      <div className="share-layout">
        <section className="share-card">
          <div className="share-card-title">
            <Share2 />
            <div>
              <h2>Tạo mã QR hoặc OTP</h2>
              <p>Mã mới sẽ thu hồi mã cũ, chỉ dùng cho 1 lần tra cứu và tự hết hiệu lực sau 30 phút.</p>
            </div>
          </div>

          <fieldset className="share-choice">
            <legend>Chọn loại mã</legend>
            <label>
              <input type="radio" name="share-type" checked={type === "OTP"} onChange={() => setType("OTP")} />
              <span>
                <b>OTP</b>
                <small>Mã 6 chữ số để đọc hoặc nhập tại cơ sở khám.</small>
              </span>
            </label>
            <label>
              <input type="radio" name="share-type" checked={type === "QR"} onChange={() => setType("QR")} />
              <span>
                <b>QR</b>
                <small>Mã định danh ngẫu nhiên, không chứa thông tin sức khỏe trực tiếp.</small>
              </span>
            </label>
          </fieldset>

          <button className="share-primary" type="button" disabled={busy} onClick={createCode}>
            <RefreshCw size={16} />
            {busy ? "Đang tạo mã…" : share && seconds > 0 ? "Tạo mã mới" : "Tạo mã chia sẻ"}
          </button>

          {error && (
            <p className="share-error" role="alert">
              {error}
              <button type="button" onClick={() => setAttempt((v) => v + 1)}>
                Tải lại mã
              </button>
            </p>
          )}
          {notice && (
            <p className="share-notice" role="status">
              <Check size={15} />
              {notice}
            </p>
          )}
        </section>

        <aside className="share-card share-preview">
          <h2>{share && seconds > 0 ? "Mã đang có hiệu lực" : "Chưa có mã hiệu lực"}</h2>
          {share && seconds > 0 ? (
            <>
              <span className="share-type-pill">
                {share.type === "OTP" ? "MÃ OTP" : "QUÉT QR ĐỂ LẤY MÃ"}
              </span>
              {qrMatrix && (
                <svg className="share-qr" viewBox="0 0 25 25" role="img" aria-label="Mã QR chia sẻ hồ sơ">
                  <rect width="25" height="25" fill="white" />
                  {qrMatrix.flatMap((row, y) =>
                    row.map((dark, x) =>
                      dark ? <rect key={`${x}-${y}`} x={x + 2} y={y + 2} width="1" height="1" fill="#14284a" /> : null
                    )
                  )}
                </svg>
              )}
              <code className={`share-code ${share.type === "OTP" ? "share-code-otp" : ""}`}>{share.code}</code>
              <p className="share-expiry">
                Hết hạn sau <strong>{countdown}</strong>
              </p>
              <div className="share-actions">
                <button type="button" onClick={copyCode}>
                  <Copy size={15} />
                  Sao chép
                </button>
                {qrMatrix && (
                  <button
                    type="button"
                    onClick={() => {
                      downloadQrPng(qrMatrix, share.code);
                      setNotice("Đã tải ảnh mã QR về máy.");
                    }}
                  >
                    <Download size={15} />
                    Tải ảnh QR
                  </button>
                )}
                <button type="button" disabled={busy} onClick={revoke}>
                  <XCircle size={15} />
                  Thu hồi
                </button>
              </div>
            </>
          ) : (
            <p className="share-empty">
              Tạo mã trước khi đưa cho bác sĩ. Mã sẽ tự vô hiệu hóa ngay sau 1 lần tra cứu hoặc khi hết hạn 30 phút.
            </p>
          )}
        </aside>
      </div>

      <section className="share-card share-history" aria-labelledby="share-history-title">
        <div className="share-history-header">
          <div className="share-card-title share-history-title">
            <History />
            <div>
              <h2 id="share-history-title">Lịch sử chia sẻ gần đây</h2>
              <p>Theo dõi 10 mã chia sẻ gần nhất và trạng thái sử dụng của từng mã.</p>
            </div>
          </div>
          <button
            type="button"
            className="share-refresh-btn"
            disabled={refreshing}
            onClick={refreshState}
          >
            <RefreshCw size={15} />
            {refreshing ? "Đang cập nhật…" : "Cập nhật"}
          </button>
        </div>

        {history.length === 0 ? (
          <p className="share-empty">Bạn chưa tạo mã chia sẻ nào.</p>
        ) : (
          <div className="share-history-table-wrap">
            <table className="share-history-table">
              <thead>
                <tr>
                  <th>Loại mã</th>
                  <th>Mã</th>
                  <th>Thời điểm tạo</th>
                  <th>Hạn hiệu lực</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => {
                  const meta = STATUS_META[item.status] ?? { label: item.status, className: "is-revoked" };
                  return (
                    <tr key={item.id}>
                      <td>
                        <span className="share-history-type">{item.type}</span>
                      </td>
                      <td>
                        <code className="share-history-code">{item.maskedCode}</code>
                      </td>
                      <td>{formatDateTime(item.createdAt)}</td>
                      <td>{formatDateTime(item.expiresAt)}</td>
                      <td>
                        <span className={`share-status-badge ${meta.className}`}>{meta.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
