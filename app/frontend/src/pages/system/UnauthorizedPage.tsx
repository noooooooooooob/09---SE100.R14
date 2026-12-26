import { ShieldAlert } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "../auth/AuthPages.css";

export default function UnauthorizedPage() {
  const { logout, loggingOut, logoutError } = useAuth();
  const navigate = useNavigate();

  const handleBackToLogin = async () => {
    if (await logout()) navigate("/login", { replace: true });
  };

  return (
    <main className="auth-page">
      <section className="verify-card">
        <div
          className="verify-icon"
          style={{ background: "#fef2f2", color: "#dc2626" }}
          aria-hidden="true"
        >
          <ShieldAlert size={28} />
        </div>
        <h1 className="login-heading" style={{ fontSize: "36px" }}>
          403
        </h1>
        <h2
          className="login-heading"
          style={{ fontSize: "20px", marginTop: "6px" }}
        >
          Không có quyền truy cập
        </h2>
        <p className="login-description verify-text" style={{ marginTop: "10px" }}>
          Tài khoản của bạn không có quyền truy cập khu vực này.
        </p>

        <Link to="/" className="login-submit-button">
          Quay về trang chủ
        </Link>

        <button
          type="button"
          onClick={handleBackToLogin}
          disabled={loggingOut}
          className="login-register-link verify-back-link"
          style={{ background: "none", border: "none", padding: 0 }}
        >
          Đăng xuất và về trang đăng nhập
        </button>
        {logoutError && <p role="alert">{logoutError}</p>}
      </section>
    </main>
  );
}
