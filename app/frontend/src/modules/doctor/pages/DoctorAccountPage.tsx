import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  BadgeCheck,
  Eye,
  EyeOff,
  KeyRound,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";
import { authApi } from "../../../services/auth/authApi";
import "./DoctorAccountPage.css";

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  visible: boolean;
  autoComplete: string;
  placeholder: string;
  onChange: (value: string) => void;
  onToggleVisibility: () => void;
}

function PasswordField({
  id,
  label,
  value,
  error,
  visible,
  autoComplete,
  placeholder,
  onChange,
  onToggleVisibility,
}: PasswordFieldProps) {
  const VisibilityIcon = visible ? EyeOff : Eye;

  return (
    <div className="doctor-account-field">
      <label htmlFor={id}>{label}</label>
      <div className={`doctor-account-input-wrap${error ? " has-error" : ""}`}>
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          className="doctor-account-visibility"
          type="button"
          onClick={onToggleVisibility}
          aria-label={visible ? `Ẩn ${label.toLocaleLowerCase("vi-VN")}` : `Hiện ${label.toLocaleLowerCase("vi-VN")}`}
        >
          <VisibilityIcon size={18} aria-hidden="true" />
        </button>
      </div>
      {error && <p className="doctor-account-field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

function ProfileRow({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="doctor-account-profile-row">
      <dt>{icon}{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function DoctorAccountPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const toggleVisibility = (field: string) => {
    setVisiblePasswords((state) => ({ ...state, [field]: !state[field] }));
  };

  const handlePasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!currentPassword) nextErrors.currentPassword = "Nhập mật khẩu hiện tại.";
    if (!newPassword) nextErrors.newPassword = "Nhập mật khẩu mới.";
    else if (newPassword.length < 8) nextErrors.newPassword = "Mật khẩu mới cần ít nhất 8 ký tự.";
    if (!confirmPassword) nextErrors.confirmPassword = "Nhập lại mật khẩu mới.";
    else if (confirmPassword !== newPassword) nextErrors.confirmPassword = "Mật khẩu xác nhận chưa khớp.";

    setErrors(nextErrors);
    setRequestError("");
    if (Object.keys(nextErrors).length) return;

    setIsSaving(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      logout();
      navigate("/login", { replace: true, state: { passwordChanged: true } });
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Không thể đổi mật khẩu. Vui lòng thử lại.");
      setIsSaving(false);
    }
  };

  const profileRows = [
    { label: "Họ và tên", value: user?.fullName || "Chưa cập nhật", icon: <UserRound size={16} aria-hidden="true" /> },
    { label: "Tài khoản đăng nhập", value: user?.identifier || "—", icon: <BadgeCheck size={16} aria-hidden="true" /> },
    { label: "Số điện thoại", value: user?.phoneNumber || "Chưa cập nhật", icon: <Phone size={16} aria-hidden="true" /> },
    { label: "Vai trò", value: "Bác sĩ", icon: <ShieldCheck size={16} aria-hidden="true" /> },
  ];

  return (
    <section className="doctor-account-page">
      <header className="doctor-account-intro">
        <div>
          <span className="doctor-section-eyebrow">THÔNG TIN CÁ NHÂN VÀ BẢO MẬT</span>
          <h2 className="doctor-page-title">Tài khoản của tôi</h2>
          <p className="doctor-page-subtitle">Xem thông tin tài khoản và cập nhật mật khẩu.</p>
        </div>
      </header>

      <div className="doctor-account-grid">
        <section className="doctor-account-card doctor-account-profile">
          <div className="doctor-account-card-heading">
            <span className="doctor-account-icon"><UserRound size={22} aria-hidden="true" /></span>
            <div>
              <span className="doctor-section-eyebrow">TÀI KHOẢN BÁC SĨ</span>
              <h3>Hồ sơ cá nhân</h3>
            </div>
          </div>

          <dl className="doctor-account-profile-list">
            {profileRows.map((row) => <ProfileRow key={row.label} {...row} />)}
          </dl>
        </section>

        <section className="doctor-account-card doctor-account-security">
          <div className="doctor-account-card-heading">
            <span className="doctor-account-icon doctor-account-icon--security"><KeyRound size={21} aria-hidden="true" /></span>
            <div>
              <span className="doctor-section-eyebrow">BẢO MẬT</span>
              <h3>Đổi mật khẩu</h3>
            </div>
          </div>

          <form className="doctor-account-form" onSubmit={handlePasswordChange} noValidate>
            <PasswordField
              id="doctor-current-password"
              label="Mật khẩu hiện tại"
              autoComplete="current-password"
              placeholder="Nhập mật khẩu hiện tại"
              value={currentPassword}
              error={errors.currentPassword}
              visible={Boolean(visiblePasswords.current)}
              onChange={(value) => {
                setCurrentPassword(value);
                setErrors((state) => ({ ...state, currentPassword: "" }));
              }}
              onToggleVisibility={() => toggleVisibility("current")}
            />
            <PasswordField
              id="doctor-new-password"
              label="Mật khẩu mới"
              autoComplete="new-password"
              placeholder="Tối thiểu 8 ký tự"
              value={newPassword}
              error={errors.newPassword}
              visible={Boolean(visiblePasswords.new)}
              onChange={(value) => {
                setNewPassword(value);
                setErrors((state) => ({ ...state, newPassword: "", confirmPassword: "" }));
              }}
              onToggleVisibility={() => toggleVisibility("new")}
            />
            <p className="doctor-account-password-hint">Mật khẩu mới cần có ít nhất 8 ký tự.</p>
            <PasswordField
              id="doctor-confirm-password"
              label="Nhập lại mật khẩu mới"
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu mới"
              value={confirmPassword}
              error={errors.confirmPassword}
              visible={Boolean(visiblePasswords.confirm)}
              onChange={(value) => {
                setConfirmPassword(value);
                setErrors((state) => ({ ...state, confirmPassword: "" }));
              }}
              onToggleVisibility={() => toggleVisibility("confirm")}
            />

            {requestError && <p className="doctor-account-request-error" role="alert">{requestError}</p>}

            <button className="doctor-button doctor-button--primary doctor-account-submit" type="submit" disabled={isSaving}>
              <KeyRound size={17} aria-hidden="true" />
              {isSaving ? "Đang cập nhật…" : "Đổi mật khẩu"}
            </button>
          </form>
        </section>
      </div>

    </section>
  );
}
