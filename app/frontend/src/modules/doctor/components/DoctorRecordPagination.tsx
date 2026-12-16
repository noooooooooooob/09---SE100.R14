interface DoctorRecordPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function DoctorRecordPagination({ page, totalPages, onPageChange }: DoctorRecordPaginationProps) {
  if (totalPages < 2) return null;

  return (
    <nav className="doctor-record-pagination" aria-label="Phân trang">
      <button type="button" disabled={page === 0} onClick={() => onPageChange(page - 1)}>Trang trước</button>
      <span>Trang {page + 1}/{totalPages}</span>
      <button type="button" disabled={page + 1 >= totalPages} onClick={() => onPageChange(page + 1)}>Trang sau</button>
    </nav>
  );
}
