# Nhận xét phản biện báo cáo PTTKHT

Đề tài: Phân tích và thiết kế hệ thống quản lý các cuộc thi của sinh viên Học viện KTMM (98 trang).

Phạm vi đã soát: toàn bộ phần chữ, biểu đồ hoạt động, use case, biểu đồ miền, tuần tự, triển khai, gói, lớp, ERD. Các ảnh giao diện (Hình 5-14 đến 5-29) chưa soi chi tiết từng màn hình.

**Đánh giá chung (ước lượng của người phản biện): khoảng 6–6,5/10.** Báo cáo đủ mục, viết dài, nhưng các phần không khớp nhau. Đọc riêng từng chương thì ổn, đặt cạnh nhau thì mâu thuẫn. Với môn này, tính nhất quán giữa yêu cầu → phân tích → thiết kế → CSDL là thứ bị chấm nặng nhất.

---

## 1. Lỗi nghiêm trọng (phải sửa trước)

### 1.1. Phạm vi hệ thống tự mâu thuẫn

| Chỗ này nói | Chỗ kia nói |
|---|---|
| 2.2: hệ thống "tự động hóa chấm điểm trắc nghiệm và CTF"; 2.3: có "Module chấm điểm tự động"; sinh viên "nộp bài" trên hệ thống | 5.1.3: "Hệ thống không tích hợp module làm bài thi trực tuyến", chỉ là cổng thông tin; điểm do hệ thống ngoài chấm |
| Từ điển có "Bài dự thi (Submission)"; Hình 4-5 giám khảo tải tệp nén bài thi từ File Storage; có bảng `tbl_bai_thi` | Không có use case "Nộp bài dự thi" nào. Bài thi NCKH từ đâu chui vào hệ thống? |
| UC Tổng hợp điểm bước 3: hệ thống **kéo** điểm từ server ngoài, do BTC bấm nút | 5.4: điểm được **đẩy** về qua webhook và bảng xếp hạng **tự** tính lại sau mỗi lần ghi điểm |

**Sửa:** viết lại mục 2.3 thành bảng "Trong phạm vi / Ngoài phạm vi" và giữ đúng nó đến trang cuối. Đề xuất: hệ thống quản lý vòng đời cuộc thi, **có** nhận bài nộp dạng tệp (NCKH, ý tưởng), **không** tổ chức làm bài trực tuyến, điểm CTF/lập trình lấy từ hệ thống ngoài.

### 1.2. Khảo sát hiện trạng không phải là khảo sát

- Không có phương pháp (phỏng vấn ai, phiếu hỏi bao nhiêu người, tài liệu/quy chế nào), không có số liệu, không mô tả quy trình hiện tại (AS-IS).
- Mục 2.1 viết rằng các nền tảng ngoài "chủ động đẩy điểm về hệ thống quản lý trung tâm", trong khi hệ thống trung tâm đó chính là thứ đang đề xuất, chưa tồn tại. Đây là mô tả giải pháp đặt trong phần hiện trạng.
- Giả định tích hợp sai về kỹ thuật: SEB (Safe Exam Browser) là trình duyệt khóa máy, không chấm điểm; Codeforces chỉ có API để kéo dữ liệu, không có webhook; CTFd có REST API nhưng không tự đẩy điểm cuối kỳ nếu không viết plugin. Toàn bộ thiết kế "Webhook Listener" đang dựa trên giả định chưa kiểm chứng.

**Sửa:** phỏng vấn 1–2 người từng tổ chức cuộc thi ở Học viện (CLB, khoa), vẽ quy trình hiện tại, liệt kê vấn đề kèm bằng chứng. Phần tích hợp đổi thành: kéo qua API theo lịch hoặc theo lệnh BTC, kèm phương án dự phòng nhập file CSV.

### 1.3. Trạng thái dùng lung tung, không có biểu đồ trạng thái

