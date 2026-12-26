import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Eye, EyeOff, LogOut, Save } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../../hooks/useAuth";
import { authApi } from "../../../../services/auth/authApi";
import type { CitizenProfileForm } from "../profile/profile";
import { useCitizenProfile } from "../profile/useCitizenProfile";
import "../profile/CitizenProfile.css";

interface PasswordErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

function ProfileValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="citizen-profile-field">
      <span>{label}</span>
      <span className="citizen-profile-readonly-value">{value}</span>
    </div>
  );
}

export default function CitizenProfilePage() {
  const { profile, loading, saving, error, save, retry } = useCitizenProfile();
  const { logout, clearSession, loggingOut } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<CitizenProfileForm>({
    phoneNumber: "",
    permanentAddress: "",
    temporaryAddress: "",
  });
  const [profileSaved, setProfileSaved] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({});
  const [passwordError, setPasswordError] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      phoneNumber: profile.phoneNumber ?? "",
      permanentAddress: profile.permanentAddress ?? "",
      temporaryAddress: profile.temporaryAddress ?? "",
    });
  }, [profile]);

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileSaved(false);
    const saved = await save({
      phoneNumber: form.phoneNumber.trim(),
      permanentAddress: form.permanentAddress.trim(),
      temporaryAddress: form.temporaryAddress.trim() || null,
    });
    setProfileSaved(saved);
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: PasswordErrors = {};
    if (!currentPassword) nextErrors.currentPassword = "Vui lòng nhập mật khẩu hiện tại";
    if (!newPassword) nextErrors.newPassword = "Vui lòng nhập mật khẩu mới";
    else if (newPassword.length < 8) nextErrors.newPassword = "Mật khẩu mới tối thiểu 8 ký tự";
    if (!confirmPassword) nextErrors.confirmPassword = "Vui lòng xác nhận mật khẩu mới";
    else if (confirmPassword !== newPassword) nextErrors.confirmPassword = "Mật khẩu xác nhận không trùng khớp";
    setPasswordErrors(nextErrors);
    setPasswordError("");
    if (Object.keys(nextErrors).length) return;

    setChangingPassword(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      // Theo UC02, đổi mật khẩu thành công sẽ kết thúc phiên và quay về đăng nhập.
      clearSession();
      navigate("/login", { replace: true, state: { passwordChanged: true } });
    } catch (cause) {
      setPasswordError(cause instanceof Error ? cause.message : "Đổi mật khẩu thất bại");
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    if (await logout()) navigate("/login", { replace: true });
  };

  const dateOfBirth = profile?.dateOfBirth
    ? profile.dateOfBirth.split("-").reverse().join("/")
    : "Chưa có dữ liệu";
  const gender = profile?.gender === "NAM"
    ? "Nam"
    : profile?.gender === "NU"
      ? "Nữ"
      : profile?.gender === "KHAC"
        ? "Khác"
        : "Chưa có dữ liệu";

  if (loading) {
    return <section className="citizen-profile-state" role="status">Đang tải hồ sơ cá nhân…</section>;
  }

  if (!profile) {
    return (
      <section className="citizen-profile-state citizen-profile-state--error" role="alert">
        <h1>Chưa tải được hồ sơ</h1>
        <p>{error || "Vui lòng thử lại sau."}</p>
        <button className="citizen-profile-button citizen-profile-button--primary" onClick={retry} type="button">Thử lại</button>
      </section>
    );
  }

  return (
    <section className="citizen-profile" aria-labelledby="citizen-profile-title">
      <header className="citizen-profile-heading">
        <div>
          <h1 id="citizen-profile-title">Hồ sơ của tôi</h1>
          <p>Quản lý thông tin liên hệ và bảo mật tài khoản.</p>
        </div>
      </header>

      <div className="citizen-profile-grid">
        <section className="citizen-profile-card" id="personal-info" aria-labelledby="personal-info-title">
          <div className="citizen-profile-card-heading">
            <h2 id="personal-info-title">Thông tin định danh</h2>
            <p>Định danh do hệ thống quản lý; chỉ SĐT và địa chỉ có thể chỉnh sửa.</p>
          </div>

          <form className="citizen-profile-form" onSubmit={handleProfileSubmit}>
            <ProfileValue label="Họ và tên" value={profile.fullName} />
            <ProfileValue label="CCCD" value={profile.maskedCccd ?? "Chưa có dữ liệu"} />
            <ProfileValue label="Ngày sinh" value={dateOfBirth} />
            <ProfileValue label="Giới tính" value={gender} />
            <label className="citizen-profile-field">
              <span>Số điện thoại</span>
              <input
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                required
                pattern="(0[0-9]{9,10}|\+84[0-9]{9,10})"
                maxLength={13}
                value={form.phoneNumber}
                onChange={event => setForm(previous => ({ ...previous, phoneNumber: event.target.value }))}
                aria-label="Số điện thoại"
              />
            </label>
            <ProfileValue label="Mã Sổ sức khỏe" value={profile.maskedHealthRecordCode ?? "Chưa liên kết"} />
            <label className="citizen-profile-field citizen-profile-field--wide">
              <span>Địa chỉ thường trú</span>
              <input
                required
                maxLength={300}
                autoComplete="street-address"
                value={form.permanentAddress}
                onChange={event => setForm(previous => ({ ...previous, permanentAddress: event.target.value }))}
              />
            </label>
            <label className="citizen-profile-field citizen-profile-field--wide">
              <span>Địa chỉ tạm trú</span>
              <input
                maxLength={300}
                value={form.temporaryAddress}
                placeholder="Không có"
                onChange={event => setForm(previous => ({ ...previous, temporaryAddress: event.target.value }))}
              />
            </label>

            {error && <p className="citizen-profile-message citizen-profile-message--error" role="alert">{error}</p>}
            {profileSaved && <p className="citizen-profile-message citizen-profile-message--success" role="status">Thông tin cá nhân đã được cập nhật.</p>}

            <div className="citizen-profile-form-footer">
              <button className="citizen-profile-button citizen-profile-button--primary" disabled={saving} type="submit">
                <Save size={16} aria-hidden="true" />{saving ? "Đang lưu…" : "Lưu thay đổi"}
              </button>
            </div>
          </form>
        </section>

        <section className="citizen-profile-card" id="account-security" aria-labelledby="account-security-title">
          <div className="citizen-profile-card-heading">
            <h2 id="account-security-title">Bảo mật tài khoản</h2>
            <p>Đổi mật khẩu cần xác minh mật khẩu hiện tại.</p>
          </div>

          <form className="citizen-profile-password-form" onSubmit={handlePasswordSubmit} noValidate>
            <label className="citizen-profile-field citizen-profile-field--password">
              <span>Mật khẩu hiện tại</span>
              <input
                type={showPasswords ? "text" : "password"}
                autoComplete="current-password"
                value={currentPassword}
                onChange={event => setCurrentPassword(event.target.value)}
                aria-invalid={Boolean(passwordErrors.currentPassword)}
              />
              {passwordErrors.currentPassword && <small className="citizen-profile-field-error">{passwordErrors.currentPassword}</small>}
            </label>
            <div className="citizen-profile-field citizen-profile-field--password">
              <label htmlFor="citizen-new-password">Mật khẩu mới</label>
              <span className="citizen-profile-password-input">
                <input
                  id="citizen-new-password"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={64}
                  value={newPassword}
                  onChange={event => setNewPassword(event.target.value)}
                  aria-invalid={Boolean(passwordErrors.newPassword)}
                />
                <button type="button" onClick={() => setShowPasswords(value => !value)} aria-label={showPasswords ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                  {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
              <small>Tối thiểu 8 ký tự</small>
              {passwordErrors.newPassword && <small className="citizen-profile-field-error">{passwordErrors.newPassword}</small>}
            </div>
            <label className="citizen-profile-field citizen-profile-field--password">
              <span>Xác nhận mật khẩu mới</span>
              <input
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={event => setConfirmPassword(event.target.value)}
                aria-invalid={Boolean(passwordErrors.confirmPassword)}
              />
              {passwordErrors.confirmPassword && <small className="citizen-profile-field-error">{passwordErrors.confirmPassword}</small>}
            </label>
            {passwordError && <p className="citizen-profile-message citizen-profile-message--error" role="alert">{passwordError}</p>}
            <button className="citizen-profile-button citizen-profile-button--primary citizen-profile-password-submit" disabled={changingPassword} type="submit">
              {changingPassword ? "Đang đổi mật khẩu…" : "Đổi mật khẩu"}
            </button>
          </form>

          <div className="citizen-profile-logout">
            <strong>Đăng xuất khỏi thiết bị này</strong>
            <button className="citizen-profile-button" onClick={handleLogout} type="button" disabled={loggingOut}><LogOut size={15} aria-hidden="true" />Đăng xuất</button>
          </div>
        </section>
      </div>

    </section>
  );
}
