import { useEffect, useRef, useState } from "react";
import type { ScreeningPackage } from "../../../types/screeningPackage";
import PackageForm from "../components/PackageForm";
import PackageStatusDialog from "../components/PackageStatusDialog";
import PackageTable from "../components/PackageTable";
import { useScreeningPackages } from "../hooks/useScreeningPackages";
import {
  activateScreeningPackage,
  deactivateScreeningPackage,
} from "../services/screeningPackageService";

/** Panel dưới bảng: pkg = null là tạo mới, có giá trị là sửa gói đó. */
interface Panel {
  pkg: ScreeningPackage | null;
}

/** Quản lý gói khám sàng lọc. */
export default function ScreeningPackagesPage() {
  const list = useScreeningPackages();
  const [status, filter] = useState("");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [pendingToggle, setPendingToggle] = useState<ScreeningPackage | null>(
    null,
  );
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (panel)
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [panel]);

  function openPanel(pkg: ScreeningPackage | null) {
    setNotice(null);
    setPanel({ pkg });
  }

  async function confirmToggle() {
    if (!pendingToggle) return;
    setActing(true);
    setActionError(null);
    try {
      const target = pendingToggle;
      if (target.active) await deactivateScreeningPackage(target.code);
      else await activateScreeningPackage(target.code);
      setNotice(
        target.active
          ? `Đã ngừng áp dụng gói ${target.code}.`
          : `Đã áp dụng lại gói ${target.code}.`,
      );
      setPendingToggle(null);
      setPanel(null);
      list.reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Thao tác thất bại");
    } finally {
      setActing(false);
    }
  }

  return (
    <div className="mg-page">
      <header className="manager-page-heading">
        <div>
          <h1>Quản lý gói khám sàng lọc</h1>
          <p>Thêm, sửa hoặc ngừng áp dụng gói khám.</p>
        </div>
      </header>

      <div className="mg-toolbar mg-filter-row">
        <input
          type="search"
          className="mg-search"
          placeholder="Tìm theo mã hoặc tên gói..."
          aria-label="Tìm theo mã hoặc tên gói"
          value={list.keyword}
          onChange={(ev) => list.setKeyword(ev.target.value)}
        />
        <select
          aria-label="Trạng thái gói"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="true">Đang áp dụng</option>
          <option value="false">Ngừng áp dụng</option>
        </select>
        <button
          type="button"
          className="manager-button primary"
          disabled={list.loading || !!list.error}
          onClick={() => openPanel(null)}
        >
          Tạo gói mới
        </button>
      </div>

      {notice && (
        <div className="mg-alert mg-alert-ok" role="status">
          {notice}
        </div>
      )}
      {list.error && (
        <div className="mg-alert mg-alert-error" role="alert">
          {list.error}{" "}
          <button type="button" className="mg-link" onClick={list.reload}>
            Thử lại
          </button>
        </div>
      )}

      {!list.error && (
        <section className="mg-card mg-list">
          <PackageTable
            rows={list.data.filter(
              (p) => !status || status === String(p.active),
            )}
            loading={list.loading}
            onEdit={(pkg) => openPanel(pkg)}
          />
        </section>
      )}

      <div ref={panelRef} className="ops-panel">
        {panel && (
          <PackageForm
            key={panel.pkg?.code ?? "new"}
            pkg={panel.pkg}
            onCancel={() => setPanel(null)}
            onSaved={(saved, wasEdit) => {
              setNotice(
                wasEdit
                  ? `Đã cập nhật gói ${saved.code}.`
                  : `Đã tạo gói ${saved.code} – ${saved.name}.`,
              );
              setPanel(null);
              list.reload();
            }}
            onToggleActive={
              panel.pkg
                ? () => {
                    setActionError(null);
                    setPendingToggle(panel.pkg);
                  }
                : undefined
            }
          />
        )}
      </div>

      {pendingToggle && (
        <PackageStatusDialog
          pkg={pendingToggle}
          busy={acting}
          error={actionError}
          onConfirm={confirmToggle}
          onCancel={() => setPendingToggle(null)}
        />
      )}
    </div>
  );
}
