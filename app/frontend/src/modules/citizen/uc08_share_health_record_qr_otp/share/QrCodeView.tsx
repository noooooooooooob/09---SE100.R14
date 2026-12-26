import { encodeShareQr } from "./qrCode";

interface QrCodeViewProps {
  value: string;
  label: string;
  className?: string;
}

export function downloadQrPng(value: string, filename: string) {
  const matrix = encodeShareQr(value);
  const quietZone = 4;
  const moduleSize = 14;
  const dimension = (matrix.length + quietZone * 2) * moduleSize;
  const canvas = document.createElement("canvas");
  canvas.width = dimension;
  canvas.height = dimension;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, dimension, dimension);
  ctx.fillStyle = "#14284a";
  matrix.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) {
        ctx.fillRect((x + quietZone) * moduleSize, (y + quietZone) * moduleSize, moduleSize, moduleSize);
      }
    });
  });
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export default function QrCodeView({ value, label, className }: QrCodeViewProps) {
  const matrix = encodeShareQr(value);
  return <svg className={className} viewBox="0 0 29 29" shapeRendering="crispEdges" role="img" aria-label={label}>
    <rect width="29" height="29" fill="white"/>
    {matrix.flatMap((row, y) => row.map((dark, x) => dark
      ? <rect key={`${x}-${y}`} x={x + 4} y={y + 4} width="1" height="1" fill="#14284a"/>
      : null))}
  </svg>;
}
