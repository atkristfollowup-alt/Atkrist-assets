/**
 * 6_user_manual.js : คู่มือการใช้งานระบบแบบ Interactive E-Book (8 หน้า)
 * มาตรฐานเส้นชี้แนวนอน 0° (Orthogonal Side-Margin Callout Rail) รองรับทั้ง PC และมือถือ
 */

let currentEbookPage = 0;

const EBOOK_PAGES = [
  {
    tab: "หน้าปก",
    isCover: true
  },
  {
    tab: "1. ค้นหาทรัพย์สิน",
    title: "หน้าที่ 1 : ค้นหาทะเบียนทรัพย์สิน (Asset Search & QR Scan)",
    purpose: "ตรวจสอบรายการทรัพย์สินทั้งหมดของบริษัท ดูสถานะปัจจุบัน ผู้ถือครอง รูปภาพจริง และสแกน QR Code / บาร์โค้ดบนตัวอุปกรณ์",
    items: [
      { label: "หมวดหมู่ : IT / เฟอร์นิเจอร์ / เครื่องมือ", isBtn: false, desc: "เลือกกรองตามกลุ่มอุปกรณ์ (หรือเลือกทั้งหมด)" },
      { label: "สถานะ : ใช้งานอยู่ / ว่าง / รอซ่อม", isBtn: false, desc: "เลือกดูเฉพาะสถานะที่ต้องการตรวจสอบ" },
      { label: "รหัสทรัพย์สิน : IT-001", isBtn: false, desc: "พิมพ์รหัสทรัพย์สิน หรือสแกนจากป้ายสติกเกอร์ QR" },
      { label: "ชื่อ / Serial : Dell / SN-2026", isBtn: false, desc: "ค้นหาจากชื่อรุ่นหรือเลข Serial Number" },
      { label: "📷 สแกน QR / บาร์โค้ด", isBtn: true, desc: "เปิดกล้องมือถือสแกน QR เพื่อดึงข้อมูลทันที" }
    ],
    steps: "<b>ขั้นตอนใช้งานจริง:</b> 1) เลือกตัวกรองหรือพิมพ์รหัสทรัพย์สิน -> 2) กดปุ่ม <b>ค้นหา</b> (หรือสแกน QR) -> 3) คลิกคำว่า <b>ดูรูป</b> ในตารางเพื่อตรวจสอบภาพอุปกรณ์"
  },
  {
    tab: "2. ลงทะเบียน (พนักงาน)",
    title: "หน้าที่ 2 : ลงทะเบียนทรัพย์สิน (สำหรับพนักงาน)",
    purpose: "ให้พนักงานบันทึกอุปกรณ์ที่ถือครองอยู่เข้าระบบ พร้อมสแกน S/N แยกชิ้นส่วนและถ่ายรูปยืนยันตัวเครื่อง",
    items: [
      { label: "รหัสพนักงาน * : EMP-001", isBtn: false, desc: "ระบุรหัสพนักงานผู้ถือครอง (บังคับกรอก)" },
      { label: "ชื่อ-สกุล / แผนก / สถานที่ *", isBtn: false, desc: "กรอกชื่อผู้รับผิดชอบ แผนก และจุดวางอุปกรณ์" },
      { label: "หมวดหมู่ & ชื่ออุปกรณ์ *", isBtn: false, desc: "เลือกหมวดหมู่และรุ่น (รองรับแยกชุด PC/เครื่องมือ)" },
      { label: "Serial / Barcode * [+ เพิ่ม S/N]", isBtn: false, desc: "พิมพ์หรือสแกนบาร์โค้ด (กด + เพิ่ม S/N ได้หลายชิ้น)" },
      { label: "📷 ถ่ายรูป / แนบรูป *", isBtn: true, desc: "ถ่ายภาพอุปกรณ์จริงอย่างน้อย 1 รูปก่อนกดบันทึก" }
    ],
    steps: "<b>ขั้นตอนใช้งานจริง:</b> 1) กรอกข้อมูลพนักงาน -> 2) เลือกชื่ออุปกรณ์และสแกน S/N -> 3) แนบรูปถ่ายจริง -> 4) กด <b>บันทึกข้อมูลทรัพย์สินเข้าระบบ</b> เพื่อรับรหัสอัตโนมัติ"
  },
  {
    tab: "3. ตรวจตามผู้ถือครอง",
    title: "หน้าที่ 3 : ตรวจสอบทรัพย์สินรายบุคคล (ผู้ถือครอง)",
    purpose: "ตรวจสอบว่าพนักงานแต่ละคนกำลังถือครองหรือรับผิดชอบอุปกรณ์ของบริษัทอยู่กี่รายการ",
    items: [
      { label: "ชื่อ-สกุล / รหัส : สมชาย / EMP-001", isBtn: false, desc: "พิมพ์ชื่อเล่น ชื่อจริง หรือรหัสพนักงาน" },
      { label: "จำนวนไม่เกิน : 25 / 50 / 100", isBtn: false, desc: "กำหนดจำนวนรายการสูงสุดที่ต้องการแสดง" },
      { label: "ค้นหา", isBtn: true, desc: "แสดงตารางทรัพย์สินทั้งหมดของผู้ถือครองรายนั้น" }
    ],
    steps: "<b>ขั้นตอนใช้งานจริง:</b> 1) พิมพ์ชื่อหรือรหัสพนักงาน -> 2) กดปุ่ม <b>ค้นหา</b> -> 3) ตรวจสอบรายการและสถานะอุปกรณ์ในความรับผิดชอบ"
  },
  {
    tab: "4. ยื่นคำร้อง & ติดตาม",
    title: "หน้าที่ 4 : ยื่นคำร้องเบิก / โอน / ซ่อม & ติดตามสถานะ",
    purpose: "ส่งคำร้องขอเบิกอุปกรณ์ใหม่ โอนย้ายผู้ถือครอง แจ้งซ่อม หรือขอตัดจำหน่าย พร้อมติดตามสถานะอนุมัติ",
    items: [
      { label: "ประเภทคำร้อง : ขอเบิก / โอน / ซ่อม", isBtn: false, desc: "เลือกวัตถุประสงค์ของคำร้องที่ต้องการยื่น" },
      { label: "รหัส & ชื่อทรัพย์สิน : IT-001", isBtn: false, desc: "ระบุรหัสอุปกรณ์เดิม (หากขอเบิกใหม่ให้ใส่ -)" },
      { label: "เหตุผลการขอ : หน้าจอเปิดไม่ติด", isBtn: false, desc: "อธิบายอาการชำรุดหรือเหตุผลการโอนย้าย" },
      { label: "ข้อมูลติดต่อ * : ชื่อ / เบอร์โทร", isBtn: false, desc: "ระบุช่องทางติดต่อกลับผู้ยื่นคำร้อง (บังคับกรอก)" },
      { label: "ส่งคำร้อง", isBtn: true, desc: "บันทึกคำร้องและรับเลขที่อ้างอิง (REQ-...)" }
    ],
    steps: "<b>ขั้นตอนใช้งานจริง:</b> 1) กรอกแบบฟอร์มและกด <b>ส่งคำร้อง</b> -> 2) เปิดเมนู <b>ติดตามสถานะคำร้อง</b> เพื่อดูผลการอนุมัติจากผู้ดูแลระบบ"
  },
  {
    tab: "5. ตรวจนับ/แจ้งเหตุ",
    title: "หน้าที่ 5 : บันทึกผลการตรวจนับ / แจ้งปัญหาทรัพย์สิน",
    purpose: "บันทึกผลการตรวจนับประจำรอบ หรือรายงานเหตุการณ์ทรัพย์สินชำรุด/สูญหายเข้าสู่สมุดประวัติ ISO Audit Log",
    items: [
      { label: "หัวข้อเรื่อง : ตรวจนับประจำรอบ / ชำรุด", isBtn: false, desc: "เลือกประเภทบันทึกเหตุการณ์หรือการตรวจนับ" },
      { label: "ผู้บันทึก : ระบุชื่อผู้ตรวจสอบ", isBtn: false, desc: "ใส่ชื่อ-สกุลพนักงานผู้ตรวจนับหรือผู้แจ้งเหตุ" },
      { label: "รายละเอียด : พิมพ์ข้อมูล (สูงสุด 2048 ตัวอักษร)", isBtn: false, desc: "ระบุรหัสทรัพย์สิน สภาพอุปกรณ์ หรือจุดที่พบ" },
      { label: "ส่งข้อความ", isBtn: true, desc: "บันทึกประวัติถาวรลงระบบ (LOG-...) ตรวจสอบย้อนหลังได้" }
    ],
    steps: "<b>ขั้นตอนใช้งานจริง:</b> 1) เลือกหัวข้อเรื่องและระบุชื่อผู้บันทึก -> 2) พิมพ์รายละเอียดผลการตรวจนับ -> 3) กด <b>ส่งข้อความ</b>"
  },
  {
    tab: "6. ใบเสนอขอซื้อ (PR)",
    title: "หน้าที่ 6 : ระบบใบเสนอขอซื้อ (FM-PUR-01 Rev.00 & พิมพ์ A4)",
    purpose: "สร้างใบเสนอขออนุมัติจัดซื้อหรือขอคืนเงินสำรองจ่าย คำนวณ VAT 7% / WHT อัตโนมัติ และลงนามอิเล็กทรอนิกส์",
    items: [
      { label: "ประเภทคำขอ & วัตถุประสงค์ *", isBtn: false, desc: "เลือกขอซื้อล่วงหน้า หรือขอคืนเงินสำรองจ่าย" },
      { label: "ชื่อผู้ขอซื้อ / แผนก / ร้านค้า *", isBtn: false, desc: "ระบุผู้เบิก แผนก และชื่อซัพพลายเออร์" },
      { label: "ตารางสินค้า [+ เพิ่มรายการสินค้า]", isBtn: false, desc: "กรอกชื่อรุ่น จำนวน ราคา/หน่วย ระบบคำนวณยอดสุทธิให้" },
      { label: "ส่วนลด / VAT 7% / หัก ณ ที่จ่าย", isBtn: false, desc: "เลือกเงื่อนไขภาษี ระบบแปลงยอดเป็นตัวอักษรไทยอัตโนมัติ" },
      { label: "ช่องวาดลายมือชื่อ / แนบรูปลายเซ็น *", isBtn: false, desc: "เซ็นชื่อผ่านหน้าจอหรือแนบไฟล์รูปลายเซ็น PNG/JPG" },
      { label: "บันทึกใบเสนอขอซื้อเข้าระบบ", isBtn: true, desc: "ออกเลขที่ ATK-PR-... และส่งแจ้งเตือนเข้า LINE ทันที" }
    ],
    steps: "<b>ขั้นตอนใช้งานจริง:</b> 1) กรอกข้อมูลและรายการสินค้า -> 2) แนบใบเสนอราคาและเซ็นชื่อ -> 3) กดบันทึก แล้วไปที่เมนู <b>ติดตามใบขอซื้อ & พิมพ์ A4</b> เพื่อสั่งพิมพ์เอกสาร"
  },
  {
    tab: "7. ผู้ดูแลระบบ (Admin)",
    title: "หน้าที่ 7 : คู่มือสำหรับผู้ดูแลระบบ (Admin & ISO Audit Trail)",
    purpose: "บริหารทะเบียนทรัพย์สินส่วนกลาง อนุมัติใบขอซื้อ โอน PR เข้าคลัง พิมพ์สติกเกอร์ QR และออกรายงานบัญชี TAS 16",
    items: [
      { label: "รหัสผ่านแอดมิน -> ยืนยันสิทธิ์", isBtn: false, desc: "ปลดล็อกสิทธิ์เข้าถึงเมนูจัดการข้อมูลทั้ง 4 หมวด" },
      { label: "🏷️ พิมพ์สติกเกอร์ QR (5 x 2.5 ซม.)", isBtn: true, desc: "ติ๊กเลือกรายการแล้วพิมพ์สติกเกอร์ QR (30 ดวง/A4)" },
      { label: "📊 Export Excel / 📄 Export PDF (A4)", isBtn: true, desc: "ส่งออกรายงานค่าเสื่อมราคา (TAS 16) แยกตามงวด/ไตรมาส" },
      { label: "🔍 ตรวจ (บัญชี) / ✍️ อนุมัติ (ผู้บริหาร)", isBtn: true, desc: "ลงนามแยกบทบาท 3 ฝ่ายในเอกสาร FM-PUR-01" },
      { label: "📥 โอนเข้าทรัพย์สิน (PR -> Assets)", isBtn: true, desc: "สร้างรหัสทรัพย์สินใหม่เข้าคลังอัตโนมัติเมื่อจัดซื้อเสร็จ" }
    ],
    steps: "<b>ข้อกำหนดมาตรฐาน ISO:</b> ทุกครั้งที่ <b>แก้ไข</b> หรือ <b>ลบ</b> รายการทรัพย์สิน แอดมินต้องระบุเหตุผลและชื่อผู้ดำเนินการ ระบบจะเก็บสำเนาประวัติไว้ใน Audit_Logs เสมอ"
  }
];

