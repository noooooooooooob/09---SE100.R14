import { useState, useEffect, useRef } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";
import { authApi } from "../../../services/auth/authApi";
import "../manager.css";
import "./ManagerAccounts.css";

export default function ManagerPasswordPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (open)
      panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [open]);
  function cancel() {
    setOpen(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShow(false);
    setError("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!currentPassword || !newPassword || !confirmPassword)
      return setError("Vui lòng nhập đủ ba trường mật khẩu.");
    if (
      Array.from(newPassword).length < 8 ||
      newPassword.length > 64 ||
      new TextEncoder().encode(newPassword).length > 72
    )
      return setError("Mật khẩu mới cần 8–64 ký tự và tối đa 72 byte UTF-8.");
    if (newPassword !== confirmPassword)
      return setError("Mật khẩu xác nhận chưa khớp.");
    if (newPassword === currentPassword)
      return setError("Mật khẩu mới phải khác mật khẩu hiện tại.");
    setBusy(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      logout();
      navigate("/login", { replace: true, state: { passwordChanged: true } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đổi mật khẩu thất bại.");
      setBusy(false);
    }
  }
  return (
    <section className="manager-page manager-accounts">
      <header className="manager-page-heading">
        <div>
          <h1>Tài khoản của tôi</h1>
          <p>Xem thông tin hồ sơ và quản lý bảo mật tài khoản.</p>
        </div>
      </header>
      <section className="manager-card ma-card">
        <h2>Thông tin tài khoản</h2>
        <p className="ma-muted">
          Thông tin chỉ xem, không thể chỉnh sửa tại đây.
        </p>
        <dl className="ma-grid">
          {[
            ["Họ và tên", user?.fullName],
            ["Tên đăng nhập", user?.identifier],
            ["Số điện thoại", user?.phoneNumber],
            ["Vai trò", "Quản lý"],
          ].map(([label, value]) => (
            <div className="ma-readonly" key={label}>
              <dt>{label}</dt>
              <dd>{value || "Chưa cập nhật"}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="manager-card ma-card">
        <div className="ma-heading">
          <div>
            <h2>Bảo mật tài khoản</h2>
            <p className="ma-muted">
              Đổi mật khẩu và đăng nhập lại để bảo vệ tài khoản.
            </p>
          </div>
          <button
            type="button"
            className={`manager-button ${open ? "secondary" : "primary"}`}
            disabled={busy}
            onClick={() => (open ? cancel() : setOpen(true))}
          >
            {open ? "Hủy đổi mật khẩu" : "Đổi mật khẩu"}
          </button>
        </div>
      </section>
      {open && (
        <section ref={panel} className="manager-card ma-card ma-panel">
          <h2>Đổi mật khẩu</h2>
          <p className="ma-muted">
            Mật khẩu mới cần 8–64 ký tự, tối đa 72 byte UTF-8.
          </p>
          <form onSubmit={submit}>
            <fieldset disabled={busy} className="ma-fieldset">
              <div className="ma-grid">
                <label className="manager-field">
                  Mật khẩu hiện tại *
                  <input
                    required
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </label>
                <label className="manager-field">
                  Mật khẩu mới *
                  <div className="ma-secret">
                    <input
                      required
                      type={show ? "text" : "password"}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="manager-button secondary"
                      aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      onClick={() => setShow((v) => !v)}
                    >
                      {show ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </label>
                <label className="manager-field">
                  Xác nhận mật khẩu mới *
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </label>
              </div>
              {error && (
                <div className="manager-alert error" role="alert">
                  {error}
                </div>
              )}
              <div className="ma-actions">
                <button
                  type="button"
                  className="manager-button secondary"
                  onClick={cancel}
                >
                  Hủy bỏ
                </button>
                <button type="submit" className="manager-button primary">
                  {busy ? "Đang cập nhật…" : "Cập nhật mật khẩu"}
                </button>
              </div>
            </fieldset>
          </form>
        </section>
      )}
    </section>
  );
}
