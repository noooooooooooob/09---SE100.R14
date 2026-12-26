import {useCallback,useState} from "react";
import {managerApi,type Filters,type ReportType} from "../services/managerApi";
import {todayInVietnam} from "../managerDate";
import {useManagerQuery,useAction} from "../hooks/useManagerQuery";
import {AreaDates,Feedback} from "../components/ManagerTools";
import {fmt,download,reportCsv,label} from "../managerFormat";

const reports:Record<ReportType,{name:string;note:string;columns:Record<string,string>;metric:string}>={
  coverage:{name:"Bao phủ khám sàng lọc",note:"Đếm mỗi người một lần theo phiếu đã khám có đăng ký. Tuổi tính cuối kỳ. Chưa có dân số mục tiêu để tính tỷ lệ.",
    columns:{group:"Nhóm tuổi",category:"Giới tính",primaryValue:"Số người"},metric:"primaryValue"},
  disease:{name:"Cơ cấu bệnh",note:"Phân nhóm theo chẩn đoán sơ bộ trên phiếu hoàn tất.",
    columns:{group:"Chẩn đoán",category:"Tuổi · Giới tính",primaryValue:"Lượt khám",secondaryValue:"Số người"},metric:"primaryValue"},
  settlement:{name:"Quyết toán kinh phí",note:"Chỉ tính đợt đã duyệt nằm trọn trong kỳ tại trạm được chọn. Đơn vị đồng.",
    columns:{group:"Trạm",category:"Đợt",totalCases:"Hồ sơ",excludedCases:"Xuất toán",amount:"Tổng",bhyt:"BHYT",budget:"Ngân sách"},metric:"amount"},
  referrals:{name:"Chuyển tuyến",note:"Hồ sơ chuyển tuyến theo ngày khám đã hoàn tất.",
    columns:{group:"Nơi tiếp nhận",category:"Chẩn đoán",reason:"Lý do",sendStatus:"Trạng thái gửi",primaryValue:"Số lượt"},metric:"primaryValue"},
  errors:{name:"Báo cáo kiểm tra lỗi",note:"Dấu hiệu cần đối chiếu trên phiếu hoàn tất, không mặc định là lỗi đã xác nhận. Một phiếu có thể xuất hiện ở nhiều nhóm. Danh mục đối chiếu là danh mục hiện tại.",
    columns:{group:"Dấu hiệu kiểm tra",category:"Trạm",primaryValue:"Số phiếu",pendingCases:"Chưa xử lý",acceptedCases:"Hợp lệ",excludedCases:"Xuất toán"},metric:"primaryValue"},
  capacity:{name:"Công suất trạm và bác sĩ",note:"Công suất tính theo lịch chưa hủy trên định mức. Đúng giờ tính trong khung ca trên số đã tiếp nhận. Vắng tính trên lịch chưa hủy.",
    columns:{group:"Ngày",category:"Trạm · Bác sĩ",capacity:"Định mức",total:"Lịch",completed:"Hoàn tất",cancelled:"Hủy",noShow:"Vắng",attended:"Tiếp nhận",onTime:"Đúng giờ",rate:"Công suất (%)",onTimeRate:"Đúng giờ (%)",cancelRate:"Hủy (%)",absenceRate:"Vắng (%)"},metric:"rate"}
};