Cuộc thi có ít nhất 10 tên trạng thái khác nhau rải trong báo cáo: Bản nháp, Chờ bắt đầu, Đang diễn ra, Mở cổng nhập điểm, Đã chấm xong, Đã công bố - Chờ phúc khảo, Đã kết thúc, Khóa vĩnh viễn, Đã kết thúc - Khóa dữ liệu. Trong khi CSDL chỉ có 4: `BAN_NHAP, DANG_MO, DA_DONG, DA_KHOA`.

- UC Công bố kết quả: bước 5 đặt trạng thái "Đã kết thúc", phần yêu cầu đặc biệt ngay bên dưới lại ghi "Đã công bố - chờ phúc khảo".
- Hồ sơ: UC có "Yêu cầu cập nhật" nhưng CSDL chỉ có `CHO_DUYET, DA_DUYET, TU_CHOI`.
- Bài thi: UC dùng "Đã đồng bộ điểm", "Đã hoàn thành chấm", "Đang phúc khảo"; CSDL có `DA_NOP, HOP_LE, DANG_CHAM, DA_CHAM`.

**Sửa:** vẽ 3 biểu đồ trạng thái (CuocThi, HoSoDangKy, DonKhieuNai), sau đó tìm-thay-thế toàn bộ báo cáo theo đúng tên trong biểu đồ. Đây là việc đáng làm nhất trong 3 tuần.

### 1.4. CSDL vi phạm chuẩn hóa và thiếu bảng cho chính các yêu cầu đã nêu

- `dsThanhVien TEXT` chứa danh sách userID cách nhau dấu phẩy (ERD lại ghi JSON): vi phạm 1NF, trong khi 5.8.3 khẳng định "tuân thủ chuẩn hóa". Hệ quả: không đặt được khóa ngoại, không kiểm tra được "sinh viên đã đăng ký chưa" cho thành viên đội, và không dựng được "hồ sơ năng lực" (mục tiêu ở 2.2) cho ai ngoài trưởng nhóm.
- `tongDiem`, `xepHang` nhét vào bảng hồ sơ đăng ký: dữ liệu dẫn xuất, lẫn hai khái niệm. `xepHang` kiểu VARCHAR. Điểm kiểu FLOAT trong khi yêu cầu "sai số bằng 0" (phải là DECIMAL).
- Thiếu bảng cho những thứ use case bắt buộc phải có:

| Yêu cầu trong báo cáo | Bảng cần có | Hiện trạng |
|---|---|---|
| Tiêu chí chấm động, tổng trọng số 100% | `tieu_chi`, và `diem_so.maTieuChi` | Không có |
| Phân công giám khảo, giám khảo chỉ thấy bài được giao | `phan_cong` | Không có |
| Ghi vết ai sửa điểm, điểm cũ/mới, lý do | `nhat_ky` | Không có |
| Chống ghi trùng điểm (idempotency), API key | `tich_hop` / cột mã giao dịch | Không có |
| Đội thi, thành viên | `doi_thi`, `thanh_vien_doi` | Bị gộp mất |
| Kết quả xử lý khiếu nại, minh chứng, lý do từ chối hồ sơ | cột/bảng tương ứng | Không có |

- `diem_so.createdBy` là khóa ngoại NOT NULL tới người dùng, nhưng điểm từ hệ thống ngoài thì không có người dùng nào.
- Mỗi người chỉ có một `vaiTro`: một giảng viên không thể vừa là BTC cuộc thi A vừa là giám khảo cuộc thi B. Vai trò BTC/BGK phải gắn theo từng cuộc thi.
- `tbl_cuoc_thi` thiếu người tạo, thể lệ, hình thức cá nhân/đội, số thành viên tối đa. Thiếu UNIQUE(userID, maCuocThi).
- `NVARCHAR(MAX)` là cú pháp SQL Server, báo cáo lại chọn MySQL.
- Mục 4.2.1.e nhắc bảng `tbl_ket_qua_cuoc_thi`, bảng này không tồn tại trong thiết kế.

### 1.5. Thiết kế làm mất thông tin so với phân tích

