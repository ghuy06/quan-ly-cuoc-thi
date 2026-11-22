# Kế hoạch 2 tuần cho 4 người: hoàn thiện báo cáo và làm slide

Hiện trạng: hệ thống đã chạy được, báo cáo Word 61 trang đã có bản đầy đủ nhưng còn chỗ trống phải điền, chưa có slide. Việc còn lại là **điền thông tin thật, kiểm tra, làm slide, và hiểu đủ sâu để bảo vệ**.

"Ngày 1" là ngày bắt đầu. Kế hoạch tính 10 ngày làm việc, 4 ngày còn lại là dự phòng và buổi tập.

## 1. Phân vai

| | Người 1: Yêu cầu và trưởng nhóm | Người 2: Phân tích | Người 3: Thiết kế và dữ liệu | Người 4: Hệ thống và kiểm thử |
|---|---|---|---|---|
| **Báo cáo** | Chương 1, 2, 3 (khảo sát, phạm vi, 22 đặc tả ca sử dụng) | Chương 4 (mô hình miền, trạng thái, tuần tự phân tích) | Chương 5 (kiến trúc, cơ sở dữ liệu, API) và Chương 7 (ma trận truy vết) | Chương 6, 8 (cài đặt, kiểm thử, kết luận), tài liệu tham khảo |
| **Việc chung** | Tổng hợp, định dạng Word lần cuối, bìa, phụ lục phân công | Vẽ lại 3 biểu đồ hoạt động bằng draw.io | Đối chiếu bảng, cột, API trong báo cáo với mã nguồn | Chuẩn bị dữ liệu và máy chạy demo |
| **Slide** | Slide 1–6 | Slide 7–9 | Slide 10–12 | Slide 13–17, khung mẫu và ghép file |
| **Demo** | Phần sinh viên | Phần Ban tổ chức: duyệt và phân công | Phần giám khảo, phúc khảo, chốt sổ | Phần quản trị, nhật ký, dẫn dắt chung |

Mỗi người là **chủ của phần mình** nhưng phải đọc hết phần của ba người còn lại. Giảng viên có thể hỏi bất kỳ ai về bất kỳ phần nào.

Trang bìa báo cáo gốc ghi 5 tên, nay là 4 người; sửa bìa và bảng phân công cho khớp.

## 2. Việc từng người, chi tiết

### Người 1: Yêu cầu và trưởng nhóm

| Việc | Cách làm | Xong khi |
|---|---|---|
| Khảo sát thật (mục 2.1.1) | Phỏng vấn ít nhất 3 người: 1 người từng làm ban tổ chức, 1 giảng viên từng chấm, 1–2 sinh viên từng dự thi. Hỏi theo bảng 2-1. Ghi lại ngày, tên, ý chính | Điền số liệu thật vào chỗ tô vàng; phiếu hỏi và ghi chú đưa vào phụ lục |
| Sửa bảng 2-2 theo khảo sát | Nếu người được hỏi nêu vấn đề khác với 8 dòng hiện có thì thêm, sửa | Mỗi vấn đề trỏ tới một ca sử dụng |
| Đọc lại 22 đặc tả ca sử dụng | Mở hệ thống, tự làm từng ca sử dụng, đối chiếu từng bước với đặc tả | Không bước nào trong đặc tả mà hệ thống không làm được |
| Bìa, phụ lục, tài liệu tham khảo | Điền tên, giảng viên, ngày; thêm giáo trình của môn; bảng phân công theo thực tế | Hết chỗ tô vàng |
| Tổng hợp lần cuối | Nhận phần của 3 người, định dạng Word, cập nhật mục lục (F9), đọc soát chính tả | Một tệp Word, một tệp PDF |
| Quản lý tiến độ | Họp 15 phút mỗi ngày; theo dõi bảng ở mục 5 | |

### Người 2: Phân tích

| Việc | Cách làm | Xong khi |
|---|---|---|
| Vẽ lại 3 biểu đồ hoạt động | Hiện do công cụ tự xếp nên các làn lệch. Vẽ lại bằng draw.io, 5 làn theo bên tham gia, đúng nội dung hình 3-1, 3-2, 3-3 | Xuất PNG, thay vào Word |
| Soát biểu đồ trạng thái | Đối chiếu với mã nguồn (`CHUYEN` và các hàm duyệt, khiếu nại trong `server.js`) | Mọi mũi tên trên hình có trong mã, và ngược lại |
| Soát biểu đồ tuần tự phân tích | Mỗi thông điệp trên hình phải là việc hệ thống thật sự làm | Không có thông điệp thừa |
| Mô hình miền | Kiểm tra bội số (1, 0..1, 0..*) khớp với ràng buộc trong `schema.sql` | Đã đối chiếu từng quan hệ |
| Viết slide 7–9 | Vòng đời cuộc thi, một ca sử dụng tiêu biểu (UC19 phúc khảo), mô hình miền và tuần tự | 3 slide, mỗi slide một hình |

