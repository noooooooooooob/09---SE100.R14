import {useCallback,useState} from "react";
import {managerApi,type Filters} from "../services/managerApi";
import {useManagerQuery} from "../hooks/useManagerQuery";
import {AreaDates,Feedback} from "../components/ManagerTools";
import {fmt,label,download,reportCsv} from "../managerFormat";

export default function RiskListPage() {
  const [filters,set]=useState<Filters>({});
  const [query,apply]=useState<Filters>({});
  const [id,view]=useState("");
  const change=(f:Filters)=>{set({...filters,...f});view("");};
  const list=useManagerQuery(useCallback(()=>managerApi.risks(query),[query]));
  const dirty=JSON.stringify(filters)!==JSON.stringify(query);
  const detail=list.data?.find(r=>r.maPhieuKham===id);
  function exportRisk() {
    if(!list.data?.length||dirty)return;
    const data=[["Họ tên","Tuổi","Trạm","Ngày khám","Mức nguy cơ","Chẩn đoán","Kết luận","Bác sĩ","Tái khám","Giờ tái khám","Trạng thái tái khám","Đơn thuốc","Ngày kê","Lời dặn"],
      ...list.data.map(r=>[r.hoTen,r.tuoi,r.tram,fmt(r.ngayKham),r.mucNguyCo,r.chanDoan,r.ketLuan,r.bacSi,fmt(r.ngayTaiKham),r.gioTaiKham,label(r.trangThaiTaiKham),label(r.trangThaiDonThuoc),fmt(r.ngayKe),r.loiDanTaiKham||r.loiDanSauKham])];
    download("danh-sach-nguy-co.csv",reportCsv(data),"text/csv;charset=utf-8");
  }
  return <section className="manager-page ql-work">
    <header className="manager-page-heading"><div><h1>Danh sách quản lý nguy cơ cao và bệnh mạn tính</h1>
      <p>Mỗi người hiển thị một lần theo phiếu đã hoàn tất gần nhất có mức nguy cơ được bác sĩ xác nhận. Kỳ lọc tính theo ngày khám.</p></div></header>
    <form className="manager-card ql-box ql-controls" onSubmit={e=>{e.preventDefault();view("");apply({...filters});}}>
      <AreaDates optional value={filters} change={change}/>
      <label className="manager-field">Thôn, tổ dân phố<input value={filters.locality??""} maxLength={100}
        placeholder="Ví dụ Tổ 5" onChange={e=>change({locality:e.target.value})}/></label>
      <label className="manager-field">Mức nguy cơ<select value={filters.level??""} onChange={e=>change({level:Number(e.target.value)||undefined})}>
        <option value="">Mức 3 và 4</option><option value="3">3 · Cao</option><option value="4">4 · Rất cao</option></select></label>
      <label className="manager-field">Từ tuổi<input type="number" min={0} max={filters.ageTo??130} value={filters.ageFrom??""} onChange={e=>change({ageFrom:e.target.value===""?undefined:Number(e.target.value)})}/></label>
      <label className="manager-field">Đến tuổi<input type="number" min={filters.ageFrom??0} max={130} value={filters.ageTo??""} onChange={e=>change({ageTo:e.target.value===""?undefined:Number(e.target.value)})}/></label>
      <button className="manager-button primary">Lọc danh sách</button>
      <button type="button" className="manager-button secondary" onClick={()=>{view("");set({});apply({});}}>Xóa bộ lọc</button>
      <small className="ql-help">Nhập đúng tên thôn, tổ như trong địa chỉ thường trú hoặc tạm trú, gồm cả chữ Thôn hoặc Tổ. Để trống để xem tất cả.</small>
    </form>
    {dirty ? <p>Nhấn Lọc danh sách để xem kết quả mới.</p> : <>
      <Feedback {...list}/>
      {!!list.data?.length&&<div className="manager-card ql-box"><h2>Thống kê danh sách</h2><p>Mức 3: {list.data.filter(r=>r.mucNguyCo===3).length} người · Mức 4: {list.data.filter(r=>r.mucNguyCo===4).length} người</p><button className="manager-button secondary" type="button" onClick={exportRisk}>Xuất danh sách CSV</button></div>}
      {detail && <article className="manager-card ql-box ql-risk-detail" ref={el=>{el?.scrollIntoView({block:"nearest"});}}>
        <h2>{detail.hoTen} · Mức {detail.mucNguyCo}</h2>
        <p>{detail.maPhieuKham} · {detail.tenGoi} · {detail.tram} · Bác sĩ phụ trách · {detail.bacSi||"chưa ghi"}</p>
        <p>Ngày khám {fmt(detail.ngayKham)} · Ngày xác nhận nguy cơ · {fmt(detail.ngayXacNhan)}</p>
        <p>Chẩn đoán · {detail.chanDoan||"Chưa ghi"}</p><p>Kết luận · {detail.ketLuan||"Chưa ghi"}</p>
        <p>Đơn thuốc · {label(detail.trangThaiDonThuoc)} {detail.ngayKe && " · "+fmt(detail.ngayKe)}</p>
        <p>Tái khám · {fmt(detail.ngayTaiKham)} {detail.gioTaiKham} {detail.trangThaiTaiKham && " · "+label(detail.trangThaiTaiKham)}</p>
        {(detail.loiDanTaiKham || detail.loiDanSauKham) && <p>Lời dặn · {Array.from(new Set([detail.loiDanSauKham,detail.loiDanTaiKham].filter(Boolean))).join(" · ")}</p>}
        <h3>Chuyển tuyến</h3>
        {detail.ngayChuyenTuyen ? <>
          <p>{detail.noiTiepNhan||"Chưa ghi nơi tiếp nhận"} · {label(detail.trangThaiGui)}</p>
          <p>Ngày lập {fmt(detail.ngayChuyenTuyen)} · Hạn hiệu lực {fmt(detail.hanChuyenTuyen)}</p>
          <p>Lý do · {detail.lyDoChuyenTuyen||"Chưa ghi"}</p>
        </> : <p>Chưa ghi nhận chuyển tuyến trên phiếu này.</p>}
        <button className="mg-btn" onClick={()=>view("")}>Đóng chi tiết</button>
      </article>}
      {list.data?.length===0 && <p role="status">Không có người mức 3 hoặc 4 phù hợp với bộ lọc. Bạn có thể xóa bộ lọc để xem lại danh sách.</p>}
      {!!list.data?.length && <div className="manager-card ql-table">
        <table className="mg-table"><caption>{list.data.length} người phù hợp</caption>
        <thead><tr><th>Họ tên</th><th>Tuổi</th><th>Trạm</th><th>Khám gần nhất</th><th>Mức</th><th>Tái khám</th><th>Đơn thuốc</th><th>Hồ sơ</th></tr></thead>
        <tbody>{list.data.map(r=><tr key={r.maPhieuKham} className={r.maPhieuKham===id?"mg-row-selected":""}>
          <td>{r.hoTen}</td><td>{r.tuoi??"—"}</td><td>{r.tram}</td><td>{fmt(r.ngayKham)}</td><td><strong>{r.mucNguyCo}</strong></td>
          <td>{fmt(r.ngayTaiKham)} {r.gioTaiKham}</td><td>{label(r.trangThaiDonThuoc)}</td><td><button className="mg-btn" onClick={()=>view(r.maPhieuKham)}>Chi tiết</button></td>
        </tr>)}</tbody></table>
      </div>}
    </>}
  </section>;
}
