let currentEbookPage = 0;
let isEbookFullscreen = false;
const AVATAR_FILE_ID = "11_qPuM9TjXlU8Xzi098Pn5Ltbh8ONO6x";
const AI_AVATAR_URL = "https://drive." + "https://google.com" + AVATAR_FILE_ID + "&sz=w256";


function toggleEbookFullscreen() {
  isEbookFullscreen = !isEbookFullscreen;
  renderManualEbook(currentEbookPage);
}

function createEl(tag, cls, txt) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (txt !== undefined) el.textContent = txt;
  return el;
}

function buildAiBannerNode(boldText, speechText) {
  const wrap = createEl('div', 'ai-banner-wrap');
  const box = createEl('div', 'ai-box');

  const img = createEl('img', 'ai-avatar-img');
  img.src = AI_AVATAR_URL;
  img.onerror = function() { this.style.display = 'none'; };
  const speech = createEl('div', 'ai-speech');
  if (boldText) {
    const b = createEl('b', '', boldText + ' ');
    b.style.color = '#fbbf24';
    speech.appendChild(b);
  }
  speech.appendChild(document.createTextNode(speechText));
  box.appendChild(img);
  box.appendChild(speech);
  box.appendChild(createEl('span', 'ai-triangle', '▼'));
  wrap.appendChild(box);
  return wrap;
}

function renderManualEbook(pageIdx) {
  const root = document.getElementById('ebook-manual-root');
  const pages = window.EBOOK_PAGES || [];
  if (!root || !pages.length) return;
  currentEbookPage = Math.max(0, Math.min(pages.length - 1, Number(pageIdx) || 0));
  const page = pages[currentEbookPage];
  root.innerHTML = '';

  const shell = createEl('div', 'ebook-shell' + (isEbookFullscreen ? ' is-fullscreen' : ''));
  const topBar = createEl('div', 'ebook-top-bar');
  const topTitle = createEl('span', '', '📖 สารบัญคู่มือระบบ (เลือกหน้าที่ต้องการอ่าน)');
  topTitle.style.cssText = 'font-size:13px; font-weight:bold; color:#94a3b8;';
  const fsBtn = createEl('button', 'ebook-fs-btn', isEbookFullscreen ? '🗗 ย่อกลับปกติ' : '⛶ ขยายเต็มหน้าจอ');
  fsBtn.type = 'button';
  fsBtn.onclick = toggleEbookFullscreen;
  topBar.appendChild(topTitle);
  topBar.appendChild(fsBtn);

  const tocGrid = createEl('div', 'ebook-toc-grid');
  pages.forEach(function(p, idx) {
    const btn = createEl('button', 'ebook-toc-btn' + (idx === currentEbookPage ? ' active' : ''), p.tab);
    btn.type = 'button';
    btn.onclick = function() { renderManualEbook(idx); };
    tocGrid.appendChild(btn);
  });

  const body = createEl('div', 'ebook-body');
  if (page.isCover) {
    body.appendChild(buildAiBannerNode('สวัสดีครับ!', 'ผมคือ ATKRIST AI ผู้ช่วยแนะนำการใช้งานระบบบริหารจัดการทรัพย์สินออนไลน์ เลือกบทเรียนด้านบนหรือกดปุ่มเริ่มอ่านได้เลยครับ'));
    const cover = createEl('div', 'ebook-cover');
    const h1 = createEl('div', '', 'คู่มือการใช้งานระบบบริหารจัดการทรัพย์สินออนไลน์');
    h1.style.cssText = 'font-size:21px; font-weight:bold; margin-bottom:12px;';
    const startBtn = createEl('button', 'ebook-ui-mock is-btn', '▶ เริ่มอ่านคู่มือ (หน้าที่ 1)');
    startBtn.type = 'button';
    startBtn.style.cssText = 'display:inline-flex; padding:0 28px; height:44px; font-size:14px; cursor:pointer; margin-top:16px;';
    startBtn.onclick = function() { renderManualEbook(1); };
    cover.appendChild(h1);
    cover.appendChild(startBtn);
    body.appendChild(cover);
  } else {
    const titleEl = createEl('div', '', page.title);
    titleEl.style.cssText = 'font-size:16.5px; font-weight:bold; color:#fbbf24; margin-bottom:8px;';
    body.appendChild(titleEl);
    body.appendChild(buildAiBannerNode('จุดประสงค์ของหน้านี้:', page.purpose));
    const listEl = createEl('div', 'ebook-callout-list');
    page.items.forEach(function(it, i) {
      const row = createEl('div', 'ebook-callout-row');
      const mock = createEl('div', 'ebook-ui-mock' + (it.isBtn ? ' is-btn' : ''));
      mock.appendChild(createEl('span', '', it.label));
      mock.appendChild(createEl('span', 'ebook-dot'));
      const rail = createEl('div', 'ebook-rail');
      rail.appendChild(createEl('div', 'ebook-line'));
      const badge = createEl('div', 'ebook-badge');
      badge.appendChild(createEl('span', 'ebook-num', String(i + 1)));
      badge.appendChild(createEl('span', '', it.desc));
      rail.appendChild(badge);
      row.appendChild(mock);
      row.appendChild(rail);
      listEl.appendChild(row);
    });
    body.appendChild(listEl);
    body.appendChild(createEl('div', 'ebook-steps', page.steps));
  }

  const footer = createEl('div', 'ebook-footer');
  const prevBtn = createEl('button', 'ebook-nav-btn', '◀ หน้าก่อนหน้า');
  prevBtn.disabled = currentEbookPage === 0;
  prevBtn.onclick = function() { renderManualEbook(currentEbookPage - 1); };
  const pageInd = createEl('span', '', 'หน้า ' + (currentEbookPage + 1) + ' จาก ' + pages.length);
  pageInd.style.cssText = 'font-weight:bold; color:#cbd5e1; font-size:13.5px;';
  const nextBtn = createEl('button', 'ebook-nav-btn', 'หน้าถัดไป ▶');
  nextBtn.disabled = currentEbookPage === pages.length - 1;
  nextBtn.onclick = function() { renderManualEbook(currentEbookPage + 1); };
  footer.appendChild(prevBtn);
  footer.appendChild(pageInd);
  footer.appendChild(nextBtn);

  shell.appendChild(topBar);
  shell.appendChild(tocGrid);
  shell.appendChild(body);
  shell.appendChild(footer);
  root.appendChild(shell);
}


