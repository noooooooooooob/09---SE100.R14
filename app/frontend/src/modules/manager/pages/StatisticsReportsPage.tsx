import "./RiskReportsUI.css";
import { useCallback, useState } from "react";
import {
  managerApi,
  type Filters,
  type ReportType,
  type ReportRow,
} from "../services/managerApi";
import { todayInVietnam } from "../managerDate";
import { useManagerQuery, useAction } from "../hooks/useManagerQuery";
import { AreaDates, Feedback } from "../components/ManagerTools";
import { fmt, download, reportCsv, label } from "../managerFormat";
import { Link } from "react-router-dom";
import "./StatisticsReportsPage.css";

const reports: Record<
  ReportType,
  {
    name: string;
    note: string;
    columns: Record<string, string>;
    metric: string;
  }
> = {
  coverage: {
    name: "Bao phủ khám sức khỏe định kỳ",
    note: "Đếm mỗi người một lần theo phiếu hoàn tất có đăng ký trong kỳ. Nhóm 6–17 tuổi tránh trùng tuổi 18 với nhóm 18–39. Thôn/ấp/tổ lấy từ địa chỉ thường trú; lọc địa bàn để tránh gộp các địa danh cùng tên. Chưa có dân số mục tiêu nên chưa tính được tỷ lệ bao phủ.",
    columns: {
      group: "Nhóm tuổi",
      category: "Giới tính",
      locality: "Thôn/ấp/tổ",
      primaryValue: "Số người",
    },
    metric: "primaryValue",
  },
  disease: {
    name: "Mô hình bệnh tật cộng đồng",
    note: "Cơ cấu lượt khám theo chẩn đoán sơ bộ đã ghi. Tỷ trọng trên tổng lượt khám lọc được, không phải tỷ lệ phát hiện sớm hoặc tỷ lệ mắc bệnh trong dân số. Không suy diễn bệnh từ kết luận hoặc xét nghiệm.",
    columns: {
      group: "Chẩn đoán",
      category: "Tuổi · Giới tính",
      primaryValue: "Lượt khám",
      secondaryValue: "Số người theo nhóm",
      share: "Tỷ trọng lượt (%)",
    },
    metric: "primaryValue",
  },
  settlement: {
    name: "Quyết toán kinh phí khám sàng lọc",
    note: "Đợt đã duyệt hoặc từ chối nằm trọn trong kỳ. Chi phí thực tế chỉ hiển thị khi mọi hồ sơ trong đợt có chi phí đã đối chiếu. BHYT và ngân sách là số đã duyệt quyết toán, không đồng nghĩa đã chuyển tiền.",
    columns: {
      group: "Trạm",
      category: "Đợt",
      status: "Trạng thái",
      totalCases: "Hồ sơ",
      verifiedCases: "Đã đối chiếu chi phí",
      actualCost: "Chi phí thực tế",
      amount: "Được duyệt",
      bhyt: "BHYT",
      budget: "Ngân sách",
      excludedCases: "Hồ sơ xuất toán",
      exclusionReason: "Lý do xuất toán",
      rejectionReason: "Lý do từ chối đợt",
      averageCost: "Chi phí TB/hồ sơ",
    },
    metric: "amount",
  },
  referrals: {
    name: "Tổng hợp chuyển tuyến khám chữa bệnh",
    note: "Thống kê lượt hồ sơ chuyển tuyến theo ngày khám hoàn tất. Chưa có trường loại cơ sở và loại chuyển tuyến cấp cứu/chuyên sâu để tính tỷ lệ chính xác.",
    columns: {
      group: "Nơi tiếp nhận",
      category: "Chẩn đoán",
      reason: "Lý do",
      sendStatus: "Trạng thái gửi",
      primaryValue: "Số lượt",
    },
    metric: "primaryValue",
  },
  errors: {
    name: "Báo cáo kiểm tra lỗi",
    note: "Dấu hiệu cần đối chiếu trên phiếu hoàn tất, không mặc định là lỗi đã xác nhận. Một phiếu có thể xuất hiện ở nhiều nhóm. Danh mục đối chiếu là danh mục hiện tại.",
    columns: {
      group: "Dấu hiệu kiểm tra",
      category: "Trạm",
      primaryValue: "Số phiếu",
      pendingCases: "Chưa xử lý",
      acceptedCases: "Hợp lệ",
      excludedCases: "Xuất toán",
    },
    metric: "primaryValue",
  },
  capacity: {
    name: "Công suất phục vụ và hiệu suất khám",
    note: "Công suất lịch tính theo lịch chưa hủy/định mức; hoàn thành tính theo lượt hoàn tất/định mức (mặc định 50 nếu không có định mức riêng). Đúng giờ tính theo giờ khám trong khung ca trên số đã tiếp nhận, không có giờ đến độc lập.",
    columns: {
      group: "Ngày",
      category: "Trạm · Bác sĩ",
      capacity: "Định mức",
      total: "Lịch",
      completed: "Hoàn tất",
      cancelled: "Hủy",
      noShow: "Vắng",
      attended: "Tiếp nhận",
      onTime: "Đúng giờ",
      rate: "Công suất (%)",
      completionRate: "Hoàn thành (%)",
      onTimeRate: "Đúng giờ (%)",
      cancelRate: "Hủy (%)",
      absenceRate: "Vắng (%)",
    },
    metric: "rate",
  },
};

