import {useCallback,useEffect,useRef,useState} from "react";
import {managerApi,type ReviewRecord} from "../services/managerApi";
import {useAction,useManagerQuery} from "../hooks/useManagerQuery";
import {todayInVietnam} from "../managerDate";
import {Feedback} from "../components/ManagerTools";
import {fmt,label,money} from "../managerFormat";

type DecisionProps={row:ReviewRecord;error:string;busy:boolean;save:(body:object)=>void;locked:boolean};
function Decision({row:r,busy,save,locked,error}:DecisionProps) {
  const panel=useRef<HTMLFormElement>(null);
  useEffect(()=>{ panel.current?.scrollIntoView({block:"nearest"}); },[]);
  const [result,set]=useState(r.ketQua==="XUAT_TOAN"?"XUAT_TOAN":"HOP_LE");
  const [exclusion,scope]=useState(r.phamViXuatToan||"TOAN_BO");
  const excluded=result==="XUAT_TOAN";
  return <form ref={panel} className="manager-card ql-box ql-decision" onSubmit={e=>{
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    save({result,exclusion,reason:data.get("reason"),evidence:data.get("evidence"),
      cost:Number(data.get("cost")),rate:Number(data.get("rate")),excluded:Number(data.get("excluded"))});
  }}>
    <h2>{r.hoTen} · {r.maPhieuKham}</h2>
    <p>{fmt(r.ngayKham)} · {r.tram} · Gói {r.maGoi} · Đăng ký {r.maPhieuDK||"chưa ghi"}</p>
    <p>{r.chanDoan || "Chưa ghi chẩn đoán"} · {r.ketLuan || "Chưa có kết luận"}</p>
    {(r.lyDoGanCo || r.thieuDuLieu) && <p className={r.canCu ? "" : "manager-callout warning"}>
      {r.canCu ? "Lý do đã đối chiếu · " : ""}{r.lyDoGanCo || r.thieuDuLieu}
    </p>}
    <details><summary>Xem căn cứ từ phiếu nguồn</summary><p className="ql-evidence">{r.bangChung}</p></details>
    <fieldset disabled={busy || locked} className="ql-controls">
      <label className="manager-field">Chi phí thực tế (đ)<input name="cost" required type="number" min="0" step="0.01" defaultValue={r.chiPhi??""}/></label>
      <label className="manager-field">BHYT (%)<input name="rate" type="number" required min="0" max="100" step="0.01" defaultValue={r.tyLeBHYT??""}/></label>
      <label className="manager-field">Nguồn chứng từ đối chiếu<input required name="evidence" maxLength={500} defaultValue={r.canCu||""}/></label>
      <label className="manager-field">Kết quả<select value={result} onChange={e=>set(e.target.value)}><option value="HOP_LE">Hợp lệ</option><option value="XUAT_TOAN">Xuất toán</option></select></label>
      {excluded && <label className="manager-field">Phạm vi<select value={exclusion} onChange={e=>scope(e.target.value)}><option value="TOAN_BO">Toàn bộ</option><option value="MOT_PHAN">Một phần</option></select></label>}
      {excluded && exclusion==="MOT_PHAN" && <label className="manager-field">Số tiền bị loại<input required name="excluded" type="number" min="0.01" step="0.01" defaultValue={r.tienLoai||""}/></label>}
      <label className="manager-field">Lý do xử lý<input required maxLength={500} name="reason" defaultValue={r.giaiTrinh||""}/></label>
      {!locked && <button className="manager-button primary">{busy ? "Đang lưu…" : "Lưu kết quả"}</button>}
    </fieldset>
    <Feedback error={error}/>
  </form>;
}

