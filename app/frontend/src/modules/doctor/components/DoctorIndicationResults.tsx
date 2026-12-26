import { FileText, X } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { indicationErrorKey, labResultValue } from "../data/doctorVitalsConfig";
import type { DoctorIndication, DoctorLabResult, DoctorVitalsDraft } from "../types/doctor";

interface DoctorIndicationResultsProps {
  indications: DoctorIndication[];
  saved: DoctorLabResult[];
  draft: DoctorVitalsDraft["indicationResults"];
  errors: Record<string, string>;
  onChange: (id: string, values: Record<string, string> | null) => void;
}

export default function DoctorIndicationResults({ indications, saved, draft, errors, onChange }: DoctorIndicationResultsProps) {
  const [unconfiguredId, setUnconfiguredId] = useState("");
  const options = indications.filter(({ maChiDinh }) => draft[maChiDinh] == null);
  const history = saved.filter((result) => !indications.some((item) =>
    item.maChiDinh === result.maChiDinh && item.fields.some(({ code }) => code === result.fieldCode),
  ));
  const select = (id: string) => {
    const item = options.find(({ maChiDinh }) => maChiDinh === id);
    if (item?.fields.length) {
      onChange(id, {});
      setUnconfiguredId("");
    } else {
      setUnconfiguredId(id);
    }
  };

  return <section className="doctor-vitals-panel">
    <div className="doctor-vitals-panel-heading">
      <div><h3>Kết quả cận lâm sàng <small>(nếu có)</small></h3><p>Chọn chỉ định thuộc gói của phiếu khám.</p></div>
      <span className="doctor-vitals-panel-icon is-blue"><FileText size={20} aria-hidden="true" /></span>
    </div>

    {options.length > 0 && <label className="doctor-vitals-field">
      <span>Chỉ định</span>
      <select className="doctor-vitals-result-input" value={unconfiguredId} onChange={(event) => select(event.target.value)}>
        <option value="">Chọn xét nghiệm</option>
        {options.map((item) => <option key={item.maChiDinh} value={item.maChiDinh}>{item.name}</option>)}
      </select>
    </label>}
    {unconfiguredId && <p className="doctor-vitals-result-note" role="status">Chỉ định này chưa có mẫu nhập kết quả cận lâm sàng.</p>}
    {indications.length === 0 && <p className="doctor-vitals-result-note">Phiếu khám chưa có chỉ định trong danh mục gói.</p>}

    {indications.map((item) => {
      const values = draft[item.maChiDinh];
      if (values == null) return null;
      return <fieldset className="doctor-vitals-result" key={item.maChiDinh}>
        <legend>{item.name}</legend>
        <button className="doctor-vitals-remove-result" type="button" aria-label={"Bỏ kết quả " + item.name}
          onClick={() => onChange(item.maChiDinh, null)}><X size={17} aria-hidden="true" /></button>
        <div className={item.resultType === "MULTI_VALUE" ? "doctor-vitals-result-fields is-multiple" : "doctor-vitals-result-fields"}>
          {item.fields.map((field) => {
            const error = errors[indicationErrorKey(item.maChiDinh, field.code)];
            const controlProps = {
              className: "doctor-vitals-result-input",
              value: values[field.code] ?? "",
              "aria-invalid": Boolean(error),
              onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
                onChange(item.maChiDinh, { ...values, [field.code]: event.target.value }),
            };
            return <label className="doctor-vitals-field" key={field.code}>
              <span>{field.label}{field.unit && <small> ({field.unit})</small>}</span>
              {field.type === "CHOICE" ? <select {...controlProps}>
                <option value="">Chọn kết quả</option>
                {field.options.map((option) => <option key={option}>{option}</option>)}
              </select> : field.type === "NUMBER"
                ? <input {...controlProps} type="number" step="any" min="0" inputMode="decimal" />
                : item.resultType === "MULTI_VALUE"
                  ? <input {...controlProps} type="text" maxLength={2000} />
                  : <textarea {...controlProps} rows={3} maxLength={2000} />}
              {error && <em>{error}</em>}
            </label>;
          })}
        </div>
        {(item.resultType === "NUMBER" || item.resultType === "MULTI_VALUE") && (
          <p className="doctor-vitals-result-note">Ngưỡng tham chiếu theo phiếu xét nghiệm.</p>
        )}
      </fieldset>;
    })}

    {history.length > 0 && <section className="doctor-vitals-result-history">
      <h4>Kết quả đã lưu từ danh mục trước</h4>
      <dl>{history.map((row, index) => <div key={index}><dt>{row.name ?? "Kết quả"}</dt><dd>{labResultValue(row)}</dd></div>)}</dl>
    </section>}
  </section>;
}