window.EBOOK_PAGES = [
  { tab: "หน้าปก", isCover: true },
  {
    tab: "1. ค้นหาทรัพย์สิน",
    title: "หน้าที่ 1 : ค้นหาทะเบียนทรัพย์สิน (Asset Search & QR Scan)",
    purpose: "ตรวจสอบรายการทรัพย์สินทั้งหมดของบริษัท ดูสถานะปัจจุบัน ผู้ถือครอง และสแกน QR Code",
    items: [
      { label: "หมวดหมู่ : IT / เฟอร์นิเจอร์ / เครื่องมือ", isBtn: false, desc: "เลือกกรองตามกลุ่มอุปกรณ์" },
      { label: "สถานะ : ใช้งานอยู่ / ว่าง / รอซ่อม", isBtn: false, desc: "เลือกดูเฉพาะสถานะที่ต้องการ" },
      { label: "รหัสทรัพย์สิน : IT-001", isBtn: false, desc: "พิมพ์รหัส หรือสแกนจากป้าย QR" },
      { label: "📷 สแกน QR / บาร์โค้ด", isBtn: true, desc: "เปิดกล้องสแกน QR ดึงข้อมูลทันที" }
    ],
    steps: "ขั้นตอน: 1) เลือกตัวกรองหรือพิมพ์รหัส -> 2) กด ค้นหา -> 3) คลิก ดูรูป เพื่อตรวจสภาพอุปกรณ์"
  },
  {
    tab: "2. ลงทะเบียน (พนักงาน)",
    title: "หน้าที่ 2 : ลงทะเบียนทรัพย์สิน (สำหรับพนักงาน)",
    purpose: "บันทึกอุปกรณ์ที่ถือครองเข้าระบบ พร้อมสแกน S/N และถ่ายรูปยืนยันตัวเครื่อง",
    items: [
      { label: "รหัสพนักงาน * : EMP-001", isBtn: false, desc: "ระบุรหัสพนักงานผู้ถือครอง" },
      { label: "ชื่อ-สกุล / แผนก / สถานที่ *", isBtn: false, desc: "กรอกชื่อผู้รับผิดชอบและจุดวาง" },
      { label: "Serial / Barcode * [+ เพิ่ม S/N]", isBtn: false, desc: "สแกนบาร์โค้ด (เพิ่มได้หลายชิ้น)" },
      { label: "📷 ถ่ายรูป / แนบรูป *", isBtn: true, desc: "ถ่ายภาพจริงอย่างน้อย 1 รูป" }
    ],
    steps: "ขั้นตอน: 1) กรอกข้อมูลพนักงาน -> 2) สแกน S/N และแนบรูป -> 3) กด บันทึกข้อมูลทรัพย์สินเข้าระบบ"
  },
  {
    tab: "3. ตรวจตามผู้ถือครอง",
    title: "หน้าที่ 3 : ตรวจสอบทรัพย์สินรายบุคคล",
    purpose: "ตรวจสอบว่าพนักงานแต่ละคนกำลังถือครองอุปกรณ์ของบริษัทอยู่กี่รายการ",
    items: [
      { label: "ชื่อ-สกุล / รหัส : สมชาย / EMP-001", isBtn: false, desc: "พิมพ์ชื่อหรือรหัสพนักงาน" },
      { label: "ค้นหา", isBtn: true, desc: "แสดงรายการทรัพย์สินของผู้ถือครอง" }
    ],
    steps: "ขั้นตอน: 1) พิมพ์ชื่อหรือรหัสพนักงาน -> 2) กดปุ่ม ค้นหา เพื่อดูรายการทั้งหมด"
  },
  {
    tab: "4. ยื่นคำร้อง & ติดตาม",
    title: "หน้าที่ 4 : ยื่นคำร้องเบิก / โอน / ซ่อม & ติดตามสถานะ",
    purpose: "ส่งคำร้องขอเบิกของใหม่ โอนย้าย แจ้งซ่อม หรือขอตัดจำหน่าย พร้อมติดตามสถานะ",
    items: [
      { label: "ประเภทคำร้อง : ขอเบิก / โอน / ซ่อม", isBtn: false, desc: "เลือกวัตถุประสงค์ของคำร้อง" },
      { label: "ข้อมูลติดต่อ * : ชื่อ / เบอร์โทร", isBtn: false, desc: "ระบุช่องทางติดต่อกลับ (บังคับ)" },
      { label: "ส่งคำร้อง", isBtn: true, desc: "บันทึกคำร้องและรับเลขที่ REQ-..." }
    ],
    steps: "ขั้นตอน: 1) กรอกฟอร์มและกด ส่งคำร้อง -> 2) ดูผลอนุมัติที่เมนู ติดตามสถานะคำร้อง"
  },
  {
    tab: "5. ตรวจนับ/แจ้งเหตุ",
    title: "หน้าที่ 5 : บันทึกผลการตรวจนับ / แจ้งปัญหาทรัพย์สิน",
    purpose: "บันทึกผลการตรวจนับประจำรอบ หรือแจ้งอุปกรณ์ชำรุด/สูญหายลงสมุดประวัติ ISO",
    items: [
      { label: "หัวข้อเรื่อง & ผู้บันทึก", isBtn: false, desc: "เลือกประเภทเรื่องและระบุชื่อผู้ตรวจ" },
      { label: "รายละเอียด (สูงสุด 2048 ตัวอักษร)", isBtn: false, desc: "ระบุรหัสและสภาพอุปกรณ์ที่พบ" },
      { label: "ส่งข้อความ", isBtn: true, desc: "บันทึกประวัติถาวรลง Audit Log" }
    ],
    steps: "ขั้นตอน: 1) เลือกหัวข้อและใส่ชื่อผู้บันทึก -> 2) พิมพ์รายละเอียด -> 3) กด ส่งข้อความ"
  },
  {
    tab: "6. ใบเสนอขอซื้อ (PR)",
    title: "หน้าที่ 6 : ระบบใบเสนอขอซื้อ (FM-PUR-01 Rev.00)",
    purpose: "สร้างใบเสนอขออนุมัติจัดซื้อหรือขอคืนเงินสำรองจ่าย คำนวณ VAT/WHT และลงนามออนไลน์",
    items: [
      { label: "ประเภทคำขอ & ผู้ขอซื้อ *", isBtn: false, desc: "เลือกขอซื้อล่วงหน้า หรือคืนเงินสำรองจ่าย" },
      { label: "ตารางสินค้า & ภาษี VAT/WHT", isBtn: false, desc: "กรอกรายการสินค้า ระบบคำนวณยอดสุทธิให้" },
      { label: "ช่องวาดลายมือชื่อ / แนบรูปลายเซ็น *", isBtn: false, desc: "เซ็นชื่อผ่านจอหรือแนบไฟล์ PNG/JPG" },
      { label: "บันทึกใบเสนอขอซื้อเข้าระบบ", isBtn: true, desc: "ออกเลข ATK-PR-... และแจ้งเตือน LINE" }
    ],
    steps: "ขั้นตอน: 1) กรอกข้อมูลและรายการสินค้า -> 2) เซ็นชื่อและกดบันทึก -> 3) พิมพ์ A4 ที่เมนูติดตามใบขอซื้อ"
  },
  {
    tab: "7. ผู้ดูแลระบบ (Admin)",
    title: "หน้าที่ 7 : คู่มือสำหรับผู้ดูแลระบบ (Admin & ISO)",
    purpose: "จัดการทะเบียนส่วนกลาง อนุมัติ PR โอนเข้าคลัง พิมพ์สติกเกอร์ QR และออกรายงาน TAS 16",
    items: [
      { label: "🏷️ พิมพ์สติกเกอร์ QR (5 x 2.5 ซม.)", isBtn: true, desc: "ติ๊กเลือกรายการแล้วพิมพ์ QR (30 ดวง/A4)" },
      { label: "📊 Export Excel / 📄 Export PDF", isBtn: true, desc: "ออกรายงานค่าเสื่อมราคา TAS 16" },
      { label: "🔍 ตรวจ (บัญชี) / ✍️ อนุมัติ (ผู้บริหาร)", isBtn: true, desc: "ลงนาม 3 ฝ่ายในเอกสาร FM-PUR-01" },
      { label: "📥 โอนเข้าทรัพย์สิน (PR -> Assets)", isBtn: true, desc: "สร้างรหัสทรัพย์สินใหม่เข้าคลังอัตโนมัติ" }
    ],
    steps: "ข้อกำหนด ISO: การแก้ไขหรือลบรายการ ต้องระบุเหตุผลและชื่อผู้ดำเนินการทุกครั้ง"
  }
];
renderManualEbook(0);
