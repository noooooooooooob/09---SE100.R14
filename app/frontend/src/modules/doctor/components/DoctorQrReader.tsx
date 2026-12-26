import { useEffect, useRef, useState, type DragEvent } from "react";
import { AlertTriangle, Camera, CameraOff, ImagePlus, QrCode } from "lucide-react";

type Decode = typeof import("jsqr")["default"];

function readFrame(decode: Decode, input: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1100 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(input, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  return decode(pixels.data, pixels.width, pixels.height)?.data?.trim() || null;
}

export default function DoctorQrReader({ onCode, disabled, title = "Quét mã QR hẹn khám" }: {
  onCode: (value: string) => void;
  disabled: boolean;
  title?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const onDetected = useRef(onCode);
  const [camera, setCamera] = useState(false);
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { onDetected.current = onCode; }, [onCode]);

  useEffect(() => {
    if (!camera) return;
    let alive = true;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    const start = async () => {
      try {
        const { default: decode } = await import("jsqr");
        if (!alive) return;
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (!alive || !video.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const preview = video.current;
        preview.srcObject = stream;
        await preview.play();
        if (!alive) return;
        timer = window.setInterval(() => {
          if (!preview.videoWidth) return;
          const value = readFrame(decode, preview, preview.videoWidth, preview.videoHeight);
          if (value) {
            window.clearInterval(timer);
            setCamera(false);
            onDetected.current(value);
          }
        }, 200);
      } catch {
        if (alive) {
          setError("Không mở được camera. Bạn có thể chọn ảnh QR từ máy hoặc chuyển sang tab Nhập CCCD.");
          setCamera(false);
        }
      }
    };
    void start();
    return () => {
      alive = false;
      window.clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [camera]);

  const readFile = async (file: File) => {
    setCamera(false);
    setReading(true);
    setError("");
    try {
      const { default: decode } = await import("jsqr");
      const bitmap = await createImageBitmap(file);
      try {
        const value = readFrame(decode, bitmap, bitmap.width, bitmap.height);
        if (value) onDetected.current(value);
        else setError("Ảnh này chưa đọc được mã QR. Hãy dùng ảnh rõ, đủ bốn góc.");
      } finally {
        bitmap.close();
      }
    } catch {
      setError("Không mở được ảnh QR. Hãy chọn một tệp ảnh khác.");
    } finally {
      setReading(false);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled && !reading && !dragging) setDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled || reading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) void readFile(file);
  };

  return (
    <div className="doctor-intake-qr-content">
      <div
        className={`doctor-intake-qr-frame${camera ? " is-camera-active" : ""}${dragging ? " is-dragging" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <span className="doctor-intake-qr-corner corner-tl" aria-hidden="true" />
        <span className="doctor-intake-qr-corner corner-tr" aria-hidden="true" />
        <span className="doctor-intake-qr-corner corner-bl" aria-hidden="true" />
        <span className="doctor-intake-qr-corner corner-br" aria-hidden="true" />
        {camera ? (
          <video className="doctor-qr-video" ref={video} playsInline muted aria-label="Camera quét mã QR" />
        ) : (
          <>
            <span className="doctor-intake-qr-icon"><QrCode size={36} /></span>
            <strong>{dragging ? "Thả ảnh QR vào đây" : title}</strong>
            <small>Mở camera để quét trực tiếp, chọn ảnh QR hoặc kéo thả ảnh vào khung.</small>
          </>
        )}
      </div>
      <div className="doctor-qr-tools">
        <button
          type="button"
          className={`doctor-button ${camera ? "doctor-button--secondary" : "doctor-button--primary"}`}
          disabled={disabled || reading}
          onClick={() => { setError(""); setCamera(!camera); }}
        >
          {camera ? <CameraOff size={17} /> : <Camera size={17} />}
          {camera ? "Tắt camera" : "Mở camera"}
        </button>
        <label className="doctor-button doctor-button--secondary doctor-qr-file">
          <ImagePlus size={17} />
          {reading ? "Đang đọc ảnh…" : "Chọn ảnh QR"}
          <input type="file" accept="image/*" aria-label="Chọn ảnh QR" disabled={disabled || reading} onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void readFile(file);
          }} />
        </label>
      </div>
      {error && (
        <p className="doctor-qr-error" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
