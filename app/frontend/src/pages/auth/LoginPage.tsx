import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { ClipboardCheck, Eye, EyeOff, HeartPulse, LockKeyhole, LogIn, Stethoscope, UserRound } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "../../components/layout/PortalLayout.css";
import "./AuthPages.css";
import "./LoginPage.css";

const portalRoles = [
  { label: "Người dân", description: "Đặt lịch khám và xem sổ sức khỏe", icon: UserRound },
  { label: "Bác sĩ", description: "Tiếp nhận và lập phiếu khám", icon: Stethoscope },
  { label: "Quản lý", description: "Điều phối lịch khám và giám định", icon: ClipboardCheck },
];

interface LoginLocationState {
  justRegistered?: boolean;
  passwordChanged?: boolean;
  identifier?: string;
}

export default function LoginPage() {
  const location = useLocation();
  const state = (location.state as LoginLocationState | null) ?? null;

  const [identifier, setIdentifier] = useState(state?.identifier ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleIdentifierChange = (value: string) => {
    setIdentifier(value);
    if (errors.identifier) {
      setErrors((prev) => ({ ...prev, identifier: undefined }));
    }
    if (serverError) {
      setServerError("");
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (errors.password) {
      setErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (serverError) {
      setServerError("");
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const newErrors: { identifier?: string; password?: string } = {};
    const trimmedIdentifier = identifier.trim();

    if (!trimmedIdentifier) {
      newErrors.identifier = "Vui lòng nhập tên tài khoản, CCCD hoặc số điện thoại";
    }

    if (!password) {
      newErrors.password = "Vui lòng nhập mật khẩu";
    }

    setErrors(newErrors);

    if (newErrors.identifier) {
      identifierRef.current?.focus();
      return;
    }

    if (newErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    setServerError("");
    setLoading(true);

    try {
      await login({
        identifier: trimmedIdentifier,
        password,
      });
      navigate("/", { replace: true });
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "Đăng nhập thất bại, vui lòng thử lại!"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="portal-theme portal-login">
      <header className="portal-header portal-login-header">
        <div className="portal-brand">
          <HeartPulse size={24} aria-hidden="true" />
          <span>SỔ SỨC KHỎE</span>
        </div>
      </header>

      <main className="portal-login-main">
        <section className="portal-login-card" aria-labelledby="login-title">
          <form onSubmit={handleSubmit} noValidate className="login-form">
            <header>
              <h1 id="login-title" className="login-heading">Đăng nhập</h1>
              <p className="login-description">
                Hệ thống tự mở phân hệ theo vai trò của tài khoản.
              </p>
            </header>

            {state?.justRegistered && !serverError && (
              <p className="login-success-notice" role="status">
                Đăng ký tài khoản và khởi tạo Sổ sức khỏe điện tử thành công.
                Vui lòng đăng nhập để sử dụng.
              </p>
            )}

            {state?.passwordChanged && !serverError && (
              <p className="login-success-notice" role="status">
                Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu
                mới.
              </p>
            )}

            {serverError && (
              <div className="login-server-error" role="alert">
                <p className="login-server-error-text">{serverError}</p>
              </div>
            )}

            <div className="login-field">
              <label htmlFor="identifier" className="login-label">
                Tên tài khoản, CCCD hoặc số điện thoại
              </label>

              <div className="login-input-wrapper">
                <UserRound className="portal-login-input-icon" size={19} aria-hidden="true" />
                <input
                  ref={identifierRef}
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Nhập thông tin đăng nhập"
                  value={identifier}
                  onChange={(e) => handleIdentifierChange(e.target.value)}
                  required
                  aria-invalid={Boolean(errors.identifier)}
                  aria-describedby={
                    errors.identifier ? "identifier-error" : undefined
                  }
                  maxLength={64}
                  className="login-input"
                />
              </div>

              {errors.identifier && (
                <p id="identifier-error" className="login-field-error">
                  {errors.identifier}
                </p>
              )}
            </div>

            <div className="login-field">
              <label htmlFor="password" className="login-label">
                Mật khẩu
              </label>

              <div className="login-input-wrapper">
                <LockKeyhole className="portal-login-input-icon" size={19} aria-hidden="true" />
                <input
                  ref={passwordRef}
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  required
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                  className="login-input login-input-password"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  aria-pressed={showPassword}
                  className="login-password-toggle"
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>

              {errors.password && (
                <p id="password-error" className="login-field-error">
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="login-submit-button"
            >
              <LogIn size={18} aria-hidden="true" />
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>

            <p className="login-register-text">
              Người dân chưa có tài khoản?{" "}
              <Link to="/register" className="login-register-link">
                Đăng ký ngay
              </Link>
            </p>
          </form>
        </section>

        <section className="portal-login-overview" aria-labelledby="login-overview-title">
          <h2 id="login-overview-title">Sổ sức khỏe điện tử</h2>
          <p>Hệ thống khám sàng lọc định kỳ tại trạm y tế.</p>
          <ul className="portal-login-roles">
            {portalRoles.map(({ label, description, icon: Icon }) => (
              <li key={label}>
                <span className="portal-login-role-icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div>
                  <strong>{label}</strong>
                  <span>{description}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
