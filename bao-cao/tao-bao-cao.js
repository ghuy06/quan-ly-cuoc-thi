'use strict';
// Dựng báo cáo Word từ noi-dung.js và ảnh trong hinh/. Chạy: node tao-bao-cao.js
const fs = require('fs'), path = require('path');
const D = require('docx');
const { Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, HeadingLevel, AlignmentType, WidthType, ShadingType, BorderStyle, PageBreak } = D;

const FONT = 'Times New Roman', CO = 26; // 13pt
const RONG = 9070; // bề rộng vùng chữ A4 (lề trái 3cm, phải 2cm), đơn vị DXA
const dem = { chuong: 0, hinh: 0, bang: 0 };

// Văn bản có **đậm** và [[chỗ cần nhóm bổ sung]] (tô vàng)
function chay(s, them = {}) {
  return String(s).split(/(\*\*.+?\*\*|\[\[.+?\]\])/).filter(Boolean).map(p =>
    p.startsWith('**') ? new TextRun({ text: p.slice(2, -2), bold: true, ...them })
      : p.startsWith('[[') ? new TextRun({ text: p.slice(2, -2), highlight: 'yellow', ...them })
        : new TextRun({ text: p, ...them }));
}
const doan = (s, o = {}) => new Paragraph({ children: chay(s, o.run), alignment: o.can ?? AlignmentType.JUSTIFIED,
  style: o.kieu, spacing: { before: o.truoc ?? 60, after: o.sau ?? 60, line: o.dong ?? 312 }, indent: o.thut === false ? undefined : { firstLine: o.thutDau ?? 567 }, keepNext: o.giu });

function kichThuocPNG(tep) { const b = fs.readFileSync(tep); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), b }; }

const vien = { style: BorderStyle.SINGLE, size: 4, color: '666666' };
const o = (noiDung, rong, opt = {}) => new TableCell({
  width: { size: rong, type: WidthType.DXA }, borders: { top: vien, bottom: vien, left: vien, right: vien },
  shading: opt.nen ? { type: ShadingType.CLEAR, fill: opt.nen, color: 'auto' } : undefined,
  margins: { top: 50, bottom: 50, left: 90, right: 90 }, columnSpan: opt.gop,
  children: (Array.isArray(noiDung) ? noiDung : [noiDung]).map(d => new Paragraph({
    children: chay(d, { size: 24, bold: opt.dam }), spacing: { before: 20, after: 20, line: 276 }, alignment: opt.giua ? AlignmentType.CENTER : AlignmentType.LEFT })),
});
const bang = (rongCot, hang) => new Table({ width: { size: RONG, type: WidthType.DXA }, columnWidths: rongCot, rows: hang });
const chiaCot = tyLe => { const t = tyLe.reduce((a, b) => a + b, 0); const r = tyLe.map(x => Math.round(RONG * x / t)); r[r.length - 1] += RONG - r.reduce((a, b) => a + b, 0); return r; };