Biểu đồ miền có `DoiThi` và `KetQuaCuocThi`; biểu đồ lớp thiết kế xóa cả hai rồi gọi đó là "nâng cấp". Thiết kế phải chi tiết hơn phân tích, không được ít hơn. Biểu đồ lớp thiết kế và ERD gần như là một hình: lớp nào cũng mang thuộc tính khóa ngoại (`maHoSo`, `userID`) song song với đường liên kết, tức là vẽ bảng dữ liệu rồi đặt tên là lớp.

---

## 2. Lỗi mô hình hóa UML

### Use case
- **Sai tác nhân:** Hình 3-2 (Quản lý tài khoản) vẽ Ban tổ chức, đặc tả ghi Admin. Hình 3-8 vẽ tác nhân tên "Hệ thống" (hệ thống không phải tác nhân của chính nó), đặc tả ghi BTC. Hình 3-10 có BTC và BGK, đặc tả chỉ có BTC. Chốt sổ: đặc tả là BTC, biểu đồ hoạt động đặt ở làn Quản trị viên. "Giảng viên" xuất hiện trong UC Xem danh sách nhưng không được định nghĩa là tác nhân.
- **Dùng sai include/extend:** "Tạo & quản lý cuộc thi" include "Tạo cuộc thi mới" là phân rã chức năng, không phải include. "Đăng ký" include "Đăng nhập" (đăng nhập là tiền điều kiện). "Nhập điểm" extend bởi "Xác nhận và gửi" (đó là bước bắt buộc của luồng chính). Xem/Sửa/Xóa extend "Quản lý cuộc thi" vẽ ngược bản chất.
- **Thiếu use case:** Đăng nhập/đổi mật khẩu, Nộp bài dự thi, Quản lý đội (mời, xác nhận thành viên), Hủy đăng ký, Xem hồ sơ năng lực, Cấu hình tích hợp. "Xem bảng điểm tổng hợp" và "Xem kết quả & xếp hạng" có trên biểu đồ tổng quát nhưng không có đặc tả.
- **Use case chồng lấn:** UC "Quản lý cuộc thi" (bước 3–5) làm lại việc của Công bố, Xử lý phúc khảo, Chốt sổ.
- "Cấu hình hệ thống" (băng thông, server) là việc quản trị hạ tầng, không phải ca sử dụng của phần mềm này. Tiền điều kiện của nó ("BTC đã tạo cuộc thi") còn ngược với biểu đồ hoạt động (cấu hình trước khi tạo).

### Đặc tả use case
- Tạo cuộc thi: hệ thống kiểm tra hợp lệ (bước 6) trước khi người dùng bấm Lưu (bước 7); không có luồng thay thế khi dữ liệu sai.
- Đăng ký: yêu cầu đặc biệt nhắc "kiểm tra điều kiện (bước 4)" nhưng bước 4 không kiểm tra gì. Thiếu luồng: đã đăng ký rồi, hết hạn, quá số thành viên, thành viên đã thuộc đội khác.
- Công bố: bước 2 "xác nhận không có khiếu nại" trong khi khiếu nại chỉ phát sinh sau công bố. Bước 3 cộng điểm thưởng sau khi đã xếp hạng mà không tính lại.
- Xử lý phúc khảo: BTC tự tay sửa điểm. Người tổ chức không nên là người chấm lại; cần giám khảo chấm phúc khảo, BTC chỉ duyệt.
- Chốt sổ: tiền điều kiện "Đã chấm xong" cho phép khóa dữ liệu khi chưa công bố. Mục 4.2.2 lại nói sau chốt sổ vẫn sửa được qua phúc khảo, trong khi chốt sổ yêu cầu hết đơn phúc khảo và tên trạng thái là "Khóa vĩnh viễn".
- Hậu điều kiện kiểu "Người dùng nắm bắt được thông tin" không phải trạng thái hệ thống.

### Biểu đồ hoạt động
- Một biểu đồ duy nhất cho cả 5 quy trình, không đánh số hình, không chú thích.
- Hồ sơ "Không hợp lệ" quay về Đăng ký vô hạn, không có nhánh kết thúc khi bị từ chối.
- Không có hoạt động "Tổ chức thi"; hệ thống ngoài tự dưng "Gửi dữ liệu điểm".
- Giám khảo "Xem bảng điểm tổng hợp" trước khi BTC "Tổng hợp điểm".

