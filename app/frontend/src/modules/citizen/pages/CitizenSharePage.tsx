import { useEffect, useState } from "react";
import { Check, Copy, RefreshCw, Share2, ShieldCheck, XCircle } from "lucide-react";
import axios from "axios";
import axiosClient from "../../../services/api/axiosClient";
import { encodeShareQr } from "../share/qrCode";
import "../share/SharePage.css";

interface ShareCode { type: "QR" | "OTP"; code: string; createdAt: string; expiresAt: string; expiresInSeconds: number; }
function messageFrom(error: unknown) { return axios.isAxiosError(error) && typeof error.response?.data?.message === "string" ? error.response.data.message : "Không thể thực hiện yêu cầu. Hãy thử lại."; }

export default function CitizenSharePage() {
  const [type, setType] = useState<"QR" | "OTP">("OTP");
  const [share, setShare] = useState<ShareCode | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    axiosClient.get<ShareCode | null>("/api/v1/citizen/share-code", { signal: controller.signal })
      .then(response => { if (!controller.signal.aborted && response.data) { setShare(response.data); setSeconds(response.data.expiresInSeconds); } })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(messageFrom(cause)); });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => { if (!share || seconds <= 0) return; const timer = window.setInterval(() => setSeconds(value => Math.max(0, value - 1)), 1000); return () => window.clearInterval(timer); }, [share, seconds > 0]);
  const createCode = async () => { setBusy(true); setError(""); setNotice(""); try { const response = await axiosClient.post<ShareCode>("/api/v1/citizen/share-code", { type }); setShare(response.data); setSeconds(response.data.expiresInSeconds); setNotice("Mã chia sẻ có hiệu lực trong 30 phút. Mã cũ đã được thu hồi."); } catch (cause) { setError(messageFrom(cause)); } finally { setBusy(false); } };
  const revoke = async () => { setBusy(true); setError(""); try { await axiosClient.delete("/api/v1/citizen/share-code"); setShare(null); setSeconds(0); setNotice("Mã chia sẻ đã được thu hồi."); } catch (cause) { setError(messageFrom(cause)); } finally { setBusy(false); } };
  const copyCode = async () => { if (!share) return; try { await navigator.clipboard.writeText(share.code); setNotice("Đã sao chép mã chia sẻ."); } catch { setError("Trình duyệt không cho phép sao chép tự động. Hãy chọn và sao chép mã."); } };
  const countdown = `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
  const qrMatrix = share?.type === "QR" ? encodeShareQr(share.code) : null;
  return <section className="share-page" aria-labelledby="share-page-title"><header><div><h1 id="share-page-title">Chia sẻ Sổ sức khỏe</h1><p>Tạo mã dùng một lần để cấp quyền tra cứu hồ sơ trong thời hạn ngắn.</p></div><span className="share-page-badge"><ShieldCheck size={15}/>Riêng tư, có thời hạn</span></header>
    <div className="share-layout"><section className="share-card"><div className="share-card-title"><Share2/><div><h2>Tạo mã QR hoặc OTP</h2><p>Mã mới sẽ thu hồi mã cũ và hết hiệu lực sau 30 phút.</p></div></div>
      <fieldset className="share-choice"><legend>Chọn loại mã</legend><label><input type="radio" name="share-type" checked={type === "OTP"} onChange={() => setType("OTP")}/><span><b>OTP</b><small>Mã 6 chữ số để đọc hoặc nhập tại cơ sở khám.</small></span></label><label><input type="radio" name="share-type" checked={type === "QR"} onChange={() => setType("QR")}/><span><b>QR</b><small>Mã định danh ngẫu nhiên, không chứa thông tin sức khỏe trực tiếp.</small></span></label></fieldset>
      <button className="share-primary" type="button" disabled={busy} onClick={createCode}><RefreshCw size={16}/>{busy ? "Đang tạo mã…" : share ? "Tạo mã mới" : "Tạo mã chia sẻ"}</button>
      {error && <p className="share-error" role="alert">{error}<button type="button" onClick={() => setAttempt(v=>v+1)}>Tải lại mã</button></p>}{notice && <p className="share-notice" role="status"><Check size={15}/>{notice}</p>}
    </section>
    <aside className="share-card share-preview"><h2>{share && seconds > 0 ? "Mã đang có hiệu lực" : "Chưa có mã hiệu lực"}</h2>{share && seconds > 0 ? <><span className="share-type-pill">{share.type === "OTP" ? "MÃ OTP" : "QUÉT QR ĐỂ LẤY MÃ"}</span>{qrMatrix && <svg className="share-qr" viewBox="0 0 25 25" role="img" aria-label="Mã QR chia sẻ hồ sơ"><rect width="25" height="25" fill="white"/>{qrMatrix.flatMap((row,y)=>row.map((dark,x)=>dark?<rect key={`${x}-${y}`} x={x+2} y={y+2} width="1" height="1" fill="#14284a"/>:null))}</svg>}<code className={`share-code ${share.type === "OTP" ? "share-code-otp" : ""}`}>{share.code}</code><p className="share-expiry">Hết hạn sau <strong>{countdown}</strong></p><div className="share-actions"><button type="button" onClick={copyCode}><Copy size={15}/>Sao chép</button><button type="button" disabled={busy} onClick={revoke}><XCircle size={15}/>Thu hồi</button></div></> : <p className="share-empty">Tạo mã trước khi đưa cho bác sĩ. Mã hết hạn sẽ không còn quyền truy cập.</p>}</aside></div>
    <div className="share-warning"><strong>Lưu ý bảo mật</strong><p>Chỉ cung cấp mã cho nhân viên y tế mà bạn tin cậy. Không gửi mã qua nơi công khai. Mã chỉ cấp quyền theo cơ chế tích hợp của hệ thống; màn tra cứu phía bệnh viện nằm ngoài phạm vi ứng dụng Người dân.</p></div>
  </section>;
}
