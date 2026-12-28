import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  managerApi,
  type PendingReview,
  type ReviewRecord,
} from "../services/managerApi";
import { useAction, useManagerQuery } from "../hooks/useManagerQuery";
import { todayInVietnam } from "../managerDate";
import { Feedback } from "../components/ManagerTools";
import { fmt, label, money } from "../managerFormat";
import "./ReviewManagementPage.css";

type EvidenceItem = NonNullable<ReviewRecord["costItems"]>[number] & {
  evidenceStatus?: "MATCHED" | "PARTIAL" | "MISSING" | "UNMAPPED";
  evidenceSource?: string;
  countedInReference?: boolean;
};
function evidenceItems(r: ReviewRecord): EvidenceItem[] {
  return r.costItems ?? [];
}
function evidenceStatus(item: EvidenceItem) {
  return (
    item.evidenceStatus ??
    (!item.inPackage
      ? "UNMAPPED"
      : item.resultCount > 0
        ? "MATCHED"
        : "MISSING")
  );
}
function reviewIssues(r: ReviewRecord) {
  const findings: string[] = [];
  if (r.canDoiChieu)
    findings.push(
      "Chưa xác định chỉ định tương ứng trong gói: " + r.canDoiChieu,
    );
  const items = evidenceItems(r);
  const partial = items.filter((i) => evidenceStatus(i) === "PARTIAL");
  if (partial.length)
    findings.push(
      "Có căn cứ một phần, cần đối chiếu thêm: " +
        partial.map((i) => i.name).join(", "),
    );
  const missing = items.filter(
    (i) => i.mandatory && evidenceStatus(i) === "MISSING",
  );
  if (missing.length)
    findings.push(
      "Chưa đủ căn cứ cho chỉ định bắt buộc: " +
        missing.map((i) => i.name).join(", "),
    );
  const unpriced = items.filter(
    (i) => evidenceStatus(i) === "MATCHED" && i.countedInReference === false,
  );
  if (unpriced.length)
    findings.push(
      "Có căn cứ nhưng chưa cộng giá tham khảo: " +
        unpriced.map((i) => i.name).join(", "),
    );
  if (r.canhBao) findings.push(r.canhBao);
  if (r.thieuDuLieu) findings.push(r.thieuDuLieu);
  if (r.lyDoGanCo && !r.canCu) findings.push(r.lyDoGanCo);
  return [...new Set(findings)];
}

function EvidenceStatus({ item }: { item: EvidenceItem }) {
  const status = evidenceStatus(item);
  const title =
    status === "MATCHED"
      ? "Có căn cứ"
      : status === "PARTIAL"
        ? "Có căn cứ một phần"
        : status === "UNMAPPED"
          ? "Chưa xác định chỉ định tương ứng"
          : "Chưa đủ căn cứ";
  return (
    <>
      <span
        className={
          "manager-status " + (status === "MATCHED" ? "positive" : "warning")
        }
      >
        {title}
      </span>
      {item.evidenceSource && (
        <small className="review-subtext">{item.evidenceSource}</small>
      )}
      {item.inPackage && item.countedInReference === false && (
        <small className="review-subtext">Không cộng vào tạm tính</small>
      )}
    </>
  );
}

function ReviewBadge({ status }: { status: string }) {
  const tone =
    status === "HOP_LE"
      ? "positive"
      : status === "XUAT_TOAN"
        ? "negative"
        : "warning";
  return <span className={"manager-status " + tone}>{label(status)}</span>;
}

