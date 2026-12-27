import { useEffect, useRef, useState } from 'react';
import type { DoctorAccount } from '../../../types/doctorAccount';
import ConfirmStatusDialog from '../components/ConfirmStatusDialog';
import CreateDoctorForm from '../components/CreateDoctorForm';
import DoctorTable from '../components/DoctorTable';
import { useDoctorAccounts } from '../hooks/useDoctorAccounts';
import { useHealthStations } from '../hooks/useHealthStations';
import { changeDoctor } from '../services/doctorAccountService';

interface Pending {
  account: DoctorAccount;
  action: 'lock' | 'unlock' | 'station';
}

/** UC17 / UI-48 – Quản lý tài khoản bác sĩ. */
export default function DoctorAccountsPage() {
  const list = useDoctorAccounts();
  const { stations, loaded: stationsLoaded, error: stationError, reload: reloadStations } = useHealthStations();
  const [editing, edit] = useState<DoctorAccount | null | undefined>(undefined);
  const [pending, setPending] = useState<Pending | null>(null);
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function confirmAction(reason: string, station: string) {
    if (!pending) return;
    setActing(true);
    setActionError(null);
    try {
      const { account, action } = pending;
      await changeDoctor(account.id, action, reason, station);
      setNotice(({lock: "Đã khóa ", unlock: "Đã mở khóa ", station: "Đã đổi trạm cho "})[action] + account.fullName);
      setPending(null);
      list.reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Thao tác thất bại');
    } finally {
      setActing(false);
    }
  }

  const rows = list.data?.content ?? [];
  const totalPages = list.data?.totalPages ?? 0;

  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (editing !== undefined) panelRef.current?.scrollIntoView({behavior:"smooth",block:"start"}); }, [editing !== undefined]);
  return (
    <div className="mg-page">
      <header className="manager-page-heading">
        <div>
          <h1>Quản lý tài khoản bác sĩ</h1>
          <p>Tạo, chỉnh sửa và quản lý quyền đăng nhập của bác sĩ.</p>
        </div>
        <button type="button" className="mg-btn mg-btn-dark" disabled={!stationsLoaded} onClick={()=>{setNotice(null);edit(null);}}>Tạo tài khoản bác sĩ</button>
      </header>

      <div className="mg-toolbar mg-filter-row">
      <input
        type="search"
        className="mg-search"
        placeholder="Tìm theo tên, mã, chứng chỉ, SĐT, trạm hoặc tên đăng nhập"
        aria-label="Tìm bác sĩ theo tên, mã, chứng chỉ, SĐT, trạm hoặc tên đăng nhập"
        value={list.keyword}
        onChange={(ev) => list.setKeyword(ev.target.value)}
      />

      <select aria-label="Trạng thái tài khoản" value={list.status}
        onChange={ev=>list.setStatus(ev.target.value as typeof list.status)}>
        <option value="">Tất cả trạng thái</option><option value="HOAT_DONG">Hoạt động</option><option value="KHOA">Đã khóa</option>
      </select>
      </div>
      {notice && (
        <div className="mg-alert mg-alert-ok" role="status">
          {notice}
        </div>
      )}
      {stationError && <div role="alert" className="mg-alert mg-alert-error">{stationError} <button onClick={reloadStations}>Thử lại</button></div>}
      {list.error && (
        <div className="mg-alert mg-alert-error" role="alert">
          {list.error}{' '}
          <button type="button" className="mg-link" onClick={list.reload}>
            Thử lại
          </button>
        </div>
      )}

      <section className="mg-card mg-list">
        {!list.error && <DoctorTable
          rows={rows}
          loading={list.loading}
          onEdit={account=>{setNotice(null);edit(account);}}
          onToggle={(account) => {
            setNotice(null);
            setActionError(null);
            setPending({ account, action: account.status === 'HOAT_DONG' ? 'lock' : 'unlock' });
          }}
        />}
        {totalPages > 1 && (
          <div className="mg-pager">
            <span>
              Trang {list.page + 1}/{totalPages}
            </span>
            <span>
              <button type="button" className="mg-btn mg-btn-sm" disabled={list.page <= 0 || list.loading} onClick={() => list.setPage(list.page - 1)}>
                ‹ Trước
              </button>{' '}
              <button
                type="button"
                className="mg-btn mg-btn-sm"
                disabled={list.page + 1 >= totalPages || list.loading}
                onClick={() => list.setPage(list.page + 1)}
              >
                Sau ›
              </button>
            </span>
          </div>
        )}
      </section>

      <div ref={panelRef} className="manager-inline-panel">{editing !== undefined && <CreateDoctorForm key={editing?.id ?? "new"} doctor={editing} onCancel={()=>edit(undefined)}
        stations={stations}
        stationsLoaded={stationsLoaded}
        onCreated={(account) => {
          if(editing) {
            edit(undefined);
            setNotice("Đã cập nhật hồ sơ " + account.fullName);
            list.reload();
            return;
          }
          edit(undefined);
          list.setKeyword("");
          list.setStatus("");
          setNotice(`Đã tạo tài khoản ${account.maBacSi ?? ''} cho ${account.fullName}. Bác sĩ đăng nhập bằng tên đăng nhập "${account.identifier}" (hoặc số điện thoại) và mật khẩu vừa đặt.`);
          list.reloadFirstPage();
        }}
      />}</div>

      {pending && (
        <ConfirmStatusDialog stations={stations}
          account={pending.account}
          action={pending.action}
          busy={acting}
          error={actionError}
          onConfirm={confirmAction}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}
