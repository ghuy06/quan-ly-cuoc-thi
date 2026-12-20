'use strict';
// Giao diện một trang (SPA), không dùng thư viện. Điều hướng theo hash: #/, #/dang-nhap, #/quan-ly/ho-so ...

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ngay = s => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');
const ngayGio = s => (s ? `${s.slice(11, 16)} ${ngay(s)}` : '');

let token = sessionStorage.getItem('token');
let toi = null;        // người dùng đang đăng nhập
let dsCuocThi = [];    // danh sách cuộc thi đã tải
let chiSo = 0;         // cuộc thi đang xem ở trang chủ
let ctChon = null;     // cuộc thi đang chọn trong khu quản lý

const TT_CUOC_THI = { BAN_NHAP: 'Bản nháp', MO_DANG_KY: 'Mở đăng ký', DONG_DANG_KY: 'Đã đóng đăng ký', DANG_THI: 'Đang thi',
  DANG_CHAM: 'Đang chấm', DA_CONG_BO: 'Đã công bố - Chờ phúc khảo', DA_KHOA: 'Đã chốt điểm (Chỉ đọc)', DA_HUY: 'Đã hủy' };
const TT_HO_SO = { CHO_DUYET: ['Chờ duyệt', 'vang'], DA_DUYET: ['Đã duyệt', 'xanh'], TU_CHOI: ['Từ chối', 'do'], DA_RUT: ['Đã rút', 'xam'] };
const TT_DON = { MOI_GUI: ['Mới gửi', 'vang'], DANG_CHAM_LAI: ['Đang chấm lại', 'vang'], DA_CHAM_LAI: ['Đã chấm lại', 'xanh'], BAC_BO: ['Bác bỏ', 'do'] };
const LOAI_HINH = { CTF: 'CTF', NCKH: 'Nghiên cứu khoa học', OLYMPIC: 'Olympic / Học thuật', PHONG_TRAO: 'Phong trào' };
const TIEP_THEO = { BAN_NHAP: 'MO_DANG_KY', MO_DANG_KY: 'DONG_DANG_KY', DONG_DANG_KY: 'DANG_THI', DANG_THI: 'DANG_CHAM' };
const nhan = ([chu, mau]) => `<span class="nhan ${mau}">${chu}</span>`;