type DecisionProps = {
  row: ReviewRecord;
  error: string;
  busy: boolean;
  save: (body: object) => void;
  locked: boolean;
  close: () => void;
};
function Decision({ row: r, busy, save, locked, error, close }: DecisionProps) {
  const panel = useRef<HTMLFormElement>(null);
  useEffect(() => {
    panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  const [result, set] = useState(
    r.ketQua === "XUAT_TOAN" ? "XUAT_TOAN" : "HOP_LE",
  );
  const [exclusion, scope] = useState(r.phamViXuatToan || "TOAN_BO");
  const excluded = result === "XUAT_TOAN";
  const findings = reviewIssues(r);
  return (
    <form
      ref={panel}
      className="manager-card ql-box ql-decision"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        save({
          result,
          exclusion,
          reason: data.get("reason"),
          evidence: data.get("evidence"),
          cost: Number(data.get("cost")),
          rate: Number(data.get("rate")),
          excluded: Number(data.get("excluded")),
        });
      }}
    >
      <h2>
        {r.hoTen} · {r.maPhieuKham}
      </h2>
      <p>
        {fmt(r.ngayKham)} · {r.tram} · Bác sĩ phụ trách ·{" "}
        {r.bacSi || "chưa ghi"}
      </p>
      <p>
        {r.tenGoi || "Gói khám"} ({r.maGoi}) · Đăng ký{" "}
        {r.maPhieuDK || "chưa ghi"} ·{" "}
        {r.mienPhi == null
          ? "Chưa xác định loại lượt"
          : r.mienPhi
            ? "Lượt miễn phí"
            : "Lượt không miễn phí"}
      </p>
      <div className="review-record-heading">
        <ReviewBadge status={r.ketQua} />
        <span>
          {r.canCu ? "Đã ghi nhận chứng từ" : "Chưa xác nhận chứng từ"}
        </span>
      </div>
      <p>
        {r.chanDoan || "Chưa ghi chẩn đoán"} · {r.ketLuan || "Chưa có kết luận"}
      </p>
      {!!findings.length && (
        <aside className="review-warning" role="note">
          <strong>Các mục cần rà soát trước khi xác nhận</strong>
          <ul>
            {findings.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
          <p>
            Cần kiểm tra chứng từ và danh mục tại ngày khám. Cảnh báo không đồng
            nghĩa với xuất toán.
          </p>
        </aside>
      )}
      <details>
        <summary>Xem căn cứ từ phiếu nguồn</summary>
        <p>Danh mục hiện tại · {r.danhMuc || "Chưa có chỉ định"}</p>
        <p className="ql-evidence">{r.bangChung}</p>
      </details>
      <section className="review-cost-section review-reference">
        <h3>Giá tham khảo từ gói khám hiện tại</h3>
        <div className="review-cost-summary">
          <div>
            <span>Định mức gói hiện tại</span>
            <strong>{money(r.cap)}</strong>
          </div>
          <div>
            <span>Tạm tính dịch vụ có đủ căn cứ</span>
            <strong>
              {r.referenceCost == null
                ? "Chưa tính được"
                : money(r.referenceCost)}
            </strong>
          </div>
        </div>
        <p>
          Đơn giá theo gói hiện tại, không phải hóa đơn hoặc giá tại ngày khám.
          Chỉ cộng đơn giá của dịch vụ có đủ căn cứ từ phiếu khám hoặc kết quả
          cận lâm sàng. Nhóm xét nghiệm chưa xác định thành phần đầy đủ, dịch vụ
          trùng nguồn và chỉ định chưa khớp không được cộng tự động.
        </p>
        <div className="ql-table">
          <table className="mg-table">
            <thead>
              <tr>
                <th>Chỉ định</th>
                <th>Đơn giá tham chiếu</th>
                <th>Kết quả đối chiếu / nguồn dữ liệu</th>
              </tr>
            </thead>
            <tbody>
              {evidenceItems(r).map((item, i) => (
                <tr key={i}>
                  <td>
                    {item.name} {item.mandatory && "(bắt buộc)"}
                  </td>
                  <td>{money(item.price)}</td>
                  <td>
                    <EvidenceStatus item={item} />
                  </td>
                </tr>
              ))}
              {!r.costItems?.length && (
                <tr>
                  <td colSpan={3}>Chưa có dữ liệu đối chiếu</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="review-cost-section review-actual">
        <h3>Chi phí thực tế theo chứng từ</h3>
        <p>
          {r.canCu && r.chiPhi != null
            ? "Số tiền đã ghi nhận: " + money(r.chiPhi)
            : "Chưa xác nhận chi phí thực tế."}{" "}
          Không tự lấy giá tham khảo điền vào mục này.
        </p>
        <fieldset disabled={busy || locked} className="ql-controls">
          <label className="manager-field">
            Chi phí thực tế (đ)
            <input
              name="cost"
              required
              type="number"
              min="0"
              step="0.01"
              defaultValue={r.canCu ? (r.chiPhi ?? "") : ""}
            />
          </label>
          <label className="manager-field">
            BHYT (%)
            <input
              name="rate"
              type="number"
              required
              min="0"
              max="100"
              step="0.01"
              defaultValue={r.canCu ? (r.tyLeBHYT ?? "") : ""}
            />
          </label>
          <label className="manager-field">
            Nguồn chứng từ đối chiếu
            <input
              required
              name="evidence"
              maxLength={500}
              defaultValue={r.canCu || ""}
            />
          </label>
          <label className="manager-field">
            Kết quả
            <select value={result} onChange={(e) => set(e.target.value)}>
              <option value="HOP_LE">Hợp lệ</option>
              <option value="XUAT_TOAN">Xuất toán</option>
            </select>
          </label>
          {excluded && (
            <label className="manager-field">
              Phạm vi
              <select value={exclusion} onChange={(e) => scope(e.target.value)}>
                <option value="TOAN_BO">Toàn bộ</option>
                <option value="MOT_PHAN">Một phần</option>
              </select>
            </label>
          )}
          {excluded && exclusion === "MOT_PHAN" && (
            <label className="manager-field">
              Số tiền bị loại
              <input
                required
                name="excluded"
                type="number"
                min="0.01"
                step="0.01"
                defaultValue={r.tienLoai || ""}
              />
            </label>
          )}
          <label className="manager-field">
            Lý do xử lý
            <input
              required
              maxLength={500}
              name="reason"
              defaultValue={r.giaiTrinh || ""}
            />
          </label>
        </fieldset>
      </section>
      <div className="manager-inline-actions review-actions">
        <button
          type="button"
          className="manager-button secondary"
          onClick={close}
          disabled={busy}
        >
          Quay lại danh sách
        </button>
        {!locked && (
          <button
            type="submit"
            className="manager-button primary"
            disabled={busy}
          >
            {busy ? "Đang lưu…" : "Lưu kết quả"}
          </button>
        )}
      </div>
      <Feedback error={error} />
    </form>
  );
}

export default function ReviewManagementPage() {
  const batches = useManagerQuery(managerApi.reviewBatches);
  const stations = useManagerQuery(managerApi.riskFilters);
  const pending = useManagerQuery(managerApi.pendingReviews);
  const [params] = useSearchParams();
  const [id, select] = useState(params.get("batch") || "");
  const [step, setStep] = useState<1 | 2 | 3>(params.get("batch") ? 2 : 1);
  const [draft, prefill] = useState<PendingReview>();
  const [onlyWaiting, filter] = useState(false);
  const [dates, period] = useState({ from: "", to: "" });
  const [station, setStation] = useState("");
  const [adding, open] = useState(false);
  const createRef = useRef<HTMLFormElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [active, view] = useState("");
  const batch = id
    ? batches.data?.find((b) => b.maDot === id)
    : batches.data?.[0];
  const key = batch?.maDot || "";
  const rows = useManagerQuery(
    useCallback(() => managerApi.reviewRecords(key), [key]),
    step !== 1 && !!key,
  );
  const action = useAction();
  const locked = batch?.trangThai !== "DANG_GIAM_DINH";
  const current = rows.data?.find((r) => r.id === active);
  const visible =
    rows.data?.filter((r) => !onlyWaiting || r.ketQua === "CHO_XU_LY") ?? [];
  const pendingCount = (pending.data ?? [])
    .filter(
      (p) =>
        !p.maDot &&
        p.maTram === station &&
        p.ngayKham >= dates.from &&
        p.ngayKham <= dates.to,
    )
    .reduce((total, p) => total + p.soPhieu, 0);

  function start(item?: PendingReview) {
    action.reset();
    view("");
    setStep(1);
    prefill(item);
    setStation(item?.maTram || "");
    period({ from: item?.ngayKham || "", to: item?.ngayKham || "" });
    open(true);
  }
  function goTo(next: 1 | 2) {
    action.reset();
    view("");
    open(false);
    if (next === 1) filter(false);
    setStep(next);
  }
  function run(task: () => Promise<unknown>, message: string) {
    void action.run(async () => {
      await task();
      batches.refresh();
      rows.refresh();
      pending.refresh();
    }, message);
  }
  useEffect(() => {
    if (adding)
      createRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [adding, draft]);
  useEffect(() => {
    if (step !== 3)
      stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  return (
    <section className="manager-page ql-work review-workflow">
      <header className="manager-page-heading">
        <div>
          <h1>Giám định hồ sơ</h1>
          <p>Đối chiếu chứng từ từng phiếu trước khi lập dự thảo quyết toán.</p>
        </div>
        {step === 1 && (
          <button
            className="manager-button primary"
            disabled={action.busy || !stations.data || !batches.data}
            onClick={() => {
              if (adding) {
                open(false);
                action.reset();
              } else start();
            }}
          >
            {adding ? "Hủy tạo đợt" : "Tạo đợt giám định"}
          </button>
        )}
      </header>
      <nav className="review-steps" aria-label="Quy trình giám định">
        {(["Chọn đợt", "Mở phiếu", "Xác nhận chứng từ"] as const).map(
          (title, index) => {
            const n = index + 1;
            return (
              <button
                type="button"
                key={title}
                className={
                  step === n ? "is-current" : step > n ? "is-done" : ""
                }
                aria-current={step === n ? "step" : undefined}
                disabled={action.busy || n >= step}
                onClick={() => goTo(n === 1 ? 1 : 2)}
              >
                <span>{n}</span>
                {title}
              </button>
            );
          },
        )}
      </nav>
      <div ref={stageRef} className="review-stage">
        {step !== 3 && !adding && <Feedback {...action} />}
        <Feedback {...batches} />
        {step === 1 && (
          <>
            {stations.error && <Feedback {...stations} />}
            <section className="manager-card ql-box">
              <h2>Chọn đợt giám định</h2>
              {batch ? (
                <>
                  <div className="ql-controls">
                    <label className="manager-field">
                      Đợt giám định
                      <select
                        value={key}
                        disabled={action.busy}
                        onChange={(e) => {
                          select(e.target.value);
                          filter(false);
                          action.reset();
                        }}
                      >
                        {batches.data?.map((b) => (
                          <option key={b.maDot} value={b.maDot}>
                            {b.kyGiamDinh} · {b.maTram} · {fmt(b.ngayBatDau)} –{" "}
                            {fmt(b.ngayKetThuc)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="manager-button primary"
                      disabled={action.busy}
                      onClick={() => {
                        select(key);
                        goTo(2);
                      }}
                    >
                      Xem hồ sơ
                    </button>
                  </div>
                  <p>
                    {label(batch.trangThai)} · {batch.tongHoSo} hồ sơ ·{" "}
                    {batch.choGiamDinh} chờ xử lý
                  </p>
                </>
              ) : (
                batches.data && (
                  <p>
                    Chưa chọn được đợt giám định.{" "}
                    {batches.data.length > 0 && (
                      <button className="mg-link" onClick={() => select("")}>
                        Chọn lại
                      </button>
                    )}
                  </p>
                )
              )}
            </section>
            <section className="manager-card ql-box">
              <h2>Phiếu hoàn tất chưa vào đợt</h2>
              <Feedback {...pending} />
              {pending.data?.length === 0 && (
                <p>
                  Không có phiếu hoàn tất chưa vào đợt trong phạm vi quản lý.
                </p>
              )}
              {!!pending.data?.length && (
                <div className="ql-table">
                  <table className="mg-table">
                    <thead>
                      <tr>
                        <th>Ngày khám</th>
                        <th>Trạm y tế</th>
                        <th>Số phiếu</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pending.data.map((item) => (
                        <tr key={item.maTram + item.ngayKham}>
                          <td>{fmt(item.ngayKham)}</td>
                          <td>{item.tenTram}</td>
                          <td>{item.soPhieu}</td>
                          <td>
                            {item.maDot ? (
                              item.trangThai === "DANG_GIAM_DINH" ? (
                                <button
                                  className="manager-button secondary"
                                  disabled={action.busy}
                                  onClick={() => {
                                    run(async () => {
                                      await managerApi.loadCompletedRecords(
                                        item.maDot!,
                                      );
                                      select(item.maDot!);
                                      open(false);
                                      filter(false);
                                      setStep(2);
                                    }, "Đã nạp phiếu vào đợt đang giám định");
                                  }}
                                >
                                  Nạp vào đợt {item.kyGiamDinh}
                                </button>
                              ) : (
                                <span className="review-issue-text">
                                  Đợt đã khóa, cần rà soát phiếu bổ sung
                                </span>
                              )
                            ) : (
                              <button
                                className="manager-button secondary"
                                disabled={
                                  action.busy || !stations.data || !batches.data
                                }
                                onClick={() => start(item)}
                              >
                                Chọn ngày này
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
        {step !== 1 && !batch && batches.data && (
          <div className="manager-card ql-box">
            <p>Không tìm thấy đợt giám định đã chọn trong phạm vi quản lý.</p>
            <button
              className="manager-button secondary"
              onClick={() => goTo(1)}
            >
              Chọn đợt khác
            </button>
          </div>
        )}
        {step === 2 && batch && (
          <>
            <section className="manager-card ql-box">
              <div className="review-heading-row">
                <div>
                  <h2>{batch.kyGiamDinh}</h2>
                  <p>
                    {batch.maTram} · {fmt(batch.ngayBatDau)} –{" "}
                    {fmt(batch.ngayKetThuc)} · {label(batch.trangThai)}
                  </p>
                </div>
                <button
                  className="manager-button secondary"
                  disabled={action.busy}
                  onClick={() => goTo(1)}
                >
                  Đổi đợt
                </button>
              </div>
              <div className="manager-stat-grid review-stat-grid">
                {[
                  ["Tổng hồ sơ", batch.tongHoSo],
                  ["Chờ xử lý", batch.choGiamDinh],
                  ["Hợp lệ", batch.hopLe],
                  ["Xuất toán", batch.xuatToan],
                ].map(([title, n]) => (
                  <div className="manager-stat-card" key={title}>
                    <span>{title}</span>
                    <strong>{n}</strong>
                  </div>
                ))}
              </div>
              {!locked && !!batch.choGiamDinh && (
                <p className="review-warning">
                  Còn {batch.choGiamDinh} hồ sơ chờ xác nhận; chưa thể hoàn tất
                  đợt.
                </p>
              )}
              {!locked && batch.lyDoTuChoi && (
                <p className="review-warning">
                  Lý do trả lại: {batch.lyDoTuChoi}
                </p>
              )}
              <div className="review-actions">
                {locked ? (
                  <Link
                    to={"/manager/billing?batch=" + encodeURIComponent(key)}
                  >
                    Xem quyết toán của đợt
                  </Link>
                ) : (
                  <>
                    <button
                      className="manager-button secondary"
                      disabled={action.busy}
                      onClick={() =>
                        run(
                          () => managerApi.loadCompletedRecords(key),
                          "Đã cập nhật phiếu hoàn tất",
                        )
                      }
                    >
                      Nạp phiếu
                    </button>
                    <button
                      className="manager-button primary"
                      disabled={
                        action.busy ||
                        rows.loading ||
                        !!rows.error ||
                        !batch.tongHoSo ||
                        !!batch.choGiamDinh
                      }
                      onClick={() => {
                        if (confirm("Khóa kết quả và lập dự thảo quyết toán?"))
                          run(
                            () => managerApi.completeReview(key),
                            "Đã lập dự thảo. Xem ở Phê duyệt quyết toán.",
                          );
                      }}
                    >
                      Hoàn tất đợt
                    </button>
                  </>
                )}
              </div>
            </section>
            <section className="manager-card ql-box">
              <div className="review-heading-row">
                <h2>Hồ sơ trong đợt</h2>
                <label className="ql-check">
                  <input
                    type="checkbox"
                    checked={onlyWaiting}
                    onChange={(e) => filter(e.target.checked)}
                  />{" "}
                  Chỉ hiện hồ sơ chờ xử lý
                </label>
              </div>
              <Feedback {...rows} />
              {rows.data && !visible.length && (
                <p>
                  {onlyWaiting
                    ? "Không còn hồ sơ chờ xử lý."
                    : "Chưa có hồ sơ trong đợt này."}
                </p>
              )}
              {!!visible.length && (
                <div className="ql-table">
                  <table className="mg-table review-record-table">
                    <thead>
                      <tr>
                        <th>Hồ sơ</th>
                        <th>Ngày khám</th>
                        <th>Giá tham khảo*</th>
                        <th>Chi phí thực tế</th>
                        <th>Trạng thái / cảnh báo</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((r) => {
                        const findings = reviewIssues(r);
                        return (
                          <tr key={r.id}>
                            <td>
                              {r.hoTen || "Chưa ghi họ tên"}
                              <small className="review-subtext">
                                {r.maPhieuKham}
                              </small>
                            </td>
                            <td>{fmt(r.ngayKham)}</td>
                            <td className="review-reference-value">
                              {r.referenceCost == null
                                ? "Chưa tính được"
                                : money(r.referenceCost)}
                            </td>
                            <td className="review-actual-value">
                              {r.canCu && r.chiPhi != null
                                ? money(r.chiPhi)
                                : "Chưa xác nhận"}
                            </td>
                            <td>
                              <ReviewBadge status={r.ketQua} />
                              <small className="review-subtext">
                                {r.canCu
                                  ? "Đã ghi nhận chứng từ"
                                  : "Chưa xác nhận chứng từ"}
                              </small>
                              {!!findings.length && (
                                <small className="review-issue-text">
                                  {findings[0]}
                                  {findings.length > 1
                                    ? ` (+${findings.length - 1} mục)`
                                    : ""}
                                </small>
                              )}
                            </td>
                            <td>
                              <button
                                className="manager-button secondary"
                                disabled={action.busy}
                                onClick={() => {
                                  action.reset();
                                  view(r.id);
                                  setStep(3);
                                }}
                              >
                                Mở phiếu
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="review-subtext">
                * Tạm tính từ danh mục hiện tại và dịch vụ có đủ căn cứ; không
                phải số tiền thực tế.
              </p>
            </section>
          </>
        )}
        {step === 3 && batch && (
          <>
            <div className="review-heading-row review-info">
              <span>
                Đợt: {batch.kyGiamDinh} · {label(batch.trangThai)}
              </span>
              <button
                className="manager-button secondary"
                disabled={action.busy}
                onClick={() => goTo(2)}
              >
                Quay lại danh sách
              </button>
            </div>
            <Feedback {...rows} />
            {current ? (
              <Decision
                key={current.id}
                row={current}
                error={action.error}
                busy={action.busy}
                locked={locked}
                close={() => goTo(2)}
                save={(body) =>
                  run(async () => {
                    await managerApi.updateReview(current.id, body);
                    view("");
                    setStep(2);
                  }, "Đã lưu kết quả")
                }
              />
            ) : (
              rows.data && (
                <p>
                  Không tìm thấy phiếu đã chọn. Quay lại danh sách để chọn lại.
                </p>
              )
            )}
          </>
        )}
        {adding && (
          <form
            ref={createRef}
            key={draft ? draft.maTram + draft.ngayKham : "manual"}
            className="manager-card ql-box manager-inline-form review-create"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              run(async () => {
                const b = await managerApi.createBatch({
                  station: String(data.get("station")),
                  name: String(data.get("name")),
                  from: String(data.get("from")),
                  to: String(data.get("to")),
                });
                select(b.maDot);
                open(false);
                setStep(2);
              }, "Đã tạo đợt và nạp phiếu hoàn tất");
            }}
          >
            <h2>Tạo đợt giám định</h2>
            <p>
              Chọn trạm và kỳ có phiếu hoàn tất chưa giám định. Có thể chọn ngày
              từ danh sách bên trên để điền sẵn.
            </p>
            <label className="manager-field">
              Tên đợt
              <input
                name="name"
                required
                maxLength={100}
                defaultValue={draft ? "Giám định " + fmt(draft.ngayKham) : ""}
              />
            </label>
            <label className="manager-field">
              Trạm y tế
              <select
                name="station"
                required
                value={station}
                onChange={(e) => setStation(e.target.value)}
              >
                <option value="">Chọn trạm</option>
                {stations.data?.stations.map((s) => (
                  <option value={s.code} key={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="manager-field">
              Từ ngày
              <input
                name="from"
                type="date"
                required
                value={dates.from}
                onChange={(e) => period({ ...dates, from: e.target.value })}
                max={dates.to || todayInVietnam()}
              />
            </label>
            <label className="manager-field">
              Đến ngày
              <input
                name="to"
                type="date"
                required
                value={dates.to}
                onChange={(e) => period({ ...dates, to: e.target.value })}
                min={dates.from}
                max={todayInVietnam()}
              />
            </label>
            {station && dates.from && dates.to && pending.data != null && (
              <p
                className={
                  pendingCount === 0 ? "review-warning" : "review-info"
                }
              >
                {pendingCount === 0
                  ? "Không có phiếu chưa vào đợt trong khoảng ngày và trạm đã chọn. Hãy chọn lại kỳ khám."
                  : `Có ${pendingCount} phiếu chưa vào đợt trong kỳ đã chọn. Backend sẽ kiểm tra lại khi tạo.`}
              </p>
            )}
            <div className="manager-inline-actions review-actions">
              <button
                type="button"
                className="manager-button secondary"
                disabled={action.busy}
                onClick={() => {
                  open(false);
                  action.reset();
                }}
              >
                Hủy
              </button>
              <button
                className="manager-button primary"
                disabled={
                  action.busy || (pending.data != null && pendingCount === 0)
                }
              >
                Tạo và nạp phiếu
              </button>
            </div>
            <Feedback {...action} />
          </form>
        )}
      </div>
    </section>
  );
}