### Biểu đồ tuần tự
- Pha phân tích đã có Database, Repository, FileStorage: lẫn pha. Phân tích dùng lớp Biên – Điều khiển – Thực thể.
- Hình 4-6: màn hình gọi thẳng Repository, bỏ qua Controller, trái với kiến trúc 3 tầng tự tuyên bố. Ghi nhật ký (điểm cũ, điểm mới) nằm ngoài khối `alt` nên chạy cả khi bác bỏ đơn. Sửa điểm và ghi nhật ký không cùng giao dịch.
- Hình 4-2: lớp thực thể CuocThi tự gọi Database.
- Chỉ có 6/17 use case có biểu đồ phân tích, 3 có biểu đồ thiết kế. Mục 5.5.3 tên "Đồng bộ điểm" nhưng hình ghi "usecase nhập điểm".

### Kiến trúc
- Hình 5-2: mũi tên phụ thuộc vẽ ngược. Chữ viết "các gói khác phụ thuộc vào auth", hình vẽ auth → các gói khác. Thiếu gói thông báo, tích hợp, nhật ký dù phần cơ chế mô tả kỹ.
- "MVC với Controller, Service, Repository" là kiến trúc phân lớp, không phải MVC. Báo cáo cũng lẫn 3-tier (vật lý) với 3-layer (logic).
- Hình 5-1 không phải biểu đồ triển khai UML (không có node, artifact), thiếu hàng đợi tác vụ, máy chủ thư, SSO mà phần chữ có nhắc.
- "Khóa dữ liệu" ánh xạ sang "Transaction + Row-level lock" là sai: khóa hàng chỉ tồn tại trong một giao dịch, không làm dữ liệu thành chỉ đọc. "Giao diện ẩn nút" không phải cơ chế bảo mật. Cần kiểm tra trạng thái ở tầng nghiệp vụ, cộng trigger hoặc thu quyền ở CSDL.
- "Mô hình đa tiến trình" mô tả 3 "luồng" thực chất chỉ là các request HTTP thông thường.
- Biểu đồ miền: quan hệ NguoiDung–DoiThi viết là nhiều-nhiều, vẽ là 1 – 1..*. KetQuaCuocThi không nối với CuocThi.

---

## 3. Yêu cầu phi chức năng thiếu cơ sở

- "Sai số tính toán bằng 0" nhưng lưu FLOAT. "Gửi thông báo không quá 3 giây" nhưng thiết kế gửi qua hàng đợi bất đồng bộ.
- "Load balancing" ghi trong yêu cầu: đó là giải pháp, không phải yêu cầu.
- Hạ tầng 8 core, 32GB RAM, Kubernetes cho vài trăm sinh viên: không có phép tính tải nào để biện minh.
- Gửi mật khẩu tạm qua email, song song với SSO. Với đề tài của ngành An toàn thông tin, đây là điểm dễ bị hỏi nhất. Chọn một: SSO của Học viện, hoặc liên kết đặt mật khẩu dùng một lần.
- Sao lưu "mỗi 15–30 phút" không nêu RPO/RTO.

## 4. Lỗi trình bày

- Không có danh mục tài liệu tham khảo. Không có bảng phân công công việc.
- Đánh số bảng lệch: danh mục ghi Bảng 5-1 là `tbl_nguoi_dung`, trong bài Bảng 5-1 là bảng ánh xạ cơ chế; "6 bảng" nhưng đánh tới 5-7. Số trang một số hình trong danh mục lệch 1 trang.
- Từ điển thuật ngữ lặp "Quản trị viên" hai lần; chứa cả định nghĩa Use Case, Actor (không phải thuật ngữ nghiệp vụ).
- Lời nói đầu có hai câu thiếu vị ngữ ("Trong kỷ nguyên số, với sự phát triển…." và "Với những chính sách…"). Lỗi gõ: "iới hạn", "hiếu nại", "đăng kí/đăng ký". Chú thích "Hình biểu đồ…" thừa chữ.
- Chêm tiếng Anh không cần: update, end users, overall system architecture.
- Kết luận tự nhận "hoàn chỉnh"; nên viết đúng mức.
- Mục 5.7 gọi 4.1.2 là "biểu đồ lớp phân tích" (đó là biểu đồ miền). ERD lúc gọi là "cấu trúc vật lý", lúc gọi là "mức logic".