### Người 3: Thiết kế và dữ liệu

| Việc | Cách làm | Xong khi |
|---|---|---|
| Đối chiếu từ điển dữ liệu | Mở `schema.sql`, so từng bảng, cột, kiểu, ràng buộc với các bảng 5-3 đến 5-15 | Báo cáo và `schema.sql` giống nhau từng chữ |
| Đối chiếu danh sách API | So bảng 5-16 với các `app.get/post/put` trong `server.js` | Không thiếu, không thừa |
| Chạy thử cơ sở dữ liệu | Mở `data.db` bằng DB Browser for SQLite, tự viết 3 truy vấn: xếp hạng một cuộc thi, danh sách giám khảo chưa gửi điểm, đơn phúc khảo còn tồn. Đưa vào chương 5 | Truy vấn chạy ra kết quả |
| Thử trigger khóa dữ liệu | Chốt sổ một cuộc thi rồi tự gõ UPDATE vào `diem_so` để thấy bị từ chối; chụp ảnh | Có ảnh minh họa cho mục 5.2 |
| Ma trận truy vết (Chương 7) | Cập nhật số hình, số bảng sau khi Người 2 thay biểu đồ | Mọi số hình trong bảng đúng |
| Viết slide 10–12 | Kiến trúc và công nghệ; ba cơ chế (khóa dữ liệu, nhật ký chuỗi băm, chống ghi trùng); ERD | 3 slide |

### Người 4: Hệ thống và kiểm thử

| Việc | Cách làm | Xong khi |
|---|---|---|
| Chuẩn bị dữ liệu demo | Xem rủi ro 1 và 2 ở mục 6. Viết kịch bản đặt lại dữ liệu để demo luôn chạy được | Một lệnh đưa hệ thống về trạng thái demo |
| Chạy `npm test` và tự thêm 2 tình huống | Chọn 2 tình huống chưa có (ví dụ: sinh viên rút hồ sơ rồi đăng ký lại; đổi mật khẩu sai) | Kiểm thử tăng lên, cập nhật bảng 6-2 |
| Thử trên 2 máy khác | Chép thư mục sang máy khác, làm theo mục 6.2. Ghi lại mọi chỗ vấp | Máy lạ chạy được trong 5 phút |
| Chương 6 và 8 | Viết lại theo kết quả thật. Ghi trung thực những gì chưa làm | |
| Khung slide | Chọn mẫu, màu đỏ trắng theo nhận diện, chữ không dưới 20pt; ghép slide của cả nhóm | Một tệp .pptx thống nhất |
| Slide 13–17 | Demo, kiểm thử, truy vết, hạn chế và hướng phát triển, kết luận | 5 slide |

## 3. Lịch theo ngày

| Ngày | Người 1 | Người 2 | Người 3 | Người 4 | Cả nhóm |
|---|---|---|---|---|---|
| **1** | Chốt phân công; lên lịch phỏng vấn | Học hệ thống: chạy, đăng nhập 4 vai trò | Học hệ thống: đọc `schema.sql` | Học hệ thống: đọc `server.js`; chạy `npm test` | Họp 1 giờ: xem nhau chạy hệ thống; thống nhất tên thành viên, giảng viên |
| **2** | Phỏng vấn lần 1 | Bắt đầu vẽ lại biểu đồ hoạt động | Đối chiếu từ điển dữ liệu | Viết kịch bản đặt lại dữ liệu demo | |
| **3** | Phỏng vấn lần 2, 3 | Vẽ xong 3 biểu đồ hoạt động | Đối chiếu API | Thử trên máy khác | |
| **4** | Điền mục 2.1; sửa bảng 2-2 | Soát biểu đồ trạng thái, tuần tự | Truy vấn và thử trigger | Thêm 2 tình huống kiểm thử | |
| **5** | Tự làm 22 ca sử dụng, sửa đặc tả | Soát mô hình miền | Cập nhật chương 5 | Viết chương 6 | **Mốc 1:** nộp phần báo cáo của mình; chéo đọc |
| **6–7** | Cuối tuần: nghỉ hoặc bù việc trễ | | | | |
| **8** | Ghép báo cáo bản 1 | Viết slide 7–9 | Viết slide 10–12 | Dựng khung slide; viết slide 13–17 | Họp: chốt dàn ý slide |
| **9** | Viết slide 1–6; định dạng Word | Soạn lời thoại slide 7–9 | Soạn lời thoại slide 10–12 | Ghép slide; soạn lời thoại 13–17 | **Mốc 2:** có đủ slide bản 1 |
| **10** | Đọc soát báo cáo, sửa lỗi chính tả | Chéo đọc chương 5–6 | Chéo đọc chương 3–4 | Chéo đọc chương 1–2, 7–8 | Mỗi người ghi lỗi tìm thấy cho chủ phần |
| **11** | Sửa lỗi; chốt Word và PDF | Sửa lỗi của mình | Sửa lỗi của mình | Sửa slide theo góp ý | **Mốc 3:** báo cáo bản cuối |
| **12** | Tập thuyết trình lần 1 | Tập lần 1 | Tập lần 1 | Tập lần 1 | Họp 2 giờ: chạy thử cả bài, bấm giờ |
| **13** | Tập hỏi đáp (mục 4) | Tập hỏi đáp | Tập hỏi đáp | Tập hỏi đáp; kiểm tra máy demo | Tập lần 2 có máy thật, máy chiếu |
| **14** | Dự phòng, in ấn nếu cần | | | | **Mốc 4:** nộp, hoặc đặt lại dữ liệu demo sáng hôm trình bày |

