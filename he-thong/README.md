# Hệ thống quản lý cuộc thi sinh viên

Backend Node.js (Express, SQLite có sẵn trong Node, JWT) và giao diện web một trang, không cần bước build.

## Chạy

Cần Node.js 22.5 trở lên (đã thử trên Node 24).

```bash
npm install
npm run seed
npm start
```

Mở http://localhost:3000. `npm run seed` nạp dữ liệu mẫu, chỉ chạy khi CSDL còn trống. Muốn làm lại từ đầu: xóa `data.db` rồi chạy lại.

Tài khoản mẫu (mật khẩu chung nằm ở đầu tệp `seed.js`):

| Email | Vai trò |
|---|---|
| admin@kma.local | Quản trị viên |
| btc@kma.local | Cán bộ, Ban tổ chức của 5 cuộc thi mẫu (cuộc thi "Sinh viên với ATTT" chốt điểm được ngay) |
| gk1, gk2, gk3 @kma.local | Cán bộ, giám khảo |
| at200301 … at200309 | Sinh viên; tài khoản và mật khẩu đều là mã SV viết thường (đăng nhập bằng sv1 … sv9 @kma.local cũng được) |

Kiểm thử trọn luồng nghiệp vụ: `npm test`.

## Cấu trúc

| Tệp | Nội dung |
|---|---|
| `schema.sql` | 12 bảng và 6 trigger khóa dữ liệu sau chốt sổ |
| `server.js` | Toàn bộ API |
| `seed.js` | Dữ liệu mẫu |
| `test.js` | Kiểm thử từ tạo cuộc thi đến chốt sổ |
| `public/` | Giao diện: `index.html`, `style.css`, `app.js` |

## Quy tắc nghiệp vụ chính

- Vai trò: tài khoản có loại Admin, Cán bộ, Sinh viên. Cán bộ tạo cuộc thi thì là Ban tổ chức của cuộc thi đó; được phân công chấm bài nào thì là giám khảo của bài đó.
- Trạng thái cuộc thi: Bản nháp → Mở đăng ký → Đóng đăng ký → Đang thi → Đang chấm → Đã công bố → Đã khóa. Ba bước giữa tự chuyển theo mốc thời gian, Ban tổ chức cũng có thể chuyển sớm.
- Điểm một bài = tổng theo tiêu chí của trung bình các giám khảo. Tổng điểm tối đa các tiêu chí phải bằng 100.
- Hồ sơ: Chờ duyệt → Đã duyệt / Từ chối (ghi lý do) / Đã rút. Trưởng nhóm tự sửa hồ sơ khi còn chờ duyệt và còn hạn đăng ký; bị từ chối thì đăng ký lại.
- Phúc khảo: Ban tổ chức bác bỏ hoặc cho chấm lại (đều ghi phản hồi). Cho chấm lại thì giám khảo được mở quyền chấm; giám khảo cuối cùng gửi lại điểm thì xếp hạng tự tính lại.
- Chốt sổ: trigger ở CSDL chặn mọi thêm, sửa, xóa trên bảng điểm và kết quả.
- Nhật ký: mỗi bản ghi chứa SHA-256 nối với bản ghi trước; trang Quản trị báo nếu nhật ký bị sửa.

## Trợ lý AI (tùy chọn)

Khung "Trợ lý" ở góc phải trả lời câu hỏi về cuộc thi, hồ sơ và kết quả của người đang đăng nhập. Trợ lý chỉ đọc: máy chủ tự gom đúng những dữ liệu người hỏi được xem rồi gửi cho mô hình, mô hình không gọi công cụ và không ghi gì vào CSDL.

Cài đặt:

1. Sao chép `.env.example` thành `.env`.
2. Điền `AI_API_KEY` (khóa Gemini lấy ở Google AI Studio) và `AI_MODEL`. Muốn chạy không cần mạng thì dùng khối cấu hình Ollama trong tệp đó.
3. Khởi động lại `npm start`.

Không có `.env` thì hệ thống vẫn chạy bình thường, khung trợ lý báo "Trợ lý chưa được cấu hình". Mỗi tài khoản hỏi tối đa 20 câu một giờ.

Gói miễn phí của Gemini có thể dùng dữ liệu gửi lên để cải thiện sản phẩm: chỉ dùng với dữ liệu mẫu.

Mã nằm ở phần "Trợ lý AI" cuối `server.js` (`dungNguCanh`, `POST /api/chat`) và phần "Trợ lý AI" trong `public/app.js`.

## Chưa làm

- Đăng nhập SSO của trường (nút Office 365 trong bản vẽ giao diện).
- Gửi email thông báo.
- Ảnh bìa cuộc thi: đang dùng ô màu theo loại hình.
- Phân công giám khảo tự động chia đều.
- Đặt biến môi trường `JWT_SECRET` khi chạy thật; nếu không, mỗi lần khởi động lại phải đăng nhập lại.
