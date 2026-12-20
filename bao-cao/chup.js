'use strict';
// Chụp sơ đồ (so-do.html) và màn hình hệ thống (localhost:3000) thành PNG trong hinh/ bằng Edge headless qua CDP.
// Chạy: node chup.js   (hệ thống phải đang chạy ở cổng 3000 với dữ liệu mẫu)
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const MK = 'Kma@2026demo'; // mật khẩu mẫu trong he-thong/seed.js
const ngu = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-chup-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=9333', '--user-data-dir=' + tam, '--hide-scrollbars', '--window-size=1400,900', 'about:blank']);
  let trang;
  for (let i = 0; i < 40 && !trang; i++) { await ngu(250); trang = await fetch('http://127.0.0.1:9333/json').then(r => r.json()).then(d => d.find(t => t.type === 'page')).catch(() => null); }
  const ws = new WebSocket(trang.webSocketDebuggerUrl);
  await new Promise(r => (ws.onopen = r));
  let id = 0; const cho = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (cho.has(m.id)) { cho.get(m.id)(m); cho.delete(m.id); } };
  const gui = (method, params = {}) => new Promise((ok, loi) => { cho.set(++id, m => (m.error ? loi(new Error(method + ': ' + m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id, method, params })); });
  const js = async expr => {
    const r = await gui('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const luu = async (ten, clip) => {
    const r = await gui('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
    fs.writeFileSync(path.join(__dirname, 'hinh', ten + '.png'), Buffer.from(r.data, 'base64'));
    console.log('  ' + ten);
  };
  await gui('Page.enable');

  // 1. Sơ đồ
  await gui('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 2, mobile: false });
  await gui('Page.navigate', { url: require('url').pathToFileURL(path.join(__dirname, 'so-do.html')).href });
  for (let i = 0; i < 80; i++) { await ngu(250); if (await js('return window.xong || window.loiVe || false').catch(() => false)) break; }
  const loiVe = await js('return window.loiVe || null');
  if (loiVe) console.log('LỖI VẼ:', loiVe);
  for (const s of await js(`return [...document.querySelectorAll('section')].map(s => { const r = s.getBoundingClientRect(); return { id: s.id, x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height, loi: /Syntax error/.test(s.textContent) }; })`)) {
    if (s.loi) console.log('  LỖI CÚ PHÁP: ' + s.id);
    await luu(s.id, { x: s.x, y: s.y, width: s.width, height: s.height, scale: 1 });
  }

  // 2. Màn hình hệ thống
  await gui('Emulation.setDeviceMetricsOverride', { width: 1366, height: 860, deviceScaleFactor: 1.5, mobile: false });
  await gui('Page.navigate', { url: 'http://localhost:3000/' });
  await ngu(1200);
  const vao = ten => js(ten ? `token = (await api('POST', '/dang-nhap', { email: '${ten}@kma.local', mat_khau: '${ten.startsWith('sv') ? 'at20030' + ten.slice(2) : MK}' })).token; toi = await api('GET', '/toi');` : 'token = toi = null;');
  const di = async (hash, sau = '') => { await js(`dongModal(); location.hash = '${hash}'; await ve(); ${sau}`); await ngu(500); await js('scrollTo(0, 0)'); };
  const chup = async (ten, nguoi, hash, sau) => { if (nguoi !== undefined) await vao(nguoi); await di(hash, sau); await luu(ten); };

  await chup('gd-trang-chu', null, '#/');
  await chup('gd-dang-nhap', undefined, '#/dang-nhap');
  await chup('gd-dang-ky', 'sv4', '#/', `moDangKy(dsCuocThi.find(c => c.loai_hinh === 'NCKH').id);`);
  await chup('gd-ca-nhan', 'sv1', '#/toi');
  await chup('gd-gui-phuc-khao', undefined, '#/toi', `document.querySelector('.muc .nut.do:not([disabled])')?.click();`);
  // tạo sẵn một đơn phúc khảo (sv2) để có dữ liệu cho màn hình của Ban tổ chức
  await vao('sv2');
  await js(`const h = (await api('GET', '/toi/ho-so')).find(x => x.trang_thai_cuoc_thi === 'DA_CONG_BO' && !x.khieu_nai && new Date(x.han_phuc_khao) > new Date());
            if (h) await api('POST', '/bai-thi/' + h.bai_thi.id + '/khieu-nai', { ly_do: 'Em đề nghị xem lại điểm câu 3, phần trả lời đúng nhưng chưa được tính.' });`);
  await chup('gd-ql-cuoc-thi', 'btc', '#/quan-ly/cuoc-thi');
  await chup('gd-tao-cuoc-thi', undefined, '#/quan-ly/cuoc-thi', 'await moCuocThi();');
  await chup('gd-ql-ho-so', undefined, '#/quan-ly/ho-so', `ctChon = dsCuocThi.find(c => c.loai_hinh === 'NCKH').id; await ve();`);
  await chup('gd-chi-tiet-ho-so', undefined, '#/quan-ly/ho-so', `moHoSo((window.dsHoSo.find(h => h.trang_thai === 'CHO_DUYET') || window.dsHoSo[0]).id);`);
  await chup('gd-phan-cong', undefined, '#/quan-ly/phan-cong', `ctChon = dsCuocThi.find(c => c.loai_hinh === 'OLYMPIC').id; await ve();`);
  await chup('gd-chon-giam-khao', undefined, '#/quan-ly/phan-cong', `await moPhanCong(window.dsBai[0].id);`);
  await chup('gd-ket-qua', undefined, '#/quan-ly/ket-qua', `ctChon = dsCuocThi.find(c => c.loai_hinh === 'PHONG_TRAO').id; await ve();`);
  await chup('gd-khieu-nai', undefined, '#/quan-ly/khieu-nai');
  await chup('gd-xu-ly-don', undefined, '#/quan-ly/khieu-nai', `moDon(window.dsDon[0].id);`);
  await chup('gd-cham', 'gk1', '#/cham');
  await chup('gd-phieu-cham', undefined, '#/cham', `const ds = await api('GET', '/cham'); await moPhieu((ds.find(p => p.duoc_sua && !p.da_gui_diem) || ds[0]).id);`);
  await chup('gd-quan-tri', 'admin', '#/quan-tri');
  // Mục Quản lý trợ lý AI trên trang Quản trị: chụp riêng vùng này
  const vung = await js(`const h = [...document.querySelectorAll('h2')].find(x => x.textContent === 'Quản lý trợ lý AI').parentElement;
    const cuoi = h.nextElementSibling.nextElementSibling.nextElementSibling; h.scrollIntoView();
    const a = h.getBoundingClientRect(), b = cuoi.getBoundingClientRect();
    return { x: a.x - 16 + scrollX, y: a.y - 12 + scrollY, width: a.width + 32, height: b.bottom - a.top + 24, scale: 1 };`);
  await luu('gd-quan-ly-tro-ly', vung);

  // Trợ lý AI: cần khóa API nên chụp trên máy chủ có cấu hình (mặc định bản Render)
  await gui('Page.navigate', { url: (process.env.TRO_LY_URL || 'https://quan-ly-cuoc-thi.onrender.com') + '/' });
  for (let i = 0; i < 240; i++) { await ngu(500); if (await js(`return typeof hoiTroLy === 'function'`).catch(() => false)) break; }
  await vao('sv1');
  await di('#/toi', `moTroLy(true); await hoiTroLy(null, 'Cuộc thi nào đang mở đăng ký? Hồ sơ của tôi thế nào?');`);
  await luu('gd-tro-ly');

  ws.close(); edge.kill();
  await ngu(500);
  try { fs.rmSync(tam, { recursive: true, force: true, maxRetries: 3 }); } catch { /* Edge còn giữ tệp tạm, bỏ qua */ }
})().catch(e => { console.error(e); process.exit(1); });