## 4. Slide và demo

### Dàn ý 17 slide (15–20 phút)

| # | Nội dung | Người | Thời gian |
|---|---|---|---|
| 1 | Bìa: đề tài, nhóm | 1 | 0:30 |
| 2 | Nội dung trình bày | 1 | 0:30 |
| 3 | Bối cảnh và vấn đề hiện tại (3 vấn đề mạnh nhất từ khảo sát) | 1 | 1:30 |
| 4 | Mục tiêu và phạm vi: bảng trong và ngoài phạm vi | 1 | 1:00 |
| 5 | Tác nhân và biểu đồ ca sử dụng tổng quát | 1 | 1:00 |
| 6 | Quy trình nghiệp vụ: biểu đồ hoạt động chấm điểm và công bố | 1 | 1:00 |
| 7 | Vòng đời cuộc thi: biểu đồ trạng thái | 2 | 1:30 |
| 8 | Ca sử dụng tiêu biểu: phúc khảo (đặc tả rút gọn) | 2 | 1:30 |
| 9 | Phân tích: mô hình miền và một biểu đồ tuần tự | 2 | 1:30 |
| 10 | Kiến trúc và công nghệ, lý do chọn | 3 | 1:30 |
| 11 | Ba cơ chế: khóa sau chốt sổ, nhật ký chuỗi băm, chống ghi trùng | 3 | 2:00 |
| 12 | Cơ sở dữ liệu: ERD và 3 quyết định thiết kế | 3 | 1:30 |
| 13 | **Demo trực tiếp** | 1, 2, 3, 4 | 5:00 |
| 14 | Kiểm thử: 24 nhóm tình huống, kết quả | 4 | 1:00 |
| 15 | Ma trận truy vết | 4 | 0:30 |
| 16 | Hạn chế và hướng phát triển | 4 | 1:00 |
| 17 | Kết luận, cảm ơn, hỏi đáp | 4 | 0:30 |

Quy tắc: mỗi slide một ý, một hình; chữ không dưới 20pt; không dán nguyên bảng dài từ báo cáo. Slide dự phòng sau slide 17: danh sách API, từ điển dữ liệu, 22 ca sử dụng.

### Kịch bản demo 5 phút

| Phút | Người | Thao tác |
|---|---|---|
| 0:00 | 1 | Sinh viên đăng nhập, đăng ký một cuộc thi đội, nộp bài |
| 1:00 | 2 | Ban tổ chức duyệt hồ sơ vừa gửi; phân công giám khảo cho một bài |
| 2:00 | 3 | Giám khảo chấm theo tiêu chí, gửi điểm; Ban tổ chức tổng hợp, công bố |
| 3:00 | 3 | Sinh viên gửi phúc khảo; Ban tổ chức tiếp nhận, giám khảo chấm lại, chấp nhận; thứ hạng đổi |
| 4:00 | 4 | Chốt sổ; thử sửa điểm thì bị từ chối; Quản trị viên mở nhật ký, báo "nguyên vẹn" |

Luyện demo ít nhất 3 lần. Chuẩn bị sẵn video quay màn hình 5 phút làm phương án dự phòng nếu máy hỏng.

### Câu hỏi giảng viên có thể hỏi

