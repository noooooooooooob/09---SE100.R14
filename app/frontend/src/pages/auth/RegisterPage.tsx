import { useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  CalendarCheck,
  ClipboardCheck,
  Eye,
  EyeOff,
  HeartPulse,
  LogIn,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../../services/auth/authApi";
import type { Gender } from "../../types/auth";
import "../../components/layout/PortalLayout.css";
import "./AuthPages.css";
import "./RegisterPage.css";

const registerHighlights = [
  {
    label: "Định danh theo CCCD",
    description: "1 số CCCD liên kết duy nhất 1 Sổ sức khỏe điện tử trọn đời",
    icon: ShieldCheck,
  },
  {
    label: "Đặt lịch khám sàng lọc",
    description: "Chủ động chọn gói khám định kỳ và khung giờ tại trạm y tế",
    icon: CalendarCheck,
  },
  {
    label: "Theo dõi kết quả trực tuyến",
    description: "Tra cứu lịch sử khám, chỉ định và kết quả mọi lúc mọi nơi",
    icon: ClipboardCheck,
  },
];

interface RegisterErrors {
  fullName?: string;
  cccd?: string;
  phoneNumber?: string;
  ngaySinh?: string;
  diaChiThuongTru?: string;
  password?: string;
  repeatPassword?: string;
}

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [cccd, setCccd] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [ngaySinh, setNgaySinh] = useState("");
  const [gioiTinh, setGioiTinh] = useState<Gender>("NAM");
  const [diaChiThuongTru, setDiaChiThuongTru] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");

  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState<[boolean, boolean]>([
    false,
    false,
  ]);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const cccdRef = useRef<HTMLInputElement>(null);
  const phoneNumberRef = useRef<HTMLInputElement>(null);
  const ngaySinhRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const repeatPasswordRef = useRef<HTMLInputElement>(null);

  const navigate = useNavigate();

  const clearFieldError = (field: keyof RegisterErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) {
      setServerError("");
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    clearFieldError("password");

    if (repeatPassword && repeatPassword !== value) {
      setErrors((prev) => ({
        ...prev,
        repeatPassword: "Mật khẩu không trùng khớp",
      }));
    } else if (repeatPassword) {
      setErrors((prev) => ({ ...prev, repeatPassword: undefined }));
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const newErrors: RegisterErrors = {};
    const normalizedName = fullName.trim();
    const normalizedCccd = cccd.trim();
    const normalizedPhone = phoneNumber.trim();
    const normalizedAddress = diaChiThuongTru.trim();

    if (!normalizedName) {
      newErrors.fullName = "Vui lòng nhập họ và tên";
    }

    if (!normalizedCccd) {
      newErrors.cccd = "Vui lòng nhập số CCCD";
    } else if (!/^\d{12}$/.test(normalizedCccd)) {
      newErrors.cccd = "Số CCCD phải gồm đúng 12 chữ số";
    }

    if (!normalizedPhone) {
      newErrors.phoneNumber = "Vui lòng nhập số điện thoại";
    } else if (!/^(0\d{9,10}|\+84\d{9,10})$/.test(normalizedPhone)) {
      newErrors.phoneNumber = "Số điện thoại không hợp lệ";
    }

    if (ngaySinh && new Date(ngaySinh) > new Date()) {
      newErrors.ngaySinh = "Ngày sinh không được ở tương lai";
    }

    if (!normalizedAddress) {
      newErrors.diaChiThuongTru = "Vui lòng nhập địa chỉ thường trú";
    }

    if (!password) {
      newErrors.password = "Vui lòng nhập mật khẩu";
    } else if (password.length < 8) {
      newErrors.password = "Mật khẩu tối thiểu phải chứa 8 ký tự";
    }

    if (!repeatPassword) {
      newErrors.repeatPassword = "Vui lòng nhập lại mật khẩu";
    } else if (repeatPassword !== password) {
      newErrors.repeatPassword = "Mật khẩu không trùng khớp";
    }

    setErrors(newErrors);

    if (newErrors.fullName) {
      fullNameRef.current?.focus();
      return;
    }
    if (newErrors.cccd) {
      cccdRef.current?.focus();
      return;
    }
    if (newErrors.phoneNumber) {
      phoneNumberRef.current?.focus();
      return;
    }
    if (newErrors.ngaySinh) {
      ngaySinhRef.current?.focus();
      return;
    }
    if (newErrors.diaChiThuongTru) {
      addressRef.current?.focus();
      return;
    }
    if (newErrors.password) {
      passwordRef.current?.focus();
      return;
    }
    if (newErrors.repeatPassword) {
      repeatPasswordRef.current?.focus();
      return;
    }

    setLoading(true);
    setServerError("");

    try {
      const response = await authApi.register({
        cccd: normalizedCccd,
        fullName: normalizedName,
        phoneNumber: normalizedPhone,
        ngaySinh: ngaySinh || null,
        gioiTinh,
        diaChiThuongTru: normalizedAddress,
        password,
      });

      navigate("/login", {
        replace: true,
        state: {
          justRegistered: true,
          identifier: response.cccd,
        },
      });
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "Đăng ký thất bại, vui lòng thử lại!"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="portal-theme portal-register">
      <header className="portal-header portal-register-header">
        <div className="portal-brand">
          <HeartPulse size={24} aria-hidden="true" />
          <span>SỔ SỨC KHỎE</span>
        </div>

        <Link to="/login" className="portal-register-header-link">
          <LogIn size={16} aria-hidden="true" />
          <span>Đăng nhập</span>
        </Link>
      </header>

      <main className="portal-register-main">
        <section
          className="portal-register-card"
          aria-labelledby="register-title"
        >
          <form
            onSubmit={handleSubmit}
            noValidate
            className="login-form register-form"
          >
            <header>
              <h1 id="register-title" className="login-heading">
                Đăng ký Người dân
              </h1>
              <p className="login-description">
                Tạo tài khoản và khởi tạo Sổ sức khỏe điện tử của bạn.
              </p>
            </header>

            {serverError && (
              <div role="alert" className="login-server-error">
                <p className="login-server-error-text">{serverError}</p>
              </div>
            )}

            <div className="login-field">
              <label htmlFor="fullName" className="login-label">
                Họ và tên <span className="login-required">*</span>
              </label>
              <input
                ref={fullNameRef}
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearFieldError("fullName");
                }}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={
                  errors.fullName ? "fullName-error" : undefined
                }
                maxLength={120}
                className="login-input"
              />
              {errors.fullName && (
                <p id="fullName-error" className="login-field-error">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div className="login-field-row">
              <div className="login-field">
                <label htmlFor="cccd" className="login-label">
                  Số CCCD <span className="login-required">*</span>
                </label>
                <input
                  ref={cccdRef}
                  id="cccd"
                  name="cccd"
                  type="text"
                  inputMode="numeric"
                  placeholder="079204001234"
                  value={cccd}
                  onChange={(e) => {
                    setCccd(e.target.value);
                    clearFieldError("cccd");
                  }}
                  aria-invalid={Boolean(errors.cccd)}
                  aria-describedby={errors.cccd ? "cccd-error" : undefined}
                  maxLength={12}
                  className="login-input"
                />
                {errors.cccd && (
                  <p id="cccd-error" className="login-field-error">
                    {errors.cccd}
                  </p>
                )}
              </div>

              <div className="login-field">
                <label htmlFor="phoneNumber" className="login-label">
                  Số điện thoại <span className="login-required">*</span>
                </label>
                <input
                  ref={phoneNumberRef}
                  id="phoneNumber"
                  name="phoneNumber"
                  type="tel"
                  autoComplete="tel"
                  placeholder="0901234567"
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    clearFieldError("phoneNumber");
                  }}
                  aria-invalid={Boolean(errors.phoneNumber)}
                  aria-describedby={
                    errors.phoneNumber ? "phoneNumber-error" : undefined
                  }
                  maxLength={15}
                  className="login-input"
                />
                {errors.phoneNumber && (
                  <p id="phoneNumber-error" className="login-field-error">
                    {errors.phoneNumber}
                  </p>
                )}
              </div>
            </div>

            <div className="login-field-row">
              <div className="login-field">
                <label htmlFor="ngaySinh" className="login-label">
                  Ngày sinh
                </label>
                <input
                  ref={ngaySinhRef}
                  id="ngaySinh"
                  name="ngaySinh"
                  type="date"
                  value={ngaySinh}
                  onChange={(e) => {
                    setNgaySinh(e.target.value);
                    clearFieldError("ngaySinh");
                  }}
                  aria-invalid={Boolean(errors.ngaySinh)}
                  aria-describedby={
                    errors.ngaySinh ? "ngaySinh-error" : undefined
                  }
                  className="login-input"
                />
                {errors.ngaySinh && (
                  <p id="ngaySinh-error" className="login-field-error">
                    {errors.ngaySinh}
                  </p>
                )}
              </div>

              <div className="login-field">
                <label htmlFor="gioiTinh" className="login-label">
                  Giới tính
                </label>
                <select
                  id="gioiTinh"
                  name="gioiTinh"
                  value={gioiTinh}
                  onChange={(e) => setGioiTinh(e.target.value as Gender)}
                  className="login-input"
                >
                  <option value="NAM">Nam</option>
                  <option value="NU">Nữ</option>
                  <option value="KHAC">Khác</option>
                </select>
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="diaChiThuongTru" className="login-label">
                Địa chỉ thường trú <span className="login-required">*</span>
              </label>
              <input
                ref={addressRef}
                id="diaChiThuongTru"
                name="diaChiThuongTru"
                type="text"
                autoComplete="street-address"
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                value={diaChiThuongTru}
                onChange={(e) => {
                  setDiaChiThuongTru(e.target.value);
                  clearFieldError("diaChiThuongTru");
                }}
                aria-invalid={Boolean(errors.diaChiThuongTru)}
                aria-describedby={
                  errors.diaChiThuongTru ? "diaChiThuongTru-error" : undefined
                }
                maxLength={300}
                className="login-input"
              />
              {errors.diaChiThuongTru && (
                <p id="diaChiThuongTru-error" className="login-field-error">
                  {errors.diaChiThuongTru}
                </p>
              )}
            </div>

            <div className="login-field-row">
              <div className="login-field">
                <label htmlFor="password" className="login-label">
                  Mật khẩu <span className="login-required">*</span>
                </label>
                <div className="login-input-wrapper">
                  <input
                    ref={passwordRef}
                    id="password"
                    name="password"
                    type={showPassword[0] ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Tối thiểu 8 ký tự"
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
                    onClick={() =>
                      setShowPassword((prev) => [!prev[0], prev[1]])
                    }
                    aria-label={
                      showPassword[0] ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                    }
                    aria-pressed={showPassword[0]}
                    className="login-password-toggle"
                  >
                    {showPassword[0] ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p id="password-error" className="login-field-error">
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="login-field">
                <label htmlFor="repeatPassword" className="login-label">
                  Xác nhận mật khẩu <span className="login-required">*</span>
                </label>
                <div className="login-input-wrapper">
                  <input
                    ref={repeatPasswordRef}
                    id="repeatPassword"
                    name="repeatPassword"
                    type={showPassword[1] ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Nhập lại mật khẩu"
                    value={repeatPassword}
                    onChange={(e) => {
                      setRepeatPassword(e.target.value);
                      clearFieldError("repeatPassword");
                    }}
                    aria-invalid={Boolean(errors.repeatPassword)}
                    aria-describedby={
                      errors.repeatPassword
                        ? "repeatPassword-error"
                        : undefined
                    }
                    className="login-input login-input-password"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((prev) => [prev[0], !prev[1]])
                    }
                    aria-label={
                      showPassword[1]
                        ? "Ẩn mật khẩu xác nhận"
                        : "Hiện mật khẩu xác nhận"
                    }
                    aria-pressed={showPassword[1]}
                    className="login-password-toggle"
                  >
                    {showPassword[1] ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.repeatPassword && (
                  <p id="repeatPassword-error" className="login-field-error">
                    {errors.repeatPassword}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="login-submit-button"
            >
              <UserPlus size={18} aria-hidden="true" />
              {loading ? "Đang đăng ký..." : "Đăng ký"}
            </button>

            <p className="login-register-text">
              Đã có tài khoản?{" "}
              <Link to="/login" className="login-register-link">
                Đăng nhập
              </Link>
            </p>
          </form>
        </section>

        <section
          className="portal-register-overview"
          aria-labelledby="register-overview-title"
        >
          <h2 id="register-overview-title">Sổ sức khỏe điện tử</h2>
          <p>
            Mỗi công dân được cấp một tài khoản định danh theo CCCD và tự động
            liên kết Sổ sức khỏe điện tử trọn đời.
          </p>
          <ul className="portal-register-highlights">
            {registerHighlights.map(({ label, description, icon: Icon }) => (
              <li key={label}>
                <span className="portal-register-highlight-icon">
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
