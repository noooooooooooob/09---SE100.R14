import { useEffect, useRef, useState } from "react";
import type { DoctorAccount } from "../../../types/doctorAccount";
import ConfirmStatusDialog from "../components/ConfirmStatusDialog";
import CreateDoctorForm from "../components/CreateDoctorForm";
import DoctorTable from "../components/DoctorTable";
import { useDoctorAccounts } from "../hooks/useDoctorAccounts";
import { useHealthStations } from "../hooks/useHealthStations";
import { changeDoctor } from "../services/doctorAccountService";
import "./ManagerAccounts.css";

interface Pending {
  account: DoctorAccount;
  action: "lock" | "unlock" | "station";
}
export default function DoctorAccountsPage() {
  const list = useDoctorAccounts();
  const {
    stations,
    loaded: stationsLoaded,
    error: stationError,
    reload: reloadStations,
  } = useHealthStations();
  const [editing, edit] = useState<DoctorAccount | null | undefined>(undefined);
  const [pending, setPending] = useState<Pending | null>(null);
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (editing !== undefined)
      panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editing]);
  function close() {
    edit(undefined);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function confirmAction(reason: string, station: string) {
    if (!pending || acting) return;
    setActing(true);
    setActionError(null);
    try {
      const { account, action } = pending;
      await changeDoctor(account.id, action, reason, station);
      setNotice(
        {
          lock: "Đã khóa ",
          unlock: "Đã mở khóa ",
          station: "Đã đổi trạm cho ",
        }[action] + account.fullName,
      );
      setPending(null);
      list.reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Thao tác thất bại");
    } finally {
      setActing(false);
    }
  }
  const rows = list.data?.content ?? [];
  const totalPages = list.data?.totalPages ?? 0;
  return (
    <div className="manager-page manager-accounts" ref={top}>
      <header className="manager-page-heading">
        <div>
          <h1>Quản lý tài khoản bác sĩ</h1>
          <p>Tạo, chỉnh sửa và quản lý quyền đăng nhập của bác sĩ.</p>
        </div>
        <button
          type="button"
          className={`manager-button ${editing === undefined ? "primary" : "secondary"}`}
          disabled={!stationsLoaded}
          onClick={() => {
            setNotice(null);
            if (editing !== undefined) close();
            else edit(null);
          }}
        >
          {editing === undefined ? "Thêm bác sĩ" : "Đóng form"}
        </button>
      </header>
      {notice && (
        <div className="manager-alert success" role="status">
          {notice}
        </div>
      )}
      {stationError && (
        <div className="manager-alert error" role="alert">
          {stationError}{" "}
          <button className="manager-button secondary" onClick={reloadStations}>
            Thử lại
          </button>
        </div>
      )}
      <section className="manager-card ma-card">
        <h2>Danh sách bác sĩ</h2>
        <div className="ma-filters">
          <label className="manager-field">
            Tìm kiếm bác sĩ
            <input
              type="search"
              placeholder="Nhập tên, mã hoặc số điện thoại"
              value={list.keyword}
              onChange={(e) => list.setKeyword(e.target.value)}
            />
          </label>
          <label className="manager-field">
            Trạng thái tài khoản
            <select
              value={list.status}
              onChange={(e) =>
                list.setStatus(e.target.value as typeof list.status)
              }
            >
              <option value="">Tất cả trạng thái</option>
              <option value="HOAT_DONG">Hoạt động</option>
              <option value="KHOA">Đã khóa</option>
            </select>
          </label>
          <button
            type="button"
            className="manager-button secondary"
            onClick={() => {
              list.setKeyword("");
              list.setStatus("");
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
        {list.error ? (
          <div className="manager-alert error" role="alert">
            {list.error}{" "}
            <button
              type="button"
              className="manager-button secondary"
              onClick={list.reload}
            >
              Thử lại
            </button>
          </div>
        ) : (
          <div className="ma-table">
            <DoctorTable
              rows={rows}
              loading={list.loading}
              onEdit={(a) => {
                setNotice(null);
                edit(a);
              }}
              onToggle={(account) => {
                setNotice(null);
                setActionError(null);
                setPending({
                  account,
                  action: account.status === "HOAT_DONG" ? "lock" : "unlock",
                });
              }}
            />
          </div>
        )}
        {totalPages > 1 && (
          <div className="ma-heading">
            <span>
              Trang {list.page + 1}/{totalPages}
            </span>
            <div className="ma-actions">
              <button
                type="button"
                className="manager-button secondary"
                disabled={list.page <= 0 || list.loading}
                onClick={() => list.setPage(list.page - 1)}
              >
                ‹ Trước
              </button>
              <button
                type="button"
                className="manager-button secondary"
                disabled={list.page + 1 >= totalPages || list.loading}
                onClick={() => list.setPage(list.page + 1)}
              >
                Sau ›
              </button>
            </div>
          </div>
        )}
      </section>
      {editing !== undefined && (
        <div ref={panel} className="ma-panel">
          <CreateDoctorForm
            key={editing?.id ?? "new"}
            doctor={editing}
            stations={stations}
            stationsLoaded={stationsLoaded}
            onCancel={close}
            onCreated={(account) => {
              close();
              if (editing) {
                setNotice("Đã cập nhật hồ sơ " + account.fullName);
                list.reload();
              } else {
                list.setKeyword("");
                list.setStatus("");
                setNotice(
                  `Đã tạo tài khoản ${account.maBacSi ?? ""} cho ${account.fullName}. Bác sĩ đăng nhập bằng tên đăng nhập "${account.identifier}" (hoặc số điện thoại) và mật khẩu vừa đặt.`,
                );
                list.reloadFirstPage();
              }
            }}
          />
        </div>
      )}
      {pending && (
        <ConfirmStatusDialog
          stations={stations}
          account={pending.account}
          action={pending.action}
          busy={acting}
          error={actionError}
          onConfirm={confirmAction}
          onCancel={() => {
            if (!acting) setPending(null);
          }}
        />
      )}
    </div>
  );
}