| Câu hỏi | Người trả lời | Ý chính |
|---|---|---|
| Vì sao SQLite, không phải MySQL? | 3 | Quy mô vài nghìn sinh viên, không cần cài thêm; lược đồ dùng SQL chuẩn, đổi được |
| Khóa dữ liệu sau chốt sổ hoạt động thế nào? | 3 | Kiểm tra trạng thái ở tầng nghiệp vụ, thêm trigger ở cơ sở dữ liệu; khóa hàng không đủ vì hết hiệu lực khi giao dịch kết thúc |
| Nhật ký chuỗi băm chống sửa ra sao? | 3 | Hash bản ghi sau chứa hash bản ghi trước; sửa một dòng làm lệch mọi dòng sau |
| Quản trị viên có sửa nhật ký được không? | 3 | Có thể sửa trực tiếp CSDL, nhưng sẽ bị phát hiện khi xem. Không ngăn được, chỉ phát hiện được |
| Hệ thống thi ngoài gửi điểm hai lần thì sao? | 4 | Mã giao dịch có ràng buộc duy nhất; gửi lặp trả về thành công, không ghi lại |
| Ban tổ chức có sửa điểm được không? | 2 | Không. Điểm chỉ đổi qua giám khảo chấm lại, để tách người tổ chức khỏi người chấm |
| Vì sao không dùng include và extend? | 1 | Không có hành vi dùng chung đủ lớn; đăng nhập là tiền điều kiện |
| Mật khẩu lưu thế nào? | 4 | Băm scrypt kèm salt riêng; so sánh bằng hàm chống tấn công thời gian |
| JWT hết hạn hoặc tài khoản bị khóa thì sao? | 4 | Mỗi yêu cầu nạp lại người dùng từ CSDL; tài khoản bị khóa mất quyền ngay |
| Khảo sát của nhóm làm thế nào? | 1 | Trả lời đúng sự thật theo số liệu đã điền |
| Chưa làm gì? | 4 | SSO, email, đo tải, nối nền tảng thi thật; nói thẳng, không né |
| Ai viết mã? | Cả nhóm | Mọi người phải tự giải thích được ít nhất một luồng từ giao diện tới cơ sở dữ liệu |

## 5. Mốc kiểm tra

| Mốc | Ngày | Điều kiện đạt |
|---|---|---|
| 1 | 5 | Mỗi người nộp xong phần báo cáo; không còn chỗ tô vàng trong phần mình |
| 2 | 9 | Có đủ 17 slide bản 1; demo chạy được từ đầu đến cuối |
| 3 | 11 | Báo cáo bản cuối; mọi số hình, số bảng, mục lục đúng |
| 4 | 14 | Đã tập đủ 2 lần; máy demo và video dự phòng sẵn |

## 6. Rủi ro cần xử lý sớm

1. **Dữ liệu demo hết hạn.** Dữ liệu mẫu dùng mốc thời gian tính từ lúc nạp. Hạn đăng ký của hai cuộc thi mở đăng ký là 10 ngày sau khi nạp; qua mốc đó hệ thống tự đóng đăng ký và phần demo đăng ký không chạy được. **Nạp lại dữ liệu vào sáng hôm trình bày.**
2. **Chốt sổ bị từ chối khi demo.** Cuộc thi mẫu "Rung Chuông Vàng" có hạn phúc khảo 20 ngày sau khi nạp, nên bấm chốt sổ sẽ báo "Chưa hết hạn phúc khảo". Đó là đúng nghiệp vụ, nhưng demo sẽ vấp. Người 4 phải chuẩn bị một cuộc thi có hạn phúc khảo đã qua, hoặc dùng tình huống này để minh họa quy tắc.
3. **Không hiểu mã nguồn.** Hệ thống được viết cùng với trợ lý AI. Nếu giảng viên hỏi mà không ai giải thích được, đó là rủi ro lớn nhất. Ngày 1 đến 4 dành thời gian đọc và tự chạy từng luồng; ngày 12 và 13 tập hỏi đáp.
4. **Khảo sát không có thật.** Không điền số người phỏng vấn nếu chưa làm. Làm đủ 3 cuộc phỏng vấn trong ngày 2 và 3 là đủ.
5. **Biểu đồ đổi thì số hình lệch.** Thay hình xong phải cập nhật lại ma trận truy vết và mục lục.
6. **Máy hỏng khi trình bày.** Mang theo bản sao hệ thống trên USB, video demo, và PDF báo cáo.

## 7. Danh sách kiểm tra cuối

- [ ] Không còn chữ tô vàng trong Word
- [ ] Bìa có đủ 4 tên, mã sinh viên, giảng viên, ngày
- [ ] Mục lục cập nhật; số trang đúng
- [ ] Mọi số hình, số bảng, cột "Biểu đồ" và "Màn hình" trong ma trận truy vết khớp
- [ ] Từ điển dữ liệu khớp `schema.sql`; danh sách API khớp `server.js`
- [ ] `npm test` đạt trên máy sẽ dùng để trình bày
- [ ] Dữ liệu demo nạp lại trong ngày
- [ ] Slide có số thứ tự; chữ đọc được từ cuối phòng
- [ ] Tệp nộp: Word, PDF, mã nguồn (không kèm thư mục `node_modules`), slide
- [ ] Cả bốn người đã tự trả lời được các câu hỏi ở mục 4
