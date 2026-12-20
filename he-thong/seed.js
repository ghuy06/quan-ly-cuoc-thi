'use strict';
// Nạp dữ liệu mẫu để trình diễn: node seed.js (chỉ chạy khi CSDL còn trống).
// Sinh viên mẫu: tài khoản và mật khẩu đều là mã sinh viên viết thường (vd at200301).
// Admin và cán bộ dùng MAT_KHAU bên dưới. Đổi mật khẩu trước khi dùng thật.
const { app, bamMatKhau, now, run, q1 } = require('./server');
const MAT_KHAU = process.env.SEED_PASSWORD || 'Kma@2026demo'; // mật khẩu admin; máy chủ thật: đặt SEED_PASSWORD
const MK_CAN_BO = process.env.STAFF_PASSWORD || 'Kma@2026demo'; // btc, gk1..gk3: mật khẩu biết trước để nhóm thử

(async () => {
  if (q1('SELECT 1 FROM nguoi_dung')) return console.log('CSDL đã có dữ liệu, bỏ qua.');
  const sv = app.listen(0), goc = `http://127.0.0.1:${sv.address().port}/api`;
  const goi = async (pt, url, tk, body, tho) => {
    const r = await fetch(goc + url, { method: pt, body: tho ? body : body && JSON.stringify(body),
      headers: { ...(tho ? {} : { 'Content-Type': 'application/json' }), ...(tk ? { Authorization: 'Bearer ' + tk } : {}) } });
    const d = await r.json();
    if (!r.ok) throw new Error(`${pt} ${url}: ${d.loi}`);
    return d;
  };
  run("INSERT INTO nguoi_dung (ho_ten, email, mat_khau_hash, loai, created_at) VALUES ('Quản trị viên','admin@kma.local',?,'ADMIN',?)", bamMatKhau(MAT_KHAU), now());
  const mk = {}; // mật khẩu theo tài khoản
  const dn = async e => (await goi('POST', '/dang-nhap', null, { email: e + '@kma.local', mat_khau: mk[e] || MAT_KHAU })).token;
  const admin = await dn('admin');
  const nd = [['Ban tổ chức A', 'btc', 'CAN_BO'], ['TS. Trần Trọng T', 'gk1', 'CAN_BO'], ['TS. Lê Thị M', 'gk2', 'CAN_BO'], ['ThS. Vũ Quang P', 'gk3', 'CAN_BO'],
    ...['A', 'B', 'C', 'D', 'E', 'F'].map((x, i) => [`Nguyễn Văn ${x}`, `sv${i + 1}`, 'SINH_VIEN', `AT20030${i + 1}`]),
    // tài khoản sinh viên trống (chưa đăng ký cuộc thi nào) để tự thử đăng ký
    ['Trần Thị Hoa', 'sv7', 'SINH_VIEN', 'AT200307'], ['Lê Minh Khoa', 'sv8', 'SINH_VIEN', 'AT200308'], ['Phạm Thu Trang', 'sv9', 'SINH_VIEN', 'AT200309']];
  const id = {};
  for (const [ho_ten, ten, loai, mssv] of nd) {
    mk[ten] = loai === 'SINH_VIEN' ? mssv.toLowerCase() : MK_CAN_BO;
    id[ten] = (await goi('POST', '/nguoi-dung', admin, { ho_ten, email: ten + '@kma.local', loai, mssv, mat_khau: mk[ten] })).id;
  }
  const tk = {};
  for (const [, ten] of nd) tk[ten] = await dn(ten);

  const ngay = n => new Date(Date.now() + n * 864e5).toLocaleString('sv').replace(' ', 'T').slice(0, 16);
  const tep = async (t, ten) => (await goi('POST', '/tep?ten=' + ten, t, Buffer.from('Tệp mẫu phục vụ trình diễn.'), true)).ten;
  const tao = (b) => goi('POST', '/cuoc-thi', tk.btc, { han_dang_ky: ngay(10), bat_dau: ngay(14), ket_thuc: ngay(15), han_phuc_khao: ngay(20), ...b }).then(r => r.id);
  const chuyen = async (cid, ...ds) => { for (const t of ds) await goi('POST', `/cuoc-thi/${cid}/chuyen`, tk.btc, { trang_thai: t }); };
  const tcNCKH = [{ ten: 'Tính cấp thiết và mới mẻ của đề tài', diem_toi_da: 20 }, { ten: 'Cơ sở lý thuyết và Phương pháp nghiên cứu', diem_toi_da: 30 },
    { ten: 'Kết quả thực nghiệm (Demo/PoC)', diem_toi_da: 30 }, { ten: 'Kỹ năng trình bày và Viết báo cáo', diem_toi_da: 20 }];
  const dk = async (cid, sv, b = {}) => (await goi('POST', `/cuoc-thi/${cid}/dang-ky`, tk[sv], { ...b, tep_bai_thi: await tep(tk[sv], 'bai-du-thi.txt') })).id;
  const duyet = (hs) => goi('POST', `/ho-so/${hs}/duyet`, tk.btc, { quyet_dinh: 'DA_DUYET' });

  // 1. Đang mở đăng ký, thi đội
  const c1 = await tao({ ten: 'Sinh viên Nghiên cứu khoa học 2026', loai_hinh: 'NCKH', hinh_thuc: 'DOI', so_tv_toi_da: 3, tieu_chi: tcNCKH,
    mo_ta: 'Cuộc thi nghiên cứu khoa học cấp Học viện dành cho sinh viên các khóa.', the_le: 'Mỗi đội tối đa 3 sinh viên, có giảng viên hướng dẫn.\nNộp báo cáo toàn văn trước khi kết thúc thời gian thi.' });
  await chuyen(c1, 'MO_DANG_KY');
  await duyet(await dk(c1, 'sv1', { ten_doi: 'KMA.PTTKHT03', thanh_vien: ['AT200302'], de_tai: 'Hệ thống phát hiện xâm nhập bằng AI', gvhd: 'TS. Trần Trọng T' }));
  await dk(c1, 'sv3', { ten_doi: 'Nhóm Mật mã', de_tai: 'Đánh giá thuật toán mật mã hậu lượng tử', gvhd: 'TS. Lê Thị M' });

  // 2. Đang mở đăng ký, cá nhân
  const c2 = await tao({ ten: 'KMA CTF 2026', loai_hinh: 'CTF', hinh_thuc: 'CA_NHAN', tieu_chi: [{ ten: 'Điểm CTF', diem_toi_da: 100 }],
    mo_ta: 'Thi an toàn thông tin dạng Jeopardy. Thí sinh làm bài trên nền tảng thi của Ban tổ chức; giám khảo nhập điểm theo bảng điểm cuối cùng.' });
  await chuyen(c2, 'MO_DANG_KY');

  // 3. Đang chấm
  const c3 = await tao({ ten: 'Olympic Tin học sinh viên', loai_hinh: 'OLYMPIC', hinh_thuc: 'CA_NHAN', tieu_chi: [{ ten: 'Thuật toán', diem_toi_da: 60 }, { ten: 'Cài đặt', diem_toi_da: 40 }],
    mo_ta: 'Thi lập trình thuật toán cấp Học viện.' });
  await chuyen(c3, 'MO_DANG_KY');
  for (const s of ['sv1', 'sv2', 'sv3']) await duyet(await dk(c3, s, { de_tai: 'Bài làm Olympic' }));
  await chuyen(c3, 'DONG_DANG_KY', 'DANG_THI', 'DANG_CHAM');
  for (const b of await goi('GET', `/cuoc-thi/${c3}/bai-thi`, tk.btc)) await goi('PUT', `/bai-thi/${b.id}/phan-cong`, tk.btc, { giam_khao_ids: [id.gk1, id.gk2] });

  // 4. Đã công bố, đang nhận phúc khảo
  const c4 = await tao({ ten: 'Rung Chuông Vàng', loai_hinh: 'PHONG_TRAO', hinh_thuc: 'CA_NHAN', tieu_chi: [{ ten: 'Điểm thi', diem_toi_da: 100 }],
    mo_ta: 'Cuộc thi tìm hiểu lịch sử, truyền thống Học viện Kỹ thuật Mật mã.' });
  await chuyen(c4, 'MO_DANG_KY');
  for (const s of ['sv1', 'sv2', 'sv3', 'sv4']) await duyet(await dk(c4, s));
  await chuyen(c4, 'DONG_DANG_KY', 'DANG_THI', 'DANG_CHAM');
  const tc4 = (await goi('GET', `/cuoc-thi/${c4}`, tk.btc)).tieu_chi[0].id;
  for (const b of await goi('GET', `/cuoc-thi/${c4}/bai-thi`, tk.btc)) await goi('PUT', `/bai-thi/${b.id}/phan-cong`, tk.btc, { giam_khao_ids: [id.gk3] });
  const diem = [94, 85.5, 80, 72];
  for (const [i, p] of (await goi('GET', '/cham', tk.gk3)).reverse().entries()) await goi('PUT', `/phan-cong/${p.id}/diem`, tk.gk3, { diem: { [tc4]: diem[i] }, gui: true, nhan_xet: 'Bài làm tốt.' });
  await goi('POST', `/cuoc-thi/${c4}/cong-bo`, tk.btc);

  // 5. Cuộc thi tổ chức bên ngoài (Học viện cử đội đi thi), đã công bố và đã hết hạn phúc khảo: bấm Chốt điểm được ngay
  const c5 = await tao({ ten: 'Sinh viên với An toàn thông tin 2026 (vòng loại khu vực)', loai_hinh: 'CTF', hinh_thuc: 'DOI', so_tv_toi_da: 3,
    tieu_chi: [{ ten: 'Điểm vòng loại', diem_toi_da: 100 }],
    mo_ta: 'Cuộc thi do đơn vị bên ngoài tổ chức. Học viện quản lý đăng ký, cử đội và lưu kết quả của các đội sinh viên tham gia.' });
  await chuyen(c5, 'MO_DANG_KY');
  await duyet(await dk(c5, 'sv5', { ten_doi: 'KMA.Phoenix', thanh_vien: ['at200306'] }));
  await duyet(await dk(c5, 'sv2', { ten_doi: 'KMA.Falcon' }));
  await chuyen(c5, 'DONG_DANG_KY', 'DANG_THI', 'DANG_CHAM');
  const tc5 = (await goi('GET', `/cuoc-thi/${c5}`, tk.btc)).tieu_chi[0].id;
  for (const b of await goi('GET', `/cuoc-thi/${c5}/bai-thi`, tk.btc)) await goi('PUT', `/bai-thi/${b.id}/phan-cong`, tk.btc, { giam_khao_ids: [id.gk1] });
  for (const [i, p] of (await goi('GET', '/cham', tk.gk1)).filter(p => p.ten_cuoc_thi.startsWith('Sinh viên với')).entries())
    await goi('PUT', `/phan-cong/${p.id}/diem`, tk.gk1, { diem: { [tc5]: [88, 76][i] }, gui: true });
  await goi('POST', `/cuoc-thi/${c5}/cong-bo`, tk.btc);

  // Lùi mốc thời gian của các cuộc thi đã diễn ra cho giống thực tế
  run('UPDATE cuoc_thi SET han_dang_ky=?, bat_dau=?, ket_thuc=? WHERE id IN (?,?)', ngay(-10) + ':00', ngay(-5) + ':00', ngay(-4) + ':00', c3, c4);
  run('UPDATE cuoc_thi SET han_dang_ky=?, bat_dau=?, ket_thuc=?, han_phuc_khao=? WHERE id=?', ngay(-30) + ':00', ngay(-25) + ':00', ngay(-24) + ':00', ngay(-1) + ':00', c5);
  sv.close();
  // Danh sách sinh viên (tệp ds-sinh-vien.csv: mssv, họ tên, mật khẩu đã băm): tài khoản và mật khẩu = mã SV viết thường
  const tepDS = require('path').join(__dirname, 'ds-sinh-vien.csv');
  if (require('fs').existsSync(tepDS)) {
    let n = 0;
    for (const dong of require('fs').readFileSync(tepDS, 'utf8').split(/\r?\n/).slice(1)) {
      const [ma, ten, hash] = dong.split(','), mssv = ma?.trim().toUpperCase();
      if (!mssv || !ten || q1('SELECT 1 FROM nguoi_dung WHERE mssv=?', mssv)) continue;
      run("INSERT INTO nguoi_dung (mssv, ho_ten, email, mat_khau_hash, loai, created_at) VALUES (?,?,?,?,'SINH_VIEN',?)",
        mssv, ten.trim(), mssv.toLowerCase() + '@kma.local', hash?.trim() || bamMatKhau(mssv.toLowerCase()), now()); // băm sẵn để máy chủ yếu khởi động nhanh
      n++;
    }
    console.log(`Đã thêm ${n} tài khoản sinh viên từ ds-sinh-vien.csv.`);
  }
  console.log('Đã nạp dữ liệu mẫu. Tài khoản: admin, btc, gk1..gk3 (@kma.local, mật khẩu xem seed.js); sinh viên at200301..at200309 (mật khẩu = mã SV).');
})().catch(e => { console.error(e); process.exit(1); });
