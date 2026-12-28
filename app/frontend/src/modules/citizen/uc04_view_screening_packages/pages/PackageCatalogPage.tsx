import { useEffect, useRef, useState } from "react";
import { ClipboardList, Search, SlidersHorizontal } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import type { Catalog } from "../catalog/catalog";
import { ageLabel, cycleWaitLabel, filterPackages, genderLabel, money, profileLabel, TARGET_GROUPS } from "../catalog/catalog";
import { CatalogFeedback } from "../catalog/CatalogFeedback";
import { useCatalogRequest } from "../catalog/useCatalogRequest";
import "../catalog/Catalog.css";

export default function PackageCatalogPage() {
  const { data, loading, error, retry } = useCatalogRequest<Catalog>("/api/v1/citizen/packages");
  const [filters, setFilters] = useSearchParams();
  const [searchValue, setSearchValue] = useState(filters.get("q") ?? "");
  const isComposing = useRef(false);
  useEffect(() => setSearchValue(filters.get("q") ?? ""), [filters]);
  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(filters);
    if (value) next.set(key, value); else next.delete(key);
    setFilters(next, { replace: true });
  };
  const items = data ? filterPackages(data.packages, filters) : [];
  const ages = [...new Set(data?.packages.map(item => ageLabel(item.ageRange)))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const detailSearch = filters.size ? `?${filters}` : "";

  return <section className="catalog-page" aria-labelledby="catalog-title">
    <div className="catalog-heading"><h1 id="catalog-title">Gói khám sàng lọc</h1>
      <p>Các gói phù hợp với độ tuổi, giới tính và nhóm đối tượng của bạn.</p></div>
    {loading ? <CatalogFeedback title="Đang tải gói khám…" /> : error ?
      <CatalogFeedback title="Chưa tải được danh mục" error><p>{error}</p><button className="catalog-button" onClick={retry}>Thử lại</button></CatalogFeedback> : data && <>
      <p className="catalog-profile"><ClipboardList size={16} aria-hidden="true" />Hồ sơ của bạn: <strong>{profileLabel(data.profile)}</strong></p>
      <div className="catalog-filters" role="search" aria-label="Lọc gói khám">
        <div className="catalog-filter-heading"><span><SlidersHorizontal size={15} aria-hidden="true" />Lọc gói khám</span>
          <button className="catalog-text-button" onClick={() => setFilters({}, { replace: true })}>Xóa bộ lọc</button></div>
        <div className="catalog-filter-controls">
          <label className="catalog-select"><span>Độ tuổi</span><select value={filters.get("age") ?? ""} onChange={event => updateFilter("age", event.target.value)}>
            <option value="">Tất cả độ tuổi</option>{ages.map(age => <option key={age}>{age}</option>)}
          </select></label>
          <label className="catalog-select"><span>Giới tính</span><select value={filters.get("gender") ?? ""} onChange={event => updateFilter("gender", event.target.value)}>
            <option value="">Tất cả giới tính</option>
            <option value="NAM">Nam</option>
            <option value="NU">Nữ</option>
          </select></label>
          <label className="catalog-select"><span>Nhóm đối tượng</span><select value={filters.get("group") ?? ""} onChange={event => updateFilter("group", event.target.value)}>
            <option value="">Tất cả nhóm</option>{TARGET_GROUPS.map(group => <option key={group}>{group}</option>)}
          </select></label>
          <label className="catalog-search"><Search size={17} aria-hidden="true" /><span className="catalog-sr-only">Tìm gói khám</span>
            <input type="search" value={searchValue} onCompositionStart={() => { isComposing.current = true; }}
              onCompositionEnd={event => { isComposing.current = false; setSearchValue(event.currentTarget.value); updateFilter("q", event.currentTarget.value); }}
              onChange={event => { setSearchValue(event.target.value); if (!isComposing.current) updateFilter("q", event.target.value); }}
              placeholder="Tìm tên gói, dịch vụ…" maxLength={150} />
          </label>
        </div>
      </div>
      <p className="catalog-result-count" role="status">{items.length} gói khám phù hợp{filters.size > 0 ? " với bộ lọc" : " với hồ sơ của bạn"}</p>
      {items.length === 0 ? <CatalogFeedback title={data.packages.length === 0 ? "Chưa có gói khám phù hợp" : "Không tìm thấy gói khám"}>
        <p>{data.packages.length === 0 ? "Danh mục hiện chưa có gói đang áp dụng phù hợp với hồ sơ của bạn. Vui lòng xem lại sau hoặc liên hệ trạm y tế." : "Thử thay đổi từ khóa hoặc xóa bộ lọc để xem lại các gói phù hợp."}</p>
        {filters.size > 0 && <button className="catalog-button" onClick={() => setFilters({})}>Xóa bộ lọc</button>}
      </CatalogFeedback> : <div className="catalog-list">{items.map(item => <article key={item.code} className="catalog-card">
        <div className="catalog-card-heading"><div><h2>{item.name || item.code}</h2><p>{item.serviceCount} dịch vụ</p></div><span className={`catalog-status${item.cycleAvailable && !item.bookingPending ? "" : " is-cycle-wait"}`}>{item.bookingPending ? "ĐANG CÓ LỊCH" : item.cycleAvailable ? "ĐỦ ĐIỀU KIỆN" : "CHƯA ĐẾN CHU KỲ"}</span></div>
        {item.bookingPending ? <p className="catalog-notice">Bạn đã có phiếu đặt gói này đang chờ khám. Hãy hoàn tất hoặc hủy lịch trước khi đặt lại.</p> : !item.cycleAvailable && <p className="catalog-notice">{cycleWaitLabel(item)}</p>}
        <p className="catalog-service-preview">{item.servicePreview.length ? item.servicePreview.join(" · ") : "Danh mục dịch vụ đang được cập nhật"}</p>
        <dl className="catalog-eligibility">
          <div><dt>Độ tuổi</dt><dd>{ageLabel(item.ageRange)}</dd></div>
          <div><dt>Giới tính</dt><dd>{genderLabel(item.gender)}</dd></div>
          <div><dt>Nhóm đối tượng</dt><dd>{item.targetGroups.length ? item.targetGroups.join(" · ") : "Tất cả nhóm đối tượng"}</dd></div>
        </dl>
        <div className="catalog-card-footer">
          <div className="catalog-price"><small>Mức chi trả tham khảo</small><strong>{money(item.coverageLimit)}</strong></div>
          <Link className="catalog-button" to={`/citizen/packages/${encodeURIComponent(item.code)}${detailSearch}`} aria-label={`Xem chi tiết ${item.name || item.code}`}>Xem chi tiết</Link>
        </div>
      </article>)}</div>}
    </>}
  </section>;
}
