import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { DoctorAccount, HealthStation } from '../../../types/doctorAccount';
import { createDoctorAccount, updateDoctorAccount } from '../services/doctorAccountService';
import { todayInVietnam } from '../managerDate';

interface Props {
  doctor: DoctorAccount | null;
  stations: HealthStation[];
  stationsLoaded: boolean;
  onCreated: (account: DoctorAccount) => void;
  onCancel: () => void;
}

export default function CreateDoctorForm({doctor,stations,stationsLoaded,onCreated,onCancel}: Props) {
  const [station,setStation] = useState(doctor?.maTram ?? "");
  const [show,reveal] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const form = useRef<HTMLFormElement>(null);
  useEffect(()=>{ if (doctor) form.current?.scrollIntoView({block:"start"}); },[doctor]);
  const moving = doctor && station !== doctor.maTram;
  function reset(){
    setStation("");
    setError("");
    reveal(false);
    form.current?.reset();
    onCancel();
  }
  async function submit(ev:FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if(busy) return;
    const data = new FormData(ev.currentTarget);
    const value = (key:string)=>String(data.get(key)??"").trim();
    const details = {fullName:value("fullName"), phoneNumber:value("phoneNumber"),
      ngaySinh:value("ngaySinh"),gioiTinh:value("gioiTinh"),soChungChi:value("soChungChi"),
      chuyenKhoa:value("chuyenKhoa"),maTram:station};
    if(details.ngaySinh>=todayInVietnam()) return setError("Ngày sinh phải ở quá khứ.");
    const password = String(data.get("password")??"");
    if (!doctor && (Array.from(password).length<8 || new TextEncoder().encode(password).length>72))
      return setError("Mật khẩu cần ít nhất 8 ký tự và tối đa 72 byte UTF-8.");
    setBusy(true);
    setError("");
    try {
      const saved = doctor
        ? await updateDoctorAccount(doctor.id,{...details,reason:value("reason")})
        : await createDoctorAccount({...details,password,identifier:value("identifier"),maBacSi:value("maBacSi")});
      if(!doctor) reset();
      onCreated(saved);
    } catch(err) {setError(err instanceof Error ? err.message : "Không thể lưu tài khoản");}
    finally {setBusy(false);}
  }
  return <section className="mg-card mg-create" aria-labelledby="mg-create-title">
    <h2 id="mg-create-title" className="mg-create-title">{doctor ? "Sửa hồ sơ bác sĩ " + doctor.maBacSi : "Tạo tài khoản mới"}</h2>
    <form onSubmit={submit} ref={form} autoComplete="off">
      <div className="mg-form-grid">
        <label className="mg-field">Họ và tên *
          <input name="fullName" required maxLength={120} defaultValue={doctor?.fullName}/></label>
        <label className="mg-field">Số điện thoại *
          <input name="phoneNumber" type="tel" pattern="(0|84|[+]84)[0-9]{9}" title="Nhập 10 số bắt đầu bằng 0 hoặc dùng mã vùng +84" required defaultValue={doctor?.phoneNumber??""}/></label>
        <label className="mg-field">Ngày sinh *
          <input name="ngaySinh" type="date" required max={todayInVietnam()} defaultValue={doctor?.ngaySinh??""}/></label>
        <label className="mg-field">Giới tính *
          <select name="gioiTinh" required defaultValue={doctor?.gioiTinh??""}><option value="">Chọn giới tính</option>
            <option value="NAM">Nam</option><option value="NU">Nữ</option><option value="KHAC">Khác</option></select></label>
        <label className="mg-field">Mã bác sĩ *
          <input name="maBacSi" required maxLength={50} readOnly={!!doctor} defaultValue={doctor?.maBacSi??""}/></label>
        <label className="mg-field">Số chứng chỉ hành nghề *
          <input name="soChungChi" required maxLength={50} defaultValue={doctor?.soChungChi??""}/></label>
        <label className="mg-field">Chuyên khoa *
          <input name="chuyenKhoa" required maxLength={100} defaultValue={doctor?.chuyenKhoa??""}/></label>
        <label className="mg-field">Trạm y tế *
          <select required value={station} onChange={e=>setStation(e.target.value)} disabled={!stations.length}>
            <option value="">{stationsLoaded?"Chọn trạm y tế":"Đang tải…"}</option>
            {stations.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="mg-field">Tên đăng nhập
          <input name="identifier" maxLength={64} readOnly={!!doctor} defaultValue={doctor?.identifier} placeholder="Để trống để dùng số điện thoại"/>
          {doctor && <small>Tên đăng nhập được giữ nguyên khi đổi số điện thoại.</small>}</label>
        {moving && <label className="mg-field">Lý do đổi trạm *<input name="reason" maxLength={500} required/></label>}
        {!doctor && <div className="mg-field">
          <label htmlFor="doctor-password">Mật khẩu khởi tạo *</label>
          <div className="mg-secret"><input id="doctor-password" name="password" type={show?"text":"password"} autoComplete="new-password" required minLength={8} placeholder="Ít nhất 8 ký tự"/>
            <button className="mg-btn" type="button" aria-label={show?"Ẩn mật khẩu":"Hiện mật khẩu"} onClick={()=>reveal(!show)}>{show?"Ẩn":"Hiện"}</button></div></div>}
      </div>
      {error && <div role="alert" className="mg-alert mg-alert-error">{error}</div>}
      <div className="mg-form-actions">
        <button type="button" className="mg-btn" disabled={busy} onClick={reset}>Hủy</button>
        <button className="mg-btn mg-btn-dark" disabled={busy || !stations.length}>{busy?"Đang lưu…":doctor?"Lưu thay đổi":"Tạo tài khoản"}</button>
      </div>
    </form>
  </section>;
}
