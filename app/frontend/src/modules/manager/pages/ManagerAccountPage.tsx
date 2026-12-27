import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  BadgeCheck,
  Check,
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
import "../manager.css";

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
    <div className="manager-account-field">
      <label htmlFor={id}>{label}</label>
      <div className={`manager-account-input-wrap${error ? " has-error" : ""}`}>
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
          className="manager-account-visibility"
          type="button"
          onClick={onToggleVisibility}
          aria-label={
            visible
              ? `Ẩn ${label.toLocaleLowerCase("vi-VN")}`
              : `Hiện ${label.toLocaleLowerCase("vi-VN")}`
          }
        >
          <VisibilityIcon size={18} aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p className="manager-account-field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

function ProfileRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div className="manager-account-profile-row">
      <dt>
        {icon}
        {label}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function ManagerAccountPage() {
  const { user, clearSession } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visiblePasswords, setVisiblePasswords] = useState<
    Record<string, boolean>
  >({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const toggleVisibility = (field: string) => {
    setVisiblePasswords((state) => ({ ...state, [field]: !state[field] }));
  };

  const handlePasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!currentPassword) {
      nextErrors.currentPassword = "Nhập mật khẩu hiện tại.";
    }
    if (!newPassword) {
      nextErrors.newPassword = "Nhập mật khẩu mới.";
    } else if (
      Array.from(newPassword).length < 8 ||
      newPassword.length > 64 ||
      new TextEncoder().encode(newPassword).length > 72
    ) {
      nextErrors.newPassword =
        "Mật khẩu mới cần 8–64 ký tự và tối đa 72 byte UTF-8.";
    } else if (newPassword === currentPassword) {
      nextErrors.newPassword = "Mật khẩu mới phải khác mật khẩu hiện tại.";
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = "Nhập lại mật khẩu mới.";
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = "Mật khẩu xác nhận chưa khớp.";
    }

    setErrors(nextErrors);
    setRequestError("");
    setSuccess("");
    if (Object.keys(nextErrors).length) return;

    setIsSaving(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setSuccess(
        "Đổi mật khẩu thành công. Đang đăng xuất để bảo vệ tài khoản…"
      );
      window.setTimeout(() => {
        clearSession();
        navigate("/login", { replace: true, state: { passwordChanged: true } });
      }, 700);
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Không thể đổi mật khẩu. Vui lòng thử lại."
      );
      setIsSaving(false);
    }
  };

  const profileRows = [
    {
      label: "Họ và tên",
      value: user?.fullName || "Chưa cập nhật",
      icon: <UserRound size={16} aria-hidden="true" />,
    },
    {
      label: "Tài khoản đăng nhập",
      value: user?.identifier || "—",
      icon: <BadgeCheck size={16} aria-hidden="true" />,
    },
    {
      label: "Số điện thoại",
      value: user?.phoneNumber || "Chưa cập nhật",
      icon: <Phone size={16} aria-hidden="true" />,
    },
    {
      label: "Vai trò",
      value: "Quản lý",
      icon: <ShieldCheck size={16} aria-hidden="true" />,
    },
  ];

  return (
    <section className="manager-page manager-account-page">
      <div className="manager-page-heading">
        <div>
          <h1>Tài khoản của tôi</h1>
          <p>Xem thông tin tài khoản và cập nhật mật khẩu.</p>
        </div>
      </div>

      <div className="manager-account-grid">
        <section className="manager-account-card">
          <div className="manager-account-card-heading">
            <span className="manager-account-icon">
              <UserRound size={22} aria-hidden="true" />
            </span>
            <div>
              <h2>Hồ sơ cá nhân</h2>
            </div>
          </div>

          <dl className="manager-account-profile-list">
            {profileRows.map((row) => (
              <ProfileRow key={row.label} {...row} />
            ))}
          </dl>
        </section>

        <section className="manager-account-card">
          <div className="manager-account-card-heading">
            <span className="manager-account-icon manager-account-icon--security">
              <KeyRound size={21} aria-hidden="true" />
            </span>
            <div>
              <h2>Đổi mật khẩu</h2>
            </div>
          </div>

          <form
            className="manager-account-form"
            onSubmit={(event) => void handlePasswordChange(event)}
            noValidate
          >
            <PasswordField
              id="manager-current-password"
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
              id="manager-new-password"
              label="Mật khẩu mới"
              autoComplete="new-password"
              placeholder="Tối thiểu 8 ký tự"
              value={newPassword}
              error={errors.newPassword}
              visible={Boolean(visiblePasswords.new)}
              onChange={(value) => {
                setNewPassword(value);
                setErrors((state) => ({
                  ...state,
                  newPassword: "",
                  confirmPassword: "",
                }));
              }}
              onToggleVisibility={() => toggleVisibility("new")}
            />
            <p className="manager-account-password-hint">
              Mật khẩu mới cần có ít nhất 8 ký tự.
            </p>
            <PasswordField
              id="manager-confirm-password"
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

            {requestError && (
              <p className="manager-account-request-error" role="alert">
                {requestError}
              </p>
            )}

            {success && (
              <div className="manager-alert success" role="status">
                <Check size={18} aria-hidden="true" />
                {success}
              </div>
            )}

            <button
              className="manager-button primary manager-account-submit"
              type="submit"
              disabled={isSaving}
            >
              <KeyRound size={17} aria-hidden="true" />
              {isSaving ? "Đang cập nhật…" : "Đổi mật khẩu"}
            </button>
          </form>
        </section>
      </div>
    </section>
  );
}
