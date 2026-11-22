# Hệ thống quản lý các cuộc thi của sinh viên

Đồ án môn Phân tích thiết kế hệ thống, Học viện Kỹ thuật Mật mã.

| Thư mục / tệp | Nội dung |
|---|---|
| `he-thong/` | Mã nguồn (Node.js + SQLite). Cách chạy: xem [he-thong/README.md](he-thong/README.md) |
| `bao-cao/` | Mã sinh báo cáo Word và hình vẽ |
| `Bao-cao-PTTKHT-ban-sua.docx` | Báo cáo đã sửa |
| `ke-hoach-2-tuan.md`, `ke-hoach-chatbot.md` | Kế hoạch và phân công |

## Quy trình làm việc nhóm

Lần đầu:

```powershell
git clone <địa chỉ repo>
cd <tên repo>\he-thong
npm install
npm run seed
npm start
```

Mỗi việc (ví dụ "sửa trang chấm điểm"):

```powershell
git switch main
git pull
git switch -c ten-viec          # nhánh riêng cho việc này
# ... sửa code ...
npm test                        # phải đạt trước khi đẩy
git add -A
git commit -m "Mô tả ngắn việc đã làm"
git push -u origin ten-viec
```

Sau đó mở Pull Request trên GitHub, nhờ một bạn khác xem rồi mới gộp vào `main`.

Quy ước:

- Không sửa thẳng trên `main`.
- Không đẩy `.env` (chứa khóa API), `data.db`, `node_modules/`. `.gitignore` đã chặn sẵn.
- Tệp Word/PDF không gộp được khi hai người cùng sửa: mỗi lúc chỉ một người sửa báo cáo, hoặc sửa nội dung trong `bao-cao/noi-dung.js` rồi sinh lại.
