import {managerApi,type Filters} from "../services/managerApi";
import {useManagerQuery} from "../hooks/useManagerQuery";
import {todayInVietnam} from "../managerDate";
import "../manager.css";

type Status = {loading?:boolean;error?:string;refresh?:()=>void;notice?:string};
export function Feedback({loading,error,refresh,notice}: Status) {
  if (loading) return <p role="status">Đang tải…</p>;
  if (error) return <div className="manager-alert error" role="alert">{error} {refresh && <button className="mg-link" onClick={refresh} type="button">Thử lại</button>}</div>;
  return notice ? <div role="status" className="manager-alert success">{notice}</div> : null;
}

export function AreaDates({value,change,optional=false}:{value:Filters;change:(f:Filters)=>void;optional?:boolean}) {
  const options=useManagerQuery(managerApi.riskFilters);
  return <>
    <label className="manager-field">Khu vực<select value={value.region||""} onChange={e=>change({region:e.target.value,station:""})}>
      <option value="">Tất cả khu vực</option>{options.data?.regions.map(r=><option key={r}>{r}</option>)}
    </select></label>
    <label className="manager-field">Trạm y tế<select value={value.station||""} onChange={e=>change({station:e.target.value})}>
      <option value="">Tất cả trạm</option>{options.data?.stations.filter(s=>!value.region || s.region===value.region).map(s=><option key={s.code} value={s.code}>{s.name}</option>)}
    </select></label>
    <label className="manager-field">Từ ngày<input type="date" value={value.from||""} required={!optional || !!value.to}
      max={value.to||todayInVietnam()} onChange={e=>change({from:e.target.value||undefined})}/></label>
    <label className="manager-field">Đến ngày<input type="date" value={value.to||""} required={!optional || !!value.from} max={todayInVietnam()}
      min={value.from} onChange={e=>change({to:e.target.value||undefined})}/></label>
    {options.error && <Feedback {...options}/>}
  </>;
}
