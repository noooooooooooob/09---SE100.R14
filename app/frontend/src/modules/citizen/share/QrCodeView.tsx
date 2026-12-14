import { encodeShareQr } from "./qrCode";

interface QrCodeViewProps {
  value: string;
  label: string;
  className?: string;
}

export default function QrCodeView({ value, label, className }: QrCodeViewProps) {
  const matrix = encodeShareQr(value);
  return <svg className={className} viewBox="0 0 25 25" role="img" aria-label={label}>
    <rect width="25" height="25" fill="white"/>
    {matrix.flatMap((row, y) => row.map((dark, x) => dark
      ? <rect key={`${x}-${y}`} x={x + 2} y={y + 2} width="1" height="1" fill="#14284a"/>
      : null))}
  </svg>;
}
