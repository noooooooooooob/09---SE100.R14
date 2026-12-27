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
      <p>Định mức hiện tại · {money(r.cap)}</p>
      {r.canDoiChieu && (
        <p className="manager-callout warning">
          Tên xét nghiệm chưa khớp danh mục hiện tại · {r.canDoiChieu}. Kiểm tra
          chứng từ và gói tại ngày khám.
        </p>
      )}
      <p>
        {r.chanDoan || "Chưa ghi chẩn đoán"} · {r.ketLuan || "Chưa có kết luận"}
      </p>
      {(r.lyDoGanCo || r.thieuDuLieu) && (
        <p className={r.canCu ? "" : "manager-callout warning"}>
          {r.canCu ? "Lý do đã đối chiếu · " : ""}
          {r.lyDoGanCo || r.thieuDuLieu}
        </p>
      )}
      <details>
        <summary>Xem căn cứ từ phiếu nguồn</summary>
        <p>Danh mục hiện tại · {r.danhMuc || "Chưa có chỉ định"}</p>
        <p className="ql-evidence">{r.bangChung}</p>
      </details>
      <section>
        <h3>Đối chiếu chi phí chỉ định</h3>
        <p>
          Đơn giá theo gói hiện tại, không phải hóa đơn hoặc giá tại ngày khám.
          Chỉ cộng mỗi dịch vụ khớp kết quả xét nghiệm một lần; các dịch vụ
          thiếu căn cứ không được tính tự động.
        </p>
        <div className="ql-table">
          <table className="mg-table">
            <thead>
              <tr>
                <th>Chỉ định</th>
                <th>Đơn giá tham chiếu</th>
                <th>Kết quả xét nghiệm</th>
              </tr>
            </thead>
            <tbody>
              {r.costItems?.map((item, i) => (
                <tr key={i}>
                  <td>
                    {item.name} {item.mandatory && "(bắt buộc)"}
                  </td>
                  <td>{money(item.price)}</td>
                  <td>
                    {!item.inPackage
                      ? "Ngoài danh mục hiện tại"
                      : item.resultCount > 0
                        ? "Có " + item.resultCount + " kết quả"
                        : "Chưa có kết quả khớp"}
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
        <p>
          <strong>
            Tạm tính phần xét nghiệm khớp: {money(r.referenceCost)}
          </strong>{" "}
          · Chi phí thực tế vẫn cần xác nhận theo chứng từ.
        </p>
      </section>
      <fieldset disabled={busy || locked} className="ql-controls">
        <label className="manager-field">
          Chi phí thực tế (đ)
          <input
            name="cost"
            required
            type="number"
            min="0"
            step="0.01"
            defaultValue={r.chiPhi ?? ""}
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
            defaultValue={r.tyLeBHYT ?? ""}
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
      <div className="manager-inline-actions">
        <button
          type="button"
          className="manager-button secondary"
          onClick={close}
          disabled={busy}
        >
          Đóng phiếu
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
  const [draft, prefill] = useState<PendingReview>();
  const [onlyWaiting, filter] = useState(false);
  const [dates, period] = useState({ from: "", to: "" });
  const [adding, open] = useState(false);
  const createRef = useRef<HTMLFormElement>(null);
  const [active, view] = useState("");
  const batch = batches.data?.find((b) => b.maDot === id) ?? batches.data?.[0];
  const key = batch?.maDot || "";
  const rows = useManagerQuery(
    useCallback(() => managerApi.reviewRecords(key), [key]),
    !!key,
  );
  const action = useAction();
  const locked = batch?.trangThai !== "DANG_GIAM_DINH";
  function reset() {
    view("");
    action.reset();
    filter(false);
  }
  function start(item?: PendingReview) {
    reset();
    prefill(item);
    open(true);
    period({ from: item?.ngayKham || "", to: item?.ngayKham || "" });
  }
  const waitingOnly = onlyWaiting && !locked;
  const visible =
    rows.data?.filter((r) => !waitingOnly || r.ketQua === "CHO_XU_LY") ?? [];
  function run(task: () => Promise<unknown>, message: string) {
    void action.run(async () => {
      await task();
      view("");
      batches.refresh();
      rows.refresh();
      pending.refresh();
    }, message);
  }
  const current = rows.data?.find((r) => r.id === active);
  useEffect(() => {
    if (adding)
      createRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [adding, draft]);
  return (
    <section className="manager-page ql-work">
      <header className="manager-page-heading">
        <div>
          <h1>Giám định hồ sơ</h1>
          <p>
            Đối chiếu chi phí và tỷ lệ BHYT từng phiếu theo chứng từ trước khi
            lập dự thảo quyết toán.
          </p>
        </div>
        <button
          className="manager-button primary"
          disabled={action.busy || !stations.data || !batches.data}
          onClick={() => (adding ? open(false) : start())}
        >
          {adding ? "Hủy tạo đợt" : "Tạo đợt giám định"}
        </button>
      </header>
      {stations.error && <Feedback {...stations} />}
      <Feedback {...pending} />
      {!!pending.data?.length && (
        <section className="manager-card ql-box">
          <h2>Phiếu hoàn tất chưa vào đợt</h2>
          <p>
            Chọn một ngày để điền sẵn thông tin. Bạn có thể đổi khoảng ngày
            trước khi tạo đợt.
          </p>
          <div className="ql-table ql-pending">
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
                        <>
                          {item.kyGiamDinh} ·{" "}
                          {item.trangThai === "DANG_GIAM_DINH" ? (
                            <button
                              className="mg-link"
                              disabled={action.busy}
                              onClick={() => {
                                reset();
                                open(false);
                                select(item.maDot!);
                                run(
                                  () =>
                                    managerApi.loadCompletedRecords(
                                      item.maDot!,
                                    ),
                                  "Đã nạp phiếu vào đợt đang giám định",
                                );
                              }}
                            >
                              Nạp vào đợt
                            </button>
                          ) : (
                            "Đợt đã khóa, cần rà soát phiếu bổ sung"
                          )}
                        </>
                      ) : (
                        <button
                          className="mg-btn"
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
        </section>
      )}
      <Feedback {...batches} />
      <Feedback {...rows} />
      {!current && <Feedback {...action} />}
      {batches.data?.length === 0 && (
        <p>
          Chưa có đợt giám định.
          {stations.data && " Chọn trạm và kỳ khám để bắt đầu."}
        </p>
      )}
      {batch && (
        <>
          <div className="manager-card ql-box">
            <div className="ql-controls">
              <label className="manager-field">
                Đợt giám định
                <select
                  value={key}
                  disabled={action.busy}
                  onChange={(e) => {
                    select(e.target.value);
                    reset();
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
              {!locked && (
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
                      action.busy || !batch.tongHoSo || !!batch.choGiamDinh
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
            <p>{label(batch.trangThai)}</p>
            <div className="manager-stat-grid">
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
            {locked && (
              <Link to={"/manager/billing?batch=" + encodeURIComponent(key)}>
                Xem quyết toán của đợt
              </Link>
            )}
            {!locked && (
              <label className="ql-check">
                <input
                  type="checkbox"
                  checked={onlyWaiting}
                  onChange={(e) => filter(e.target.checked)}
                />{" "}
                Chỉ hiện phiếu chờ xử lý ({batch.choGiamDinh})
              </label>
            )}
            {!locked && batch.lyDoTuChoi && (
              <p className="manager-callout warning">
                Lý do trả lại · {batch.lyDoTuChoi}
              </p>
            )}
          </div>
          {current && waitingOnly && current.ketQua !== "CHO_XU_LY" && (
            <p>
              Phiếu đang mở đã xử lý và được giữ lại khi lọc.{" "}
              <button
                className="mg-btn"
                disabled={action.busy}
                onClick={() => {
                  view("");
                  action.reset();
                }}
              >
                Đóng phiếu
              </button>
            </p>
          )}

          {rows.data?.length === 0 && (
            <p>Chưa có phiếu hoàn tất trong đợt này.</p>
          )}
          {waitingOnly && !!rows.data?.length && !visible.length && (
            <p>Đã xử lý hết phiếu trong đợt.</p>
          )}
          {!!visible.length && (
            <div className="manager-card ql-table ql-review-table">
              <table className="mg-table">
                <thead>
                  <tr>
                    <th>Hồ sơ</th>
                    <th>Ngày khám</th>
                    <th>Chi phí tham khảo</th>
                    <th>Chi phí thực tế</th>
                    <th>Đối chiếu chứng từ</th>
                    <th>Kết quả</th>
                    <th>Đối chiếu</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => (
                    <tr
                      key={r.id}
                      className={r.id === active ? "mg-row-selected" : ""}
                    >
                      <td>
                        {r.hoTen || "Chưa ghi họ tên"}
                        <br />
                        <small>{r.maPhieuKham}</small>
                      </td>
                      <td>{fmt(r.ngayKham)}</td>
                      <td>{money(r.referenceCost)}</td>
                      <td>
                        {r.chiPhi != null ? money(r.chiPhi) : "Chưa xác nhận"}
                      </td>
                      <td>
                        {r.canCu
                          ? "Đã đối chiếu"
                          : r.canhBao || "Chờ đối chiếu chứng từ"}
                        {r.canDoiChieu && (
                          <small className="ql-mismatch">
                            Tên xét nghiệm chưa khớp
                          </small>
                        )}
                      </td>
                      <td>{label(r.ketQua)}</td>
                      <td>
                        <button
                          className="mg-btn"
                          disabled={action.busy}
                          onClick={() => {
                            open(false);
                            view(active === r.id ? "" : r.id);
                            action.reset();
                          }}
                        >
                          {active === r.id ? "Đóng" : "Mở phiếu"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {current && (
            <Decision
              key={current.id}
              row={current}
              error={action.error}
              busy={action.busy}
              locked={locked}
              close={() => {
                view("");
                action.reset();
              }}
              save={(body) =>
                run(
                  () => managerApi.updateReview(current.id, body),
                  "Đã lưu kết quả",
                )
              }
            />
          )}
        </>
      )}
      {adding && (
        <form
          ref={createRef}
          key={draft ? draft.maTram + draft.ngayKham : "manual"}
          className="mg-card manager-inline-form"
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
            }, "Đã tạo đợt và nạp phiếu hoàn tất");
          }}
        >
          <h2>Tạo đợt giám định</h2>
          <p>Chọn trạm và kỳ có phiếu hoàn tất chưa giám định.</p>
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
            <select name="station" required defaultValue={draft?.maTram || ""}>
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
          <div className="manager-inline-actions">
            <button
              type="button"
              className="manager-button secondary"
              disabled={action.busy}
              onClick={() => open(false)}
            >
              Hủy
            </button>
            <button className="manager-button primary" disabled={action.busy}>
              Tạo và nạp phiếu
            </button>
          </div>
          <Feedback {...action} />
        </form>
      )}
    </section>
  );
}
