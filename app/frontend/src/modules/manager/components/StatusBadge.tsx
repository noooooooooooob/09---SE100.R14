
type StatusVariant =
  | "positive"
  | "warning"
  | "negative"
  | "neutral"
  | "risk-3"
  | "risk-4";

interface StatusBadgeProps {
  label: string;
  variant?: StatusVariant;
}

export default function StatusBadge({
  label,
  variant = "neutral",
}: StatusBadgeProps) {
  return (
    <span className={`manager-status ${variant}`}>
      {label}
    </span>
  );
}
