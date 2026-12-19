import {useCallback,useState} from "react";
import {managerApi} from "../services/managerApi";
import {useAction,useManagerQuery} from "../hooks/useManagerQuery";
import {Feedback} from "../components/ManagerTools";
import {download,fmt,label,money} from "../managerFormat";

export default function SettlementApprovalPage() {
  const list=useManagerQuery(managerApi.settlements);
  const [id,select]=useState("");
  const [reason,setReason]=useState("");
  const bill=list.data?.find(s=>s.maDot===id) ?? list.data?.[0];
  const key=bill?.maDot||"";
  const detail=useManagerQuery(useCallback(()=>managerApi.settlement(key),[key]),!!key);
  const action=useAction();
  function run(fn:()=>Promise<unknown>,msg:string) {
    void action.run(async()=>{await fn(); list.refresh();detail.refresh();setReason("");},msg);
  }
  const disabled=action.busy || !detail.data?.records.length;
  return <section className="manager-page ql-work">
    <header className="manager-page-heading"><div><h1>Phê duyệt quyết toán</h1><p>Kiểm tra số tiền từng phiếu, kinh phí được chấp nhận và phản hồi BHYT.</p></div>
    <button className="manager-button secondary" onClick={()=>{list.refresh();detail.refresh();}}>Tải lại</button></header>
    <Feedback {...list}/><Feedback {...detail}/><Feedback {...action}/>
    {list.data?.length===0 && <p>Chưa có dự thảo. Hoàn tất một đợt giám định để lập quyết toán.</p>}
    {bill && <>
      <div className="manager-card ql-box">
        <label className="manager-field">Đợt quyết toán<select value={key} disabled={action.busy} onChange={e=>{select(e.target.value);action.reset();setReason("");}}>
          {list.data?.map(s=><option value={s.maDot} key={s.maDot}>{s.kyGiamDinh} · {s.maTram} · {label(s.trangThai)}</option>)}
        </select></label>
        <p>{fmt(bill.ngayBatDau)} – {fmt(bill.ngayKetThuc)} · {bill.maQuyetToan}</p>
        <p>{bill.tongHoSo} hồ sơ · {bill.xuatToan} xuất toán · {label(bill.trangThai)}</p>
        {bill.lyDoTuChoi && <p>Lý do trả lại lần trước · {bill.lyDoTuChoi}</p>}
      </div>
      <div className="manager-stat-grid">{[["Tổng được chấp nhận",bill.tongKinhPhi],["BHYT",bill.phanBHYT],["Ngân sách",bill.phanNganSach]].map(([title,n])=>
        <div className="manager-stat-card" key={title}><span>{title}</span><strong>{money(Number(n))}</strong></div>)}</div>
      {detail.data && <div className="manager-card ql-table"><table className="mg-table ql-billing-table"><thead><tr>
        <th>Phiếu</th><th>Kết quả</th><th>Chi phí</th><th>Tiền bị loại</th><th>Chấp nhận</th><th>BHYT</th><th>Căn cứ, lý do</th>
      </tr></thead><tbody>{detail.data.records.map(r=><tr key={r.id}><td>{r.maPhieuKham}</td><td>{label(r.ketQua)}</td>
        <td>{money(r.chiPhi)}</td><td>{money(r.tienLoai)}</td><td>{money(r.chiPhi==null?null:r.chiPhi-r.tienLoai)}</td>
        <td>{r.tyLeBHYT == null ? "—" : r.tyLeBHYT+"%"}</td><td>{[r.giaiTrinh,r.canCu].filter(Boolean).join(" · ")||"—"}
        <details><summary>Phiếu nguồn</summary>
          {r.lyDoGanCo && <p>Ghi chú trước giám định · {r.lyDoGanCo}</p>}<p className="ql-evidence">{r.bangChung}</p></details></td></tr>)}</tbody></table></div>}
      {bill.trangThai==="CHO_DUYET" && <div className="manager-card ql-box ql-controls">
        <label className="manager-field">Lý do trả lại<input value={reason} onChange={e=>setReason(e.target.value)}/></label>
        <button className="manager-button secondary" disabled={disabled||!reason.trim()} onClick={()=>{if(confirm("Trả lại đợt để giám định lại?"))run(()=>managerApi.rejectSettlement(key,reason),"Đã mở lại đợt giám định");}}>Trả lại</button>
        <button className="manager-button primary" disabled={disabled} onClick={()=>{if(confirm("Phê duyệt "+money(bill.tongKinhPhi)+"?")) run(()=>managerApi.approveSettlement(key),"Đã phê duyệt quyết toán");}}>Phê duyệt</button>
      </div>}
      {bill.trangThaiGui && <div className="manager-card ql-box">
        <h2>BHYT · {label(bill.trangThaiGui)}</h2>
        <p>{bill.ngayDuyet && <>Duyệt lúc {fmt(bill.ngayDuyet)}</>} {bill.maThamChieu && " · Mã tiếp nhận "+bill.maThamChieu}</p>
        {bill.lyDoS1 && <p role="alert">{bill.lyDoS1}</p>}
        <div className="ql-controls">
          {detail.data?.bienBan && <button className="manager-button secondary" onClick={()=>download(bill.maQuyetToan+".json",JSON.stringify(JSON.parse(detail.data!.bienBan!),null,2))}>Xuất chi tiết quyết toán</button>}
          {bill.trangThaiGui!=="TIEP_NHAN" && (detail.data?.configured ?
            <button className="manager-button primary" disabled={disabled} onClick={()=>{if(confirm("Gửi quyết toán tới S1?"))run(()=>managerApi.send(key),"Đã cập nhật trạng thái gửi");}}>{bill.trangThaiGui==="CHO_GUI"?"Gửi BHYT":"Gửi lại cùng mã"}</button>
            : <p>Chưa cấu hình kết nối S1.</p>)}
        </div>
      </div>}
    </>}
  </section>;
}