type Point = { name: string; value: number };
const num = (v: ReportRow[string]) =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
const numberText = (v: number) =>
  v.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const moneyKeys = new Set([
  "actualCost",
  "amount",
  "bhyt",
  "budget",
  "averageCost",
]);
function grouped(rows: ReportRow[], key: string, metric: string): Point[] {
  const values = new Map<string, number>();
  rows.forEach((r) => {
    const value = num(r[metric]);
    if (value === null) return;
    const name =
      key === "sendStatus"
        ? label(String(r[key] ?? ""))
        : String(r[key] ?? "Chưa rõ");
    values.set(name, (values.get(name) ?? 0) + value);
  });
  return Array.from(values, ([name, value]) => ({ name, value })).sort(
    (a, b) => b.value - a.value,
  );
}
function strictTotal(rows: ReportRow[], key: string): number | null {
  if (!rows.length || rows.some((r) => num(r[key]) === null)) return null;
  return rows.reduce((sum, r) => sum + (num(r[key]) ?? 0), 0);
}
function Bars({
  title,
  points,
  unit = "",
}: {
  title: string;
  points: Point[];
  unit?: string;
}) {
  const top = points.slice(0, 12),
    max = Math.max(0, ...top.map((p) => p.value));
  return (
    <article className="sr-chart">
      <h3>{title}</h3>
      {!points.length ? (
        <p className="sr-empty">Chưa đủ dữ liệu.</p>
      ) : (
        <>
          {top.map((p) => (
            <div className="sr-bar-row" key={p.name}>
              <span title={p.name}>{p.name}</span>
              <div className="sr-track">
                <div
                  style={{ width: (max ? (100 * p.value) / max : 0) + "%" }}
                />
              </div>
              <strong>
                {numberText(p.value)}
                {unit}
              </strong>
            </div>
          ))}
          {points.length > top.length && (
            <small>
              Hiển thị {top.length}/{points.length} nhóm lớn nhất. Bảng có đầy
              đủ dữ liệu.
            </small>
          )}
        </>
      )}
    </article>
  );
}
function Distribution({ title, points }: { title: string; points: Point[] }) {
  const colors = [
    "#1675a9",
    "#14a38b",
    "#e6a23c",
    "#8465bf",
    "#e06c75",
    "#6c8095",
  ];
  const total = points.reduce((sum, p) => sum + p.value, 0);
  const top = points.slice(0, 5),
    others = points.slice(5).reduce((n, p) => n + p.value, 0);
  const parts =
    others > 0 ? [...top, { name: "Các nhóm còn lại", value: others }] : top;
  let offset = 0;
  const gradient = parts
    .map((p, i) => {
      const start = offset;
      offset += total ? (100 * p.value) / total : 0;
      return colors[i] + " " + start + "% " + offset + "%";
    })
    .join(", ");
  return (
    <article className="sr-chart">
      <h3>{title}</h3>
      {total <= 0 ? (
        <p className="sr-empty">Không có giá trị dương để vẽ biểu đồ.</p>
      ) : (
        <div className="sr-distribution">
          <div
            className="sr-donut"
            role="img"
            aria-label={title}
            style={{ background: "conic-gradient(" + gradient + ")" }}
          >
            <div>
              <strong>{numberText(total)}</strong>
              <small>Tổng</small>
            </div>
          </div>
          <ul>
            {parts.map((p, i) => (
              <li key={i}>
                <i style={{ background: colors[i] }} />
                <span>{p.name}</span>
                <b>
                  {numberText(p.value)} · {numberText((100 * p.value) / total)}%
                </b>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
type Frequency = "day" | "week" | "month";
function periodKey(day: string, frequency: Frequency) {
  if (frequency === "day") return day;
  if (frequency === "month") return day.slice(0, 7);
  const d = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(d.getTime())) return day;
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
function aggregateCapacity(
  rows: ReportRow[],
  frequency: Frequency,
): ReportRow[] {
  if (frequency === "day") return rows;
  const fields = [
    "capacity",
    "total",
    "completed",
    "cancelled",
    "noShow",
    "attended",
    "onTime",
  ];
  const groups = new Map<string, ReportRow[]>();
  rows.forEach((r) => {
    const key = JSON.stringify([
      periodKey(r.group, frequency),
      r.doctorKey ?? r.category,
      r.stationKey ?? r.category,
    ]);
    groups.set(key, [...(groups.get(key) ?? []), r]);
  });
  return Array.from(groups.values(), (items) => {
    const r: ReportRow = {
      group: periodKey(items[0].group, frequency),
      category: items[0].category,
      doctorKey: items[0].doctorKey,
      stationKey: items[0].stationKey,
    };
    fields.forEach((k) => (r[k] = strictTotal(items, k)));
    const div = (a: number | null, b: number | null) =>
      a === null || b === null || b <= 0 ? null : (100 * a) / b;
    const total = num(r.total),
      cancelled = num(r.cancelled),
      remaining =
        total === null || cancelled === null ? null : total - cancelled;
    r.rate = div(remaining, num(r.capacity));
    r.completionRate = div(num(r.completed), num(r.capacity));
    r.onTimeRate = div(num(r.onTime), num(r.attended));
    r.cancelRate = div(cancelled, total);
    r.absenceRate = div(num(r.noShow), remaining);
    return r;
  }).sort(
    (a, b) =>
      a.group.localeCompare(b.group) || a.category.localeCompare(b.category),
  );
}
function ReportCharts({ type, rows }: { type: ReportType; rows: ReportRow[] }) {
  const g = (key: string, metric = "primaryValue") =>
    grouped(rows, key, metric);
  const points = (fields: [string, string][]) =>
    fields.flatMap(([key, name]) => {
      const value = strictTotal(rows, key);
      return value === null ? [] : [{ name, value }];
    });
  switch (type) {
    case "coverage":
      return (
        <>
          <Bars title="Số người theo nhóm tuổi" points={g("group")} />
          <Distribution title="Cơ cấu giới tính" points={g("category")} />
          <Bars title="Số người theo thôn/ấp/tổ" points={g("locality")} />
        </>
      );
    case "disease":
      return (
        <>
          <Bars title="Lượt khám theo chẩn đoán" points={g("group")} />
          <Distribution
            title="Tỷ trọng chẩn đoán trên lượt khám"
            points={g("group")}
          />
        </>
      );
    case "settlement": {
      const approved = rows.filter((r) => r.status !== "TU_CHOI");
      return (
        <>
          <Bars
            title="Kinh phí được duyệt theo trạm"
            points={grouped(approved, "group", "amount")}
            unit=" đ"
          />
          <Bars
            title="Nguồn kinh phí đã duyệt"
            points={["bhyt", "budget"].flatMap((key, i) => {
              const value = strictTotal(approved, key);
              return value === null
                ? []
                : [{ name: i ? "Ngân sách" : "BHYT", value }];
            })}
            unit=" đ"
          />
          <Bars
            title="Hồ sơ xuất toán theo trạm"
            points={g("group", "excludedCases")}
          />
        </>
      );
    }
    case "referrals":
      return (
        <>
          <Bars title="Lượt hồ sơ theo cơ sở tiếp nhận" points={g("group")} />
          <Bars title="Lý do chuyển tuyến" points={g("reason")} />
          <Distribution title="Trạng thái gửi hồ sơ" points={g("sendStatus")} />
        </>
      );
    case "capacity":
      return (
        <>
          <Bars
            title="Lượt khám hoàn tất theo trạm · bác sĩ"
            points={g("category", "completed")}
          />
          <Bars
            title="Lượt khám hoàn tất theo kỳ"
            points={g("group", "completed").sort((a, b) =>
              a.name.localeCompare(b.name),
            )}
          />
          <Bars
            title="Kết quả vận hành (số lượt, có thể giao nhau)"
            points={points([
              ["completed", "Hoàn tất"],
              ["onTime", "Trong khung ca"],
              ["cancelled", "Hủy"],
              ["noShow", "Vắng"],
            ])}
          />
        </>
      );
    case "errors":
      return (
        <>
          <Bars title="Số lượt dấu hiệu cần đối chiếu" points={g("group")} />
          <Bars title="Dấu hiệu theo trạm" points={g("category")} />
          <Bars
            title="Kết quả xử lý các dấu hiệu"
            points={points([
              ["pendingCases", "Chưa xử lý"],
              ["acceptedCases", "Hợp lệ"],
              ["excludedCases", "Xuất toán"],
            ])}
          />
        </>
      );
  }
}

function kpis(
  type: ReportType,
  rows: ReportRow[],
): [string, number | null, string][] {
  const sum = (key: string) => strictTotal(rows, key);
  const approved = rows.filter((r) => r.status !== "TU_CHOI");
  switch (type) {
    case "coverage":
      return [
        ["Số người theo các nhóm", sum("primaryValue"), ""],
        ["Nhóm số liệu", rows.length, ""],
      ];
    case "disease":
      return [
        ["Lượt khám", sum("primaryValue"), ""],
        ["Nhóm số liệu", rows.length, ""],
      ];
    case "settlement":
      return [
        ["Kinh phí được duyệt", strictTotal(approved, "amount"), " đ"],
        ["BHYT", strictTotal(approved, "bhyt"), " đ"],
        ["Ngân sách", strictTotal(approved, "budget"), " đ"],
      ];
    case "referrals":
      return [
        ["Lượt hồ sơ chuyển tuyến", sum("primaryValue"), ""],
        ["Nhóm số liệu", rows.length, ""],
      ];
    case "errors":
      return [
        ["Lượt dấu hiệu cần đối chiếu", sum("primaryValue"), ""],
        ["Lượt dấu hiệu chưa xử lý", sum("pendingCases"), ""],
        ["Lượt dấu hiệu xuất toán", sum("excludedCases"), ""],
      ];
    case "capacity":
      return [
        ["Lượt khám hoàn tất", sum("completed"), ""],
        ["Lượt hủy", sum("cancelled"), ""],
        ["Lượt vắng", sum("noShow"), ""],
      ];
  }
}
const defaults = (): Filters => ({
  type: "coverage",
  from: todayInVietnam().slice(0, 4) + "-01-01",
  to: todayInVietnam(),
});
export default function StatisticsReportsPage() {
  const [filters, set] = useState<Filters>(defaults);
  const [frequency, setFrequency] = useState<Frequency>("day");
  const [query, apply] = useState<Filters>(defaults);
  const action = useAction();
  const change = (f: Filters) => {
    set({ ...filters, ...f });
    action.reset();
  };
  const result = useManagerQuery(
    useCallback(() => managerApi.report(query), [query]),
  );
  const type = filters.type!;
  const dirty = JSON.stringify(filters) !== JSON.stringify(query);
  const report = dirty ? undefined : result.data;
  const { name, note, columns } = reports[type];
  const rawRows = report?.rows ?? [];
  const rows =
    type === "capacity" ? aggregateCapacity(rawRows, frequency) : rawRows;
  const keys = Object.keys(columns);
  const missingDiagnosis =
    type === "disease" || type === "referrals"
      ? rows.reduce(
          (n, r) =>
            n +
            ((type === "disease" ? r.group : r.category) ===
            "Chưa ghi chẩn đoán"
              ? Number(r.primaryValue ?? 0)
              : 0),
          0,
        )
      : 0;
  const cell = (key: string, value: string | number | null | undefined) =>
    ["sendStatus", "status"].includes(key)
      ? label(value == null ? null : String(value))
      : value;
  function exportCsv() {
    if (!report) return;
    const data = [
      [
        name,
        report.from,
        report.to,
        fmt(report.generatedAt),
        type === "capacity" ? frequency : "",
      ],
      [
        query.region || "Tất cả khu vực",
        query.station || "Tất cả trạm",
        query.ageGroup,
        query.gender,
      ],
      Object.values(columns),
      ...rows.map((r) => keys.map((k) => cell(k, r[k]))),
    ];
    download(
      type + "-" + report.to + ".csv",
      reportCsv(data),
      "text/csv;charset=utf-8",
    );
  }
  return (
    <section className="manager-page ql-work sr-page">
      <header className="manager-page-heading">
        <div>
          <h1>Báo cáo thống kê</h1>
          <p>Ngày và giờ được tính theo giờ Việt Nam.</p>
        </div>
      </header>
      <form
        className="manager-card ql-box ql-controls"
        onSubmit={(e) => {
          e.preventDefault();
          apply({ ...filters });
          action.reset();
        }}
      >
        <label className="manager-field">
          Loại báo cáo
          <select
            value={type}
            onChange={(e) =>
              change({
                type: e.target.value as ReportType,
                gender: undefined,
                ageGroup: undefined,
              })
            }
          >
            {(
              [
                "coverage",
                "disease",
                "settlement",
                "referrals",
                "capacity",
                "errors",
              ] as ReportType[]
            ).map((key) => (
              <option key={key} value={key}>
                {reports[key].name}
              </option>
            ))}
          </select>
        </label>
        <AreaDates value={filters} change={change} />
        {!["settlement", "capacity"].includes(type) && (
          <>
            <label className="manager-field">
              Nhóm tuổi
              <select
                value={filters.ageGroup || ""}
                onChange={(e) => change({ ageGroup: e.target.value })}
              >
                <option value="">Tất cả</option>
                {["0-5", "6-17", "18-39", "40-59", "60+", "Chưa rõ"].map(
                  (v) => (
                    <option key={v}>{v}</option>
                  ),
                )}
              </select>
            </label>
            <label className="manager-field">
              Giới tính
              <select
                value={filters.gender || ""}
                onChange={(e) => change({ gender: e.target.value })}
              >
                <option value="">Tất cả</option>
                {["Nam", "Nữ", "Khác", "Chưa rõ"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <button className="manager-button primary">Lập báo cáo</button>
        <button
          type="button"
          className="manager-button secondary"
          onClick={() => {
            set(defaults());
            apply(defaults());
            action.reset();
          }}
        >
          Đặt lại
        </button>
      </form>

      <Feedback {...action} />
      {dirty ? (
        <p>Nhấn Lập báo cáo để áp dụng các bộ lọc mới.</p>
      ) : (
        <Feedback {...result} />
      )}
      {report && (
        <>
          <div className="manager-card ql-box">
            <h2>{name}</h2>
            <details className="rr-advanced">
              <summary>Cách tính và giới hạn số liệu</summary>
              <p>{note}</p>
            </details>
            <p>
              Kỳ {fmt(report.from)} – {fmt(report.to)} · Chốt lúc{" "}
              {fmt(report.generatedAt)} · {rows.length} dòng
            </p>
            {missingDiagnosis > 0 && (
              <p className="manager-callout warning">
                {missingDiagnosis} lượt chưa ghi chẩn đoán sơ bộ. Kết luận khám
                được lưu riêng và không dùng để suy ra tên bệnh.
              </p>
            )}
            {type === "capacity" && (
              <label className="manager-field sr-frequency">
                Đơn vị thời gian
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as Frequency)}
                >
                  <option value="day">Ngày</option>
                  <option value="week">Tuần (ngày bắt đầu là thứ Hai)</option>
                  <option value="month">Tháng</option>
                </select>
              </label>
            )}
            <div className="ql-controls">
              <button
                className="manager-button secondary"
                onClick={exportCsv}
                disabled={!rows.length}
              >
                Xuất CSV
              </button>
              <button
                className="manager-button secondary"
                disabled={action.busy}
                onClick={() =>
                  void action.run(
                    () => managerApi.saveReportHistory(query),
                    "Đã lưu lịch sử lập báo cáo",
                  )
                }
              >
                Lưu lịch sử
              </button>
            </div>
          </div>
          <section className="manager-card ql-box">
            <h2>KPI chính</h2>
            <div className="rr-kpis">
              {kpis(type, rows).map(([title, value, unit]) => (
                <div className="manager-stat-card" key={title}>
                  <span>{title}</span>
                  <strong>
                    {value === null ? "—" : numberText(value) + unit}
                  </strong>
                </div>
              ))}
            </div>
          </section>
          <h2>Biểu đồ</h2>
          <div className="sr-chart-grid">
            {rows.length === 0 ? (
              <div className="manager-card ql-box sr-empty">
                Không có dữ liệu phù hợp trong kỳ để vẽ biểu đồ.
              </div>
            ) : (
              <ReportCharts type={type} rows={rows} />
            )}
          </div>
          <div className="manager-card ql-box sr-table-card">
            <h2>Bảng số liệu chi tiết</h2>
            <div className="ql-table">
              <table className="mg-table">
                <thead>
                  <tr>
                    {keys.map((k) => (
                      <th key={k}>{columns[k]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={keys.length}>
                        Không có dữ liệu phù hợp trong kỳ.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, i) => (
                      <tr key={i}>
                        {keys.map((k) => (
                          <td key={k}>
                            {row[k] == null
                              ? "Chưa đủ dữ liệu"
                              : typeof row[k] === "number"
                                ? numberText(Number(row[k])) +
                                  (moneyKeys.has(k) ? " đ" : "")
                                : cell(k, row[k])}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      <details className="manager-card ql-box rr-advanced">
        <summary>Báo cáo và chức năng liên quan</summary>
        <Link to="/manager/risk-list">
          Danh sách quản lý nguy cơ cao và bệnh mạn tính
        </Link>
        <p>
          Trích xuất Sổ sức khỏe điện tử: sử dụng chức năng xuất PDF tại Sổ sức
          khỏe của người dân.
        </p>
      </details>
    </section>
  );
}