// ---------- Gọi API ----------
async function api(pt, url, body) {
  const r = await fetch('/api' + url, {
    method: pt,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.loi || 'Có lỗi xảy ra');
  return d;
}
async function taiLen(input) { // trả về tên tệp trên máy chủ, hoặc null nếu không chọn tệp
  const f = input?.files[0];
  if (!f) return null;
  if (f.size > 20 * 1024 * 1024) throw new Error('Tệp vượt quá 20MB');
  const r = await fetch('/api/tep?ten=' + encodeURIComponent(f.name), { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream' }, body: f });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.loi || 'Không tải được tệp');
  return d.ten;
}
async function taiTep(ten) {
  const r = await fetch('/api/tep/' + ten, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) return bao('Không tải được tệp', true);
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await r.blob()), download: ten });
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- Thông báo, hộp thoại ----------
let henGio;
function bao(tb, laLoi) {
  const e = $('#thong-bao');
  e.textContent = tb;
  e.className = 'hien' + (laLoi ? ' loi' : '');
  clearTimeout(henGio);
  henGio = setTimeout(() => (e.className = ''), 4000);
}
// Bọc thao tác: báo lỗi, báo thành công, vẽ lại trang
async function lam(fn, tb) {
  try { await fn(); if (tb) bao(tb); dongModal(); await ve(); }
  catch (e) { bao(e.message, true); }
}
function moModal(tieuDe, html) {
  $('#modal').innerHTML = `<div class="modal-dau"><h3 id="ten-modal">${tieuDe}</h3><button onclick="dongModal()" aria-label="Đóng">×</button></div>${html}`;
  $('#nen-modal').hidden = false;
}
function dongModal() { $('#nen-modal').hidden = true; }
document.addEventListener('keydown', e => e.key === 'Escape' && dongModal());

// ---------- Khung trang ----------
function veKhung() {
  const h = location.hash;
  const muc = [['#/', 'Trang chủ'], ['#/ket-qua', 'Kết quả và Thành tích']];
  if (toi?.loai === 'CAN_BO') muc.push(['#/quan-ly/cuoc-thi', 'Quản lý cuộc thi'], ['#/cham', 'Chấm điểm']);
  if (toi?.loai === 'ADMIN') muc.push(['#/quan-tri', 'Quản trị']);
  const tatTroLy = !!toi && !toi.tro_ly_bat; // quản trị viên tắt trợ lý thì ẩn nút
  if (tatTroLy) $('#tro-ly').hidden = true;
  $('#nut-tro-ly').hidden = tatTroLy || !$('#tro-ly').hidden;
  if (!$('#tro-ly').hidden) veTroLy(); // đổi tài khoản khi khung trợ lý đang mở
  $('#menu').innerHTML = muc.map(([duong, ten]) => {
    const chon = duong === '#/' ? (h === '' || h === '#/') : h.startsWith(duong.split('/').slice(0, 2).join('/'));
    return `<a href="${duong}" class="${chon ? 'chon' : ''}">${duong === '#/' ? '<svg class="icon" aria-hidden="true"><use href="#home"/></svg>' : duong === '#/ket-qua' ? '<svg class="icon" aria-hidden="true"><use href="#cup"/></svg>' : ''}${ten}</a>`;
  }).join('');
  $('#tai-khoan').innerHTML = toi
    ? `<span>Xin chào, ${esc(toi.ho_ten)}</span><a href="#/toi" title="Trang cá nhân"><svg><use href="#avatar"/></svg></a><button class="lk" onclick="dangXuat()">Đăng xuất</button>`
    : `<a href="#/dang-nhap" class="dn-nho"><svg class="icon" aria-hidden="true"><use href="#login"/></svg>Đăng nhập</a>`;
}
function dangXuat() {
  token = toi = null;
  sessionStorage.removeItem('token');
  location.hash = '#/';
  ve();
  if (!$('#tro-ly').hidden) veTroLy();
}

async function ve() {
  const [, trang = '', con] = location.hash.split('/');
  const cac = { '': veTrangChu, 'dang-nhap': veDangNhap, 'ket-qua': veKetQua, toi: veCaNhan, 'quan-ly': veQuanLy, cham: veCham, 'quan-tri': veQuanTri };
  veKhung();
  try { $('#main').innerHTML = await (cac[trang] || veTrangChu)(con); }
  catch (e) { $('#main').innerHTML = `<div class="the loi">${esc(e.message)}</div>`; }
}
const canDangNhap = () => { if (!toi) { location.hash = '#/dang-nhap'; throw new Error('Vui lòng đăng nhập'); } };

// ---------- Trang chủ ----------
async function veTrangChu() {
  dsCuocThi = await api('GET', '/cuoc-thi');
  const tu = $('#tim').value.trim().toLowerCase();
  const ds = dsCuocThi.filter(c => c.trang_thai !== 'DA_HUY' && c.ten.toLowerCase().includes(tu));
  if (!ds.length) return `<h2 class="tieu-de">Danh sách cuộc thi</h2><div class="trong"><svg class="icon" aria-hidden="true"><use href="#search"/></svg><p>Không tìm thấy cuộc thi nào phù hợp.</p></div>`;
  chiSo = Math.min(chiSo, ds.length - 1);
  const c = ds[chiSo];
  const mauTT = t => (t === 'MO_DANG_KY' ? 'xanh' : ['DA_CONG_BO', 'DA_KHOA'].includes(t) ? 'xam' : 'vang');
  return `
    <h2 class="tieu-de">Danh sách cuộc thi <span class="so-luong">${ds.length}</span></h2>
    <div class="luoi-ct">${ds.map((x, i) => `
      <button class="the-ct ${i === chiSo ? 'chon' : ''}" onclick="chonCuocThi(${i}, true)">
        <span class="anh ${x.loai_hinh}" aria-hidden="true"><svg viewBox="0 0 320 138"><use href="#minh-hoa-${x.loai_hinh}"/></svg></span>
        <span class="loai ${x.loai_hinh}">${esc(LOAI_HINH[x.loai_hinh])}</span>
        <b>${esc(x.ten)}</b>
        <small><svg class="icon" aria-hidden="true"><use href="#calendar"/></svg>Hạn đăng ký: ${ngay(x.han_dang_ky)}</small>
        <span class="duoi-ct"><span class="nhan ${mauTT(x.trang_thai)}">${TT_CUOC_THI[x.trang_thai]}</span><svg class="icon" aria-hidden="true"><use href="#arrow"/></svg></span>
      </button>`).join('')}</div>
    <h2 class="tieu-de">Chi tiết cuộc thi</h2>
    <div class="xoay">
      <button onclick="chonCuocThi(${(chiSo - 1 + ds.length) % ds.length})" aria-label="Cuộc thi trước"><svg class="icon" aria-hidden="true"><use href="#prev"/></svg></button>
      <article class="the-lon" id="chi-tiet">
        <div class="anh ${c.loai_hinh}" aria-hidden="true"><svg viewBox="0 0 320 138"><use href="#minh-hoa-${c.loai_hinh}"/></svg></div>
        <div>
          <h2>${esc(c.ten)}</h2>
          <span class="nhan ${mauTT(c.trang_thai)}">${TT_CUOC_THI[c.trang_thai]}</span>
          <div class="noi-dung" style="margin-top:12px">${esc(c.mo_ta || 'Chưa có mô tả.')}</div>
          ${c.the_le ? `<h4>Thể lệ</h4><div class="noi-dung">${esc(c.the_le)}</div>` : ''}
          ${c.tieu_chi?.length ? `<h4>Tiêu chí chấm</h4><ul class="noi-dung">${c.tieu_chi.map(t => `<li>${esc(t.ten)}: ${t.diem_toi_da} điểm</li>`).join('')}</ul>` : ''}
          <dl>
            <dt>Loại hình</dt><dd>${esc(LOAI_HINH[c.loai_hinh])}</dd>
            <dt>Hình thức</dt><dd>${c.hinh_thuc === 'DOI' ? `Đội nhóm, tối đa ${c.so_tv_toi_da} người` : 'Cá nhân'}</dd>
            <dt>Thời gian thi</dt><dd>${ngayGio(c.bat_dau)} – ${ngayGio(c.ket_thuc)}</dd>
            ${c.han_phuc_khao ? `<dt>Hạn phúc khảo</dt><dd>${ngayGio(c.han_phuc_khao)}</dd>` : ''}
          </dl>
          <div class="chan-the">
            <span class="mo">Hạn đăng ký: <b>${ngayGio(c.han_dang_ky)}</b></span>
            ${c.trang_thai === 'MO_DANG_KY' ? `<button class="nut do" onclick="moDangKy(${c.id})">Đăng ký</button>` : '<span class="nhan xam">Đã đóng đăng ký</span>'}
          </div>
        </div>
      </article>
      <button onclick="chonCuocThi(${(chiSo + 1) % ds.length})" aria-label="Cuộc thi sau"><svg class="icon" aria-hidden="true"><use href="#next"/></svg></button>
      <p class="dem">${chiSo + 1} / ${ds.length}</p>
    </div>`;
}
async function chonCuocThi(i, cuon) {
  chiSo = i;
  await ve();
  if (cuon) $('#chi-tiet')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
$('#tim').addEventListener('input', () => { chiSo = 0; if (location.hash === '' || location.hash === '#/') ve(); else location.hash = '#/'; });

function moDangKy(id) {
  if (!toi) return (location.hash = '#/dang-nhap');
  if (toi.loai !== 'SINH_VIEN') return bao('Chỉ tài khoản sinh viên mới đăng ký dự thi', true);
  const c = dsCuocThi.find(x => x.id === id), doi = c.hinh_thuc === 'DOI';
  moModal('Đăng ký tham gia cuộc thi', `
    <h3 style="text-align:center;margin-bottom:10px">${esc(c.ten).toUpperCase()}</h3>
    <form onsubmit="guiDangKy(event, ${id})">
      <div class="luoi2">
        <label class="truong"><span>Họ và tên</span><input value="${esc(toi.ho_ten)}" disabled></label>
        <label class="truong"><span>Mã sinh viên</span><input value="${esc(toi.mssv)}" disabled></label>
      </div>
      <label class="truong"><span>Thực hiện đăng ký</span><input value="${doi ? 'Đội nhóm' : 'Cá nhân'}" disabled></label>
      ${doi ? `
        <label class="truong"><span>Tên đội <b class="loi">*</b></span><input name="ten_doi" required maxlength="100"></label>
        <label class="truong"><span>Mã sinh viên các thành viên khác (cách nhau dấu phẩy, đội tối đa ${c.so_tv_toi_da} người)</span>
          <input name="thanh_vien" placeholder="AT200302, AT200303"></label>` : ''}
      <label class="truong"><span>Tên dự án / đề tài dự thi</span><input name="de_tai" maxlength="500"></label>
      <div class="luoi2">
        <label class="truong"><span>Giảng viên hướng dẫn</span><input name="gvhd" maxlength="100"></label>
        <label class="truong"><span>Số điện thoại</span><input name="sdt" maxlength="20" inputmode="tel"></label>
      </div>
      <label class="truong"><span>Email</span><input value="${esc(toi.email)}" disabled></label>
      <div class="luoi2">
        <label class="truong"><span>Minh chứng kèm theo</span><input type="file" name="minh_chung"></label>
        <label class="truong"><span>Bài dự thi (có thể nộp sau)</span><input type="file" name="bai_thi"></label>
      </div>
      <div class="hang cach" style="margin-top:14px"><small>Các trường có <b class="loi">*</b> là bắt buộc</small>
        <span class="hang"><button type="button" class="nut" onclick="dongModal()">Hủy</button><button class="nut do">Xác nhận đăng ký</button></span></div>
    </form>`);
}
function guiDangKy(e, id) {
  e.preventDefault();
  const f = e.target;
  lam(async () => api('POST', `/cuoc-thi/${id}/dang-ky`, {
    ten_doi: f.ten_doi?.value, thanh_vien: (f.thanh_vien?.value || '').split(','),
    de_tai: f.de_tai.value, gvhd: f.gvhd.value, sdt: f.sdt.value,
    tep_minh_chung: await taiLen(f.minh_chung), tep_bai_thi: await taiLen(f.bai_thi),
  }), 'Đã gửi hồ sơ, đang chờ Ban tổ chức duyệt');
}

// ---------- Đăng nhập ----------
function veDangNhap() {
  return `<form class="khung-dn" onsubmit="guiDangNhap(event)">
    <img src="logo.png" alt="" width="62"><h2>Đăng nhập</h2>
    <label>Tài khoản<input name="email" placeholder="Mã sinh viên hoặc email" required autocomplete="username"></label>
    <label>Mật khẩu<input name="mat_khau" type="password" placeholder="Vui lòng nhập mật khẩu" required autocomplete="current-password"></label>
    <button class="nut">Đăng nhập</button>
  </form>`;
}
async function guiDangNhap(e) {
  e.preventDefault();
  try {
    token = (await api('POST', '/dang-nhap', { email: e.target.email.value, mat_khau: e.target.mat_khau.value })).token;
    sessionStorage.setItem('token', token);
    toi = await api('GET', '/toi');
    location.hash = toi.loai === 'ADMIN' ? '#/quan-tri' : toi.loai === 'CAN_BO' ? '#/quan-ly/cuoc-thi' : '#/toi';
  } catch (err) { bao(err.message, true); }
}

// ---------- Kết quả công khai ----------
let ctKetQua = null;
async function veKetQua() {
  dsCuocThi = await api('GET', '/cuoc-thi');
  const ds = dsCuocThi.filter(c => ['DA_CONG_BO', 'DA_KHOA'].includes(c.trang_thai));
  if (!ds.length) return `<div class="the"><h2>Kết quả và Thành tích</h2><p>Chưa có cuộc thi nào công bố kết quả.</p></div>`;
  if (!ds.some(c => c.id === ctKetQua)) ctKetQua = ds[0].id;
  const kq = await api('GET', `/cuoc-thi/${ctKetQua}/ket-qua`);
  return `<div class="the"><h2>Kết quả và Thành tích</h2>
    <p class="hang">Chọn cuộc thi: <select class="o-chon" onchange="ctKetQua=+this.value;ve()">${ds.map(c => `<option value="${c.id}" ${c.id === ctKetQua ? 'selected' : ''}>${esc(c.ten)}</option>`).join('')}</select>
      <span class="nhan ${ds.find(c => c.id === ctKetQua).trang_thai === 'DA_KHOA' ? 'xam' : 'vang'}">${TT_CUOC_THI[ds.find(c => c.id === ctKetQua).trang_thai]}</span></p>
    <div class="khung-bang">${bangXepHang(kq)}</div></div>`;
}
const bangXepHang = kq => `<table class="bang">
  <tr><th>Xếp hạng</th><th>Mã bài</th><th>Đội thi/Cá nhân</th><th>Đề tài</th><th>Tổng điểm</th><th>Giải</th></tr>
  ${kq.map(k => `<tr><td>${k.xep_hang}</td><td>BT${String(k.bai_thi_id).padStart(3, '0')}</td><td>${esc(k.ten)}</td><td>${esc(k.de_tai || '')}</td>
    <td class="diem-tong">${k.tong_diem}</td><td>${esc(k.giai_thuong || '')}</td></tr>`).join('') || '<tr><td colspan="6" class="mo">Chưa có kết quả.</td></tr>'}
</table>`;

// ---------- Trang cá nhân ----------
async function veCaNhan() {
  canDangNhap();
  const hs = window.hsToi = toi.loai === 'SINH_VIEN' ? await api('GET', '/toi/ho-so') : [];
  const giai = hs.filter(h => h.ket_qua?.giai_thuong);
  const coKq = hs.filter(h => h.trang_thai === 'DA_DUYET');
  return `<div class="ca-nhan">
    <div class="the ho-so-toi">
      <svg><use href="#avatar"/></svg><h3 style="margin:10px 0 4px">${esc(toi.ho_ten)}</h3>
      <p style="margin:0 0 10px"><u>${esc(toi.email)}</u>${toi.mssv ? `<br>${esc(toi.mssv)}` : ''}</p>
      <button class="nut vien nho" onclick="moDoiMatKhau()">Đổi mật khẩu</button>
    </div>
    <div class="the"><h3>Hoạt động gần đây</h3>
      ${hs.map(h => `<div class="muc">
        <span>Đã đăng ký <b>${esc(h.ten_cuoc_thi)}</b>${h.ten_doi ? ` – đội ${esc(h.ten_doi)}` : ''}
          ${h.ly_do_tu_choi && h.trang_thai === 'TU_CHOI' ? `<small class="loi">Ban tổ chức: ${esc(h.ly_do_tu_choi)}</small>` : ''}
          <small class="mo">Bài dự thi: ${h.bai_thi ? `đã nộp lúc ${ngayGio(h.bai_thi.nop_luc)}` : 'chưa nộp'}</small></span>
        <span class="hang">Trạng thái: ${nhan(TT_HO_SO[h.trang_thai])}
          ${h.trang_thai === 'CHO_DUYET' && h.la_truong_nhom && h.trang_thai_cuoc_thi === 'MO_DANG_KY' ? `<button class="nut nho vang" onclick="moSuaHoSo(${h.id})">Sửa hồ sơ</button>` : ''}
          ${['CHO_DUYET', 'DA_DUYET'].includes(h.trang_thai) && ['MO_DANG_KY', 'DONG_DANG_KY', 'DANG_THI'].includes(h.trang_thai_cuoc_thi)
            ? `<label class="nut nho vien">${h.bai_thi ? 'Nộp lại bài' : 'Nộp bài'}<input type="file" hidden onchange="nopBai(${h.id}, this)"></label>` : ''}
          ${h.la_truong_nhom && (h.trang_thai === 'CHO_DUYET' || (h.trang_thai === 'DA_DUYET' && h.trang_thai_cuoc_thi === 'MO_DANG_KY'))
            ? `<button class="nut nho" onclick="rutHoSo(${h.id})">Rút</button>` : ''}</span>
      </div>`).join('') || `<p class="mo">${toi.loai === 'SINH_VIEN' ? 'Bạn chưa đăng ký cuộc thi nào.' : 'Tài khoản cán bộ không có hồ sơ dự thi.'}</p>`}
    </div>
    <div class="the"><h3 style="text-align:center;margin-bottom:14px">Thành tích cá nhân</h3>
      ${giai.map(h => `<p class="hang" style="flex-wrap:nowrap;text-align:left"><span class="huy-chuong">${h.ket_qua.xep_hang}</span><span>Giải ${esc(h.ket_qua.giai_thuong)}<br>${esc(h.ten_cuoc_thi)}</span></p>`).join('') || '<p class="mo">Chưa có thành tích.</p>'}
    </div>
    <div class="the"><h3>Kết quả của tôi</h3>
      ${coKq.map(h => {
        const hetHan = h.han_phuc_khao && new Date(h.han_phuc_khao) < new Date();
        const duocPK = h.trang_thai_cuoc_thi === 'DA_CONG_BO' && h.bai_thi && h.ket_qua && !h.khieu_nai && !hetHan;
        return `<div class="muc"><div><h4>${esc(h.ten_cuoc_thi)}</h4>
          <small>Ngày: ${h.ket_qua ? ngay(h.ket_thuc) : TT_CUOC_THI[h.trang_thai_cuoc_thi]}</small>
          <small>Điểm số: ${h.ket_qua ? `<b>${h.ket_qua.tong_diem}</b> (hạng ${h.ket_qua.xep_hang})` : ''}</small>
          <small>Đạt giải: <b>${esc(h.ket_qua?.giai_thuong || '')}</b></small>
          ${h.khieu_nai ? `<small>Phúc khảo: ${nhan(TT_DON[h.khieu_nai.trang_thai])} ${esc(h.khieu_nai.phan_hoi || '')}</small>` : ''}
          ${!h.khieu_nai && hetHan && h.trang_thai_cuoc_thi === 'DA_CONG_BO' ? '<small class="mo">Đã hết hạn phúc khảo</small>' : ''}</div>
          <button class="nut do" ${duocPK ? `onclick="moPhucKhao(${h.bai_thi.id})"` : 'disabled'}>Phúc khảo</button></div>`;
      }).join('') || '<p class="mo">Chưa có kết quả.</p>'}
    </div>
  </div>`;
}
function moDoiMatKhau() {
  moModal('Đổi mật khẩu', `<form onsubmit="event.preventDefault(); lam(() => api('PUT', '/toi/mat-khau', { mat_khau_cu: this.cu.value, mat_khau_moi: this.moi.value }), 'Đã đổi mật khẩu')">
    <label class="truong"><span>Mật khẩu hiện tại</span><input name="cu" type="password" required autocomplete="current-password"></label>
    <label class="truong"><span>Mật khẩu mới (tối thiểu 8 ký tự)</span><input name="moi" type="password" required minlength="8" autocomplete="new-password"></label>
    <button class="nut do">Lưu</button></form>`);
}
function nopBai(id, input) { lam(async () => api('POST', `/ho-so/${id}/bai-thi`, { tep: await taiLen(input) }), 'Đã nộp bài'); }
function rutHoSo(id) { if (confirm('Rút hồ sơ đăng ký này?')) lam(() => api('POST', `/ho-so/${id}/rut`), 'Đã rút hồ sơ'); }
function moSuaHoSo(id) {
  const h = window.hsToi.find(x => x.id === id);
  moModal('Sửa hồ sơ', `<form onsubmit="event.preventDefault(); lam(async () => api('PUT', '/ho-so/${id}', { ten_doi: this.ten_doi?.value, de_tai: this.de_tai.value, gvhd: this.gvhd.value, sdt: this.sdt.value, tep_minh_chung: await taiLen(this.mc) }), 'Đã lưu hồ sơ')">
    <p class="mo">Sửa được khi hồ sơ đang chờ duyệt và còn hạn đăng ký.</p>
    ${h.ten_doi ? `<label class="truong"><span>Tên đội</span><input name="ten_doi" required maxlength="100" value="${esc(h.ten_doi)}"></label>` : ''}
    <label class="truong"><span>Tên dự án / đề tài</span><input name="de_tai" value="${esc(h.de_tai || '')}"></label>
    <label class="truong"><span>Giảng viên hướng dẫn</span><input name="gvhd" value="${esc(h.gvhd || '')}"></label>
    <label class="truong"><span>Số điện thoại</span><input name="sdt" value="${esc(h.sdt || '')}"></label>
    <label class="truong"><span>Minh chứng mới (để trống nếu giữ tệp cũ)</span><input type="file" name="mc"></label>
    <button class="nut do">Lưu</button></form>`);
}
function moPhucKhao(baiId) {
  moModal('Gửi đơn phúc khảo', `<form onsubmit="event.preventDefault(); lam(async () => api('POST', '/bai-thi/${baiId}/khieu-nai', { ly_do: this.ly_do.value, tep_minh_chung: await taiLen(this.mc) }), 'Đã gửi đơn phúc khảo')">
    <p>Mỗi bài thi chỉ được phúc khảo một lần.</p>
    <label class="truong"><span>Nội dung khiếu nại <b class="loi">*</b></span><textarea name="ly_do" rows="4" required maxlength="3000"></textarea></label>
    <label class="truong"><span>Minh chứng kèm theo</span><input type="file" name="mc"></label>
    <button class="nut do">Xác nhận gửi</button></form>`);
}

// ---------- Khu quản lý của Ban tổ chức ----------
const TAB_QL = { 'cuoc-thi': 'Quản lý cuộc thi', 'ho-so': 'Quản lý & duyệt hồ sơ đăng ký', 'phan-cong': 'Phân công giám khảo', 'ket-qua': 'Quản lý kết quả', 'khieu-nai': 'Quản lý Phúc khảo / Khiếu nại' };
async function veQuanLy(tab = 'cuoc-thi') {
  canDangNhap();
  if (toi.loai !== 'CAN_BO') throw new Error('Chỉ cán bộ mới vào được khu quản lý');
  dsCuocThi = await api('GET', '/cuoc-thi');
  const cuaToi = dsCuocThi.filter(c => c.la_btc);
  if (!cuaToi.some(c => c.id === ctChon)) ctChon = cuaToi[0]?.id ?? null;
  const ct = cuaToi.find(c => c.id === ctChon);
  const chonCT = `<p class="hang">Chọn cuộc thi: <select class="o-chon" onchange="ctChon=+this.value;ve()">${cuaToi.map(c => `<option value="${c.id}" ${c.id === ctChon ? 'selected' : ''}>${esc(c.ten)}</option>`).join('')}</select>
    ${ct ? `<span>Trạng thái:</span> <span class="nhan ${ct.trang_thai === 'DA_KHOA' ? 'xam' : 'vang'}">${TT_CUOC_THI[ct.trang_thai]}</span>` : ''}</p>`;
  const than = tab === 'cuoc-thi' ? qlCuocThi(cuaToi)
    : !ct ? { dau: '', than: '<p class="mo">Bạn chưa là Ban tổ chức của cuộc thi nào. Hãy tạo cuộc thi trước.</p>' }
    : await { 'ho-so': qlHoSo, 'phan-cong': qlPhanCong, 'ket-qua': qlKetQua, 'khieu-nai': qlKhieuNai }[tab](ct, chonCT);
  return `<div class="ql">
    <aside class="ben">${Object.entries(TAB_QL).map(([k, v]) => `<a href="#/quan-ly/${k}" class="${k === tab ? 'chon' : ''}">${v}</a>`).join('')}</aside>
    <section><div class="hang cach"><h2>${tab === 'cuoc-thi' ? 'Danh sách các cuộc thi' : TAB_QL[tab]}</h2><span class="hang khong-in">${than.dau}</span></div>
      <div class="the">${than.than}</div></section>
  </div>`;
}

function qlCuocThi(ds) {
  return {
    dau: `<button class="nut do" onclick="moCuocThi()">⊕ Tạo cuộc thi mới</button>`,
    than: `<table class="bang-ke"><tr><th>Tên cuộc thi</th><th>Thời gian</th><th>Trạng thái</th><th></th></tr>
      ${ds.map(c => `<tr><td>${esc(c.ten)}</td><td style="white-space:nowrap">${ngayGio(c.bat_dau)} –<br>${ngayGio(c.ket_thuc)}</td><td><span class="nhan ${c.trang_thai === 'MO_DANG_KY' ? 'xanh' : c.trang_thai === 'DA_HUY' ? 'do' : 'xam'}">${TT_CUOC_THI[c.trang_thai]}</span></td>
        <td><span class="hang" style="justify-content:flex-end;flex-wrap:nowrap;gap:6px">
          <button class="nut nho" ${['BAN_NHAP', 'MO_DANG_KY'].includes(c.trang_thai) ? '' : 'disabled'} onclick="moCuocThi(${c.id})">Chỉnh sửa</button>
          <button class="nut nho" ${TIEP_THEO[c.trang_thai] ? '' : 'disabled'} onclick="doiTrangThai(${c.id})">Đổi trạng thái</button>
          <button class="nut nho do" ${['BAN_NHAP', 'MO_DANG_KY'].includes(c.trang_thai) ? '' : 'disabled'} onclick="huyCuocThi(${c.id})" title="Hủy cuộc thi" aria-label="Hủy cuộc thi"><svg class="icon" aria-hidden="true"><use href="#trash"/></svg></button>
        </span></td></tr>`).join('') || '<tr><td colspan="4">Chưa có cuộc thi nào.</td></tr>'}</table>`,
  };
}
const hangTieuChi = (t = {}) => `<div class="hang tc" style="margin:4px 0"><input class="o" style="flex:1;width:auto" name="tc_ten" placeholder="Tên tiêu chí" value="${esc(t.ten || '')}" required>
  <input class="o" style="width:90px" name="tc_diem" type="number" min="1" max="100" step="0.5" placeholder="Điểm" value="${t.diem_toi_da ?? ''}" required>
  <button type="button" class="nut nho" onclick="this.parentNode.remove()" aria-label="Xóa tiêu chí">×</button></div>`;
async function moCuocThi(id) {
  const c = id ? await api('GET', '/cuoc-thi/' + id) : { tieu_chi: [{}], hinh_thuc: 'CA_NHAN', loai_hinh: 'NCKH', so_tv_toi_da: 3 };
  const khoaTC = id && c.trang_thai !== 'BAN_NHAP';
  const chon = (ten, ds, gt) => `<select name="${ten}">${Object.entries(ds).map(([k, v]) => `<option value="${k}" ${k === gt ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
  const o = (ten, nhanO, batBuoc = true) => `<label class="truong"><span>${nhanO}</span><input type="datetime-local" name="${ten}" value="${(c[ten] || '').slice(0, 16)}" ${batBuoc ? 'required' : ''}></label>`;
  moModal(id ? 'Chỉnh sửa cuộc thi' : 'Tạo cuộc thi mới', `<form onsubmit="luuCuocThi(event, ${id || 0})">
    <label class="truong"><span>Tên cuộc thi</span><input name="ten" value="${esc(c.ten || '')}" required maxlength="255"></label>
    <div class="luoi2">
      <label class="truong"><span>Loại hình</span>${chon('loai_hinh', LOAI_HINH, c.loai_hinh)}</label>
      <label class="truong"><span>Hình thức</span>${chon('hinh_thuc', { CA_NHAN: 'Cá nhân', DOI: 'Đội nhóm' }, c.hinh_thuc)}</label>
      <label class="truong"><span>Số thành viên tối đa (nếu thi đội)</span><input name="so_tv_toi_da" type="number" min="1" max="20" value="${c.so_tv_toi_da}"></label>
      ${o('han_dang_ky', 'Hạn đăng ký')}${o('bat_dau', 'Bắt đầu thi')}${o('ket_thuc', 'Kết thúc thi')}${o('han_phuc_khao', 'Hạn phúc khảo', false)}
    </div>
    <label class="truong"><span>Mô tả</span><textarea name="mo_ta" rows="3">${esc(c.mo_ta || '')}</textarea></label>
    <label class="truong"><span>Thể lệ và giải thưởng</span><textarea name="the_le" rows="3">${esc(c.the_le || '')}</textarea></label>
    <fieldset ${khoaTC ? 'disabled' : ''}><legend><b>Tiêu chí chấm</b> (tổng điểm tối đa phải bằng 100${khoaTC ? '; đã mở đăng ký nên không sửa được' : ''})</legend>
      <div id="ds-tc">${c.tieu_chi.map(hangTieuChi).join('')}</div>
      <button type="button" class="nut nho" onclick="document.querySelector('#ds-tc').insertAdjacentHTML('beforeend', hangTieuChi())">+ Thêm tiêu chí</button></fieldset>
    <p style="text-align:right"><button class="nut do">Lưu</button></p></form>`);
}
function luuCuocThi(e, id) {
  e.preventDefault();
  const f = e.target, b = Object.fromEntries(['ten', 'loai_hinh', 'hinh_thuc', 'so_tv_toi_da', 'han_dang_ky', 'bat_dau', 'ket_thuc', 'han_phuc_khao', 'mo_ta', 'the_le'].map(k => [k, f[k].value]));
  b.tieu_chi = [...f.querySelectorAll('.tc')].map(r => ({ ten: r.querySelector('[name=tc_ten]').value, diem_toi_da: r.querySelector('[name=tc_diem]').value }));
  lam(() => (id ? api('PUT', '/cuoc-thi/' + id, b) : api('POST', '/cuoc-thi', b)), 'Đã lưu cuộc thi');
}
function doiTrangThai(id) {
  const c = dsCuocThi.find(x => x.id === id), moi = TIEP_THEO[c.trang_thai];
  if (confirm(`Chuyển "${c.ten}" từ "${TT_CUOC_THI[c.trang_thai]}" sang "${TT_CUOC_THI[moi]}"?`))
    lam(() => api('POST', `/cuoc-thi/${id}/chuyen`, { trang_thai: moi }), 'Đã đổi trạng thái');
}
function huyCuocThi(id) {
  if (confirm('Hủy cuộc thi này? Thao tác không hoàn tác được.')) lam(() => api('POST', `/cuoc-thi/${id}/chuyen`, { trang_thai: 'DA_HUY' }), 'Đã hủy cuộc thi');
}
async function qlHoSo(ct, chonCT) {
  const ds = await api('GET', `/cuoc-thi/${ct.id}/ho-so`);
  window.dsHoSo = ds;
  return {
    dau: `<button class="nut" onclick="xuatCSV()">Xuất danh sách</button><button class="nut do" onclick="duyetNhanh(${ct.id})">Phê duyệt nhanh</button>`,
    than: `${chonCT}<div class="khung-bang"><table class="bang">
      <tr><th><input type="checkbox" onclick="document.querySelectorAll('.chon-hs').forEach(c => c.checked = this.checked)" aria-label="Chọn tất cả"></th>
        <th>Mã Sinh Viên</th><th>Đội thi/Cá nhân</th><th>Tên dự án/đề tài</th><th>Ngày đăng ký</th><th>Trạng thái</th><th>Thao tác</th></tr>
      ${ds.map(h => `<tr><td>${h.trang_thai === 'CHO_DUYET' ? `<input type="checkbox" class="chon-hs" value="${h.id}" aria-label="Chọn hồ sơ">` : ''}</td>
        <td>${esc(h.thanh_vien[0]?.mssv)}</td><td>${esc(h.ten_hien_thi)}</td><td>${esc(h.de_tai || '')}</td><td>${ngay(h.created_at)}</td>
        <td>${nhan(TT_HO_SO[h.trang_thai])}</td><td><button class="lk" onclick="moHoSo(${h.id})">Xem chi tiết</button></td></tr>`).join('') || '<tr><td colspan="7" class="mo">Chưa có hồ sơ.</td></tr>'}
    </table></div>`,
  };
}
function moHoSo(id) {
  const h = window.dsHoSo.find(x => x.id === id), cho = h.trang_thai === 'CHO_DUYET';
  moModal('Chi tiết phiếu đăng ký', `
    <div class="hai-cot"><div>Tên đội / cá nhân:<p>${esc(h.ten_hien_thi)} (${h.ten_doi ? 'Đội nhóm' : 'Cá nhân'})</p></div><div>Đề tài dự thi:<p>${esc(h.de_tai || 'Không có')}</p></div></div>
    Thành viên:<ul>${h.thanh_vien.map(t => `<li>${esc(t.mssv)} - ${esc(t.ho_ten)} (${t.la_truong_nhom ? 'Đội trưởng' : 'Thành viên'})</li>`).join('')}</ul>
    <p>GVHD: ${esc(h.gvhd || 'Không có')} · SĐT: ${esc(h.sdt || 'Không có')}</p>
    <p>Minh chứng nộp kèm: ${h.tep_minh_chung ? `<button class="lk" onclick="taiTep('${h.tep_minh_chung}')"><i>Tải xuống file minh chứng kèm theo</i></button>` : '<span class="mo">không có</span>'}</p>
    <p>Bài dự thi: ${h.bai_thi?.duong_dan_tep ? `<button class="lk" onclick="taiTep('${h.bai_thi.duong_dan_tep}')"><i>Tải bài dự thi</i></button>` : '<span class="mo">chưa nộp</span>'}</p>
    <p>Trạng thái: ${nhan(TT_HO_SO[h.trang_thai])} ${esc(h.ly_do_tu_choi || '')}</p>
    ${cho ? `<label class="truong"><span>Lý do (bắt buộc nếu Từ chối):</span><textarea id="ly-do" rows="3"></textarea></label>
      <div class="hang" style="justify-content:flex-end">
        <button class="nut den" onclick="duyet(${id}, 'TU_CHOI')">Từ chối</button>
        <button class="nut do" onclick="duyet(${id}, 'DA_DUYET')">Phê duyệt</button></div>` : ''}`);
}
function duyet(id, qd) { lam(() => api('POST', `/ho-so/${id}/duyet`, { quyet_dinh: qd, ly_do: $('#ly-do').value }), 'Đã cập nhật hồ sơ'); }
function duyetNhanh(cid) {
  const ids = [...document.querySelectorAll('.chon-hs:checked')].map(c => +c.value);
  if (!ids.length) return bao('Hãy tích chọn các hồ sơ chờ duyệt', true);
  lam(() => api('POST', `/cuoc-thi/${cid}/duyet-nhanh`, { ids }), `Đã phê duyệt ${ids.length} hồ sơ`);
}
function xuatCSV() {
  const o = v => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`; // chặn công thức khi mở bằng Excel
  const dong = window.dsHoSo.filter(h => h.trang_thai === 'DA_DUYET').flatMap(h => h.thanh_vien.map(t => [h.id, h.ten_hien_thi, t.mssv, t.ho_ten, t.la_truong_nhom ? 'Đội trưởng' : 'Thành viên', h.de_tai].map(o).join(',')));
  const blob = new Blob(['﻿Mã hồ sơ,Đội/Cá nhân,MSSV,Họ tên,Vai trò,Đề tài\n' + dong.join('\n')], { type: 'text/csv' });
  Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'danh-sach-thi-sinh.csv' }).click();
}

async function qlPhanCong(ct, chonCT) {
  const ds = await api('GET', `/cuoc-thi/${ct.id}/bai-thi`);
  window.dsBai = ds;
  return {
    dau: '',
    than: `${chonCT}<div class="khung-bang"><table class="bang">
      <tr><th>Mã bài</th><th>Đội thi/Cá nhân</th><th>Tên dự án/đề tài</th><th>Giám khảo phụ trách</th><th>Thao tác</th></tr>
      ${ds.map(b => `<tr><td>BT${String(b.id).padStart(3, '0')}</td><td>${esc(b.ten)}</td><td>${esc(b.de_tai || '')}</td>
        <td>${b.giam_khao.map(g => esc(g.ho_ten) + (g.da_gui_diem ? ' ✓' : '')).join(', ') || '<i class="loi">Chưa phân công</i>'}</td>
        <td><button class="lk" onclick="moPhanCong(${b.id})">Xem chi tiết</button></td></tr>`).join('') || '<tr><td colspan="5" class="mo">Chưa có bài thi nào của hồ sơ đã duyệt.</td></tr>'}
    </table></div><p class="mo">✓: giám khảo đã gửi điểm.</p>`,
  };
}
async function moPhanCong(id) {
  const b = window.dsBai.find(x => x.id === id), cb = await api('GET', '/can-bo');
  moModal('Phân công giám khảo', `
    <div class="hai-cot"><div>Mã bài thi:<p>BT${String(b.id).padStart(3, '0')} - ${esc(b.de_tai || '')}</p></div><div>Đội thi / Cá nhân:<p>${esc(b.ten)}</p></div></div>
    <p>Chọn hội đồng giám khảo (có thể chọn nhiều):</p>
    <div class="chon-hoi-dong">${cb.filter(g => g.id !== toi.id).map(g => `<label style="display:block;margin:4px 0">
      <input type="checkbox" class="chon-gk" value="${g.id}" ${b.giam_khao.some(x => x.id === g.id) ? 'checked' : ''}> ${esc(g.ho_ten)} <span class="mo">(${esc(g.email)})</span></label>`).join('')}</div>
    <p>${b.duong_dan_tep ? `<button class="lk" onclick="taiTep('${b.duong_dan_tep}')">Tải bài dự thi</button>` : ''}</p>
    <p style="text-align:right"><button class="nut do" onclick="luuPhanCong(${id})">Lưu phân công</button></p>`);
}
function luuPhanCong(id) {
  lam(() => api('PUT', `/bai-thi/${id}/phan-cong`, { giam_khao_ids: [...document.querySelectorAll('.chon-gk:checked')].map(c => +c.value) }), 'Đã lưu phân công');
}

async function qlKetQua(ct, chonCT) {
  const kq = await api('GET', `/cuoc-thi/${ct.id}/ket-qua`);
  const nut = { DANG_CHAM: `<button class="nut" onclick="tongHopDiem(${ct.id})">Tổng hợp điểm</button><button class="nut do" onclick="congBo(${ct.id})">Phê duyệt & Công bố</button>`,
    DA_CONG_BO: `<button class="nut do" onclick="chotSo(${ct.id})">Chốt điểm</button>`, DA_KHOA: `<button class="nut vien" onclick="print()">⭳ Xuất báo cáo PDF</button>` }[ct.trang_thai] || '';
  return {
    dau: nut,
    than: `${chonCT}<div class="khung-bang">${bangXepHang(kq)}</div>`,
  };
}
async function tongHopDiem(cid) {
  try {
    const r = await api('POST', `/cuoc-thi/${cid}/tong-hop`);
    bao((r.chua_cham ? `Đã tổng hợp. Còn ${r.chua_cham} bài thi chưa có đủ điểm.` : 'Đã tổng hợp, mọi bài đã đủ điểm.')
      + (r.chua_nop ? ` Có ${r.chua_nop} hồ sơ đã duyệt nhưng chưa nộp bài (không được xếp hạng).` : ''), !!(r.chua_cham || r.chua_nop));
    ve();
  } catch (e) { bao(e.message, true); }
}
function congBo(cid) { if (confirm('Công bố kết quả? Sau khi công bố, điểm chỉ thay đổi qua phúc khảo.')) lam(() => api('POST', `/cuoc-thi/${cid}/cong-bo`), 'Đã công bố kết quả'); }
function chotSo(cid) { if (confirm('Chốt sổ cuộc thi? Dữ liệu điểm sẽ bị khóa vĩnh viễn.')) lam(() => api('POST', `/cuoc-thi/${cid}/chot-so`), 'Đã chốt sổ'); }

async function qlKhieuNai(ct, chonCT) {
  const ds = await api('GET', `/cuoc-thi/${ct.id}/khieu-nai`);
  window.dsDon = ds;
  const cho = ds.filter(k => ['MOI_GUI', 'DANG_CHAM_LAI'].includes(k.trang_thai)).length;
  return {
    dau: `<span class="nhan do">Đơn chờ xử lý: ${cho}</span>`,
    than: `${chonCT}<div class="khung-bang"><table class="bang">
      <tr><th>Mã đơn</th><th>Đội thi/Cá nhân</th><th>Ngày gửi</th><th>Điểm hiện tại</th><th>Trạng thái</th><th>Thao tác</th></tr>
      ${ds.map(k => `<tr><td>PK${String(k.id).padStart(3, '0')}</td><td>${esc(k.ten)}</td><td>${ngay(k.created_at)}</td><td>${k.tong_diem ?? ''}</td>
        <td>${nhan(TT_DON[k.trang_thai])}</td><td><button class="lk" onclick="moDon(${k.id})">${k.trang_thai === 'MOI_GUI' ? 'Xử lý' : 'Xem chi tiết'}</button></td></tr>`).join('') || '<tr><td colspan="6" class="mo">Chưa có đơn nào.</td></tr>'}
    </table></div>`,
  };
}
function moDon(id) {
  const k = window.dsDon.find(x => x.id === id), mo = k.trang_thai === 'MOI_GUI';
  moModal(`Chi tiết đơn khiếu nại: PK${String(k.id).padStart(3, '0')}`, `
    <div class="hai-cot"><div>Tên đội / cá nhân:<p>BT${String(k.bai_thi_id).padStart(3, '0')} / ${esc(k.ten)}</p></div><div>Điểm hiện tại:<p>${k.tong_diem ?? ''}</p></div></div>
    <p>Nội dung khiếu nại (người gửi: ${esc(k.nguoi_gui)}):</p><div class="noi-dung don">${esc(k.ly_do)}</div>
    <p>Minh chứng nộp kèm: ${k.tep_minh_chung ? `<button class="lk" onclick="taiTep('${k.tep_minh_chung}')"><i>Tải xuống file minh chứng kèm theo</i></button>` : '<span class="mo">không có</span>'}</p>
    <hr style="border:0;border-top:1px solid var(--do)"><p><b>Quyết định của Ban Tổ Chức</b> · ${nhan(TT_DON[k.trang_thai])}</p>
    ${k.phan_hoi ? `<p>Phản hồi: ${esc(k.phan_hoi)}</p>` : ''}
    ${k.trang_thai === 'DANG_CHAM_LAI' ? `<p class="mo">Còn ${k.gk_chua_gui} giám khảo chưa gửi lại điểm. Khi tất cả đã gửi, kết quả tự cập nhật.</p>` : ''}
    ${mo ? `<label class="truong"><span>Phản hồi cho sinh viên (bắt buộc)</span><textarea id="phan-hoi" rows="2"></textarea></label>
      <div class="hang" style="justify-content:flex-end">
        <button class="nut den" onclick="xuLyDon(${id}, false)">Bác bỏ</button>
        <button class="nut do" onclick="xuLyDon(${id}, true)">Cho chấm lại</button></div>` : ''}`);
}
function xuLyDon(id, chamLai) {
  lam(() => api('POST', `/khieu-nai/${id}/xu-ly`, { cham_lai: chamLai, phan_hoi: $('#phan-hoi').value }), chamLai ? 'Đã mở lại quyền chấm cho giám khảo' : 'Đã bác bỏ đơn');
}

// ---------- Giám khảo chấm điểm ----------
async function veCham() {
  canDangNhap();
  const ds = await api('GET', '/cham');
  return `<h2 style="font-size:24px;margin-bottom:12px">Bài thi được phân công</h2><div class="the"><table class="bang">
    <tr><th>Mã bài</th><th>Cuộc thi</th><th>Tên dự án/đề tài</th><th>Trạng thái</th><th>Điểm</th><th>Thao tác</th></tr>
    ${ds.map(p => `<tr><td>BT${String(p.bai_thi_id).padStart(3, '0')}</td><td>${esc(p.ten_cuoc_thi)}</td><td>${esc(p.de_tai || '')}</td>
      <td>${p.da_gui_diem ? nhan(['Đã gửi điểm', 'xanh']) : nhan(['Chưa gửi', 'vang'])}</td><td>${p.tong}</td>
      <td><button class="lk" onclick="moPhieu(${p.id})">${!p.duoc_sua ? 'Xem' : p.da_gui_diem ? 'Xem lại / Sửa' : 'Vào chấm'}</button></td></tr>`).join('') || '<tr><td colspan="6" class="mo">Bạn chưa được phân công bài nào.</td></tr>'}
  </table></div>`;
}
async function moPhieu(id) {
  const p = await api('GET', '/phan-cong/' + id).catch(e => bao(e.message, true));
  if (!p) return;
  const max = p.tieu_chi.reduce((s, t) => s + t.diem_toi_da, 0), khoa = p.duoc_sua ? '' : 'disabled';
  moModal(`Phiếu chấm điểm: BT${String(p.bai_thi_id).padStart(3, '0')}`, `
    <div class="hang cach"><span>${esc(p.de_tai || '')}</span>${p.duong_dan_tep ? `<button class="nut vien nho" onclick="taiTep('${p.duong_dan_tep}')">Tải bài làm</button>` : '<span class="mo">Không có tệp bài làm</span>'}</div>
    <hr style="border:0;border-top:1px solid var(--do)">
    <form class="phieu" id="phieu">
      <div><b>Bảng tiêu chí đánh giá:</b><ol>${p.tieu_chi.map(t => `<li><div><span>${esc(t.ten)}</span>
          <span><input type="number" min="0" max="${t.diem_toi_da}" step="0.25" data-tc="${t.id}" value="${t.diem ?? ''}" oninput="tinhTong()" ${khoa} aria-label="${esc(t.ten)}"> /${t.diem_toi_da}</span></div></li>`).join('')}</ol>
        <b>Nhận xét chuyên môn:</b><textarea class="o" id="nhan-xet" rows="4" ${khoa}>${esc(p.nhan_xet || '')}</textarea></div>
      <aside><div class="o-tong">Tổng điểm<b id="tong">0</b>/${max}</div>
        ${p.duoc_sua ? `<button type="button" class="nut vien" onclick="guiDiem(${id}, false)">Lưu tạm (Chưa gửi)</button>
          <button type="button" class="nut do" onclick="guiDiem(${id}, true)">Xác nhận & Gửi điểm</button>` : '<p class="mo">Cổng nhập điểm đã đóng.</p>'}</aside>
    </form>`);
  tinhTong();
}
function tinhTong() { $('#tong').textContent = [...document.querySelectorAll('#phieu [data-tc]')].reduce((s, i) => s + (+i.value || 0), 0); }
function guiDiem(id, gui) {
  const diem = Object.fromEntries([...document.querySelectorAll('#phieu [data-tc]')].map(i => [i.dataset.tc, i.value]));
  lam(() => api('PUT', `/phan-cong/${id}/diem`, { diem, nhan_xet: $('#nhan-xet').value, gui }), gui ? 'Đã gửi điểm' : 'Đã lưu tạm');
}

// ---------- Quản trị ----------
async function veQuanTri() {
  canDangNhap();
  const [tk, nd, nk, tl] = await Promise.all([api('GET', '/thong-ke'), api('GET', '/nguoi-dung'), api('GET', '/nhat-ky'), api('GET', '/tro-ly')]);
  const LOAI = { ADMIN: 'Quản trị viên', CAN_BO: 'Cán bộ (BTC/BGK)', SINH_VIEN: 'Sinh viên' };
  return `<h2 style="font-size:24px;margin-bottom:12px">Thống kê tổng quan</h2>
    <div class="o-so"><div><b>${tk.cuoc_thi}</b>Cuộc thi</div><div><b>${tk.tai_khoan}</b>Tài khoản hoạt động</div><div><b>${tk.thi_sinh}</b>Thí sinh đã duyệt</div><div><b>${tk.khieu_nai_cho}</b>Đơn phúc khảo chờ</div></div>
    <div class="the" style="margin-bottom:20px"><p>Hồ sơ theo trạng thái: ${tk.ho_so.map(h => `${nhan(TT_HO_SO[h.trang_thai])} ${h.n}`).join(' · ') || 'chưa có'}</p>
      <p>Cuộc thi theo trạng thái: ${tk.theo_trang_thai.map(c => `${TT_CUOC_THI[c.trang_thai]}: ${c.n}`).join(' · ') || 'chưa có'}</p></div>
    <div class="hang cach"><h2>Quản lý tài khoản</h2><button class="nut do" onclick="moTaoTaiKhoan()">⊕ Thêm tài khoản</button></div>
    <div class="hang" style="margin-top:12px;gap:8px"><input id="loc-tk" type="search" placeholder="Tìm theo mã SV, họ tên, email" oninput="locTaiKhoan()" style="flex:1">
      <select id="loc-loai" onchange="locTaiKhoan()"><option value="">Tất cả loại</option>${Object.entries(LOAI).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    <div class="the" style="margin:12px 0 20px;max-height:420px;overflow:auto"><table class="bang" id="bang-tk"><tr><th>Mã SV</th><th>Họ tên</th><th>Email</th><th>Loại</th><th>Trạng thái</th><th>Thao tác</th></tr>
      ${nd.map(u => `<tr data-loai="${u.loai}"><td>${esc(u.mssv || '')}</td><td>${esc(u.ho_ten)}</td><td>${esc(u.email)}</td><td>${LOAI[u.loai]}</td>
        <td>${u.trang_thai === 'ACTIVE' ? nhan(['Hoạt động', 'xanh']) : nhan(['Đã khóa', 'do'])}</td>
        <td>${u.id === toi.id ? '<span class="mo">(tài khoản của bạn)</span>' : `<button class="lk" onclick="khoaTaiKhoan(${u.id}, '${u.trang_thai === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'}')">${u.trang_thai === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}</button>`} ·
          <button class="lk" onclick="datLaiMatKhau(${u.id})">Đặt lại mật khẩu</button></td></tr>`).join('')}</table></div>
    <div class="hang cach"><h2>Quản lý trợ lý AI</h2>${tl.bat ? nhan(['Đang bật', 'xanh']) : nhan(['Đang tắt', 'do'])}</div>
    <div class="o-so" style="margin-top:12px"><div><b>${tl.thong_ke.hom_nay}</b>Câu hỏi hôm nay</div><div><b>${tl.thong_ke.tong}</b>Tổng câu hỏi</div><div><b>${tl.thong_ke.nguoi_hoi}</b>Người đã hỏi</div><div><b>${tl.thong_ke.loi}</b>Lượt lỗi dịch vụ AI</div></div>
    <form class="the" style="margin:12px 0" onsubmit="event.preventDefault(); luuTroLy(this)">
      <label class="hang" style="gap:8px;justify-content:flex-start"><input type="checkbox" name="bat" ${tl.bat ? 'checked' : ''} style="width:auto"> Bật trợ lý AI cho người dùng</label>
      <label class="truong"><span>Tri thức bổ sung (câu hỏi thường gặp, thông tin chung). Trợ lý dùng nội dung này khi trả lời.</span>
        <textarea name="tri_thuc" rows="5" maxlength="20000" placeholder="Hỏi: Phòng thi ở đâu?&#10;Đáp: Tầng 3 nhà A2.">${esc(tl.tri_thuc || '')}</textarea></label>
      <p class="hang cach"><small class="mo">${tl.cap_nhat_luc ? 'Cập nhật lần cuối: ' + ngayGio(tl.cap_nhat_luc) : 'Chưa cập nhật lần nào'}</small><button class="nut do">Lưu cấu hình</button></p>
    </form>
    <div class="the" style="margin-bottom:20px;max-height:360px;overflow:auto"><table class="bang"><tr><th>Thời điểm</th><th>Người hỏi</th><th>Câu hỏi</th><th>Trả lời</th></tr>
      ${tl.lich_su.map(h => `<tr><td>${ngayGio(h.thoi_diem)}</td><td>${esc(h.ho_ten)}${h.mssv ? ` (${esc(h.mssv)})` : ''}</td><td>${esc(h.cau_hoi)}</td>
        <td>${h.tra_loi ? esc(h.tra_loi.length > 160 ? h.tra_loi.slice(0, 160) + '…' : h.tra_loi) : nhan(['Lỗi dịch vụ AI', 'do'])}</td></tr>`).join('') || '<tr><td colspan="4" class="mo">Chưa có câu hỏi nào.</td></tr>'}</table></div>
    <div class="hang cach"><h2>Nhật ký hệ thống</h2>${nk.nguyen_ven ? nhan(['Chuỗi băm nguyên vẹn', 'xanh']) : nhan(['Phát hiện nhật ký bị sửa', 'do'])}</div>
    <div class="the" style="margin-top:12px;max-height:420px;overflow:auto"><table class="bang"><tr><th>Thời điểm</th><th>Người thực hiện</th><th>Hành động</th><th>Đối tượng</th><th>Cũ → Mới</th><th>Lý do</th></tr>
      ${nk.ds.map(d => `<tr><td>${ngayGio(d.thoi_diem)}</td><td>${esc(d.ho_ten || 'Hệ thống (tự động)')}</td><td>${esc(d.hanh_dong)}</td><td>${esc(d.bang || '')} #${d.ban_ghi_id ?? ''}</td>
        <td>${esc(d.gia_tri_cu || '')} → ${esc(d.gia_tri_moi || '')}</td><td>${esc(d.ly_do || '')}</td></tr>`).join('')}</table></div>`;
}
function luuTroLy(f) {
  lam(async () => { await api('PUT', '/tro-ly', { bat: f.bat.checked, tri_thuc: f.tri_thuc.value }); toi.tro_ly_bat = f.bat.checked; }, 'Đã lưu cấu hình trợ lý');
}
function locTaiKhoan() {
  const tu = $('#loc-tk').value.trim().toLowerCase(), loai = $('#loc-loai').value;
  for (const r of [...$('#bang-tk').rows].slice(1))
    r.hidden = (loai && r.dataset.loai !== loai) || !r.textContent.toLowerCase().includes(tu);
}
function moTaoTaiKhoan() {
  moModal('Thêm tài khoản', `<form onsubmit="event.preventDefault(); lam(() => api('POST', '/nguoi-dung', Object.fromEntries(new FormData(this))), 'Đã tạo tài khoản')">
    <div class="luoi2">
      <label class="truong"><span>Họ tên</span><input name="ho_ten" required maxlength="100"></label>
      <label class="truong"><span>Email</span><input name="email" type="email" required></label>
      <label class="truong"><span>Loại tài khoản</span><select name="loai"><option value="SINH_VIEN">Sinh viên</option><option value="CAN_BO">Cán bộ (BTC/BGK)</option><option value="ADMIN">Quản trị viên</option></select></label>
      <label class="truong"><span>Mã sinh viên (nếu là sinh viên)</span><input name="mssv" maxlength="20"></label>
    </div>
    <label class="truong"><span>Mật khẩu ban đầu (tối thiểu 8 ký tự)</span><input name="mat_khau" type="password" required minlength="8" autocomplete="new-password"></label>
    <p style="text-align:right"><button class="nut do">Tạo tài khoản</button></p></form>`);
}
function khoaTaiKhoan(id, tt) { lam(() => api('PUT', '/nguoi-dung/' + id, { trang_thai: tt }), 'Đã cập nhật tài khoản'); }
function datLaiMatKhau(id) {
  const mk = prompt('Mật khẩu mới (tối thiểu 8 ký tự):');
  if (mk) lam(() => api('PUT', '/nguoi-dung/' + id, { mat_khau: mk }), 'Đã đặt lại mật khẩu');
}

// ---------- Trợ lý AI ----------
let hoiThoai = [];      // { role: 'user' | 'assistant', content, loi? }
let chatCua = null;     // id người dùng sở hữu cuộc hội thoại đang hiện
let dangHoi = false;

const GOI_Y = {
  SINH_VIEN: ['Hồ sơ của tôi đã được duyệt chưa?', 'Cuộc thi nào đang mở đăng ký?', 'Làm sao để gửi phúc khảo?'],
  CAN_BO: ['Cuộc thi tôi phụ trách còn bao nhiêu hồ sơ chờ duyệt?', 'Còn bài nào chưa đủ điểm không?', 'Đơn phúc khảo nào chưa xử lý?'],
  ADMIN: ['Hiện có những cuộc thi nào?', 'Kết quả cuộc thi gần nhất thế nào?'],
};
// Hiển thị chữ của mô hình an toàn: thoát HTML trước, rồi mới đổi **đậm** và gạch đầu dòng
const dinhDang = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^\s*[*-] /gm, '• ');

function veTroLy() {
  if ((toi?.id ?? null) !== chatCua) { hoiThoai = []; chatCua = toi?.id ?? null; } // đổi tài khoản thì xóa hội thoại cũ
  const ds = $('#tl-ds');
  if (!toi) {
    ds.innerHTML = `<div class="tl-tin assistant">Vui lòng <a href="#/dang-nhap" onclick="moTroLy(false)">đăng nhập</a> để dùng trợ lý.</div>`;
  } else if (!hoiThoai.length) {
    ds.innerHTML = `<div class="tl-tin assistant">Xin chào ${esc(toi.ho_ten)}. Tôi trả lời các câu hỏi về cuộc thi, hồ sơ và kết quả của bạn. Tôi không thực hiện thao tác thay bạn.</div>
      <div class="tl-goi-y">${(GOI_Y[toi.loai] || []).map(g => `<button type="button" onclick="hoiTroLy(null, this.textContent)">${esc(g)}</button>`).join('')}</div>`;
  } else {
    ds.innerHTML = hoiThoai.map(m => `<div class="tl-tin ${m.loi ? (m.role === 'assistant' ? 'loi' : 'user') : m.role}">${m.role === 'assistant' ? dinhDang(m.content) : esc(m.content)}</div>`).join('')
      + (dangHoi ? '<div class="tl-tin assistant cho">Đang trả lời…</div>' : '');
  }
  ds.scrollTop = ds.scrollHeight;
  $('#tl-o').disabled = $('#tl-form button').disabled = !toi || dangHoi;
}
function moTroLy(mo = $('#tro-ly').hidden) {
  $('#tro-ly').hidden = !mo;
  $('#nut-tro-ly').hidden = mo;
  $('#nut-tro-ly').setAttribute('aria-expanded', mo);
  if (mo) { veTroLy(); $('#tl-o').focus(); }
}
async function hoiTroLy(e, cau) {
  e?.preventDefault();
  cau = (cau ?? $('#tl-o').value).trim();
  if (!cau || dangHoi || !toi) return;
  $('#tl-o').value = '';
  const tin = { role: 'user', content: cau };
  hoiThoai.push(tin);
  dangHoi = true; veTroLy();
  try {
    const { tra_loi } = await api('POST', '/chat', { messages: hoiThoai.filter(m => !m.loi).map(({ role, content }) => ({ role, content })) });
    hoiThoai.push({ role: 'assistant', content: tra_loi });
  } catch (err) {
    tin.loi = true; // câu hỏi lỗi không gửi lại trong các lượt sau
    hoiThoai.push({ role: 'assistant', content: err.message, loi: true });
  }
  dangHoi = false; veTroLy();
  $('#tl-o').focus();
}
$('#tl-o').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) hoiTroLy(e); });

// ---------- Khởi động ----------
window.addEventListener('hashchange', ve);
(async () => {
  if (token) toi = await api('GET', '/toi').catch(() => { token = null; sessionStorage.removeItem('token'); return null; });
  ve();
})();