---

## 5. Đề xuất phát triển thêm

Chọn 3–4 mục, không làm hết. Xếp theo tỷ lệ điểm cộng trên công sức:

1. **Biểu đồ trạng thái** cho CuocThi, HoSoDangKy, DonKhieuNai. Rẻ, và chữa luôn lỗi 1.3.
2. **Ma trận truy vết**: mỗi use case ↔ biểu đồ tuần tự ↔ lớp ↔ bảng ↔ màn hình. Một trang, chứng minh được tính nhất quán.
3. **Mô hình chấm điểm đầy đủ**: tiêu chí có trọng số, nhiều giám khảo một bài, lấy trung bình, lệch quá ngưỡng thì thêm giám khảo thứ ba. Đây là nghiệp vụ thật của thi NCKH.
4. **Chấm ẩn danh và xung đột lợi ích**: giám khảo không thấy tên đội (mã phách), giảng viên hướng dẫn không được phân công chấm đội mình.
5. **Điểm nhấn đúng ngành ATTT**: nhật ký thay đổi điểm dạng chuỗi băm (bản ghi sau chứa hash bản ghi trước) để phát hiện sửa lén; giấy chứng nhận có mã QR/chữ ký số để tra cứu. Thêm một bảng phân tích mối đe dọa (STRIDE) cho luồng nhận điểm và sửa điểm.
6. **Kiểm chứng thiết kế**: viết script DDL chạy thật trên MySQL, nạp dữ liệu mẫu, viết câu truy vấn xếp hạng có xử lý đồng điểm. Chứng minh CSDL dùng được, không cần viết ứng dụng.
7. **Luồng lập đội**: trưởng nhóm mời, thành viên xác nhận, rồi mới gửi hồ sơ.

Không nên làm: Kubernetes, microservice, AI "phân tích thông minh". Kết luận hiện đang hứa những thứ này mà không có căn cứ.

---

## 6. Kế hoạch 3 tuần, 3 người

| | Người A – Yêu cầu | Người B – Hành vi | Người C – Dữ liệu & kiến trúc |
|---|---|---|---|
| **Tuần 1** | Phỏng vấn, viết lại 2.1–2.3 (hiện trạng, bảng phạm vi). Vẽ lại use case tổng quát, sửa tác nhân, bỏ include/extend sai | 3 biểu đồ trạng thái. Tách biểu đồ hoạt động thành 5 hình theo 5 quy trình | Biểu đồ miền mới (thêm TieuChi, PhanCong, ThanhVienDoi, NhatKy; sửa bội số) |
| **Tuần 2** | Viết lại đặc tả ~14 use case theo trạng thái mới, thêm Nộp bài, Quản lý đội, Xem hồ sơ năng lực | Biểu đồ tuần tự phân tích (B-C-E) cho 6 use case chính; tuần tự thiết kế cho 4 | Biểu đồ lớp thiết kế, ERD chuẩn 3NF, từ điển dữ liệu, script DDL chạy được. Sửa biểu đồ gói, triển khai |
| **Tuần 3** | Yêu cầu phi chức năng đo được; tài liệu tham khảo; soát chính tả, đánh số hình bảng | Ma trận truy vết; bổ sung màn hình còn thiếu (Admin, gửi phúc khảo, xem kết quả) | Dữ liệu mẫu + truy vấn xếp hạng; 1–2 mục nâng cao ở phần 5 |

Hai ngày cuối tuần 3: cả ba đọc chéo, mỗi người kiểm phần của người khác theo ma trận truy vết. Mọi tên trạng thái, tên tác nhân, tên bảng phải khớp từng chữ.

Thứ tự bắt buộc: chốt phạm vi (1.1) và biểu đồ trạng thái (1.3) xong trong 3 ngày đầu, vì mọi phần khác phụ thuộc vào hai thứ này.
