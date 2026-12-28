import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { managerApi } from "../services/managerApi";
import { useAction, useManagerQuery } from "../hooks/useManagerQuery";
import { Feedback } from "../components/ManagerTools";
import { download, fmt, label, money } from "../managerFormat";
import "./SettlementApprovalPage.css";

export default function SettlementApprovalPage() {
  const list = useManagerQuery(managerApi.settlements);
  const [params] = useSearchParams();
  const [id, select] = useState(params.get("batch") || "");
  const [reason, setReason] = useState("");
  const [active, setActive] = useState("");
  const [mode, setMode] = useState<"approve" | "return" | "send" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const bill = list.data?.find((s) => s.maDot === id) ?? list.data?.[0];
  const key = bill?.maDot || "";
  const detail = useManagerQuery(
    useCallback(() => managerApi.settlement(key), [key]),
    !!key,
  );
  const action = useAction();
  const selected = detail.data?.records.find((r) => r.id === active);
  const opened = !!selected || !!mode;
  useEffect(() => {
    const el = dialog.current;
    if (opened && !el?.open) el?.showModal();
    else if (!opened && el?.open) el.close();
  }, [opened]);
  function close() {
    setActive("");
    setMode(null);
    setReason("");
    action.reset();
  }
  function run(fn: () => Promise<unknown>, msg: string) {
    void action.run(async () => {
      try {
        await fn();
        setReason("");
        setMode(null);
        setActive("");
      } finally {
        list.refresh();
        detail.refresh();
      }
    }, msg);
  }
  const disabled =
    action.busy ||
    list.loading ||
    detail.loading ||
    !!list.error ||
    !!detail.error ||
    !detail.data?.records.length;
  const lockReason = action.busy
    ? "Đang xử lý yêu cầu."
    : list.loading || detail.loading
      ? "Đang tải dữ liệu."
      : list.error || detail.error
        ? "Không tải được dữ liệu. Hãy tải lại."
        : !detail.data?.records.length
          ? "Chưa có dữ liệu phiếu để phê duyệt."
          : bill?.trangThai !== "CHO_DUYET"
            ? "Đợt không ở trạng thái chờ duyệt."
            : mode === "return"
              ? "Đóng hộp trả lại trước khi phê duyệt."
              : "";
  return (
    <section className="manager-page ql-work settlement-ui">
      <header className="manager-page-heading">
        <div>
          <h1>Phê duyệt quyết toán</h1>
          <p>Kiểm tra kinh phí được chấp nhận và phản hồi BHYT.</p>
        </div>
        <button
          className="manager-button secondary"
          disabled={action.busy}
          onClick={() => {
            list.refresh();
            detail.refresh();
          }}
        >
          Tải lại
        </button>
      </header>
      <Feedback {...list} />
      <Feedback {...detail} />
      {!mode && <Feedback {...action} />}
      {list.data?.length === 0 && (
        <p>
          Chưa có dự thảo.{" "}
          <Link to="/manager/medical-records">Mở Giám định hồ sơ</Link> để hoàn
          tất một đợt.
        </p>
      )}
      {bill && (
        <>
          <div className="manager-card ql-box">
            <label className="manager-field">
              Đợt quyết toán
              <select
                value={key}
                disabled={action.busy}
                onChange={(e) => {
                  select(e.target.value);
                  close();
                }}
              >
                {list.data?.map((s) => (
                  <option value={s.maDot} key={s.maDot}>
                    {s.kyGiamDinh} · {s.maTram} · {label(s.trangThai)}
                  </option>
                ))}
              </select>
            </label>
            <p>
              {fmt(bill.ngayBatDau)} – {fmt(bill.ngayKetThuc)} ·{" "}
              {bill.maQuyetToan}
            </p>
            <p>
              {bill.tongHoSo} hồ sơ · {bill.xuatToan} xuất toán ·{" "}
              <strong>{label(bill.trangThai)}</strong>
            </p>
            {bill.trangThai === "TU_CHOI" && (
              <p className="manager-callout warning">
                Đang giám định lại. Tổng tiền là của dự thảo đã trả lại, sẽ được
                tính lại khi hoàn tất đợt.{" "}
                <Link
                  to={
                    "/manager/medical-records?batch=" + encodeURIComponent(key)
                  }
                >
                  Mở lại đợt giám định
                </Link>
              </p>
            )}
            {bill.lyDoTuChoi && (
              <p>Lý do trả lại lần trước: {bill.lyDoTuChoi}</p>
            )}
          </div>
          <div className="settlement-kpis">
            {[
              ["Tổng được chấp nhận", bill.tongKinhPhi],
              ["BHYT", bill.phanBHYT],
              ["Ngân sách", bill.phanNganSach],
            ].map(([title, n]) => (
              <div className="manager-stat-card" key={title}>
                <span>{title}</span>
                <strong>{money(Number(n))}</strong>
              </div>
            ))}
          </div>
          {detail.data && (
            <div className="manager-card ql-table">
              <h2>Danh sách phiếu quyết toán</h2>
              <div className="manager-table-wrap">
                <table className="mg-table">
                  <thead>
                    <tr>
                      <th>Phiếu</th>
                      <th>Kết quả</th>
                      <th>Tiền bị loại</th>
                      <th>Chấp nhận</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.data.records.map((r) => (
                      <tr key={r.id}>
                        <td>
                          {r.hoTen || "Chưa ghi họ tên"}
                          <br />
                          <small>{r.maPhieuKham}</small>
                        </td>
                        <td>{label(r.ketQua)}</td>
                        <td>{money(r.tienLoai)}</td>
                        <td>{money(r.chapNhan)}</td>
                        <td>
                          <button
                            className="manager-button secondary"
                            disabled={action.busy}
                            onClick={() => {
                              setMode(null);
                              setActive(r.id);
                            }}
                          >
                            Xem chi tiết
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <div className="manager-card ql-box">
            <h2>Quyết định quyết toán</h2>
            {lockReason && (
              <p className="manager-callout warning" role="status">
                {lockReason}
              </p>
            )}
            <div className="settlement-actions">
              <button
                className="manager-button secondary"
                disabled={disabled || bill.trangThai !== "CHO_DUYET"}
                onClick={() => {
                  setReason("");
                  action.reset();
                  setMode("return");
                }}
              >
                Trả lại đợt
              </button>
              <button
                className="manager-button primary"
                disabled={!!lockReason}
                onClick={() => {
                  action.reset();
                  setMode("approve");
                }}
              >
                Phê duyệt
              </button>
            </div>
          </div>
          {bill.trangThaiGui && (
            <div className="manager-card ql-box">
              <h2>BHYT · {label(bill.trangThaiGui)}</h2>
              <p>
                {bill.ngayDuyet && <>Duyệt lúc {fmt(bill.ngayDuyet)}</>}{" "}
                {bill.maThamChieu && " · Mã tiếp nhận " + bill.maThamChieu}
              </p>
              {bill.lyDoS1 && <p role="alert">{bill.lyDoS1}</p>}
              <div className="settlement-actions">
                {detail.data?.bienBan && (
                  <button
                    className="manager-button secondary"
                    onClick={() =>
                      download(
                        bill.maQuyetToan + ".json",
                        JSON.stringify(
                          JSON.parse(detail.data!.bienBan!),
                          null,
                          2,
                        ),
                      )
                    }
                  >
                    Xuất chi tiết quyết toán
                  </button>
                )}
                {bill.trangThaiGui !== "TIEP_NHAN" &&
                  (detail.data?.configured ? (
                    <button
                      className="manager-button primary"
                      disabled={disabled}
                      onClick={() => {
                        action.reset();
                        setMode("send");
                      }}
                    >
                      {bill.trangThaiGui === "CHO_GUI"
                        ? "Gửi BHYT"
                        : "Gửi lại cùng mã"}
                    </button>
                  ) : (
                    <p>Chưa cấu hình kết nối S1.</p>
                  ))}
              </div>
            </div>
          )}
          <dialog
            ref={dialog}
            className={
              "settlement-dialog" + (selected ? " settlement-drawer" : "")
            }
            aria-labelledby="settlement-title"
            onCancel={(e) => {
              e.preventDefault();
              if (!action.busy) close();
            }}
          >
            {selected ? (
              <>
                <h2 id="settlement-title">
                  Chi tiết phiếu {selected.maPhieuKham}
                </h2>
                <p>
                  {selected.hoTen} · {selected.tenGoi || selected.maGoi} ·{" "}
                  {fmt(selected.ngayKham)} · {selected.tram}
                </p>
                <dl className="settlement-detail">
                  {[
                    ["Chi phí", money(selected.chiPhi)],
                    ["Tiền bị loại", money(selected.tienLoai)],
                    ["Chấp nhận", money(selected.chapNhan)],
                    [
                      "BHYT",
                      money(selected.phanBHYT) +
                        (selected.tyLeBHYT != null
                          ? ` (${selected.tyLeBHYT}%)`
                          : ""),
                    ],
                    ["Ngân sách", money(selected.phanNganSach)],
                    ["Căn cứ", selected.canCu || "—"],
                    ["Lý do", selected.giaiTrinh || "—"],
                  ].map(([name, value]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                {selected.canDoiChieu && (
                  <p className="manager-callout warning">
                    {selected.canDoiChieu}
                  </p>
                )}
                {selected.lyDoGanCo && <p>{selected.lyDoGanCo}</p>}
                <h3>Phiếu nguồn và bằng chứng</h3>
                <p className="ql-evidence">{selected.bangChung}</p>
                <div className="settlement-actions">
                  <button className="manager-button secondary" onClick={close}>
                    Đóng
                  </button>
                </div>
              </>
            ) : (
              mode && (
                <>
                  <h2 id="settlement-title">
                    {mode === "return"
                      ? "Trả lại đợt quyết toán"
                      : mode === "approve"
                        ? "Xác nhận phê duyệt"
                        : "Xác nhận gửi BHYT"}
                  </h2>
                  {mode === "return" ? (
                    <>
                      <p>
                        Đợt sẽ được mở lại để giám định. Vui lòng nêu lý do.
                      </p>
                      <label className="manager-field">
                        Lý do trả lại *
                        <textarea
                          required
                          disabled={action.busy}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                        />
                      </label>
                    </>
                  ) : (
                    <p>
                      {mode === "approve"
                        ? "Phê duyệt tổng kinh phí " +
                          money(bill.tongKinhPhi) +
                          "?"
                        : "Gửi quyết toán tới S1?"}
                    </p>
                  )}
                  <Feedback {...action} />
                  <div className="settlement-actions">
                    <button
                      className="manager-button secondary"
                      disabled={action.busy}
                      onClick={close}
                    >
                      Hủy bỏ
                    </button>
                    <button
                      className={
                        "manager-button " +
                        (mode === "return" ? "settlement-danger" : "primary")
                      }
                      disabled={
                        disabled ||
                        (mode !== "send" && bill.trangThai !== "CHO_DUYET") ||
                        (mode === "return" && !reason.trim())
                      }
                      onClick={() => {
                        if (mode === "return")
                          run(
                            () =>
                              managerApi.rejectSettlement(key, reason.trim()),
                            "Đã mở lại đợt giám định",
                          );
                        else if (mode === "approve")
                          run(
                            () => managerApi.approveSettlement(key),
                            "Đã phê duyệt quyết toán",
                          );
                        else
                          run(
                            () => managerApi.send(key),
                            "Đã cập nhật trạng thái gửi",
                          );
                      }}
                    >
                      {action.busy
                        ? "Đang xử lý…"
                        : mode === "return"
                          ? "Xác nhận trả lại"
                          : mode === "approve"
                            ? "Phê duyệt"
                            : "Gửi BHYT"}
                    </button>
                  </div>
                </>
              )
            )}
          </dialog>
        </>
      )}
    </section>
  );
}
