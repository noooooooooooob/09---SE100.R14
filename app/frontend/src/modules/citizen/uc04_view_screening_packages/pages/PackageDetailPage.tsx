import { useState } from "react";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import type { PackageDetail } from "../catalog/catalog";
import { ageLabel, cycleLabel, cycleWaitLabel, genderLabel, money, profileLabel } from "../catalog/catalog";
import { CatalogFeedback } from "../catalog/CatalogFeedback";
import { useCatalogRequest } from "../catalog/useCatalogRequest";
import "../catalog/Catalog.css";

export default function PackageDetailPage() {
  const { code = "" } = useParams();
  const { search } = useLocation();
  const { data, loading, error, retry } = useCatalogRequest<PackageDetail>(`/api/v1/citizen/packages/${encodeURIComponent(code)}`);
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const back = `/citizen/packages${search}`;
  if (loading) return <CatalogFeedback title="Đang tải chi tiết gói khám…" />;
  if (error || !data) return <section className="catalog-page"><Link className="catalog-back" to={back}><ArrowLeft size={16} />Quay lại danh mục</Link>
    <CatalogFeedback title="Không thể hiển thị gói khám" error><p>{error}</p><button className="catalog-button" onClick={retry}>Thử lại</button></CatalogFeedback></section>;
  const item = data.packageInfo;
  const expanded = expandedCode === code;
  const visibleServices = expanded ? data.services : data.services.slice(0, 4);

  return <section className="catalog-page" aria-labelledby="package-title">
    <nav className="catalog-breadcrumb" aria-label="Đường dẫn"><Link to={back}>Gói khám</Link><span aria-hidden="true">/</span><span>{item.name || item.code}</span></nav>
    <div className="catalog-detail-heading"><div className="catalog-heading"><h1 id="package-title">{item.name || item.code}</h1>
      <p>Khám sức khỏe định kỳ với {item.serviceCount} dịch vụ dành cho đối tượng phù hợp.</p></div><span className={`catalog-status${item.cycleAvailable && !item.bookingPending ? "" : " is-cycle-wait"}`}>{item.bookingPending ? "ĐANG CÓ LỊCH" : item.cycleAvailable ? "ĐƯỢC ĐĂNG KÝ" : "CHƯA ĐẾN CHU KỲ"}</span></div>
    <div className="catalog-summary">
      <div><span className="catalog-summary-label catalog-match"><ShieldCheck size={15} aria-hidden="true" />PHÙ HỢP VỚI HỒ SƠ CỦA BẠN</span><strong>{profileLabel(data.profile)}</strong></div>
      <div><span className="catalog-summary-label">CHU KỲ</span><strong>{cycleLabel(item.cycleMonths)}</strong></div>
      <div><span className="catalog-summary-label">MỨC CHI TRẢ THAM KHẢO</span><strong className="catalog-summary-price">{money(item.coverageLimit)}</strong></div>
    </div>
    {item.bookingPending ? <p className="catalog-notice" role="status">Bạn đã có phiếu đặt gói này đang chờ khám. Hãy hoàn tất hoặc hủy lịch trước khi đặt lại.</p> : !item.cycleAvailable && <p className="catalog-notice" role="status">{cycleWaitLabel(item)}. Bạn vẫn có thể xem thông tin gói; nút đăng ký sẽ mở lại khi hết chu kỳ.</p>}
    <div className="catalog-detail-grid">
      <section className="catalog-services"><h2>Dịch vụ trong gói</h2><p className="catalog-subtitle">Danh sách chỉ định khám và chi phí theo gói.</p>
        {data.services.length === 0 ? <p className="catalog-notice">Danh mục chỉ định chưa được công bố. Vui lòng liên hệ trạm y tế để biết thêm chi tiết.</p> : <ol className="catalog-service-list">
          {visibleServices.map((service, index) => <li key={service.code}><span className="catalog-service-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <div className="catalog-service-name"><h3>{service.name || service.code}</h3><small>Mã chỉ định: {service.code}</small></div>
            <span className={`catalog-service-badge${service.mandatory ? " is-required" : ""}`}>{service.mandatory === null ? "Chưa công bố" : service.mandatory ? "Bắt buộc" : "Theo chỉ định"}</span><strong className="catalog-service-price">{money(service.price)}</strong>
          </li>)}
        </ol>}
        {data.services.length > 4 && <button className="catalog-expand" aria-expanded={expanded} onClick={() => setExpandedCode(expanded ? null : code)}>
          {expanded ? "Thu gọn danh sách" : `Xem thêm ${data.services.length - 4} dịch vụ trong gói`}
        </button>}
      </section>
      <aside className="catalog-benefits" aria-labelledby="benefits-title"><h2 id="benefits-title">Thông tin &amp; quyền lợi</h2>
        <dl><div><dt>Đối tượng áp dụng</dt><dd>{genderLabel(item.gender)} · {ageLabel(item.ageRange)}</dd></div>
          <div><dt>Nhóm đối tượng</dt><dd>{item.targetGroups.length ? item.targetGroups.join(" · ") : "Tất cả nhóm đối tượng"}</dd></div>
          <div><dt>Chu kỳ khám</dt><dd>{cycleLabel(item.cycleMonths)}</dd></div></dl>
      </aside>
    </div>
    <div className="catalog-detail-actions"><Link className="catalog-button" to={back}><ArrowLeft size={15} />Quay lại danh mục</Link>
      <div className="catalog-booking"><span id="booking-availability">{item.bookingPending ? "Bạn đã có lịch gói này đang chờ khám." : item.cycleAvailable ? "Chọn trạm y tế và ca khám còn chỉ tiêu." : cycleWaitLabel(item)}</span>{item.cycleAvailable && !item.bookingPending
        ? <Link className="catalog-button catalog-button-primary" to={`/citizen/book-appointment?packageCode=${encodeURIComponent(item.code)}`}>Đăng ký gói này<ArrowRight size={16} /></Link>
        : <button className="catalog-button catalog-button-primary" type="button" disabled>Chưa đến chu kỳ</button>}</div>
    </div>
  </section>;
}
