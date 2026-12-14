import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff, HeartPulse } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "./AuthPages.css";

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
    const trimmedIdentifier = identifier.trim().replace(/\s+/g, "");

    if (!trimmedIdentifier) {
      newErrors.identifier = "Vui lòng nhập CCCD hoặc số điện thoại";
    } else if (!/^\d{12}$/.test(trimmedIdentifier)
      && !/^(?:0\d{9,10}|\+84\d{9,10})$/.test(trimmedIdentifier)) {
      newErrors.identifier = "Nhập CCCD gồm 12 số hoặc số điện thoại hợp lệ";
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
    <main className="auth-page">
      <div className="login-card">
        {/* PANEL THƯƠNG HIỆU */}
        <section className="login-brand-panel">
          <div className="login-brand-overlay" />

          <div className="login-brand-content">
            <div className="login-brand-badge" aria-hidden="true">
              <HeartPulse size={36} strokeWidth={2.2} />
            </div>

            <h1 className="login-brand-title">
              Sổ Sức Khỏe <span>Điện Tử</span>
            </h1>

            <p className="login-brand-tagline">
              Khám sàng lọc định kỳ toàn dân — Theo dõi hồ sơ sức khỏe tập trung
              tại Trạm Y Tế cơ sở.
            </p>

            <div className="login-brand-highlights">
              <span className="login-brand-chip">Đặt lịch QR</span>
              <span className="login-brand-chip">Sổ sức khỏe</span>
              <span className="login-brand-chip">BHYT &amp; Tuyến trên</span>
            </div>
          </div>

          <p className="login-brand-slogan">TIẾP NHẬN · SÀNG LỌC · THEO DÕI</p>
        </section>

        {/* FORM ĐĂNG NHẬP */}
        <section className="login-form-panel">
          <form onSubmit={handleSubmit} noValidate className="login-form">
            <header>
              <h2 className="login-heading">Đăng nhập</h2>
              <p className="login-description">
                Đăng nhập bằng CCCD hoặc số điện thoại đã liên kết với tài khoản.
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
                CCCD hoặc số điện thoại
              </label>

              <input
                ref={identifierRef}
                id="identifier"
                name="identifier"
                type="text"
                inputMode="tel"
                autoComplete="username"
                placeholder="Nhập CCCD 12 số hoặc số điện thoại"
                value={identifier}
                onChange={(e) => handleIdentifierChange(e.target.value)}
                aria-invalid={Boolean(errors.identifier)}
                aria-describedby={
                  errors.identifier ? "identifier-error" : undefined
                }
                maxLength={64}
                className="login-input"
              />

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
                <input
                  ref={passwordRef}
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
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
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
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
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>

            <div className="login-divider">
              <div className="login-divider-line" />
              <span className="login-divider-text">hoặc</span>
              <div className="login-divider-line" />
            </div>

            <p className="login-register-text">
              Người dân chưa có tài khoản?{" "}
              <Link to="/register" className="login-register-link">
                Đăng ký ngay
              </Link>
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}
