# Sổ sức khỏe điện tử và khám sàng lọc định kỳ

Đồ án môn **SE100.R14 – Nhóm 09**. Hệ thống nối quy trình đặt lịch của Người dân, quá trình khám của Bác sĩ và công tác điều phối, giám định, tổng hợp của Quản lý.

## Thành viên và quá trình đóng góp

Hồ sơ thiết kế ghi nhận **Nguyễn Đỗ Gia Bảo, Lương Xuân Bảo, Lý Thế An, Lê Văn An và Trịnh Quang Anh**. Bảng dưới dùng tên tác giả xuất hiện trong lịch sử Git để dễ đối chiếu commit. [Hồ sơ thiết kế dữ liệu](deliverables/design/5-Thiet-ke-du-lieu.docx) · [Workbook OOAD](OOAD_Nhom09_cap_nhat_theo_project.xlsx)

| Tác giả trên Git | Đóng góp và mốc chính | Minh chứng |
| --- | --- | --- |
| `Bảo Nguyễn` | Thiết lập phân quyền ban đầu và cấu trúc thư mục theo nghiệp vụ. | [9df9b7e](https://github.com/noooooooooooob/09---SE100.R14/commit/9df9b7e), [ea0aab2](https://github.com/noooooooooooob/09---SE100.R14/commit/ea0aab2) |
| `noooooooooooob` | Xây dựng luồng đăng nhập, đăng ký và phân hệ Người dân. Tích hợp các nhánh chức năng, hoàn thiện giao diện Người dân và cấu hình triển khai backend. | [PR #3](https://github.com/noooooooooooob/09---SE100.R14/pull/3), [PR #15](https://github.com/noooooooooooob/09---SE100.R14/pull/15), [PR #28](https://github.com/noooooooooooob/09---SE100.R14/pull/28), [PR #29](https://github.com/noooooooooooob/09---SE100.R14/pull/29) |
| `lxbb0806` | Làm tổng quan và hồ sơ Người dân, giao diện lịch khám, tiếp nhận và các bước khám của Bác sĩ. Bổ sung tra cứu hồ sơ chia sẻ QR/OTP, tải ảnh QR hẹn khám, giao diện đăng ký và hồ sơ tài khoản Quản lý. | [PR #6](https://github.com/noooooooooooob/09---SE100.R14/pull/6), [f91a489](https://github.com/noooooooooooob/09---SE100.R14/commit/f91a489), [PR #20](https://github.com/noooooooooooob/09---SE100.R14/pull/20), [PR #27](https://github.com/noooooooooooob/09---SE100.R14/pull/27) |
| `lythean2508` | Xây dựng danh mục gói khám UC04 và backend Bác sĩ UC10–UC16, tích hợp giao diện, hoàn thiện kết quả cận lâm sàng theo kiểu dữ liệu, thu hồi phiên đăng nhập và hướng dẫn demo. Đồng bộ giao diện đăng nhập với ba phân hệ. | [4181a3a](https://github.com/noooooooooooob/09---SE100.R14/commit/4181a3a), [PR #9](https://github.com/noooooooooooob/09---SE100.R14/pull/9), [PR #24](https://github.com/noooooooooooob/09---SE100.R14/pull/24), [PR #25](https://github.com/noooooooooooob/09---SE100.R14/pull/25), [PR #26](https://github.com/noooooooooooob/09---SE100.R14/pull/26) |
| `LeVanAn` | Xây dựng màn giám định và báo cáo, hoàn thiện quản lý ca khám, đối tượng áp dụng gói khám, phân quyền theo trạm, quyết toán và theo dõi nguy cơ. | [dadbd2e](https://github.com/noooooooooooob/09---SE100.R14/commit/dadbd2e), [6e44e98](https://github.com/noooooooooooob/09---SE100.R14/commit/6e44e98), [0089f9f](https://github.com/noooooooooooob/09---SE100.R14/commit/0089f9f), [794813a](https://github.com/noooooooooooob/09---SE100.R14/commit/794813a) |
| `Ziewyyyy` | Phát triển giao diện lịch hẹn, quản lý tài khoản bác sĩ, gói khám và chỉ tiêu. Bổ sung điều phối lịch, danh mục chỉ định và cải thiện đối chiếu chi phí, báo lỗi khi giám định. | [88dc537](https://github.com/noooooooooooob/09---SE100.R14/commit/88dc537), [PR #5](https://github.com/noooooooooooob/09---SE100.R14/pull/5), [0b6fc25](https://github.com/noooooooooooob/09---SE100.R14/commit/0b6fc25), [PR #23](https://github.com/noooooooooooob/09---SE100.R14/pull/23) |

## Các mốc phát triển

| Giai đoạn | Kết quả |
| --- | --- |
| 02–06/12/2026 | Khởi tạo repository, phân quyền, đăng nhập và đăng ký. Hoàn thành phần đầu của hồ sơ Người dân, danh mục gói khám và màn lịch hẹn. |
| 07–15/12/2026 | Phát triển đặt lịch và điều phối, khung màn Quản lý, giám định, báo cáo, giao diện lịch khám và tiếp nhận của Bác sĩ. |
| 16–20/12/2026 | Tích hợp quy trình khám UC10–UC16, mở rộng quản lý ca khám và chỉ tiêu. Hoàn thiện phân quyền theo trạm, nguy cơ, giám định và quyết toán nội bộ. |
| 26–27/12/2026 | Bổ sung chia sẻ QR/OTP, tải ảnh QR, chỉ định cận lâm sàng và thu hồi phiên. Hoàn thiện tài liệu demo, giao diện đăng nhập, hồ sơ Quản lý và cấu hình triển khai backend. |

[Lịch sử `master`](https://github.com/noooooooooooob/09---SE100.R14/commits/master/) · [Các pull request đã merge](https://github.com/noooooooooooob/09---SE100.R14/pulls?q=is%3Apr+is%3Amerged)

## Phân hệ và luồng liên vai trò

| Vai trò | Chức năng |
| --- | --- |
| **Người dân** | Đăng ký tài khoản, quản lý hồ sơ, tìm gói khám phù hợp, đặt hoặc đổi/hủy lịch, xuất trình QR hẹn khám, xem Sổ sức khỏe và chia sẻ bằng QR/OTP. |
| **Bác sĩ** | Xem lịch hôm nay, tiếp nhận bằng QR/CCCD, tra cứu tiền sử, nhập sinh hiệu và kết quả cận lâm sàng, xác nhận nguy cơ và kết luận, kê đơn, lập hồ sơ chuyển tuyến, tư vấn và hẹn tái khám. |
| **Quản lý** | Quản lý tài khoản bác sĩ, chỉ định, gói khám, chỉ tiêu và ca khám. Điều phối lịch, giám định hồ sơ, phê duyệt quyết toán, theo dõi nguy cơ và lập báo cáo. |

1. Quản lý thiết lập gói khám, chỉ tiêu và ca có bác sĩ phụ trách.
2. Người dân chọn gói, đặt ca và nhận phiếu đăng ký kèm mã QR.
3. Bác sĩ tiếp nhận, tạo phiếu khám, ghi kết quả và hoàn tất lượt khám.
4. Người dân xem kết quả đã công bố trong Sổ sức khỏe. Quản lý đối chiếu các phiếu hoàn tất theo đợt giám định.
5. Quản lý tổng hợp kinh phí, theo dõi người có nguy cơ và xem báo cáo theo phạm vi được cấp.

Kết nối đối soát BHYT của bản demo có chế độ mô phỏng. Các thao tác gửi hồ sơ ra hệ thống bên ngoài cần cấu hình tích hợp tương ứng.

## Mã nguồn và tài liệu

| Thành phần | Vị trí |
| --- | --- |
| Frontend React, TypeScript và Vite | [app/frontend](app/frontend/) |
| Backend Java 21, Spring Boot, Spring Security và PostgreSQL | [app/backend](app/backend/) |
| Migration Flyway | [db/migration](app/backend/src/main/resources/db/migration/) |
| Phân tích và truy vết yêu cầu | [Workbook OOAD](OOAD_Nhom09_cap_nhat_theo_project.xlsx) · [Mô hình use case](2.%20Mô%20hình%20Use%20case%20-%20cập%20nhật%20theo%20project.docx) |
| Thiết kế | [Kiến trúc](deliverables/design/4-Thiet-ke-kien-truc.docx) · [Dữ liệu](deliverables/design/5-Thiet-ke-du-lieu.docx) · [Giao diện](deliverables/design/6-Thiet-ke-giao-dien.docx) |
| Kịch bản trình diễn | [Hướng dẫn demo từng bước có ảnh](deliverables/demo/Huong-dan-demo-tung-buoc-anh-web-rong.docx) |

## Chạy dự án

Chuẩn bị **JDK 21**, **Node.js 22.12 trở lên** và quyền kết nối PostgreSQL. Với database cục bộ mới, khởi tạo lược đồ nền của nhóm trước khi chạy các migration Flyway.

**Backend** — cấu hình `DB_PASSWORD` và `JWT_SECRET` trong Run Configuration hoặc biến môi trường. Có thể cấu hình `SPRING_DATASOURCE_URL` và `SPRING_DATASOURCE_USERNAME` khi dùng database khác. `PORT` mặc định là `8081`. `FRONTEND_ORIGIN` cần khớp địa chỉ frontend.

```powershell
cd app/backend
.\mvnw.cmd spring-boot:run
```

**Frontend** — chạy ở một cửa sổ terminal khác. Nếu backend đổi địa chỉ, đặt `VITE_API_BASE_URL` cho frontend.

```powershell
cd app/frontend
npm ci
npm run dev
```

Mở [http://localhost:5173](http://localhost:5173). Tài khoản đăng nhập sẽ được chuyển đến đúng phân hệ.

### Kiểm thử

```powershell
# Trong app/backend, với cấu hình database kiểm thử
.\mvnw.cmd test

# Trong app/frontend
npm test
npm run lint
npm run build
```

Kịch bản tích hợp dùng dữ liệu mẫu gồm hai lượt tiếp nhận, một lượt kê đơn và hẹn tái khám, một lượt lập hồ sơ chuyển tuyến. Sau khi hoàn tất, đối chiếu kết quả trong Sổ sức khỏe Người dân và Giám định Quản lý. Các bài kiểm thử PostgreSQL theo cấu hình dự án dùng database cục bộ và có thể bật bằng `RUN_MANAGER_DB_CHECK=true` và `RUN_CATALOG_DB_CHECK=true`.

Trong lượt rà soát ngày 27/12/2026, bản làm việc cục bộ đạt 68 bài backend và 13 bài frontend. Kịch bản tích hợp kiểm tra đường đi từ đặt lịch, tiếp nhận và hoàn tất phiếu đến giám định, quyết toán nội bộ và báo cáo.

Khi kiểm tra kết nối Supabase, dùng thông số từ Dashboard của dự án và giới hạn số kết nối của ứng dụng theo môi trường chạy. [Hướng dẫn kết nối PostgreSQL của Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres)
