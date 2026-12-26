import {
  Activity,
  AlertTriangle,
  CalendarDays,
  Clock3,
  Droplets,
  FileText,
  History,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  Pill,
  QrCode,
  RotateCcw,
  Search,
  ShieldCheck,
  Syringe,
  Trash2,
  UserRound,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";
import { SHARED_RECORD_SESSION_PREFIX } from "../../../utils/authStorage";
import { displayDate } from "../../citizen/uc07_view_electronic_health_record/health-record/healthRecord";
import DoctorQrReader from "../components/DoctorQrReader";
import { doctorApi, doctorRequestError, type DoctorSharedHealthRecord } from "../services/doctorApi";
import type { DoctorLayoutContext } from "../types/doctor";
import "./DoctorSharedRecordPage.css";

type LookupTab = "OTP" | "QR";
type DetailTab = "notes" | "immunizations" | "exams";

const MAX_SESSION_RECORDS = 5;

function sessionKeyFor(doctorId: string | undefined) {
  return doctorId ? `${SHARED_RECORD_SESSION_PREFIX}:${doctorId}` : null;
}

function isNotExpired(expiresAt: string | null | undefined, nowMs = Date.now()) {
  if (!expiresAt) return false;
  const parsed = Date.parse(expiresAt);
  return !Number.isNaN(parsed) && parsed > nowMs;
}

function remainingLabel(expiresAt: string, nowMs: number) {
  const diffSec = Math.max(0, Math.ceil((Date.parse(expiresAt) - nowMs) / 1000));
  if (diffSec <= 0) return "Hết hạn";
  const mins = Math.ceil(diffSec / 60);
  return `Còn ${mins} phút`;
}

const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? "—" : dateTimeFormatter.format(new Date(parsed));
}

function genderLabel(value: string | null) {
  if (!value) return "Chưa cập nhật";
  const upper = value.toUpperCase();
  if (upper === "NAM" || upper === "MALE") return "Nam";
  if (upper === "NU" || upper === "FEMALE") return "Nữ";
  return value;
}

function normalizeNoteType(value: string | null) {
  return (value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();
}

function readSessionRecords(storageKey: string | null): DoctorSharedHealthRecord[] {
  if (!storageKey) return [];
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    const valid = parsed.filter((item: DoctorSharedHealthRecord) => isNotExpired(item?.expiresAt, now));
    if (valid.length !== parsed.length) {
      writeSessionRecords(storageKey, valid);
    }
    return valid;
  } catch {
    return [];
  }
}

function writeSessionRecords(storageKey: string | null, items: DoctorSharedHealthRecord[]) {
  if (!storageKey) return;
  try {
    if (items.length === 0) {
      window.sessionStorage.removeItem(storageKey);
    } else {
      window.sessionStorage.setItem(storageKey, JSON.stringify(items));
    }
  } catch {
    // Ignore storage quota errors in private browsing modes.
  }
}

