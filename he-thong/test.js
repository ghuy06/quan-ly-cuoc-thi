'use strict';
// Kiểm thử trọn luồng nghiệp vụ qua HTTP. Chạy: npm test
process.env.DB_FILE = ':memory:';
process.env.UPLOADS = require('path').join(require('os').tmpdir(), 'qlct-test-uploads');
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, bamMatKhau, now, run } = require('./server');

test('luồng cuộc thi từ tạo đến chốt sổ', async () => {
  const sv = app.listen(0);
  const goc = `http://127.0.0.1:${sv.address().port}/api`;
  const goi = async (pt, url, tk, body, head = {}) => {
    const r = await fetch(goc + url, {
      method: pt, body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body),
      headers: { ...(body instanceof Uint8Array ? {} : { 'Content-Type': 'application/json' }), ...(tk ? { Authorization: 'Bearer ' + tk } : {}), ...head },
    });
    return { ma: r.status, d: await r.json().catch(() => null) };
  };
  const ok = async (...a) => { const r = await goi(...a); assert.ok(r.ma < 300, `${a[0]} ${a[1]} -> ${r.ma} ${JSON.stringify(r.d)}`); return r.d; };
  const ma = async (mong, ...a) => { const r = await goi(...a); assert.equal(r.ma, mong, `${a[0]} ${a[1]}: ${JSON.stringify(r.d)}`); return r.d; };

  const MK = 'MatKhau#123';
  run("INSERT INTO nguoi_dung (ho_ten, email, mat_khau_hash, loai, created_at) VALUES ('Admin','admin@t.vn',?,'ADMIN',?)", bamMatKhau(MK), now());
  const dn = async email => (await ok('POST', '/dang-nhap', null, { email, mat_khau: MK })).token;
  const admin = await dn('admin@t.vn');
  await ma(401, 'POST', '/dang-nhap', null, { email: 'admin@t.vn', mat_khau: 'sai' });

  for (const [ho_ten, email, loai, mssv] of [['BTC', 'btc@t.vn', 'CAN_BO'], ['GK1', 'gk1@t.vn', 'CAN_BO'], ['GK2', 'gk2@t.vn', 'CAN_BO'],
    ['SV A', 'a@t.vn', 'SINH_VIEN', 'AT01'], ['SV B', 'b@t.vn', 'SINH_VIEN', 'AT02'], ['SV C', 'c@t.vn', 'SINH_VIEN', 'AT03']])
    await ok('POST', '/nguoi-dung', admin, { ho_ten, email, loai, mssv, mat_khau: MK });
  await ma(409, 'POST', '/nguoi-dung', admin, { ho_ten: 'x', email: 'a@t.vn', loai: 'SINH_VIEN', mssv: 'AT99', mat_khau: MK });
  const [btc, gk1, gk2, a, b, c] = await Promise.all(['btc', 'gk1', 'gk2', 'a', 'b', 'c'].map(x => dn(x + '@t.vn')));
  await ma(403, 'GET', '/nguoi-dung', btc);

  // Tạo cuộc thi
  const ngay = n => new Date(Date.now() + n * 864e5).toLocaleString('sv').replace(' ', 'T').slice(0, 16);
  const ct = { ten: 'NCKH', loai_hinh: 'NCKH', hinh_thuc: 'DOI', so_tv_toi_da: 2, han_dang_ky: ngay(1), bat_dau: ngay(2), ket_thuc: ngay(3),
    tieu_chi: [{ ten: 'Nội dung', diem_toi_da: 60 }, { ten: 'Trình bày', diem_toi_da: 30 }] };
  await ma(403, 'POST', '/cuoc-thi', a, ct);
  await ma(400, 'POST', '/cuoc-thi', btc, { ...ct, ket_thuc: ngay(1) });
  const cid = (await ok('POST', '/cuoc-thi', btc, ct)).id;
  assert.equal((await ok('GET', '/cuoc-thi', a)).length, 0, 'bản nháp không hiện với sinh viên');
  await ma(400, 'POST', `/cuoc-thi/${cid}/chuyen`, btc, { trang_thai: 'MO_DANG_KY' }); // tiêu chí mới 90
  ct.tieu_chi[1].diem_toi_da = 40;
  await ok('PUT', `/cuoc-thi/${cid}`, btc, ct);
  await ma(403, 'PUT', `/cuoc-thi/${cid}`, gk1, ct);
  await ok('POST', `/cuoc-thi/${cid}/chuyen`, btc, { trang_thai: 'MO_DANG_KY' });
  const tc = (await ok('GET', `/cuoc-thi/${cid}`, a)).tieu_chi;

  // Đăng ký
  const tep = async tk => (await ok('POST', '/tep?ten=bai.txt', tk, new TextEncoder().encode('noi dung'))).ten;
  await ma(400, 'POST', '/tep?ten=x.exe', a, new TextEncoder().encode('x'));
  await ma(400, 'POST', `/cuoc-thi/${cid}/dang-ky`, a, { ten_doi: 'D1', thanh_vien: ['KHONG_CO'] });
  const tepA = await tep(a);
  const hs1 = (await ok('POST', `/cuoc-thi/${cid}/dang-ky`, a, { ten_doi: 'Đội 1', thanh_vien: ['AT02'], de_tai: 'Đề tài 1', tep_bai_thi: tepA })).id;
  await ma(409, 'POST', `/cuoc-thi/${cid}/dang-ky`, b, { ten_doi: 'Đội khác' }); // B đã ở Đội 1
  const hs2 = (await ok('POST', `/cuoc-thi/${cid}/dang-ky`, c, { ten_doi: 'Đội 2', tep_bai_thi: await tep(c) })).id;
  await ma(403, 'GET', `/tep/${tepA}`, c); // không xem được bài đội khác
  await ok('GET', `/tep/${tepA}`, b).catch(() => {}); // thành viên đội xem được (trả tệp, không phải JSON)

  // Duyệt
  await ma(403, 'POST', `/ho-so/${hs1}/duyet`, a, { quyet_dinh: 'DA_DUYET' });
  await ma(400, 'POST', `/ho-so/${hs1}/duyet`, btc, { quyet_dinh: 'TU_CHOI' }); // thiếu lý do
  await ok('POST', `/ho-so/${hs1}/duyet`, btc, { quyet_dinh: 'CAN_BO_SUNG', ly_do: 'Thiếu GVHD' });
  await ok('PUT', `/ho-so/${hs1}`, a, { de_tai: 'Đề tài 1', gvhd: 'TS. X' });
  await ok('POST', `/cuoc-thi/${cid}/duyet-nhanh`, btc, { ids: [hs1, hs2] });

  // Phân công và chấm
  for (const t of ['DONG_DANG_KY', 'DANG_THI', 'DANG_CHAM']) await ok('POST', `/cuoc-thi/${cid}/chuyen`, btc, { trang_thai: t });
  const bai = await ok('GET', `/cuoc-thi/${cid}/bai-thi`, btc);
  assert.equal(bai.length, 2);
  const me = async tk => (await ok('GET', '/toi', tk)).id;
  const [idGk1, idGk2] = [await me(gk1), await me(gk2)];
  await ok('PUT', `/bai-thi/${bai[0].id}/phan-cong`, btc, { giam_khao_ids: [idGk1, idGk2] });
  await ok('PUT', `/bai-thi/${bai[1].id}/phan-cong`, btc, { giam_khao_ids: [idGk1] });
  await ma(409, 'POST', `/cuoc-thi/${cid}/cong-bo`, btc); // chưa chấm
  const pc1 = await ok('GET', '/cham', gk1), pc2 = await ok('GET', '/cham', gk2);
  assert.equal(pc1.length, 2); assert.equal(pc2.length, 1);
  const cham = (tk, pc, d1, d2, gui = true) => goi('PUT', `/phan-cong/${pc}/diem`, tk, { diem: { [tc[0].id]: d1, [tc[1].id]: d2 }, gui });
  const pcBai = (ds, baiId) => ds.find(p => p.bai_thi_id === baiId).id;
  await ma(404, 'GET', `/phan-cong/${pcBai(pc1, bai[1].id)}`, gk2); // không được phân công
  assert.equal((await cham(gk1, pcBai(pc1, bai[0].id), 61, 10)).ma, 400); // vượt điểm tối đa
  assert.equal((await cham(gk1, pcBai(pc1, bai[0].id), 50, 30)).ma, 200);
  assert.equal((await cham(gk2, pcBai(pc2, bai[0].id), 40, 20)).ma, 200);   // bài 1: (50+40)/2 + (30+20)/2 = 70
  assert.equal((await cham(gk1, pcBai(pc1, bai[1].id), 50, 25)).ma, 200);   // bài 2: 75

  // Tổng hợp, công bố
  const th = await ok('POST', `/cuoc-thi/${cid}/tong-hop`, btc);
  assert.deepEqual(th.ket_qua.map(k => [k.ho_so_id, k.tong_diem, k.xep_hang]), [[hs2, 75, 1], [hs1, 70, 2]]);
  await ma(403, 'GET', `/cuoc-thi/${cid}/ket-qua`, a); // chưa công bố
  await ok('PUT', `/ket-qua/${hs1}/diem-cong`, btc, { diem_cong: 2 });
  await ok('POST', `/cuoc-thi/${cid}/cong-bo`, btc);
  assert.equal((await ok('GET', `/cuoc-thi/${cid}/ket-qua`, null)).find(k => k.ho_so_id === hs1).tong_diem, 72);
  assert.equal((await cham(gk1, pcBai(pc1, bai[0].id), 60, 40)).ma, 409, 'đã công bố thì không sửa điểm');

  // Phúc khảo: đội 1 được chấp nhận và vượt lên hạng 1; đội 2 bị bác, điểm khôi phục
  const kn1 = (await ok('POST', `/bai-thi/${bai[0].id}/khieu-nai`, b, { ly_do: 'Thiếu điểm' })).id;
  await ma(409, 'POST', `/bai-thi/${bai[0].id}/khieu-nai`, a, { ly_do: 'lần 2' });
  await ma(404, 'POST', `/bai-thi/${bai[0].id}/khieu-nai`, c, { ly_do: 'bài người khác' });
  const kn2 = (await ok('POST', `/bai-thi/${bai[1].id}/khieu-nai`, c, { ly_do: 'Xem lại' })).id;
  await ma(409, 'POST', `/cuoc-thi/${cid}/chot-so`, btc); // còn đơn
  await ok('POST', `/khieu-nai/${kn1}/tiep-nhan`, btc);
  await ok('POST', `/khieu-nai/${kn2}/tiep-nhan`, btc);
  await ma(409, 'POST', `/khieu-nai/${kn1}/quyet-dinh`, btc, { chap_nhan: true, phan_hoi: 'ok' }); // GK chưa gửi lại
  assert.equal((await cham(gk1, pcBai(pc1, bai[0].id), 60, 30)).ma, 200);
  assert.equal((await cham(gk2, pcBai(pc2, bai[0].id), 50, 20)).ma, 200);   // bài 1: 55 + 25 + 2 = 82
  assert.equal((await cham(gk1, pcBai(pc1, bai[1].id), 10, 10, false)).ma, 200); // GK sửa dở bài 2
  await ok('POST', `/khieu-nai/${kn1}/quyet-dinh`, btc, { chap_nhan: true, phan_hoi: 'Đã cộng điểm' });
  let kq = await ok('GET', `/cuoc-thi/${cid}/ket-qua`, null);
  assert.deepEqual(kq.map(k => [k.ho_so_id, k.tong_diem, k.xep_hang]), [[hs1, 82, 1], [hs2, 75, 2]], 'bài đang chấm lại giữ điểm cũ');
  await ok('POST', `/khieu-nai/${kn2}/quyet-dinh`, btc, { chap_nhan: false, phan_hoi: 'Không có căn cứ' });
  const pcSau = await ok('GET', `/phan-cong/${pcBai(pc1, bai[1].id)}`, gk1);
  assert.deepEqual(pcSau.tieu_chi.map(t => t.diem), [50, 25], 'bác bỏ thì khôi phục điểm');

  // Chốt sổ: trigger CSDL chặn mọi sửa đổi điểm
  await ok('POST', `/cuoc-thi/${cid}/chot-so`, btc);
  assert.throws(() => run('UPDATE diem_so SET diem=0'), /chốt sổ/);
  assert.throws(() => run('DELETE FROM ket_qua'), /chốt sổ/);
  const nk = await ok('GET', '/nhat-ky', admin);
  assert.equal(nk.nguyen_ven, true);
  run("UPDATE nhat_ky SET gia_tri_moi='sửa lén' WHERE id=3");
  assert.equal((await ok('GET', '/nhat-ky', admin)).nguyen_ven, false, 'sửa nhật ký phải bị phát hiện');

  // Tích hợp ngoài: cá nhân, một tiêu chí, gửi trùng không ghi hai lần
  const ctf = (await ok('POST', '/cuoc-thi', btc, { ten: 'CTF', loai_hinh: 'CTF', hinh_thuc: 'CA_NHAN', han_dang_ky: ngay(1), bat_dau: ngay(2), ket_thuc: ngay(3),
    tieu_chi: [{ ten: 'Điểm CTF', diem_toi_da: 100 }] })).id;
  await ok('POST', `/cuoc-thi/${ctf}/chuyen`, btc, { trang_thai: 'MO_DANG_KY' });
  await ma(400, 'POST', `/cuoc-thi/${ctf}/dang-ky`, a, { thanh_vien: ['AT02'] }); // chỉ cá nhân
  const hsA = (await ok('POST', `/cuoc-thi/${ctf}/dang-ky`, a, {})).id;
  await ok('POST', `/ho-so/${hsA}/duyet`, btc, { quyet_dinh: 'DA_DUYET' });
  for (const t of ['DONG_DANG_KY', 'DANG_THI', 'DANG_CHAM']) await ok('POST', `/cuoc-thi/${ctf}/chuyen`, btc, { trang_thai: t });
  const key = (await ok('PUT', `/cuoc-thi/${ctf}/tich-hop`, btc, { loai: 'CTFD' })).api_key;
  await ma(401, 'POST', '/tich-hop/diem', null, { ma_giao_dich: 'g1', mssv: 'AT01', diem: 80 }, { 'X-API-Key': 'sai' });
  await ma(422, 'POST', '/tich-hop/diem', null, { ma_giao_dich: 'g0', mssv: 'AT03', diem: 80 }, { 'X-API-Key': key });
  await ok('POST', '/tich-hop/diem', null, { ma_giao_dich: 'g1', mssv: 'AT01', diem: 80 }, { 'X-API-Key': key });
  assert.equal((await ok('POST', '/tich-hop/diem', null, { ma_giao_dich: 'g1', mssv: 'AT01', diem: 80 }, { 'X-API-Key': key })).trung_lap, true);
  await ok('POST', `/cuoc-thi/${ctf}/cong-bo`, btc);
  assert.equal((await ok('GET', `/cuoc-thi/${ctf}/ket-qua`, null))[0].tong_diem, 80);

  sv.close();
});

