-- CSDL hệ thống quản lý cuộc thi (SQLite). Cấu trúc theo ERD trong so-do-ve-lai.html.

CREATE TABLE IF NOT EXISTS nguoi_dung (
  id            INTEGER PRIMARY KEY,
  mssv          TEXT UNIQUE,                       -- NULL nếu không phải sinh viên
  ho_ten        TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  mat_khau_hash TEXT NOT NULL,
  loai          TEXT NOT NULL CHECK (loai IN ('ADMIN','CAN_BO','SINH_VIEN')),
  trang_thai    TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (trang_thai IN ('ACTIVE','INACTIVE')),
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cuoc_thi (
  id            INTEGER PRIMARY KEY,
  ten           TEXT NOT NULL,
  loai_hinh     TEXT NOT NULL CHECK (loai_hinh IN ('CTF','NCKH','OLYMPIC','PHONG_TRAO')),
  hinh_thuc     TEXT NOT NULL CHECK (hinh_thuc IN ('CA_NHAN','DOI')),
  so_tv_toi_da  INTEGER NOT NULL DEFAULT 1 CHECK (so_tv_toi_da >= 1),
  mo_ta         TEXT,
  the_le        TEXT,
  trang_thai    TEXT NOT NULL DEFAULT 'BAN_NHAP' CHECK (trang_thai IN
                ('BAN_NHAP','MO_DANG_KY','DONG_DANG_KY','DANG_THI','DANG_CHAM','DA_CONG_BO','DA_KHOA','DA_HUY')),
  han_dang_ky   TEXT NOT NULL,
  bat_dau       TEXT NOT NULL,
  ket_thuc      TEXT NOT NULL,
  han_phuc_khao TEXT,
  nguoi_tao     INTEGER NOT NULL REFERENCES nguoi_dung(id),
  created_at    TEXT NOT NULL
);

-- Cán bộ thuộc Ban tổ chức của từng cuộc thi. Giám khảo suy ra từ bảng phan_cong.
CREATE TABLE IF NOT EXISTS ban_to_chuc (
  cuoc_thi_id   INTEGER NOT NULL REFERENCES cuoc_thi(id),
  nguoi_dung_id INTEGER NOT NULL REFERENCES nguoi_dung(id),
  PRIMARY KEY (cuoc_thi_id, nguoi_dung_id)
);

-- Tổng diem_toi_da của một cuộc thi phải bằng 100 (kiểm tra ở tầng nghiệp vụ khi mở đăng ký)
CREATE TABLE IF NOT EXISTS tieu_chi (
  id          INTEGER PRIMARY KEY,
  cuoc_thi_id INTEGER NOT NULL REFERENCES cuoc_thi(id) ON DELETE CASCADE,
  ten         TEXT NOT NULL,
  diem_toi_da NUMERIC NOT NULL CHECK (diem_toi_da > 0)
);

CREATE TABLE IF NOT EXISTS ho_so_dang_ky (
  id             INTEGER PRIMARY KEY,
  cuoc_thi_id    INTEGER NOT NULL REFERENCES cuoc_thi(id),
  ten_doi        TEXT,                              -- NULL nếu cá nhân
  de_tai         TEXT,
  gvhd           TEXT,
  sdt            TEXT,
  tep_minh_chung TEXT,
  trang_thai     TEXT NOT NULL DEFAULT 'CHO_DUYET' CHECK (trang_thai IN
                 ('CHO_DUYET','DA_DUYET','TU_CHOI','DA_RUT')),
  ly_do_tu_choi  TEXT,
  nguoi_duyet    INTEGER REFERENCES nguoi_dung(id),
  created_at     TEXT NOT NULL,
  updated_at     TEXT
);

CREATE TABLE IF NOT EXISTS thanh_vien (
  ho_so_id       INTEGER NOT NULL REFERENCES ho_so_dang_ky(id),
  nguoi_dung_id  INTEGER NOT NULL REFERENCES nguoi_dung(id),
  la_truong_nhom INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ho_so_id, nguoi_dung_id)
);