let isEbookFullscreen = false;

function toggleEbookFullscreen() {
  isEbookFullscreen = !isEbookFullscreen;
  renderManualEbook(currentEbookPage);
}

const AI_AVATAR_URL = "https://google.com";
let isEbookFullscreen = false;

function toggleEbookFullscreen() {
  isEbookFullscreen = !isEbookFullscreen;
  renderManualEbook(currentEbookPage);
}

function buildAiBannerHtml(speechText) {
  return (
    '<div class="ai-banner-wrap">' +
      '<div class="ai-chip">🎧 ATKRIST AI</div>' +
      '<div class="ai-box">' +
        '<img src="' + AI_AVATAR_URL + '" class="ai-avatar-img" alt="ATKRIST AI" onerror="this.style.display=\'none\'">' +
        '<div class="ai-speech">' + speechText + '</div>' +
        '<span class="ai-triangle">▼</span>' +
      '</div>' +
    '</div>'
  );
}


function renderManualEbook(pageIdx) {
  const root = document.getElementById('ebook-manual-root');
  if (!root) return;
  const total = EBOOK_PAGES.length;
  currentEbookPage = Math.max(0, Math.min(total - 1, Number(pageIdx) || 0));
  const page = EBOOK_PAGES[currentEbookPage];

  const tocHtml = EBOOK_PAGES.map(function(p, idx) {
    return '<button type="button" class="ebook-toc-btn ' + (idx === currentEbookPage ? 'active' : '') + '" onclick="renderManualEbook(' + idx + ')">' + p.tab + '</button>';
  }).join('');

  let bodyHtml = '';
  if (page.isCover) {
    bodyHtml =
      buildAiBannerHtml('สวัสดีครับ ผมคือ <b>ATKRIST AI</b> ผู้ช่วยแนะนำการใช้งานระบบบริหารจัดการทรัพย์สินออนไลน์ เลือกบทเรียนด้านบนหรือกดปุ่มเริ่มอ่านได้เลยครับ!') +
      '<div class="ebook-cover">' +
        '<div style="color:#fbbf24; font-weight:bold; font-size:12.5px; letter-spacing:1px; margin-bottom:8px;">ATKRIST CO., LTD. • STANDARD OPERATING PROCEDURE</div>' +
        '<div style="font-size:22px; font-weight:bold; margin-bottom:8px;">คู่มือการใช้งานระบบบริหารจัดการทรัพย์สินออนไลน์</div>' +
        '<div style="font-size:14px; color:#cbd5e1; margin-bottom:20px;">ATKRIST Fixed Asset Management Portal (Interactive E-Book Guide)</div>' +
        '<div style="display:inline-block; text-align:left; background:rgba(15,23,42,0.75); border:1px solid #334155; padding:16px 24px; border-radius:8px; font-size:13px; line-height:1.85; color:#e2e8f0;">' +
          '<div>✅ <b>เข้าใจทันทีใน 5 วินาที:</b> อวตาร ATKRIST AI สรุปจุดประสงค์ของทุกหน้าพร้อมเส้นชี้ช่องกรอก</div>' +
          '<div>✅ <b>สมมาตร 100% ทุกหน้าจอ:</b> รองรับทั้งคอมพิวเตอร์ (PC), โทรศัพท์มือถือ และโหมดขยายเต็มหน้าจอ</div>' +
          '<div>✅ <b>มาตรฐานควบคุมคุณภาพ:</b> อ้างอิง ISO 55001 / 9001 / 27001 และมาตรฐานบัญชีไทย TAS 16</div>' +
        '</div>' +
        '<div style="margin-top:24px;">' +
          '<button type="button" class="ebook-ui-mock is-btn" style="display:inline-flex; padding:0 28px; height:44px; font-size:14px; cursor:pointer;" onclick="renderManualEbook(1)">▶ เริ่มอ่านคู่มือ (หน้าที่ 1)</button>' +
        '</div>' +
      '</div>';
  } else {
    const rowsHtml = page.items.map(function(it, i) {
      return (
        '<div class="ebook-callout-row">' +
          '<div class="ebook-ui-mock ' + (it.isBtn ? 'is-btn' : '') + '">' +
            '<span>' + it.label + '</span>' +
            '<span class="ebook-dot"></span>' +
          '</div>' +
          '<div class="ebook-rail">' +
            '<div class="ebook-line"></div>' +
            '<div class="ebook-badge"><span class="ebook-num">' + (i + 1) + '</span><span>' + it.desc + '</span></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    bodyHtml =
      '<div style="font-size:16.5px; font-weight:bold; color:#fbbf24; margin-bottom:8px;">' + page.title + '</div>' +
      buildAiBannerHtml('<b>จุดประสงค์ของหน้านี้:</b> ' + page.purpose) +
      '<div class="ebook-callout-list">' + rowsHtml + '</div>' +
      '<div class="ebook-steps">' + page.steps + '</div>';
  }

  const fsLabel = isEbookFullscreen ? '🗗 ย่อกลับปกติ' : '⛶ ขยายเต็มหน้าจอ';
  root.innerHTML =
    '<div class="ebook-shell ' + (isEbookFullscreen ? 'is-fullscreen' : '') + '">' +
      '<div class="ebook-top-bar">' +
        '<span style="font-size:13px; font-weight:bold; color:#94a3b8;">📖 สารบัญคู่มือระบบ (เลือกหน้าที่ต้องการอ่าน)</span>' +
        '<button type="button" class="ebook-fs-btn" onclick="toggleEbookFullscreen()">' + fsLabel + '</button>' +
      '</div>' +
      '<div class="ebook-toc-grid">' + tocHtml + '</div>' +
      '<div class="ebook-body">' + bodyHtml + '</div>' +
      '<div class="ebook-footer">' +
        '<button type="button" class="ebook-nav-btn" ' + (currentEbookPage === 0 ? 'disabled' : '') + ' onclick="renderManualEbook(' + (currentEbookPage - 1) + ')">◀ หน้าก่อนหน้า</button>' +
        '<span style="font-weight:bold; color:#cbd5e1; font-size:13.5px;">หน้า ' + (currentEbookPage + 1) + ' จาก ' + total + '</span>' +
        '<button type="button" class="ebook-nav-btn" ' + (currentEbookPage === total - 1 ? 'disabled' : '') + ' onclick="renderManualEbook(' + (currentEbookPage + 1) + ')">หน้าถัดไป ▶</button>' +
      '</div>' +
    '</div>';
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() { renderManualEbook(0); });
} else {
  renderManualEbook(0);
}



