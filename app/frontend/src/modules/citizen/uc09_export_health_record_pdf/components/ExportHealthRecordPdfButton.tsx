import { Download } from "lucide-react";

export default function ExportHealthRecordPdfButton() {
  return (
    <button
      type="button"
      className="health-print-button"
      onClick={() => window.print()}
    >
      <Download size={17} />
      In / lưu PDF
    </button>
  );
}