CREATE TABLE IF NOT EXISTS bai_thi (
  id            INTEGER PRIMARY KEY,
  ho_so_id      INTEGER NOT NULL UNIQUE REFERENCES ho_so_dang_ky(id),
  duong_dan_tep TEXT NOT NULL,
  nop_luc       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS phan_cong (
  id           INTEGER PRIMARY KEY,
  bai_thi_id   INTEGER NOT NULL REFERENCES bai_thi(id),
  giam_khao_id INTEGER NOT NULL REFERENCES nguoi_dung(id),
  da_gui_diem  INTEGER NOT NULL DEFAULT 0,
  nhan_xet     TEXT,
  created_at   TEXT NOT NULL,
  UNIQUE (bai_thi_id, giam_khao_id)
);

CREATE TABLE IF NOT EXISTS diem_so (
  id           INTEGER PRIMARY KEY,
  bai_thi_id   INTEGER NOT NULL REFERENCES bai_thi(id),
  tieu_chi_id  INTEGER NOT NULL REFERENCES tieu_chi(id),
  phan_cong_id INTEGER NOT NULL REFERENCES phan_cong(id) ON DELETE CASCADE,
  diem         NUMERIC NOT NULL CHECK (diem >= 0),
  created_at   TEXT NOT NULL,
  UNIQUE (phan_cong_id, tieu_chi_id)
);

-- Kết quả chính thức: ghi khi tổng hợp/công bố, cập nhật khi chấm lại theo phúc khảo
CREATE TABLE IF NOT EXISTS ket_qua (
  ho_so_id    INTEGER PRIMARY KEY REFERENCES ho_so_dang_ky(id),
  tong_diem   NUMERIC NOT NULL,
  xep_hang    INTEGER NOT NULL,
  giai_thuong TEXT,
  chot_luc    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS don_khieu_nai (
  id             INTEGER PRIMARY KEY,
  bai_thi_id     INTEGER NOT NULL UNIQUE REFERENCES bai_thi(id),   -- mỗi bài chỉ phúc khảo một lần
  nguoi_gui      INTEGER NOT NULL REFERENCES nguoi_dung(id),
  ly_do          TEXT NOT NULL,
  tep_minh_chung TEXT,
  trang_thai     TEXT NOT NULL DEFAULT 'MOI_GUI' CHECK (trang_thai IN
                 ('MOI_GUI','DANG_CHAM_LAI','DA_CHAM_LAI','BAC_BO')),
  phan_hoi       TEXT,
  nguoi_xu_ly    INTEGER REFERENCES nguoi_dung(id),
  created_at     TEXT NOT NULL,
  xu_ly_luc      TEXT
);

-- Nhật ký dạng chuỗi băm: hash = SHA-256(hash bản ghi trước + nội dung bản ghi này)
CREATE TABLE IF NOT EXISTS nhat_ky (
  id              INTEGER PRIMARY KEY,
  nguoi_thuc_hien INTEGER REFERENCES nguoi_dung(id),
  hanh_dong       TEXT NOT NULL,
  bang            TEXT,
  ban_ghi_id      INTEGER,
  gia_tri_cu      TEXT,
  gia_tri_moi     TEXT,
  ly_do           TEXT,
  thoi_diem       TEXT NOT NULL,
  hash            TEXT NOT NULL
);

-- Trợ lý AI: cấu hình (một dòng duy nhất) và lịch sử hỏi đáp
CREATE TABLE IF NOT EXISTS cau_hinh_tro_ly (
  id              INTEGER PRIMARY KEY CHECK (id = 1),
  bat             INTEGER NOT NULL DEFAULT 1 CHECK (bat IN (0,1)),
  tri_thuc        TEXT,                              -- câu hỏi thường gặp do quản trị viên nhập
  nguoi_cap_nhat  INTEGER REFERENCES nguoi_dung(id),
  cap_nhat_luc    TEXT
);
INSERT OR IGNORE INTO cau_hinh_tro_ly (id) VALUES (1);

CREATE TABLE IF NOT EXISTS hoi_thoai (
  id              INTEGER PRIMARY KEY,
  nguoi_dung_id   INTEGER NOT NULL REFERENCES nguoi_dung(id),
  cau_hoi         TEXT NOT NULL,
  tra_loi         TEXT,                              -- NULL nếu dịch vụ AI lỗi
  mo_hinh         TEXT,
  thoi_diem       TEXT NOT NULL
);

-- Khóa dữ liệu ở mức CSDL sau khi chốt sổ
CREATE TRIGGER IF NOT EXISTS khoa_diem_ins BEFORE INSERT ON diem_so
WHEN (SELECT c.trang_thai FROM bai_thi b JOIN ho_so_dang_ky h ON h.id = b.ho_so_id
      JOIN cuoc_thi c ON c.id = h.cuoc_thi_id WHERE b.id = NEW.bai_thi_id) = 'DA_KHOA'
BEGIN SELECT RAISE(ABORT, 'Cuộc thi đã chốt sổ, dữ liệu điểm chỉ đọc'); END;

CREATE TRIGGER IF NOT EXISTS khoa_diem_upd BEFORE UPDATE ON diem_so
WHEN (SELECT c.trang_thai FROM bai_thi b JOIN ho_so_dang_ky h ON h.id = b.ho_so_id
      JOIN cuoc_thi c ON c.id = h.cuoc_thi_id WHERE b.id = OLD.bai_thi_id) = 'DA_KHOA'
BEGIN SELECT RAISE(ABORT, 'Cuộc thi đã chốt sổ, dữ liệu điểm chỉ đọc'); END;

CREATE TRIGGER IF NOT EXISTS khoa_diem_del BEFORE DELETE ON diem_so
WHEN (SELECT c.trang_thai FROM bai_thi b JOIN ho_so_dang_ky h ON h.id = b.ho_so_id
      JOIN cuoc_thi c ON c.id = h.cuoc_thi_id WHERE b.id = OLD.bai_thi_id) = 'DA_KHOA'
BEGIN SELECT RAISE(ABORT, 'Cuộc thi đã chốt sổ, dữ liệu điểm chỉ đọc'); END;

CREATE TRIGGER IF NOT EXISTS khoa_ket_qua_upd BEFORE UPDATE ON ket_qua
WHEN (SELECT c.trang_thai FROM ho_so_dang_ky h JOIN cuoc_thi c ON c.id = h.cuoc_thi_id
      WHERE h.id = OLD.ho_so_id) = 'DA_KHOA'
BEGIN SELECT RAISE(ABORT, 'Cuộc thi đã chốt sổ, kết quả chỉ đọc'); END;

CREATE TRIGGER IF NOT EXISTS khoa_ket_qua_del BEFORE DELETE ON ket_qua
WHEN (SELECT c.trang_thai FROM ho_so_dang_ky h JOIN cuoc_thi c ON c.id = h.cuoc_thi_id
      WHERE h.id = OLD.ho_so_id) = 'DA_KHOA'
BEGIN SELECT RAISE(ABORT, 'Cuộc thi đã chốt sổ, kết quả chỉ đọc'); END;

CREATE TRIGGER IF NOT EXISTS khoa_ket_qua_ins BEFORE INSERT ON ket_qua
WHEN (SELECT c.trang_thai FROM ho_so_dang_ky h JOIN cuoc_thi c ON c.id = h.cuoc_thi_id
      WHERE h.id = NEW.ho_so_id) = 'DA_KHOA'
BEGIN SELECT RAISE(ABORT, 'Cuộc thi đã chốt sổ, kết quả chỉ đọc'); END;
