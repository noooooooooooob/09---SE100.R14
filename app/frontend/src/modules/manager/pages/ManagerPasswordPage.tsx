import { useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, Check, Eye, EyeOff, KeyRound, LockKeyhole } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";
import { authApi } from "../../../services/auth/authApi";
import "../manager.css";

export default function ManagerPasswordPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const { clearSession } = useAuth();
  const navigate = useNavigate();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setSuccess("");
    if (!currentPassword || !newPassword || !confirmPassword) { setError("Vui lòng nhập đủ ba trường mật khẩu."); return; }
    if (Array.from(newPassword).length < 8 || newPassword.length > 64 || new TextEncoder().encode(newPassword).length > 72) { setError("Mật khẩu mới cần 8–64 ký tự và tối đa 72 byte UTF-8."); return; }
    if (newPassword !== confirmPassword) { setError("Mật khẩu xác nhận chưa khớp."); return; }
    if (newPassword === currentPassword) { setError("Mật khẩu mới phải khác mật khẩu hiện tại."); return; }
    setBusy(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setSuccess("Đổi mật khẩu thành công. Đang đăng xuất để bảo vệ tài khoản…");
      window.setTimeout(() => {
        clearSession();
        navigate("/login", { replace: true, state: { passwordChanged: true } });
      }, 700);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đổi mật khẩu thất bại.");
      setBusy(false);
    }
  };

  return <section className="manager-page">
    <div className="manager-page-heading"><div><h1>Đổi mật khẩu</h1><p>Sau khi cập nhật, hệ thống sẽ đăng xuất để bạn đăng nhập lại bằng mật khẩu mới.</p></div></div>
    {error && <div className="manager-alert error" role="alert"><AlertTriangle size={18} />{error}</div>}
    {success && <div className="manager-alert success" role="status"><Check size={18} />{success}</div>}
    <section className="manager-card manager-password-card">
      <div className="manager-password-intro"><span><LockKeyhole size={23} /></span><div><h2>Bảo mật tài khoản quản lý</h2><p>Dùng mật khẩu 8–64 ký tự, tối đa 72 byte UTF-8 và tránh dùng lại mật khẩu cũ.</p></div></div>
      <form className="manager-password-form" onSubmit={(event) => void submit(event)}>
        <label className="manager-field">Mật khẩu hiện tại
          <div className="manager-password-input"><input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Nhập mật khẩu hiện tại" /></div>
        </label>
        <label className="manager-field">Mật khẩu mới
          <div className="manager-password-input"><input type={showPassword ? "text" : "password"} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="Tối thiểu 8 ký tự" /><button type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
        </label>
        <label className="manager-field">Xác nhận mật khẩu mới
          <div className="manager-password-input"><input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Nhập lại mật khẩu mới" /></div>
        </label>
        <div className="manager-password-footer"><span><KeyRound size={15} /> Bạn sẽ được đăng xuất sau khi đổi thành công.</span><button type="button" className="manager-button secondary" disabled={busy} onClick={() => navigate("/manager")}>Hủy</button><button className="manager-button primary" type="submit" disabled={busy}>{busy ? "Đang cập nhật…" : "Cập nhật mật khẩu"}</button></div>
      </form>
    </section>
  </section>;
}