const lenh = {
  h1(t) { dem.chuong++; dem.hinh = dem.bang = 0; return [new Paragraph({ children: [new PageBreak()] }), new Paragraph({ text: `${dem.chuong}. ${t.toUpperCase()}`, heading: HeadingLevel.HEADING_1 })]; },
  h1k(t) { if (t.startsWith('Phụ lục')) { dem.chuong = 'PL'; dem.bang = dem.hinh = 0; } return [new Paragraph({ children: [new PageBreak()] }), new Paragraph({ text: t.toUpperCase(), heading: HeadingLevel.HEADING_1 })]; }, // không đánh số chương
  h2(t) { return [new Paragraph({ text: t, heading: HeadingLevel.HEADING_2 })]; },
  h3(t) { return [new Paragraph({ text: t, heading: HeadingLevel.HEADING_3 })]; },
  h4(t) { return [new Paragraph({ text: t, heading: HeadingLevel.HEADING_4 })]; },
  p(...ds) { return ds.map(s => doan(s)); },
  ds(...muc) { return muc.map(s => new Paragraph({ children: chay(s), numbering: { reference: 'gach', level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { before: 30, after: 30, line: 300 } })); },
  hinh(tep, chuThich, rongToiDa = 600, caoToiDa = 800) {
    const { w, h, b } = kichThuocPNG(path.join(__dirname, 'hinh', tep + '.png'));
    const tl = Math.min(rongToiDa / w, caoToiDa / h, 1);
    dem.hinh++;
    return [new Paragraph({ children: [new ImageRun({ type: 'png', data: b, transformation: { width: Math.round(w * tl), height: Math.round(h * tl) } })], alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true }),
      doan(`Hình ${dem.chuong}-${dem.hinh}: ${chuThich}`, { kieu: 'ChuThichHinh', can: AlignmentType.CENTER, thut: false, run: { italics: true, size: 24 }, sau: 160 })];
  },
  bang(chuThich, tyLe, dau, hang) {
    const r = chiaCot(tyLe);
    dem.bang++;
    return [doan(`Bảng ${dem.chuong}-${dem.bang}: ${chuThich}`, { kieu: 'ChuThichBang', can: AlignmentType.CENTER, thut: false, run: { italics: true, size: 24 }, truoc: 160, giu: true }),
      bang(r, [new TableRow({ tableHeader: true, children: dau.map((d, i) => o(d, r[i], { nen: 'E7E6E6', dam: true, giua: true })) }),
        ...hang.map(h => new TableRow({ children: h.map((d, i) => o(d, r[i])) }))]),
      doan('', { thut: false, sau: 60 })];
  },
  uc(u) { // bảng đặc tả ca sử dụng
    const r = chiaCot([24, 76]);
    const dong = (k, v) => new TableRow({ children: [o(k, r[0], { nen: 'F2F2F2', dam: true }), o(v, r[1])] });
    return [new Paragraph({ children: chay(`**${u.ma} – ${u.ten}**`), spacing: { before: 200, after: 80 }, keepNext: true }),
      bang(r, [dong('Tác nhân', u.tacNhan), dong('Mô tả', u.moTa), dong('Tiền điều kiện', u.tien), dong('Luồng chính', u.chinh.map((s, i) => `${i + 1}. ${s}`)),
        dong('Luồng thay thế', u.thayThe?.length ? u.thayThe : 'Không có.'), dong('Hậu điều kiện', u.hau), ...(u.ghiChu ? [dong('Yêu cầu đặc biệt', u.ghiChu)] : [])]),
      doan('', { thut: false, sau: 40 })];
  },
  bia(dong) { return dong.map(([t, c]) => doan(t, { can: AlignmentType.CENTER, thut: false, run: { size: c.co, bold: c.dam }, truoc: c.truoc ?? 60, sau: 60 })); },
  mucLuc() { return [new D.TableOfContents('Mục lục', { hyperlink: true, headingStyleRange: '1-4' })]; },
  dsHinh() { return [new D.TableOfContents('Danh mục hình ảnh', { hyperlink: true, stylesWithLevels: [new D.StyleLevel('ChuThichHinh', 1)] })]; },
  dsBang() { return [new D.TableOfContents('Danh mục bảng', { hyperlink: true, stylesWithLevels: [new D.StyleLevel('ChuThichBang', 1)] })]; },
  trang() { return [new Paragraph({ children: [new PageBreak()] })]; },
};

const noiDung = require('./noi-dung.js');
const con = noiDung.flatMap(([ten, ...ts]) => lenh[ten](...ts));

const kieuH = (co, truoc, sau, can) => ({ run: { font: FONT, size: co, bold: true, color: '000000' }, paragraph: { spacing: { before: truoc, after: sau }, keepNext: true, alignment: can } });
const tai = new D.Document({
  creator: 'Nhóm thực hiện', title: 'Báo cáo Phân tích thiết kế hệ thống',
  styles: {
    default: { document: { run: { font: FONT, size: CO } }, heading1: kieuH(30, 0, 280, AlignmentType.CENTER), heading2: kieuH(28, 280, 120), heading3: kieuH(26, 200, 100), heading4: { run: { font: FONT, size: 26, bold: true, italics: true, color: '000000' }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true } } },
    paragraphStyles: ['ChuThichHinh', 'ChuThichBang'].map(id => ({ id, name: id, basedOn: 'Normal', run: { font: FONT, italics: true, size: 24 } })),
  },
  numbering: { config: [{ reference: 'gach', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 850, hanging: 283 } } } }] }] },
  sections: [{
    properties: { page: { margin: { top: 1134, bottom: 1134, left: 1701, right: 1134 } } },
    footers: { default: new D.Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [D.PageNumber.CURRENT], size: 24 })] })] }) },
    children: con,
  }],
});
const dich = path.join(__dirname, '..', process.env.OUT || 'Bao-cao-PTTKHT-ban-sua.docx');
D.Packer.toBuffer(tai).then(b => { fs.writeFileSync(dich, b); console.log('Đã ghi', dich, Math.round(b.length / 1024) + ' KB'); });