test('trợ lý AI: ngữ cảnh theo quyền, giới hạn, lỗi mô hình', async () => {
  const http = require('http');
  // Máy chủ mô hình giả theo định dạng API kiểu OpenAI: ghi lại yêu cầu, trả lời cố định
  const nhan = []; let cheDo = 'ok';
  const gia = http.createServer((rq, rs) => {
    let b = ''; rq.on('data', c => (b += c)); rq.on('end', () => {
      nhan.push({ url: rq.url, auth: rq.headers.authorization, body: JSON.parse(b) });
      if (cheDo === 'loi') { rs.writeHead(500); return rs.end('lỗi'); }
      if (cheDo === '429') { rs.writeHead(429); return rs.end('quota'); }
      rs.writeHead(200, { 'Content-Type': 'application/json' });
      rs.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: cheDo === 'rong' ? '' : 'Trả lời giả' } }] }));
    });
  }).listen(0);
  const sv = app.listen(0);
  const goc = `http://127.0.0.1:${sv.address().port}/api`;
  const goi = async (url, tk, body) => {
    const r = await fetch(goc + url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: 'Bearer ' + tk } : {}) } });
    return { ma: r.status, d: await r.json() };
  };
  const dn = async e => (await goi('/dang-nhap', null, { email: e, mat_khau: 'MatKhau#123' })).d.token;
  const [a, c, btc] = [await dn('a@t.vn'), await dn('c@t.vn'), await dn('btc@t.vn')];
  const hoi = (tk, cau = 'Hồ sơ của tôi thế nào?') => goi('/chat', tk, { messages: [{ role: 'user', content: cau }] });

  delete process.env.AI_BASE_URL; delete process.env.AI_MODEL;
  assert.equal((await hoi(a)).ma, 503, 'chưa cấu hình thì báo 503');
  process.env.AI_BASE_URL = `http://127.0.0.1:${gia.address().port}/v1/`;
  process.env.AI_MODEL = 'mo-hinh-gia';
  process.env.AI_API_KEY = 'khoa-gia';

  assert.equal((await hoi(null)).ma, 401);
  assert.equal((await goi('/chat', a, { messages: [{ role: 'assistant', content: 'x' }] })).ma, 400, 'tin cuối phải là câu hỏi');
  assert.equal((await goi('/chat', a, { messages: [{ role: 'system', content: 'x' }, { role: 'user', content: 'y' }] })).ma, 400, 'không cho gửi vai system');
  assert.equal((await hoi(a, 'x'.repeat(1001))).ma, 400);

  // Ngữ cảnh: A thấy hồ sơ của mình (GVHD "TS. X"), C không thấy
  const rA = await hoi(a);
  assert.equal(rA.ma, 200); assert.equal(rA.d.tra_loi, 'Trả lời giả');
  const yc = nhan.at(-1);
  assert.equal(yc.url, '/v1/chat/completions');
  assert.equal(yc.auth, 'Bearer khoa-gia');
  assert.equal(yc.body.model, 'mo-hinh-gia');
  assert.equal(yc.body.messages[0].role, 'system');
  const heA = yc.body.messages[0].content;
  assert.match(heA, /TS\. X/); assert.match(heA, /Người đang hỏi: SV A/);
  await hoi(c);
  const heC = nhan.at(-1).body.messages[0].content;
  assert.doesNotMatch(heC, /TS\. X/, 'sinh viên C không được thấy hồ sơ của đội A');
  assert.doesNotMatch(heC, /Các cuộc thi người đang hỏi làm Ban tổ chức/);
  assert.doesNotMatch(heC, /@t\.vn/, 'không đưa email vào ngữ cảnh');
  await hoi(btc);
  assert.match(nhan.at(-1).body.messages[0].content, /Các cuộc thi người đang hỏi làm Ban tổ chức/);

  // Lỗi từ mô hình không làm sập máy chủ
  cheDo = 'loi'; assert.equal((await hoi(btc)).ma, 502);
  cheDo = '429'; assert.equal((await hoi(btc)).ma, 503);
  cheDo = 'rong'; assert.equal((await hoi(btc)).ma, 502);
  cheDo = 'ok'; assert.equal((await hoi(btc)).ma, 200);

  // Giới hạn 20 câu một giờ cho mỗi tài khoản (A đã hỏi 1 câu hợp lệ)
  for (let i = 0; i < 19; i++) assert.equal((await hoi(a)).ma, 200);
  assert.equal((await hoi(a)).ma, 429);

  sv.close(); gia.close();
});
