import { useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { authApi } from "../../services/auth/authApi";
import "./AuthPages.css";

interface ChangePasswordErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ChangePasswordErrors>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const { clearSession } = useAuth();
  const navigate = useNavigate();

  const validate = (): boolean => {
    const nextErrors: ChangePasswordErrors = {};

    if (!currentPassword) {
      nextErrors.currentPassword = "Vui lòng nhập mật khẩu hiện tại";
    }
    if (!newPassword) {
      nextErrors.newPassword = "Vui lòng nhập mật khẩu mới";
    } else if (newPassword.length < 8) {
      nextErrors.newPassword = "Mật khẩu mới tối thiểu 8 ký tự";
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = "Vui lòng nhập lại mật khẩu mới";
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = "Mật khẩu xác nhận không trùng khớp";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setServerError("");

    try {
      await authApi.changePassword({ currentPassword, newPassword });
      // Theo FR-06: sau khi đổi mật khẩu thành công, tự động đăng xuất và về màn hình đăng nhập.
      clearSession();
      navigate("/login", {
        replace: true,
        state: { passwordChanged: true },
      });
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Đổi mật khẩu thất bại"
      );
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="verify-card">
        <div className="verify-icon" aria-hidden="true">
          <LockKeyhole size={28} />
        </div>

        <h1 className="login-heading">Đổi mật khẩu</h1>
        <p className="login-description verify-text">
          Sau khi đổi mật khẩu thành công, hệ thống sẽ tự động đăng xuất để bảo
          vệ tài khoản.
        </p>

        {serverError && (
          <div className="login-server-error verify-form" role="alert">
            <p className="login-server-error-text">{serverError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="verify-form" noValidate>
          <div className="login-field">
            <label htmlFor="current-password" className="login-label">
              Mật khẩu hiện tại
            </label>
            <input
              id="current-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              className="login-input"
              placeholder="Nhập mật khẩu hiện tại"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                setErrors((prev) => ({ ...prev, currentPassword: undefined }));
              }}
              aria-invalid={Boolean(errors.currentPassword)}
            />
            {errors.currentPassword && (
              <p className="login-field-error">{errors.currentPassword}</p>
            )}
          </div>

          <div className="login-field">
            <label htmlFor="new-password" className="login-label">
              Mật khẩu mới
            </label>
            <div className="login-input-wrapper">
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                className="login-input login-input-password"
                placeholder="Tối thiểu 8 ký tự"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, newPassword: undefined }));
                }}
                aria-invalid={Boolean(errors.newPassword)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="login-password-toggle"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.newPassword && (
              <p className="login-field-error">{errors.newPassword}</p>
            )}
          </div>

          <div className="login-field">
            <label htmlFor="confirm-password" className="login-label">
              Xác nhận mật khẩu mới
            </label>
            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              className="login-input"
              placeholder="Nhập lại mật khẩu mới"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }}
              aria-invalid={Boolean(errors.confirmPassword)}
            />
            {errors.confirmPassword && (
              <p className="login-field-error">{errors.confirmPassword}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="login-submit-button"
          >
            {loading ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
          </button>
        </form>

        <Link to="/" className="login-register-link verify-back-link">
          ← Quay lại trang chính
        </Link>
      </section>
    </main>
  );
}