export default function ReviewManagementPage() {
  const batches=useManagerQuery(managerApi.reviewBatches);
  const stations=useManagerQuery(managerApi.riskFilters);
  const [id,select]=useState("");
  const [adding,open]=useState(false);
  const [active,view]=useState("");
  const batch=batches.data?.find(b=>b.maDot===id) ?? batches.data?.[0];
  const key=batch?.maDot || "";
  const rows=useManagerQuery(useCallback(()=>managerApi.reviewRecords(key),[key]),!!key);
  const action=useAction();
  const locked=batch?.trangThai!=="DANG_GIAM_DINH";
  function reset() { view(""); action.reset(); }
  function run(task:()=>Promise<unknown>,message:string) {
    void action.run(async()=>{ await task(); reset(); batches.refresh(); rows.refresh(); },message);
  }
  const current=rows.data?.find(r=>r.id===active);
  return <section className="manager-page ql-work">
    <header className="manager-page-heading"><div><h1>Giám định hồ sơ</h1><p>Đối chiếu chi phí và tỷ lệ BHYT từng phiếu theo chứng từ trước khi lập dự thảo quyết toán.</p></div>
      <button className="manager-button primary" disabled={action.busy || !stations.data || !batches.data} onClick={()=>{reset();open(!adding);}}>{adding?"Hủy tạo đợt":"Tạo đợt giám định"}</button></header>
    {stations.error && <Feedback {...stations}/>}
    {adding && <form className="manager-card ql-box ql-controls" onSubmit={e=>{
      e.preventDefault();
      const data=new FormData(e.currentTarget);
      run(async()=>{
        const b=await managerApi.createBatch({station:String(data.get("station")),name:String(data.get("name")),from:String(data.get("from")),to:String(data.get("to"))});
        select(b.maDot);open(false);
      },"Đã tạo đợt và nạp phiếu hoàn tất");
    }}>
      <p>Chọn trạm và kỳ có phiếu hoàn tất chưa giám định.</p>
      <label className="manager-field">Tên đợt<input name="name" required maxLength={100}/></label>
      <label className="manager-field">Trạm y tế<select name="station" required><option value="">Chọn trạm</option>
        {stations.data?.stations.map(s=><option value={s.code} key={s.code}>{s.name}</option>)}</select></label>
      <label className="manager-field">Từ ngày<input name="from" type="date" required max={todayInVietnam()}/></label>
      <label className="manager-field">Đến ngày<input name="to" type="date" required max={todayInVietnam()}/></label>
      <button className="manager-button primary" disabled={action.busy}>Tạo và nạp phiếu</button>
    </form>}
    <Feedback {...batches}/><Feedback {...rows}/>{!current && <Feedback {...action}/>}
    {batches.data?.length===0 && <p>Chưa có đợt giám định.{stations.data && " Chọn trạm và kỳ khám để bắt đầu."}</p>}
    {batch && <><div className="manager-card ql-box">
      <div className="ql-controls">
        <label className="manager-field">Đợt giám định<select value={key} disabled={action.busy} onChange={e=>{select(e.target.value);reset();}}>
          {batches.data?.map(b=><option key={b.maDot} value={b.maDot}>{b.kyGiamDinh} · {b.maTram} · {fmt(b.ngayBatDau)} – {fmt(b.ngayKetThuc)}</option>)}
        </select></label>
        {!locked && <><button className="manager-button secondary" disabled={action.busy} onClick={()=>run(()=>managerApi.loadCompletedRecords(key),"Đã cập nhật phiếu hoàn tất")}>Nạp phiếu</button>
        <button className="manager-button primary" disabled={action.busy || !batch.tongHoSo || !!batch.choGiamDinh} onClick={()=>{if(confirm("Khóa kết quả và lập dự thảo quyết toán?"))run(()=>managerApi.completeReview(key),"Đã lập dự thảo. Xem ở Phê duyệt quyết toán.");}}>Hoàn tất đợt</button></>}
      </div>
      <p>{label(batch.trangThai)} · {batch.tongHoSo} hồ sơ · {batch.choGiamDinh} chờ xử lý · {batch.hopLe} hợp lệ · {batch.xuatToan} xuất toán</p>
      {!locked && batch.lyDoTuChoi && <p className="manager-callout warning">Lý do trả lại · {batch.lyDoTuChoi}</p>}
    </div>
    {current && <Decision key={current.id} row={current} error={action.error} busy={action.busy} locked={locked} save={body=>run(()=>managerApi.updateReview(current.id,body),"Đã lưu kết quả")}/>}
    {rows.data?.length===0 && <p>Chưa có phiếu hoàn tất trong đợt này.</p>}
    {!!rows.data?.length && <div className="manager-card ql-table ql-review-table"><table className="mg-table">
      <thead><tr><th>Hồ sơ</th><th>Ngày khám</th><th>Chi phí</th><th>Đối chiếu chứng từ</th><th>Kết quả</th><th>Đối chiếu</th></tr></thead>
      <tbody>{rows.data.map(r=><tr key={r.id} className={r.id===active?"mg-row-selected":""}>
        <td>{r.hoTen}<br/><small>{r.maPhieuKham}</small></td><td>{fmt(r.ngayKham)}</td><td>{money(r.chiPhi)}</td>
        <td>{r.canCu ? "Đã đối chiếu" : (r.lyDoGanCo || r.thieuDuLieu || "Chưa đối chiếu")}</td><td>{label(r.ketQua)}</td>
        <td><button className="mg-btn" disabled={action.busy} onClick={()=>{open(false);view(active===r.id?"":r.id);action.reset();}}>{active===r.id?"Đóng":"Mở phiếu"}</button></td>
      </tr>)}</tbody>
    </table></div>}</>}
  </section>;
}
