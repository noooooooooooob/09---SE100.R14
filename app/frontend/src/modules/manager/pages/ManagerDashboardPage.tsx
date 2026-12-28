import {
  ChevronRight,
  RefreshCw,
  ClipboardCheck,
  ShieldCheck,
  Activity,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";
import { MANAGER_MENU } from "../navigation";
import { managerApi } from "../services/managerApi";
import { useManagerQuery } from "../hooks/useManagerQuery";
import "./ManagerDashboardPage.css";

const groups = [
  {
    title: "Vận hành khám",
    description: "Quản lý nguồn lực và tổ chức khám sàng lọc",
    paths: [
      "doctor-accounts",
      "indications",
      "screening-packages",
      "screening-targets",
      "exam-shifts",
      "appointments",
    ],
  },
  {
    title: "Giám định & quyết toán",
    description: "Đối chiếu hồ sơ và phê duyệt kinh phí",
    paths: ["medical-records", "billing"],
  },
  {
    title: "Theo dõi & báo cáo",
    description: "Theo dõi nguy cơ và tổng hợp kết quả",
    paths: ["risk-list", "reports"],
  },
];
const loadRisks = () => managerApi.risks({});
const fmt = (n: number | undefined) =>
  n === undefined ? "—" : n.toLocaleString("vi-VN");

export default function ManagerDashboardPage() {
  const { user } = useAuth();
  const pending = useManagerQuery(managerApi.pendingReviews);
  const batches = useManagerQuery(managerApi.reviewBatches);
  const settlements = useManagerQuery(managerApi.settlements);
  const risks = useManagerQuery(loadRisks);
  const unassigned = pending.data?.reduce(
    (sum, row) => sum + Number(row.soPhieu),
    0,
  );
  const waiting = batches.data?.reduce(
    (sum, row) => sum + Number(row.choGiamDinh),
    0,
  );
  const approval = settlements.data?.filter(
    (row) => row.trangThai === "CHO_DUYET",
  ).length;
  const active = batches.data?.filter(
    (row) => row.trangThai === "DANG_GIAM_DINH",
  ).length;
  const riskCount = risks.data?.length;
  const loading =
    pending.loading || batches.loading || settlements.loading || risks.loading;
  const failed = [pending, batches, settlements, risks].some((q) => q.error);
  const tasks = [
    {
      title: "Phiếu chưa vào đợt",
      value: unassigned,
      unit: "phiếu",
      description: "Phiếu hoàn tất chưa được nạp vào đợt giám định",
      to: "/manager/medical-records",
      icon: ClipboardCheck,
      query: pending,
    },
    {
      title: "Hồ sơ chờ giám định",
      value: waiting,
      unit: "hồ sơ",
      description: "Hồ sơ trong đợt còn chờ xử lý",
      to: "/manager/medical-records",
      icon: ClipboardCheck,
      query: batches,
    },
    {
      title: "Quyết toán chờ duyệt",
      value: approval,
      unit: "đợt",
      description: "Đợt quyết toán cần ra quyết định",
      to: "/manager/billing",
      icon: ShieldCheck,
      query: settlements,
    },
  ];
  return (
    <section className="manager-page md-overview">
      <header className="manager-page-heading md-heading">
        <div>
          <h1>Tổng quan quản lý</h1>
          <p>
            {user?.fullName ? `Xin chào ${user.fullName}. ` : ""}Theo dõi công
            việc và tình hình vận hành.
          </p>
        </div>
        <button
          type="button"
          className="manager-button secondary md-refresh"
          disabled={loading}
          onClick={() => {
            pending.refresh();
            batches.refresh();
            settlements.refresh();
            risks.refresh();
          }}
        >
          <RefreshCw size={16} aria-hidden="true" /> Làm mới
        </button>
      </header>
      {failed && (
        <p className="manager-callout warning" role="status">
          Một số số liệu chưa tải được hoặc không thuộc quyền truy cập. Các mục
          này không được tính là 0.
        </p>
      )}
      <section className="md-section" aria-labelledby="md-tasks">
        <div className="md-section-heading">
          <h2 id="md-tasks">Cần xử lý</h2>
          <p>Ưu tiên các công việc đang chờ.</p>
        </div>
        <div className="md-task-grid">
          {tasks.map(
            ({ title, value, unit, description, to, icon: Icon, query }) => (
              <Link className="manager-card md-task" key={title} to={to}>
                <div className="md-task-top">
                  <Icon size={21} aria-hidden="true" />
                  <span
                    className={
                      value !== undefined && value > 0
                        ? "md-status md-pending"
                        : "md-status"
                    }
                  >
                    {query.loading
                      ? "Đang tải"
                      : query.error
                        ? "Chưa có dữ liệu"
                        : value
                          ? "Cần xử lý"
                          : "Không có việc chờ"}
                  </span>
                </div>
                <strong>{title}</strong>
                <div className="md-number">
                  {fmt(value)} <small>{unit}</small>
                </div>
                <p>{description}</p>
                <span className="md-link">
                  Xem chi tiết <ChevronRight size={16} aria-hidden="true" />
                </span>
              </Link>
            ),
          )}
        </div>
      </section>
      <section className="md-section" aria-labelledby="md-kpis">
        <div className="md-section-heading">
          <h2 id="md-kpis">Chỉ số vận hành</h2>
          <p>Số liệu theo phạm vi quản lý mà API trả về.</p>
        </div>
        <div className="md-kpi-grid">
          <Link to="/manager/medical-records" className="manager-card md-kpi">
            <ClipboardCheck size={20} aria-hidden="true" />
            <div>
              <span>Đợt đang giám định</span>
              <strong>{fmt(active)}</strong>
            </div>
          </Link>
          <Link to="/manager/medical-records" className="manager-card md-kpi">
            <ClipboardCheck size={20} aria-hidden="true" />
            <div>
              <span>Hồ sơ trong các đợt</span>
              <strong>
                {fmt(
                  batches.data?.reduce(
                    (sum, row) => sum + Number(row.tongHoSo),
                    0,
                  ),
                )}
              </strong>
            </div>
          </Link>
          <Link to="/manager/risk-list" className="manager-card md-kpi">
            <Activity size={20} aria-hidden="true" />
            <div>
              <span>Hồ sơ nguy cơ mức 3–4</span>
              <strong>{fmt(riskCount)}</strong>
            </div>
          </Link>
        </div>
      </section>
      {groups.map((group) => (
        <section className="md-section" key={group.title}>
          <div className="md-section-heading">
            <h2>{group.title}</h2>
            <p>{group.description}</p>
          </div>
          <div className="manager-dashboard-grid md-menu">
            {MANAGER_MENU.filter((item) =>
              group.paths.some((path) => item.to === `/manager/${path}`),
            ).map(({ to, label, icon: Icon, description }) => (
              <Link to={to} key={to}>
                <Icon size={22} aria-hidden="true" />
                <strong>{label}</strong>
                <span>{description}</span>
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}