export default function DoctorSharedRecordPage() {
  const { user } = useAuth();
  const layout = useOutletContext<DoctorLayoutContext | undefined>();
  const stationName = layout?.stationName ?? "";
  const storageKey = sessionKeyFor(user?.id);

  const [mode, setMode] = useState<LookupTab>("OTP");
  const [otpInput, setOtpInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shared, setShared] = useState<DoctorSharedHealthRecord | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>("exams");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [sessionRecords, setSessionRecords] = useState<DoctorSharedHealthRecord[]>(() => readSessionRecords(storageKey));

  const pruneExpired = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setSessionRecords((prev) => {
      const valid = prev.filter((item) => isNotExpired(item.expiresAt, now));
      if (valid.length !== prev.length) {
        writeSessionRecords(storageKey, valid);
      }
      return valid;
    });
    setShared((current) => {
      if (current && !isNotExpired(current.expiresAt, now)) {
        setError("Phiên xem Sổ sức khỏe đã hết hạn (quá 30 phút). Vui lòng xin mã mới từ người dân.");
        return null;
      }
      return current;
    });
  }, [storageKey]);

  useEffect(() => {
    setSessionRecords(readSessionRecords(storageKey));
    setShared(null);
  }, [storageKey]);

  useEffect(() => {
    const timer = window.setInterval(pruneExpired, 15_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") pruneExpired();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pruneExpired]);

  const saveToSession = (entry: DoctorSharedHealthRecord) => {
    const now = Date.now();
    setNowMs(now);
    setSessionRecords((prev) => {
      const validPrev = prev.filter(
        (item) =>
          isNotExpired(item.expiresAt, now) &&
          (item.record.recordCode !== entry.record.recordCode || item.accessedAt !== entry.accessedAt)
      );
      const next = isNotExpired(entry.expiresAt, now)
        ? [entry, ...validPrev].slice(0, MAX_SESSION_RECORDS)
        : validPrev;
      writeSessionRecords(storageKey, next);
      return next;
    });
  };

  const clearSessionHistory = () => {
    setSessionRecords([]);
    writeSessionRecords(storageKey, []);
  };

  const openSharedRecord = (entry: DoctorSharedHealthRecord) => {
    const now = Date.now();
    if (!isNotExpired(entry.expiresAt, now)) {
      pruneExpired();
      setError("Hồ sơ này đã hết thời hạn xem 30 phút. Vui lòng xin mã mới từ người dân.");
      return;
    }
    setShared(entry);
    setDetailTab(entry.record.exams.length > 0 ? "exams" : "notes");
    setError("");
  };

  const runLookup = async (rawCode: string) => {
    const cleaned = rawCode.replace(/\s+/g, "").trim();
    if (!cleaned) {
      setError("Vui lòng nhập hoặc quét mã chia sẻ.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await doctorApi.lookupSharedRecord(cleaned);
      saveToSession(result);
      openSharedRecord(result);
      setOtpInput("");
    } catch (reason) {
      setError(doctorRequestError(reason, "Không thể tra cứu Sổ sức khỏe bằng mã này."));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runLookup(otpInput);
  };

  const resetLookup = () => {
    setShared(null);
    setError("");
    setOtpInput("");
  };

  if (shared) {
    const { record } = shared;
    const allergies = record.medicalNotes.filter((n) => {
      const normalized = normalizeNoteType(n.type);
      return normalized.includes("DI_UNG") || normalized.includes("DI UNG");
    });
    const otherNotes = record.medicalNotes.filter((n) => !allergies.includes(n));

    return (
      <section className="doctor-page-content doctor-shared-page" aria-labelledby="doctor-shared-result-title">
        <div className="doctor-page-intro">
          <div>
            <h1 className="doctor-page-title" id="doctor-shared-result-title">
              Sổ sức khỏe được chia sẻ
            </h1>
            <p className="doctor-page-subtitle">
              Chế độ chỉ đọc — xác thực bằng mã {shared.shareType} lúc {formatDateTime(shared.accessedAt)}.
            </p>
          </div>
          <button type="button" className="doctor-button doctor-button--secondary" onClick={resetLookup}>
            <RotateCcw size={16} aria-hidden="true" />
            Tra cứu hồ sơ khác
          </button>
        </div>

        <div className="doctor-shared-banner" role="status">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>
            Mã chia sẻ <strong>{shared.shareType}</strong> đã được xác thực thành công và tự động vô hiệu hóa (dùng một lần).
          </span>
        </div>

        <section className="doctor-shared-card">
          <div className="doctor-shared-patient-head">
            <div className="doctor-shared-avatar" aria-hidden="true">
              <UserRound size={22} />
            </div>
            <div>
              <h2>{record.demographics.fullName || "Chưa có họ tên"}</h2>
              <p>
                Mã sổ: <strong>{record.recordCode || "Chưa khởi tạo"}</strong>
                {" · "}
                Cập nhật: {displayDate(record.updatedAt)}
              </p>
            </div>
            <span className="doctor-shared-blood-pill">
              <Droplets size={14} aria-hidden="true" />
              Nhóm máu: {record.bloodType || "Chưa rõ"}
            </span>
          </div>

          <dl className="doctor-shared-meta-grid">
            <div>
              <dt>Ngày sinh</dt>
              <dd>{displayDate(record.demographics.dateOfBirth)}</dd>
            </div>
            <div>
              <dt>Giới tính</dt>
              <dd>{genderLabel(record.demographics.gender)}</dd>
            </div>
            <div>
              <dt>CCCD</dt>
              <dd>{record.demographics.maskedCccd || "Chưa cập nhật"}</dd>
            </div>
            <div>
              <dt>Số điện thoại</dt>
              <dd>{record.demographics.phoneNumber || "Chưa cập nhật"}</dd>
            </div>
            <div>
              <dt>Nhóm đối tượng</dt>
              <dd>{record.demographics.targetGroup || "Người dân"}</dd>
            </div>
          </dl>
        </section>

        <section className="doctor-shared-card">
          <div className="doctor-shared-tabs" role="tablist" aria-label="Nội dung Sổ sức khỏe">
            <button
              type="button"
              role="tab"
              aria-selected={detailTab === "exams"}
              className={detailTab === "exams" ? "is-active" : ""}
              onClick={() => setDetailTab("exams")}
            >
              <Activity size={15} aria-hidden="true" />
              Lịch sử khám ({record.exams.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailTab === "notes"}
              className={detailTab === "notes" ? "is-active" : ""}
              onClick={() => setDetailTab("notes")}
            >
              <FileText size={15} aria-hidden="true" />
              Tiền sử &amp; Dị ứng ({record.medicalNotes.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailTab === "immunizations"}
              className={detailTab === "immunizations" ? "is-active" : ""}
              onClick={() => setDetailTab("immunizations")}
            >
              <Syringe size={15} aria-hidden="true" />
              Tiêm chủng ({record.immunizations.length})
            </button>
          </div>

          {detailTab === "notes" && (
            <div className="doctor-shared-notes-grid">
              <div className="doctor-shared-subcard">
                <h3>Dị ứng ({allergies.length})</h3>
                {allergies.length === 0 ? (
                  <p className="doctor-shared-empty">Chưa ghi nhận dị ứng.</p>
                ) : (
                  <ul className="doctor-shared-list">
                    {allergies.map((item, idx) => (
                      <li key={`${item.content}-${idx}`}>
                        <strong>{item.content || "—"}</strong>
                        <span>{displayDate(item.recordedAt)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="doctor-shared-subcard">
                <h3>Bệnh mạn tính &amp; Ghi chú y tế ({otherNotes.length})</h3>
                {otherNotes.length === 0 ? (
                  <p className="doctor-shared-empty">Chưa có ghi nhận tiền sử bệnh lý.</p>
                ) : (
                  <ul className="doctor-shared-list">
                    {otherNotes.map((item, idx) => (
                      <li key={`${item.content}-${idx}`}>
                        <div>
                          {item.type && <span className="doctor-shared-note-type">{item.type}</span>}
                          <strong>{item.content || "—"}</strong>
                        </div>
                        <span>{displayDate(item.recordedAt)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {detailTab === "immunizations" && (
            record.immunizations.length === 0 ? (
              <p className="doctor-shared-empty">Chưa có dữ liệu tiêm chủng.</p>
            ) : (
              <div className="doctor-shared-table-wrap">
                <table className="doctor-shared-table">
                  <thead>
                    <tr>
                      <th>Tên vắc-xin</th>
                      <th>Mũi số</th>
                      <th>Ngày tiêm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {record.immunizations.map((item, idx) => (
                      <tr key={`${item.vaccineName}-${idx}`}>
                        <td><strong>{item.vaccineName || "—"}</strong></td>
                        <td>{item.dose ?? "—"}</td>
                        <td>{displayDate(item.vaccinatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {detailTab === "exams" && (
            record.exams.length === 0 ? (
              <p className="doctor-shared-empty">Người dân chưa có lượt khám nào đã hoàn tất.</p>
            ) : (
              <div className="doctor-shared-exam-list">
                {record.exams.map((exam) => (
                  <article key={exam.code} className="doctor-shared-exam-item">
                    <div className="doctor-shared-exam-head">
                      <div>
                        <strong>Phiếu khám #{exam.code}</strong>
                        <span>
                          <CalendarDays size={13} aria-hidden="true" />
                          {displayDate(exam.examinedAt)}
                        </span>
                      </div>
                      {exam.confirmedRiskLevel != null && (
                        <span className={`doctor-shared-risk is-level-${exam.confirmedRiskLevel}`}>
                          Nguy cơ mức {exam.confirmedRiskLevel}
                        </span>
                      )}
                    </div>

                    {exam.vitals && (
                      <div className="doctor-shared-vitals">
                        <span>Huyết áp: <strong>{exam.vitals.systolic ?? "—"}/{exam.vitals.diastolic ?? "—"} mmHg</strong></span>
                        <span>Nhịp tim: <strong>{exam.vitals.heartRate ?? "—"} l/p</strong></span>
                        <span>Nhiệt độ: <strong>{exam.vitals.temperatureC ?? "—"} °C</strong></span>
                        <span>BMI: <strong>{exam.vitals.bmi ?? "—"}</strong></span>
                      </div>
                    )}

                    {(exam.preliminaryDiagnosis || exam.conclusion) && (
                      <div className="doctor-shared-exam-body">
                        {exam.preliminaryDiagnosis && (
                          <p><strong>Chẩn đoán sơ bộ:</strong> {exam.preliminaryDiagnosis}</p>
                        )}
                        {exam.conclusion && (
                          <p><strong>Kết luận:</strong> {exam.conclusion}</p>
                        )}
                        {exam.advice && (
                          <p><strong>Lời dặn:</strong> {exam.advice}</p>
                        )}
                      </div>
                    )}

                    {exam.labResults.length > 0 && (
                      <div className="doctor-shared-section">
                        <h4>Kết quả cận lâm sàng</h4>
                        <ul className="doctor-shared-chip-list">
                          {exam.labResults.map((lab, idx) => (
                            <li key={`${lab.name}-${idx}`}>
                              <span>{lab.name || "Xét nghiệm"}:</span>{" "}
                              <strong>{[lab.value, lab.unit].filter(Boolean).join(" ") || "—"}</strong>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {exam.prescriptions.length > 0 && (
                      <div className="doctor-shared-section">
                        <h4><Pill size={14} aria-hidden="true" /> Đơn thuốc</h4>
                        {exam.prescriptions.map((rx) => (
                          <ul key={rx.code} className="doctor-shared-rx-list">
                            {rx.medicines.map((med, idx) => (
                              <li key={`${med.code}-${idx}`}>
                                <strong>{med.name || med.code}</strong>
                                <span>
                                  {[
                                    med.quantity != null ? `${med.quantity} ${med.unit ?? ""}`.trim() : null,
                                    med.dosage,
                                    med.instruction,
                                    med.days != null ? `${med.days} ngày` : null,
                                  ].filter(Boolean).join(" · ")}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )
          )}
        </section>
      </section>
    );
  }

  return (
    <section className="doctor-page-content doctor-shared-page" aria-labelledby="doctor-shared-title">
      <div className="doctor-page-intro doctor-shared-intro">
        <div>
          <h1 className="doctor-page-title" id="doctor-shared-title">
            Tra cứu Sổ sức khỏe được chia sẻ
          </h1>
          <p className="doctor-page-subtitle">
            Nhập mã OTP 6 chữ số hoặc quét mã QR do người dân cung cấp để xem hồ sơ sức khỏe điện tử.
          </p>
        </div>
        <div className="doctor-shared-header-pills">
          {stationName && (
            <span className="doctor-location-pill">
              <MapPin size={14} aria-hidden="true" />
              {stationName}
            </span>
          )}
          <span className="doctor-shared-security-pill">
            <ShieldCheck size={14} aria-hidden="true" />
            Chỉ đọc · Bảo mật
          </span>
        </div>
      </div>

      <div className="doctor-shared-grid">
        <section className="doctor-shared-lookup-card" aria-label="Xác thực mã chia sẻ">
          <div className="doctor-shared-card-head">
            <span className="doctor-shared-head-icon" aria-hidden="true">
              {mode === "OTP" ? <KeyRound size={20} /> : <QrCode size={20} />}
            </span>
            <div>
              <h2>Xác thực mã chia sẻ</h2>
              <p>Chọn nhập mã OTP 6 chữ số hoặc quét trực tiếp mã QR từ màn hình của người dân.</p>
            </div>
          </div>

          <div className="doctor-shared-mode-tabs" role="tablist" aria-label="Phương thức xác thực mã chia sẻ">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "OTP"}
              className={mode === "OTP" ? "is-active" : ""}
              onClick={() => {
                setMode("OTP");
                setError("");
              }}
            >
              <KeyRound size={16} aria-hidden="true" />
              Nhập mã OTP
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "QR"}
              className={mode === "QR" ? "is-active" : ""}
              onClick={() => {
                setMode("QR");
                setError("");
              }}
            >
              <QrCode size={16} aria-hidden="true" />
              Quét mã QR
            </button>
          </div>

          {mode === "OTP" ? (
            <form className="doctor-shared-otp-form" onSubmit={handleSubmit}>
              <label htmlFor="doctor-shared-otp-input">Mã OTP chia sẻ (6 chữ số)</label>
              <div className="doctor-shared-otp-row">
                <input
                  id="doctor-shared-otp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={12}
                  placeholder="Nhập mã 6 chữ số (VD: 974060)"
                  value={otpInput}
                  disabled={loading}
                  onChange={(event) => setOtpInput(event.target.value)}
                />
                <button
                  type="submit"
                  className="doctor-button doctor-button--primary"
                  disabled={loading || otpInput.trim().length === 0}
                >
                  {loading ? <Loader2 size={16} className="doctor-shared-spin" aria-hidden="true" /> : <Search size={16} aria-hidden="true" />}
                  {loading ? "Đang tra cứu…" : "Tra cứu hồ sơ"}
                </button>
              </div>
              <p className="doctor-shared-hint">
                Mỗi mã chia sẻ chỉ có hiệu lực cho <strong>1 lần tra cứu</strong> trong vòng 30 phút kể từ khi người dân tạo.
              </p>
            </form>
          ) : (
            <div className="doctor-shared-qr-wrap">
              <DoctorQrReader
                disabled={loading}
                title="Quét mã QR chia sẻ Sổ sức khỏe"
                onCode={(value) => {
                  void runLookup(value);
                }}
              />
              {loading && (
                <p className="doctor-shared-loading">
                  <Loader2 size={16} className="doctor-shared-spin" aria-hidden="true" />
                  Đang xác thực mã QR và tải Sổ sức khỏe…
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="doctor-shared-error" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}
        </section>

        <aside className="doctor-shared-guide-card" aria-label="Hướng dẫn và phạm vi tra cứu">
          <div className="doctor-shared-card-head">
            <span className="doctor-shared-head-icon is-soft" aria-hidden="true">
              <FileText size={20} />
            </span>
            <div>
              <h2>Hướng dẫn &amp; Phạm vi tra cứu</h2>
              <p>Quy trình mở Sổ sức khỏe điện tử đảm bảo quyền riêng tư của người dân.</p>
            </div>
          </div>

          <ol className="doctor-shared-steps">
            <li>
              <span className="doctor-shared-step-num">1</span>
              <div>
                <strong>Người dân tạo mã chia sẻ</strong>
                <p>Mở mục <em>Chia sẻ hồ sơ</em> trên cổng Người dân để tạo mã OTP 6 số hoặc mã QR.</p>
              </div>
            </li>
            <li>
              <span className="doctor-shared-step-num">2</span>
              <div>
                <strong>Bác sĩ nhập OTP hoặc quét QR</strong>
                <p>Xác thực bằng camera, ảnh QR tải lên hoặc nhập trực tiếp mã 6 chữ số.</p>
              </div>
            </li>
            <li>
              <span className="doctor-shared-step-num">3</span>
              <div>
                <strong>Xem Sổ sức khỏe (chỉ đọc)</strong>
                <p>Hệ thống tự động vô hiệu hóa mã ngay sau khi mở để tránh truy cập lặp lại.</p>
              </div>
            </li>
          </ol>

          <div className="doctor-shared-scope">
            <h3>Thông tin được phép xem</h3>
            <div className="doctor-shared-scope-grid">
              <span><Droplets size={14} aria-hidden="true" /> Hành chính &amp; Nhóm máu</span>
              <span><FileText size={14} aria-hidden="true" /> Dị ứng &amp; Bệnh mạn tính</span>
              <span><Syringe size={14} aria-hidden="true" /> Lịch sử tiêm chủng</span>
              <span><Pill size={14} aria-hidden="true" /> Lịch sử khám &amp; Đơn thuốc</span>
            </div>
          </div>

          <div className="doctor-shared-privacy-note">
            <Lock size={15} aria-hidden="true" />
            <span>
              Mã hết hạn sau <strong>30 phút</strong>, tự hủy sau <strong>1 lần dùng</strong> và tạm khóa 1 phút nếu nhập sai liên tiếp 5 lần.
            </span>
          </div>
        </aside>
      </div>

      {sessionRecords.length > 0 && (
        <section className="doctor-shared-card doctor-shared-session" aria-labelledby="doctor-shared-session-title">
          <div className="doctor-shared-session-head">
            <div className="doctor-shared-card-head">
              <span className="doctor-shared-head-icon is-soft" aria-hidden="true">
                <History size={19} />
              </span>
              <div>
                <h2 id="doctor-shared-session-title">Hồ sơ vừa mở trong phiên làm việc</h2>
                <p>Lưu tạm trên trình duyệt hiện tại để bác sĩ xem lại nhanh mà không cần xin mã mới.</p>
              </div>
            </div>
            <button
              type="button"
              className="doctor-shared-clear-btn"
              onClick={clearSessionHistory}
            >
              <Trash2 size={14} aria-hidden="true" />
              Xóa danh sách phiên
            </button>
          </div>

          <div className="doctor-shared-session-list">
            {sessionRecords.map((item, idx) => (
              <article key={`${item.record.recordCode}-${item.accessedAt}-${idx}`} className="doctor-shared-session-item">
                <div className="doctor-shared-session-info">
                  <strong>{item.record.demographics.fullName || "Chưa có họ tên"}</strong>
                  <span>
                    Mã sổ: <b>{item.record.recordCode || "—"}</b>
                    {" · "}
                    <Clock3 size={12} aria-hidden="true" />
                    Mở lúc {formatDateTime(item.accessedAt)} ({item.shareType})
                    {" · "}
                    <b>{remainingLabel(item.expiresAt, nowMs)}</b>
                  </span>
                </div>
                <button
                  type="button"
                  className="doctor-button doctor-button--secondary"
                  onClick={() => openSharedRecord(item)}
                >
                  Xem lại hồ sơ
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
