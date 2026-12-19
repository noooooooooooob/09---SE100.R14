import {useCallback,useState} from "react";
import {managerApi,type Filters} from "../services/managerApi";
import {useManagerQuery} from "../hooks/useManagerQuery";
import {AreaDates,Feedback} from "../components/ManagerTools";
import {fmt,label} from "../managerFormat";

export default function RiskListPage() {
  const [filters,set]=useState<Filters>({});
  const [query,apply]=useState<Filters>({});
  const [id,view]=useState("");
  const change=(f:Filters)=>{set({...filters,...f});view("");};
  const list=useManagerQuery(useCallback(()=>managerApi.risks(query),[query]));
  const dirty=JSON.stringify(filters)!==JSON.stringify(query);
  const detail=list.data?.find(r=>r.maPhieuKham===id);
  return <section className="manager-page ql-work">
    <header className="manager-page-heading"><div><h1>Danh sách nguy cơ</h1>
      <p>Chỉ tính lần khám gần nhất có mức nguy cơ được xác nhận. Kỳ lọc tính theo ngày khám.</p></div></header>
    <form className="manager-card ql-box ql-controls" onSubmit={e=>{e.preventDefault();view("");apply({...filters});}}>
      <AreaDates optional value={filters} change={change}/>
      <label className="manager-field">Mức nguy cơ<select value={filters.level??""} onChange={e=>change({level:Number(e.target.value)||undefined})}>
        <option value="">Mức 3 và 4</option><option value="3">3 · Cao</option><option value="4">4 · Rất cao</option></select></label>
      <label className="manager-field">Từ tuổi<input type="number" min={0} max={filters.ageTo??130} value={filters.ageFrom??""} onChange={e=>change({ageFrom:e.target.value===""?undefined:Number(e.target.value)})}/></label>
      <label className="manager-field">Đến tuổi<input type="number" min={filters.ageFrom??0} max={130} value={filters.ageTo??""} onChange={e=>change({ageTo:e.target.value===""?undefined:Number(e.target.value)})}/></label>
      <button className="manager-button primary">Lọc danh sách</button>
      <button type="button" className="manager-button secondary" onClick={()=>{view("");set({});apply({});}}>Xóa bộ lọc</button>
    </form>
    {dirty ? <p>Nhấn Lọc danh sách để xem kết quả mới.</p> : <>
      <Feedback {...list}/>
      {detail && <article className="manager-card ql-box">
        <h2>{detail.hoTen} · Mức {detail.mucNguyCo}</h2>
        <p>Ngày khám {fmt(detail.ngayKham)}{detail.ngayXacNhan && <> · Xác nhận {fmt(detail.ngayXacNhan)}</>}</p>
        <p>Chẩn đoán · {detail.chanDoan||"Chưa ghi"}</p><p>Kết luận · {detail.ketLuan||"Chưa ghi"}</p>
        <p>Đơn thuốc · {label(detail.trangThaiDonThuoc)} {detail.ngayKe && " · "+fmt(detail.ngayKe)}</p>
        <p>Tái khám · {fmt(detail.ngayTaiKham)} {detail.loiDanTaiKham}</p>
        <button className="mg-btn" onClick={()=>view("")}>Đóng chi tiết</button>
      </article>}
      {list.data && <div className="manager-card ql-table">
        <table className="mg-table"><caption>{list.data.length} người phù hợp</caption>
        <thead><tr><th>Họ tên</th><th>Tuổi</th><th>Trạm</th><th>Khám gần nhất</th><th>Mức</th><th>Tái khám</th><th>Hồ sơ</th></tr></thead>
        <tbody>{list.data.map(r=><tr key={r.maPhieuKham} className={r.maPhieuKham===id?"mg-row-selected":""}>
          <td>{r.hoTen}</td><td>{r.tuoi??"—"}</td><td>{r.tram}</td><td>{fmt(r.ngayKham)}</td><td><strong>{r.mucNguyCo}</strong></td>
          <td>{fmt(r.ngayTaiKham)}</td><td><button className="mg-btn" onClick={()=>view(r.maPhieuKham)}>Chi tiết</button></td>
        </tr>)}</tbody></table>
      </div>}
    </>}
  </section>;
}