const defaults=():Filters=>({type:"coverage",from:todayInVietnam().slice(0,4)+"-01-01",to:todayInVietnam()});
export default function StatisticsReportsPage() {
  const [filters,set]=useState<Filters>(defaults);
  const [query,apply]=useState<Filters>(defaults);
  const action=useAction();
  const change=(f:Filters)=>{set({...filters,...f});action.reset();};
  const result=useManagerQuery(useCallback(()=>managerApi.report(query),[query]));
  const type=filters.type!;
  const dirty=JSON.stringify(filters)!==JSON.stringify(query);
  const report=dirty?undefined:result.data;
  const {name,note,columns,metric}=reports[type];
  const rows=report?.rows??[];
  const keys=Object.keys(columns);
  const chart=rows.filter(r=>r[metric]!=null).sort((a,b)=>Number(b[metric])-Number(a[metric])).slice(0,10);
  const max=Number(chart[0]?.[metric]||0);
  const missingDiagnosis=type==="disease"||type==="referrals" ? rows.reduce((n,r)=>
    n+((type==="disease"?r.group:r.category)==="Chưa ghi chẩn đoán"?Number(r.primaryValue??0):0),0) : 0;
  const cell=(key:string,value:string|number|null|undefined)=>
    key==="sendStatus" ? label(value==null?null:String(value)) : value;
  function exportCsv() {
    if (!report) return;
    const data=[[name,report.from,report.to,fmt(report.generatedAt)],[query.region||"Tất cả khu vực",query.station||"Tất cả trạm",query.ageGroup,query.gender],
      Object.values(columns),...rows.map(r=>keys.map(k=>cell(k,r[k])))];
    download(type+"-"+report.to+".csv",reportCsv(data),"text/csv;charset=utf-8");
  }
  return <section className="manager-page ql-work">
    <header className="manager-page-heading"><div><h1>Báo cáo thống kê</h1><p>Ngày và giờ được tính theo giờ Việt Nam.</p></div></header>
    <form className="manager-card ql-box ql-controls" onSubmit={e=>{e.preventDefault();apply({...filters});action.reset();}}>
      <label className="manager-field">Loại báo cáo<select value={type} onChange={e=>change({type:e.target.value as ReportType,gender:undefined,ageGroup:undefined})}>
        {Object.entries(reports).map(([key,item])=><option key={key} value={key}>{item.name}</option>)}
      </select></label>
      <AreaDates value={filters} change={change}/>
      {!["settlement","capacity"].includes(type) && <>
        <label className="manager-field">Nhóm tuổi<select value={filters.ageGroup||""} onChange={e=>change({ageGroup:e.target.value})}>
          <option value="">Tất cả</option>{["0-17","18-59","60+","Chưa rõ"].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className="manager-field">Giới tính<select value={filters.gender||""} onChange={e=>change({gender:e.target.value})}>
          <option value="">Tất cả</option>{["Nam","Nữ","Khác","Chưa rõ"].map(v=><option key={v}>{v}</option>)}</select></label>
      </>}
      <button className="manager-button primary">Lập báo cáo</button>
      <button type="button" className="manager-button secondary" onClick={()=>{set(defaults());apply(defaults());action.reset();}}>Đặt lại</button>
    </form>
    <Feedback {...action}/>
    {dirty ? <p>Nhấn Lập báo cáo để áp dụng các bộ lọc mới.</p> : <Feedback {...result}/>}
    {report && <>
      <div className="manager-card ql-box">
        <h2>{name}</h2><p>{note}</p>
        <p>Kỳ {fmt(report.from)} – {fmt(report.to)} · Chốt lúc {fmt(report.generatedAt)} · {rows.length} dòng</p>
        {missingDiagnosis>0 && <p className="manager-callout warning">{missingDiagnosis} lượt chưa ghi chẩn đoán sơ bộ. Kết luận khám được lưu riêng và không dùng để suy ra tên bệnh.</p>}
        <div className="ql-controls">
          <button className="manager-button secondary" onClick={exportCsv} disabled={!rows.length}>Xuất CSV</button>
          <button className="manager-button secondary" disabled={action.busy} onClick={()=>void action.run(()=>managerApi.saveReportHistory(query),"Đã lưu lịch sử lập báo cáo")}>Lưu lịch sử</button>
        </div>
        {rows.length===0 ? <p>Không có dữ liệu phù hợp trong kỳ.</p> : <div className="ql-chart">
          <strong>{columns[metric]} · Hiển thị {chart.length}/{rows.length} nhóm theo giá trị giảm dần</strong>
          {chart.map((r,i)=><div key={i}><span>{r.group} · {r.category}{type==="referrals" && <> · {label(String(r.sendStatus))} · {r.reason}</>}</span><div><i style={{width:(max?100*Number(r[metric])/max:0)+"%"}}/></div><b>{Number(r[metric]).toLocaleString("vi-VN")}</b></div>)}
        </div>}
      </div>
      {!!rows.length && <div className="manager-card ql-table"><table className="mg-table">
        <thead><tr>{keys.map(k=><th key={k}>{columns[k]}</th>)}</tr></thead>
        <tbody>{rows.map((row,i)=><tr key={i}>{keys.map(k=><td key={k}>{cell(k,row[k])?.toLocaleString("vi-VN")??"Chưa đủ dữ liệu"}</td>)}</tr>)}</tbody>
      </table></div>}
    </>}
  </section>;
}
