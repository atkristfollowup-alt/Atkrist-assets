/**
 * 5_purchase_pr.js : ระบบใบเสนอขอซื้อทรัพย์สินมาตรฐาน ISO (FM-PUR-01)
 */

let allPurchaseRequests = [];
let prCapturedPhotos = [];
const signPadState = {};

let pendingApprovePrId = '';
let activeApproveSig = '';
let activeApproveExp = '';


function escapeHtmlPR(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}


function initPurchasePRPage() {
  const todayStr = new Date().toISOString().split('T')[0];
  const docDateEl = document.getElementById('pr-doc-date');
  if (docDateEl && !docDateEl.value) docDateEl.value = todayStr;

  if (document.getElementById('tb-pr-items') && document.getElementById('tb-pr-items').children.length === 0) {
    addPRItemRow();
  }
  initSignCanvas('pr-req-sign-canvas');
  initSignCanvas('pr-app-sign-canvas');
  initSignCanvas('pr-rev-sign-canvas');


  const origShowPage = window.showPage;
  window.showPage = function(pageId, el) {
    if (typeof origShowPage === 'function') origShowPage(pageId, el);
    if (pageId === 'page-pr-list') loadPurchaseRequests();
  };

  // ตรวจสอบพารามิเตอร์ที่ส่งมาจากปุ่มกดใน LINE
  const urlParams = new URLSearchParams(window.location.search);
  const viewPrId = urlParams.get('viewPr');
  const approvePrId = urlParams.get('approvePr');
  const sigParam = urlParams.get('sig') || '';
  const expParam = urlParams.get('exp') || '';
  if (sigParam) activeApproveSig = sigParam;
  if (expParam) activeApproveExp = expParam;


  if (viewPrId || approvePrId) {
    document.documentElement.classList.add('standalone-mode');
    const targetId = viewPrId || approvePrId;
    if (approvePrId) {
      openPRApproveModal({ prId: targetId, requesterName: 'กำลังโหลดข้อมูล...', status: 'รออนุมัติ' });
    }
    const listMenu = document.querySelector('.menu-item[onclick*="page-pr-list"]');
    window.showPage('page-pr-list', listMenu);
    apiGet({ action: 'getPurchaseRequests' }).then(function(list) {
      allPurchaseRequests = Array.isArray(list) ? list : [];
      renderUserPRTable(allPurchaseRequests);
      const target = allPurchaseRequests.find(function(x) { return x.prId === targetId; });
      if (!target) { alert('ไม่พบเอกสารเลขที่ ' + targetId); exitStandaloneMode(); return; }
      if (viewPrId) {
        openPRA4Viewer(target);
      } else if (approvePrId) {
        openPRApproveModal(target);
      }
    });
  }
}

function exitStandaloneMode() {
  document.documentElement.classList.remove('standalone-mode');
  closePRA4Viewer();
  closePRApproveModal();
  if (window.history && window.history.replaceState) {
    const cleanUrl = window.location.pathname + '?openExternalBrowser=1';
    window.history.replaceState({}, document.title, cleanUrl);
  }
}




if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPurchasePRPage);
} else {
  initPurchasePRPage();
}

function uploadSignImageToCanvas(input, canvasId) {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.getElementById(canvasId);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min((canvas.width - 20) / img.width, (canvas.height - 16) / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const x = (canvas.width - w) / 2;
      const y = (canvas.height - h) / 2;
      ctx.drawImage(img, x, y, w, h);
      if (signPadState[canvasId]) signPadState[canvasId].hasInk = true;
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
  input.value = '';
}



// --- 1. ระบบกล่องวาดลายเซ็น (Signature Pad รองรับทั้งเมาส์และสัมผัสหน้าจอ) ---
function initSignCanvas(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1e3a8a';
  signPadState[canvasId] = { drawing: false, hasInk: false };

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  function startDraw(e) {
    e.preventDefault();
    signPadState[canvasId].drawing = true;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  }

  function moveDraw(e) {
    if (!signPadState[canvasId].drawing) return;
    e.preventDefault();
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    signPadState[canvasId].hasInk = true;
  }

  function endDraw() {
    signPadState[canvasId].drawing = false;
  }

  canvas.addEventListener('mousedown', startDraw);
  canvas.addEventListener('mousemove', moveDraw);
  window.addEventListener('mouseup', endDraw);
  canvas.addEventListener('touchstart', startDraw, { passive: false });
  canvas.addEventListener('touchmove', moveDraw, { passive: false });
  canvas.addEventListener('touchend', endDraw);
}

function clearSignCanvas(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (signPadState[canvasId]) signPadState[canvasId].hasInk = false;
}

function getTrimmedSignBase64(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return '';
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const imageDataObj = ctx.getImageData(0, 0, w, h);
  const imgData = imageDataObj.data;

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = imgData[idx];
      const g = imgData[idx + 1];
      const b = imgData[idx + 2];
      const a = imgData[idx + 3];
      const isInk = a > 15 && !(r > 242 && g > 242 && b > 242);
      if (isInk) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      } else if (a > 0) {
        imgData[idx + 3] = 0;
      }
    }
  }
  if (maxX === -1) return '';

  const pad = 6;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = w;
  tempCanvas.height = h;
  tempCanvas.getContext('2d').putImageData(imageDataObj, 0, 0);

  const trimCanvas = document.createElement('canvas');
  trimCanvas.width = trimW;
  trimCanvas.height = trimH;
  trimCanvas.getContext('2d').drawImage(tempCanvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
  return trimCanvas.toDataURL('image/png');
}



// --- 2. ตารางรายการสินค้า 5 คอลัมน์ & คำนวณภาษี ---
function addPRItemRow(nameVal, qtyVal, priceVal) {
  const tb = document.getElementById('tb-pr-items');
  if (!tb) return;
  const tr = document.createElement('tr');
  tr.innerHTML =
    '<td align="center" class="pr-row-no">1</td>' +
    '<td><input type="text" class="pr-item-name" placeholder="ระบุชื่อสินค้า / รุ่น / รหัส SKU" value="' + (nameVal || '') + '" style="width:100%;"></td>' +
    '<td><input type="number" class="pr-item-qty" value="' + (qtyVal || 1) + '" min="1" oninput="recalcPRTotals()" style="width:100%; text-align:center;"></td>' +
    '<td><input type="number" class="pr-item-price" value="' + (priceVal || 0) + '" min="0" step="0.01" oninput="recalcPRTotals()" style="width:100%; text-align:right;"></td>' +
    '<td align="right" class="pr-item-total" style="font-weight:bold;">0.00</td>' +
    '<td align="center"><button type="button" onclick="removePRItemRow(this)" style="background:#dc2626; color:#fff; border:none; border-radius:3px; padding:3px 8px; cursor:pointer;">X</button></td>';
  tb.appendChild(tr);
  recalcPRTotals();
}

function removePRItemRow(btn) {
  const tb = document.getElementById('tb-pr-items');
  if (tb.children.length <= 1) { alert('ต้องมีรายการสินค้าอย่างน้อย 1 รายการ'); return; }
  btn.closest('tr').remove();
  recalcPRTotals();
}

function recalcPRTotals() {
  const rows = Array.from(document.querySelectorAll('#tb-pr-items tr'));
  let subTotal = 0;
  rows.forEach(function(tr, idx) {
    tr.querySelector('.pr-row-no').innerText = idx + 1;
    const qty = Math.max(0, parseFloat(tr.querySelector('.pr-item-qty').value) || 0);
    const price = Math.max(0, parseFloat(tr.querySelector('.pr-item-price').value) || 0);
    const lineTotal = qty * price;
    tr.querySelector('.pr-item-total').innerText = lineTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    subTotal += lineTotal;
  });

  const discount = Math.max(0, parseFloat(document.getElementById('pr-discount').value) || 0);
  const afterDiscount = Math.max(0, subTotal - discount);
  const vatMode = document.getElementById('pr-vat-mode').value;
  const whtRate = parseFloat(document.getElementById('pr-wht-rate').value) || 0;

  let baseBeforeVat = afterDiscount;
  let vatAmount = 0;
  if (vatMode === 'exclude') {
    vatAmount = afterDiscount * 0.07;
  } else if (vatMode === 'include') {
    baseBeforeVat = afterDiscount / 1.07;
    vatAmount = afterDiscount - baseBeforeVat;
  }

  const whtAmount = baseBeforeVat * (whtRate / 100);
  const netTotal = (vatMode === 'exclude' ? afterDiscount + vatAmount : afterDiscount) - whtAmount;

  document.getElementById('pr-lbl-subtotal').innerText = subTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  document.getElementById('pr-lbl-vat').innerText = vatAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  document.getElementById('pr-lbl-wht').innerText = whtAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  document.getElementById('pr-lbl-net').innerText = netTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' บาท';
  document.getElementById('pr-lbl-thai-baht').innerText = '(' + numberToThaiBaht(netTotal) + ')';

  return { subTotal, discount, afterDiscount, vatMode, vatAmount, whtRate, whtAmount, netTotal };
}

function numberToThaiBaht(amount) {
  const num = Number(amount || 0).toFixed(2);
  if (Number(num) === 0) return 'ศูนย์บาทถ้วน';
  const txtNum = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const txtUnit = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];
  function readInt(str) {
    let res = '';
    const len = str.length;
    for (let i = 0; i < len; i++) {
      const n = parseInt(str.charAt(i), 10);
      const pos = (len - i - 1) % 6;
      if (n !== 0) {
        if (pos === 1 && n === 1) res += '';
        else if (pos === 1 && n === 2) res += 'ยี่';
        else if (pos === 0 && n === 1 && len > 1 && str.charAt(i - 1) !== '0') res += 'เอ็ด';
        else res += txtNum[n];
        res += txtUnit[pos];
      }
      if (pos === 0 && len - i - 1 > 0) res += 'ล้าน';
    }
    return res;
  }
  const parts = num.split('.');
  let out = readInt(parts[0]) + 'บาท';
  if (parts[1] === '00') out += 'ถ้วน';
  else out += readInt(parts[1]) + 'สตางค์';
  return out;
}

// --- 3. แนบรูปภาพหลักฐานไม่จำกัดจำนวน ---
async function previewPRFiles(input) {
  const files = Array.from(input.files || []);
  if (!files.length) return;
  const lbl = document.getElementById('pr-photo-count');

  for (let i = 0; i < files.length; i++) {
    if (lbl) lbl.innerText = '⚡ กำลังแปลงรูปที่ ' + (i + 1) + '/' + files.length + '...';
    const res = await new Promise(function(resolve) {
      compressImage(files[i], function(b64, fname) {
        resolve({ b64: b64, fname: fname });
      });
    });
    if (res.b64) {
      const isHeicData = /^data:image\/(heic|heif)/i.test(res.b64) || /\.(heic|heif)$/i.test(res.fname || '');
      if (isHeicData) {
        try {
          const up = await apiPost({ action: "uploadTempPhoto", photoBase64: res.b64, photoName: res.fname });
          if (up && up.success && up.thumbUrl) {
            prCapturedPhotos.push({ base64: res.b64, thumbUrl: up.thumbUrl, name: res.fname });
          } else {
            prCapturedPhotos.push({ base64: res.b64, name: res.fname });
          }
        } catch (e) {
          prCapturedPhotos.push({ base64: res.b64, name: res.fname });
        }
      } else {
        prCapturedPhotos.push({ base64: res.b64, name: res.fname });
      }
      renderPRPhotoPreview();
    }
  }

  try { input.value = ''; } catch (e) {}
  renderPRPhotoPreview();
}

function renderPRPhotoPreview() {
  const box = document.getElementById('pr-photo-preview');
  const lbl = document.getElementById('pr-photo-count');
  if (lbl) lbl.innerText = prCapturedPhotos.length ? 'แนบแล้ว ' + prCapturedPhotos.length + ' รูป' : '';
  if (!box) return;
  box.innerHTML = '';
  prCapturedPhotos.forEach(function(p, idx) {
    const div = document.createElement('div');
    div.style.cssText = 'position:relative; border:2px solid #f7941d; border-radius:4px; padding:2px; background:#fff;';
    const imgSrc = p.thumbUrl || p.base64 || '';
    const previewHtml = imgSrc && !/^data:image\/(heic|heif)/i.test(imgSrc)
      ? '<img src="' + imgSrc + '" style="height:85px; width:auto; max-width:120px; object-fit:cover; display:block;">'
      : '<div style="height:85px; width:82px; background:#1e293b; color:#38bdf8; display:flex; flex-direction:column; align-items:center; justify-content:center; font-weight:bold; font-size:11.5px; border-radius:2px;"><span>HEIC #' + (idx + 1) + '</span><span style="color:#fbbf24; font-size:9.5px; margin-top:3px;">พร้อมส่ง</span></div>';
    div.innerHTML = previewHtml +
      '<button type="button" onclick="prCapturedPhotos.splice(' + idx + ',1);renderPRPhotoPreview();" style="position:absolute; top:2px; right:2px; background:#dc2626; color:#fff; border:none; border-radius:3px; cursor:pointer; font-size:11px; padding:1px 5px;">X</button>';
    box.appendChild(div);
  });
}




// --- 4. บันทึกใบเสนอขอซื้อเข้าระบบ ---
async function submitPurchaseRequest() {
  const requesterName = document.getElementById('pr-requester').value.trim();
  const department = document.getElementById('pr-dept').value.trim();
  const reasonDetail = document.getElementById('pr-reason').value.trim();

  if (!requesterName || !department || !reasonDetail) {
    alert('กรุณากรอก ชื่อผู้ขอซื้อ, แผนก และ เหตุผลความจำเป็น ให้ครบถ้วน');
    return;
  }

  const itemRows = Array.from(document.querySelectorAll('#tb-pr-items tr'));
  const items = [];
  for (let i = 0; i < itemRows.length; i++) {
    const name = itemRows[i].querySelector('.pr-item-name').value.trim();
    const qty = parseInt(itemRows[i].querySelector('.pr-item-qty').value, 10) || 0;
    const unitPrice = parseFloat(itemRows[i].querySelector('.pr-item-price').value) || 0;
    if (!name || qty <= 0) {
      alert('กรุณาระบุชื่อสินค้าและจำนวนให้ครบถ้วนในแถวที่ ' + (i + 1));
      return;
    }
    items.push({ name: name, qty: qty, unitPrice: unitPrice, total: qty * unitPrice });
  }

  if (!signPadState['pr-req-sign-canvas'] || !signPadState['pr-req-sign-canvas'].hasInk) {
    alert('กรุณาวาดลายมือชื่อผู้เสนอขอซื้อก่อนบันทึกเอกสาร');
    return;
  }

  const totals = recalcPRTotals();
  const signBase64 = getTrimmedSignBase64('pr-req-sign-canvas');
  const btn = document.getElementById('btn-submit-pr');

  btn.disabled = true;
  btn.innerText = 'กำลังบันทึกใบเสนอขอซื้อ...';

  try {
    const form = {
      docDate: document.getElementById('pr-doc-date').value.trim(),
      requestType: document.getElementById('pr-req-type').value,
      objectiveType: document.getElementById('pr-obj-type').value,
      requesterName: requesterName,
      department: department,
      assetCategory: document.getElementById('pr-cat').value,
      vendorName: document.getElementById('pr-vendor').value.trim(),
      requiredDate: document.getElementById('pr-req-date').value.trim(),
      paymentTerm: document.getElementById('pr-pay-term').value,
      reasonDetail: reasonDetail,
      referenceNote: document.getElementById('pr-ref-note').value.trim(),
      items: items,
      subTotal: totals.subTotal,
      discount: totals.discount,
      vatMode: totals.vatMode,
      vatAmount: totals.vatAmount,
      whtRate: totals.whtRate,
      whtAmount: totals.whtAmount,
      netTotal: totals.netTotal,
      requesterSignBase64: signBase64
    };

    const res = await apiPost({ action: 'createPurchaseRequest', form: form });
    const prId = res.prId;
    const upTicket = res.uploadTicket || '';

    for (let i = 0; i < prCapturedPhotos.length; i++) {
      btn.innerText = 'กำลังอัปโหลดหลักฐาน (' + (i + 1) + '/' + prCapturedPhotos.length + ')...';
      await apiPost({
        action: 'appendPRPhoto',
        prId: prId,
        photoBase64: prCapturedPhotos[i].base64,
        photoName: prCapturedPhotos[i].name,
        uploadTicket: upTicket
      });
    }


    btn.disabled = false;
    btn.innerText = 'บันทึกใบเสนอขอซื้อเข้าระบบ';
    alert('บันทึกใบเสนอขอซื้อสำเร็จ!\nเลขที่เอกสาร: ' + prId);

    // รีเซ็ตฟอร์ม
    document.getElementById('pr-vendor').value = '';
    document.getElementById('pr-reason').value = '';
    document.getElementById('pr-ref-note').value = '';
    document.getElementById('pr-discount').value = '0';
    document.getElementById('tb-pr-items').innerHTML = '';
    addPRItemRow();
    prCapturedPhotos = [];
    renderPRPhotoPreview();
    clearSignCanvas('pr-req-sign-canvas');
    loadPurchaseRequests();
  } catch (err) {
    btn.disabled = false;
    btn.innerText = 'บันทึกใบเสนอขอซื้อเข้าระบบ';
    alert(err.message);
  }
}

// --- 5. โหลดรายการใบเสนอขอซื้อ (ทั้งหน้าติดตามและหน้า Admin) ---
function loadPurchaseRequests() {
  const tbUser = document.getElementById('tb-pr-list');
  const tbAdm = document.getElementById('tb-admin-pr');
  if (tbUser) tbUser.innerHTML = '<tr><td colspan="9" align="center">กำลังโหลดข้อมูล...</td></tr>';
  if (tbAdm) tbAdm.innerHTML = '<tr><td colspan="8" align="center">กำลังโหลดข้อมูล...</td></tr>';

  apiGet({ action: 'getPurchaseRequests' }).then(function(list) {
    allPurchaseRequests = Array.isArray(list) ? list : [];
    renderUserPRTable(allPurchaseRequests);
    renderAdminPRTable(allPurchaseRequests);
  }).catch(function(err) {
    if (tbUser) tbUser.innerHTML = '<tr><td colspan="9" align="center">' + err.message + '</td></tr>';
  });
}

function filterUserPRTable() {
  const stEl = document.getElementById('pr-filter-status');
  const kwEl = document.getElementById('pr-filter-search');
  const stVal = stEl ? stEl.value.trim() : '';
  const kwVal = kwEl ? kwEl.value.trim().toLowerCase() : '';

  const filtered = (allPurchaseRequests || []).filter(function(pr) {
    const matchSt = !stVal || String(pr.status || '') === stVal;
    const hay = [pr.prId, pr.requesterName, pr.department, pr.vendorName, pr.requestType].join(' ').toLowerCase();
    const matchKw = !kwVal || hay.indexOf(kwVal) !== -1;
    return matchSt && matchKw;
  });
  renderUserPRTable(filtered);
}

function renderUserPRTable(list) {
  const tb = document.getElementById('tb-pr-list');
  if (!tb) return;
  tb.innerHTML = '';
  if (!list.length) {
    tb.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:20px; color:#6b7280;">ไม่พบรายการใบเสนอขอซื้อที่ตรงกับเงื่อนไข</td></tr>';
    return;
  }

  list.forEach(function(pr) {
    const tr = document.createElement('tr');
    const netFmt = Number(pr.netTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    tr.innerHTML =
      '<td style="text-align:center; white-space:nowrap;"><b>' + pr.prId + '</b></td>' +
      '<td style="text-align:center; white-space:nowrap;">' + pr.docDate + '</td>' +
      '<td>' + pr.requestType + '</td>' +
      '<td>' + pr.requesterName + ' (' + pr.department + ')</td>' +
      '<td>' + (pr.vendorName || '-') + '</td>' +
      '<td align="right" style="white-space:nowrap;"><b>' + netFmt + '</b></td>' +
      '<td style="text-align:center; white-space:nowrap;"><b>' + pr.status + '</b></td>';

    const tdPic = buildPhotoCell(pr.attachmentUrls, pr.prId);
    tdPic.style.textAlign = 'center';
    tr.appendChild(tdPic);

    const tdPrint = document.createElement('td');
    tdPrint.style.cssText = 'text-align:center; white-space:nowrap;';

    const btnPrint = document.createElement('button');
    btnPrint.className = 'btn btn-scan';
    btnPrint.style.cssText = 'padding:4px 10px; font-size:12px;';
    btnPrint.innerText = '🖨️ พิมพ์ A4';
    btnPrint.onclick = function() { printPurchaseRequestA4(pr); };
    tdPrint.appendChild(btnPrint);
    tr.appendChild(tdPrint);

    tb.appendChild(tr);
  });
}

function renderAdminPRTable(list) {
  const tb = document.getElementById('tb-admin-pr');
  if (!tb) return;
  tb.innerHTML = '';
  if (!list.length) {
    tb.innerHTML = '<tr><td colspan="8" align="center">ยังไม่มีรายการใบเสนอขอซื้อ</td></tr>';
    return;
  }
  const prStClassMap = {
    'รออนุมัติ': 'st-wait',
    'ตรวจสอบแล้ว (รออนุมัติ)': 'st-free',
    'อนุมัติสั่งซื้อ': 'st-active',
    'จัดซื้อเสร็จแล้ว': 'st-active',
    'โอนเข้าทะเบียนแล้ว': 'st-active',
    'ไม่อนุมัติ': 'st-dispose'
  };

  list.forEach(function(pr) {
    const tr = document.createElement('tr');
    const netFmt = Number(pr.netTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const reqFull = escapeHtmlPR(pr.requesterName + ' (' + pr.department + ')');
    const venFull = escapeHtmlPR(pr.vendorName || '-');
    const stCls = prStClassMap[pr.status] || 'st-wait';
    const importedTag = pr.importedAssetIds ? '<div style="font-size:11px; color:#047857; margin-top:2px;">รหัส: ' + escapeHtmlPR(pr.importedAssetIds) + '</div>' : '';

    tr.innerHTML =
      '<td style="text-align:left;"><b>' + escapeHtmlPR(pr.prId) + '</b></td>' +
      '<td style="text-align:center;">' + escapeHtmlPR(pr.docDate) + '</td>' +
      '<td class="col-requester" title="' + reqFull + '">' + reqFull + '</td>' +
      '<td class="col-vendor" title="' + venFull + '">' + venFull + '</td>' +
      '<td style="text-align:right;"><b>' + netFmt + '</b></td>' +
      '<td style="text-align:center;"><span class="st-badge ' + stCls + '">' + escapeHtmlPR(pr.status) + '</span>' + importedTag + '</td>';

    const tdPic = buildPhotoCell(pr.attachmentUrls, pr.prId);
    tdPic.style.textAlign = 'center';
    tr.appendChild(tdPic);

    const tdAct = document.createElement('td');
    tdAct.style.cssText = 'white-space:nowrap; text-align:center;';

    const btnRev = document.createElement('button');
    btnRev.className = 'btn';
    btnRev.style.cssText = 'padding:4px 7px; font-size:11.5px; margin-right:3px; background:#0284c7; border-color:#0369a1;';
    btnRev.innerText = '🔍 ตรวจ';
    btnRev.title = 'บัญชีตรวจสอบเอกสาร';
    btnRev.onclick = function() { openPRApproveModal(pr, 'review'); };
    tdAct.appendChild(btnRev);

    const btnApr = document.createElement('button');
    btnApr.className = 'btn';
    btnApr.style.cssText = 'padding:4px 7px; font-size:11.5px; margin-right:3px;';
    btnApr.innerText = '✍️ อนุมัติ';
    btnApr.title = 'ผู้บริหารอนุมัติสั่งซื้อ';
    btnApr.onclick = function() { openPRApproveModal(pr, 'approve'); };
    tdAct.appendChild(btnApr);

    const btnPrt = document.createElement('button');
    btnPrt.className = 'btn btn-scan';
    btnPrt.style.cssText = 'padding:4px 7px; font-size:11.5px; margin-right:3px;';
    btnPrt.innerText = 'A4';
    btnPrt.title = 'พิมพ์เอกสาร A4 (FM-PUR-01)';
    btnPrt.onclick = function() { printPurchaseRequestA4(pr); };
    tdAct.appendChild(btnPrt);

    if ((pr.status === 'จัดซื้อเสร็จแล้ว' || pr.status === 'อนุมัติสั่งซื้อ') && !pr.importedAssetIds) {
      const btnImp = document.createElement('button');
      btnImp.className = 'btn';
      btnImp.style.cssText = 'padding:4px 7px; font-size:11.5px; background:#059669; border-color:#047857;';
      btnImp.innerText = '📥 โอนเข้าทรัพย์สิน';
      btnImp.onclick = function() { importPRToAssetDB(pr.prId); };
      tdAct.appendChild(btnImp);
    }

    tr.appendChild(tdAct);
    tb.appendChild(tr);
  });



  if (pendingApprovePrId) {
    const targetPr = list.find(function(x) { return x.prId === pendingApprovePrId; });
    pendingApprovePrId = '';
    if (targetPr) openPRApproveModal(targetPr);
  }
}

// --- 6. หน้าต่างลงนามแยกบทบาท (ฝ่ายจัดซื้อ-บัญชี vs ผู้บริหาร) ---
function openPRApproveModal(pr, roleMode) {
  const mode = roleMode === 'review' ? 'review' : 'approve';
  const isStandalone = document.documentElement.classList.contains('standalone-mode');

  document.getElementById('apr-pr-id').value = pr.prId;
  document.getElementById('apr-role-mode').value = mode;
  document.getElementById('apr-pr-title').innerText = pr.prId + ' (' + pr.requesterName + ')';

  const headingEl = document.getElementById('apr-modal-heading');
  const revBox = document.getElementById('apr-mode-review');
  const appBox = document.getElementById('apr-mode-approve');
  const saveBtn = document.getElementById('btn-save-apr');

  if (mode === 'review') {
    if (headingEl) headingEl.innerText = '🔍 ลงนามผู้ตรวจสอบ (ฝ่ายจัดซื้อ-บัญชี)';
    if (revBox) revBox.style.display = 'block';
    if (appBox) appBox.style.display = 'none';
    if (saveBtn) saveBtn.innerText = '💾 บันทึกผลการตรวจสอบ (บัญชี)';

    document.getElementById('apr-rev-name').value = pr.reviewerName || '';
    document.getElementById('apr-rev-date').value = pr.reviewDate || new Date().toISOString().split('T')[0];
    document.getElementById('apr-rev-remark').value = '';
    document.getElementById('apr-rev-photos').value = '';
    const notifyChk = document.getElementById('apr-notify-exec');
    if (notifyChk) notifyChk.checked = (pr.status === 'รออนุมัติ' || !pr.status);
  } else {
    if (headingEl) headingEl.innerText = '✍️ พิจารณาอนุมัติใบเสนอขอซื้อ (ผู้บริหาร)';
    if (revBox) revBox.style.display = 'none';
    if (appBox) appBox.style.display = 'block';
    if (saveBtn) saveBtn.innerText = '✅ บันทึกผลการอนุมัติ';

    const defStatus = (pr.status === 'รออนุมัติ' || pr.status === 'ตรวจสอบแล้ว (รออนุมัติ)') ? 'อนุมัติสั่งซื้อ' : pr.status;
    document.getElementById('apr-status').value = defStatus;
    document.getElementById('apr-name').value = pr.approverName || 'นายกฤษฎา วิวัฒน์เวคิน';
    document.getElementById('apr-remark').value = pr.approveRemark || '';
    document.getElementById('apr-extra-photos').value = '';

    const revBanner = document.getElementById('apr-rev-info-banner');
    if (revBanner) {
      if (pr.reviewerName && pr.reviewerName.trim()) {
        revBanner.style.display = 'block';
        revBanner.innerHTML = '✅ <b>ผ่านการตรวจสอบจากฝ่ายบัญชีแล้ว:</b> โดย <b>' + escapeHtmlPR(pr.reviewerName) + '</b> (' + formatThaiShortDate(pr.reviewDate) + ')';
      } else {
        revBanner.style.display = 'none';
      }
    }
  }

  const btnViewA4 = document.getElementById('btn-apr-view-a4');
  if (btnViewA4) {
    btnViewA4.onclick = function() { closePRApproveModal(); openPRA4Viewer(pr); };
  }
  const btnClose = document.getElementById('btn-apr-close');
  const btnCancel = document.getElementById('btn-apr-cancel');
  if (btnClose) btnClose.style.display = isStandalone ? 'none' : 'inline-block';
  if (btnCancel) btnCancel.style.display = isStandalone ? 'none' : 'inline-block';

  clearSignCanvas('pr-app-sign-canvas');
  clearSignCanvas('pr-rev-sign-canvas');
  document.getElementById('pr-approve-modal').style.display = 'flex';
}

function closePRApproveModal() {
  document.getElementById('pr-approve-modal').style.display = 'none';
}

async function submitPRApproval() {
  const prId = document.getElementById('apr-pr-id').value;
  const mode = document.getElementById('apr-role-mode').value || 'approve';
  const btn = document.getElementById('btn-save-apr');

  if (mode === 'review') {
    const reviewerName = document.getElementById('apr-rev-name').value.trim();
    const reviewDate = document.getElementById('apr-rev-date').value.trim();
    const reviewRemark = document.getElementById('apr-rev-remark').value.trim();
    const notifyExec = document.getElementById('apr-notify-exec') && document.getElementById('apr-notify-exec').checked;

    if (!reviewerName) { alert('กรุณาระบุชื่อผู้ตรวจสอบ (ฝ่ายจัดซื้อ-บัญชี)'); return; }
    const hasNewRevSign = signPadState['pr-rev-sign-canvas'] && signPadState['pr-rev-sign-canvas'].hasInk;
    const revSignBase64 = hasNewRevSign ? getTrimmedSignBase64('pr-rev-sign-canvas') : '';

    btn.disabled = true;
    btn.innerText = 'กำลังบันทึกผลตรวจสอบ...';
    try {
      await apiPost({
        action: 'approvePurchaseRequest',
        token: adminToken,
        form: {
          prId: prId,
          sig: activeApproveSig,
          exp: activeApproveExp,
          signRole: 'review',
          reviewerName: reviewerName,
          reviewDate: reviewDate,
          reviewRemark: reviewRemark,
          reviewerSignBase64: revSignBase64,
          notifyExecutive: notifyExec
        }
      });

      const files = Array.from(document.getElementById('apr-rev-photos').files || []);
      for (let i = 0; i < files.length; i++) {
        btn.innerText = 'อัปโหลดหลักฐานเพิ่ม (' + (i + 1) + '/' + files.length + ')...';
        const img = await compressFileAsync(files[i]);
        await apiPost({ action: 'appendPRPhoto', prId: prId, photoBase64: img.base64, photoName: img.name, token: adminToken });
      }


      btn.disabled = false;
      btn.innerText = '💾 บันทึกผลการตรวจสอบ (บัญชี)';
      closePRApproveModal();
      alert('บันทึกผลการตรวจสอบฝ่ายบัญชี ' + prId + ' เรียบร้อยแล้ว');
      loadPurchaseRequests();
    } catch (err) {
      btn.disabled = false;
      btn.innerText = '💾 บันทึกผลการตรวจสอบ (บัญชี)';
      alert(err.message);
    }
    return;
  }

  const newStatus = document.getElementById('apr-status').value;
  const approverName = document.getElementById('apr-name').value.trim();
  const approveRemark = document.getElementById('apr-remark').value.trim();

  if (!approverName) { alert('กรุณาระบุชื่อผู้อนุมัติ'); return; }

  btn.disabled = true;
  btn.innerText = 'กำลังบันทึก...';

  try {
    const hasNewSign = signPadState['pr-app-sign-canvas'] && signPadState['pr-app-sign-canvas'].hasInk;
    const signBase64 = hasNewSign ? getTrimmedSignBase64('pr-app-sign-canvas') : '';

    await apiPost({
      action: 'approvePurchaseRequest',
      token: adminToken,
      form: {
        prId: prId,
        sig: activeApproveSig,
        exp: activeApproveExp,
        signRole: 'approve',
        newStatus: newStatus,
        approverName: approverName,
        approveRemark: approveRemark,
        approverSignBase64: signBase64
      }
    });

    const files = Array.from(document.getElementById('apr-extra-photos').files || []);
    for (let i = 0; i < files.length; i++) {
      btn.innerText = 'อัปโหลดหลักฐานเพิ่ม (' + (i + 1) + '/' + files.length + ')...';
      const img = await compressFileAsync(files[i]);
      await apiPost({ action: 'appendPRPhoto', prId: prId, photoBase64: img.base64, photoName: img.name, token: adminToken });
    }


    btn.disabled = false;
    btn.innerText = '✅ บันทึกผลการอนุมัติ';
    closePRApproveModal();
    alert('บันทึกผลการพิจารณาอนุมัติ ' + prId + ' เรียบร้อยแล้ว');

    if (document.documentElement.classList.contains('standalone-mode')) {
      const updatedList = await apiGet({ action: 'getPurchaseRequests' });
      allPurchaseRequests = Array.isArray(updatedList) ? updatedList : [];
      const updatedPr = allPurchaseRequests.find(function(x) { return x.prId === prId; });
      if (updatedPr) openPRA4Viewer(updatedPr);
    } else {
      loadPurchaseRequests();
    }
  } catch (err) {
    btn.disabled = false;
    btn.innerText = '✅ บันทึกผลการอนุมัติ';
    alert(err.message);
  }
}




// --- 7. หน้าต่างยืนยันรับเข้าทรัพย์สินพร้อม S/N ตอนโอน PR ---
function importPRToAssetDB(prId) {
  const pr = (allPurchaseRequests || []).find(function(x) { return x.prId === prId; });
  if (!pr) { alert('ไม่พบข้อมูลใบเสนอขอซื้อ ' + prId); return; }

  let items = [];
  try {
    items = typeof pr.itemsJson === 'object' ? pr.itemsJson : JSON.parse(String(pr.itemsJson || '[]'));
  } catch (e) { items = []; }

  const tb = document.getElementById('tb-rcv-items');
  if (!tb) return;
  tb.innerHTML = '';
  document.getElementById('rcv-pr-id').value = prId;
  document.getElementById('rcv-pr-title').innerText = prId + ' (' + (pr.requesterName || '-') + ')';

  let seq = 0;
  items.forEach(function(it) {
    const qty = Math.max(1, parseInt(it.qty || 1, 10));
    for (let i = 0; i < qty; i++) {
      seq++;
      const tr = document.createElement('tr');
      tr.className = 'rcv-item-row';
      tr.innerHTML =
        '<td align="center"><b>' + seq + '</b></td>' +
        '<td><input type="text" class="rcv-name" value="' + escapeHtmlPR(it.name || '') + '" style="width:100%;"></td>' +
        '<td><input type="text" class="rcv-sn" placeholder="ระบุ S/N หรือ -" oninput="this.value=this.value.toUpperCase()" style="width:100%; text-transform:uppercase;"></td>' +
        '<td><input type="text" class="rcv-holder" value="' + escapeHtmlPR(pr.requesterName || '') + '" placeholder="คลังพัสดุ" style="width:100%;"></td>' +
        '<td><input type="text" class="rcv-dept" value="' + escapeHtmlPR(pr.department || '') + '" style="width:100%;"></td>' +
        '<td><input type="text" class="rcv-loc" value="ส่วนกลาง" style="width:100%;"></td>' +
        '<td><input type="text" class="rcv-due" placeholder="YYYY-MM-DD" style="width:100%;"></td>';
      tb.appendChild(tr);
    }
  });

  document.getElementById('pr-receive-modal').style.display = 'flex';
}

function closePRReceiveModal() {
  const m = document.getElementById('pr-receive-modal');
  if (m) m.style.display = 'none';
}

async function submitPRReceiveToAssets() {
  const prId = document.getElementById('rcv-pr-id').value;
  const rows = Array.from(document.querySelectorAll('#tb-rcv-items .rcv-item-row'));
  const receivedItems = rows.map(function(tr) {
    return {
      assetName: tr.querySelector('.rcv-name').value.trim(),
      serialNo: tr.querySelector('.rcv-sn').value.trim() || '-',
      holderName: tr.querySelector('.rcv-holder').value.trim() || 'คลังพัสดุ',
      department: tr.querySelector('.rcv-dept').value.trim() || '-',
      location: tr.querySelector('.rcv-loc').value.trim() || 'ส่วนกลาง',
      nextDueDate: tr.querySelector('.rcv-due').value.trim()
    };
  });

  const btn = document.getElementById('btn-confirm-rcv');
  btn.disabled = true;
  btn.innerText = 'กำลังบันทึกเข้าทะเบียนทรัพย์สิน...';
  try {
    const actorName = (typeof currentAdminUser !== 'undefined' && currentAdminUser.name) ? currentAdminUser.name : 'Admin';
    const res = await apiPost({
      action: 'importPRToAssets',
      prId: prId,
      actor: actorName,
      token: adminToken,
      receivedItems: receivedItems
    });
    btn.disabled = false;
    btn.innerText = '✅ ยืนยันรับเข้าทะเบียนทรัพย์สิน';
    closePRReceiveModal();
    const newIds = res.createdAssetIds || '-';
    alert('ตรวจรับและโอนเข้าทะเบียนทรัพย์สินสำเร็จ!\nรหัสทรัพย์สินที่สร้างใหม่: ' + newIds);
    loadPurchaseRequests();
    if (typeof loadAdminAuditLogs === 'function') loadAdminAuditLogs();
    apiGet({ action: 'getAssets' }).then(function(data) {
      allAssets = data || [];
      if (typeof renderAssets === 'function') renderAssets(allAssets);
      if (typeof renderAdminAssets === 'function') renderAdminAssets();
      if (typeof renderCalibrationAlerts === 'function') renderCalibrationAlerts(allAssets);
    });
  } catch (err) {
    btn.disabled = false;
    btn.innerText = '✅ ยืนยันรับเข้าทะเบียนทรัพย์สิน';
    alert(err.message);
  }
}


// --- 8. พิมพ์เอกสารใบเสนอขอซื้อขนาด A4 (FM-PUR-01 Rev.00 ตามแบบฟอร์มต้นฉบับ) ---
function formatThaiShortDate(dateStr) {
  if (!dateStr) return '-';
  const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return dateStr;
  const thMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const y = parseInt(m[1], 10) + 543;
  const mo = thMonths[parseInt(m[2], 10) - 1] || m[2];
  const d = parseInt(m[3], 10);
  return d + ' ' + mo + ' ' + y;
}

function buildPRA4DocumentHtml(pr) {
  let items = [];
  try {
    const rawItems = pr.itemsJson || pr.items || '[]';
    items = typeof rawItems === 'object' ? rawItems : JSON.parse(String(rawItems).trim());
  } catch (e) {
    items = [{ name: String(pr.itemsJson || 'รายการสินค้าตามใบขอซื้อ'), qty: 1, unitPrice: pr.subTotal || 0, total: pr.subTotal || 0 }];
  }

  const logoImg = document.querySelector('#logo-container img');
  const logoSrc = logoImg ? logoImg.src : '';

  const isReimburse = String(pr.requestType || '').indexOf('คืนเงิน') !== -1;
  const chkAdvance = !isReimburse ? '[✓]' : '[ &nbsp; ]';
  const chkReimburse = isReimburse ? '[✓]' : '[ &nbsp; ]';

  const objStr = String(pr.objectiveType || '');
  const chkNew = objStr.indexOf('ซื้อใหม่') !== -1 ? '[✓]' : '[ &nbsp; ]';
  const chkReplace = objStr.indexOf('ทดแทน') !== -1 ? '[✓]' : '[ &nbsp; ]';
  const chkProject = objStr.indexOf('โครงการ') !== -1 ? '[✓]' : '[ &nbsp; ]';

  const subTotal = Number(String(pr.subTotal || 0).replace(/,/g, ''));
  const discount = Number(String(pr.discount || 0).replace(/,/g, ''));
  const afterDiscount = Math.max(0, subTotal - discount);
  const vatAmount = Number(String(pr.vatAmount || 0).replace(/,/g, ''));
  const whtAmount = Number(String(pr.whtAmount || 0).replace(/,/g, ''));
  const netTotal = Number(String(pr.netTotal || 0).replace(/,/g, ''));
  const fmtMoney = function(n) { return '฿' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };

  let rowsHtml = '';
  for (let i = 0; i < Math.max(items.length, 4); i++) {
    const it = items[i];
    if (it) {
      rowsHtml +=
        '<tr>' +
          '<td align="center">' + (i + 1) + '</td>' +
          '<td>' + escapeHtmlPR(it.name) + '</td>' +
          '<td align="center">' + it.qty + '</td>' +
          '<td align="right">' + fmtMoney(it.unitPrice) + '</td>' +
          '<td align="right">' + fmtMoney(it.total) + '</td>' +
        '</tr>';
    } else {
      rowsHtml += '<tr><td align="center">&nbsp;</td><td></td><td></td><td></td><td></td></tr>';
    }
  }

  const signBoxStyle = 'height:52px; width:100%; display:flex; align-items:center; justify-content:center; text-align:center;';
  const signImgStyle = 'max-height:48px; max-width:165px; width:auto; height:auto; display:block; margin:0 auto; object-fit:contain;';
  const reqSignHtml = pr.requesterSignUrl
    ? '<div style="' + signBoxStyle + '"><img src="' + toDirectDriveImg(pr.requesterSignUrl) + '" style="' + signImgStyle + '"></div>'
    : '<div style="' + signBoxStyle + '">ลงชื่อ........................................</div>';
  const revSignHtml = pr.reviewerSignUrl
    ? '<div style="' + signBoxStyle + '"><img src="' + toDirectDriveImg(pr.reviewerSignUrl) + '" style="' + signImgStyle + '"></div>'
    : '<div style="' + signBoxStyle + '">ลงชื่อ........................................</div>';
  const revNameLine = pr.reviewerName ? '(' + escapeHtmlPR(pr.reviewerName) + ')' : '(...........................................)';
  const revDateLine = pr.reviewDate ? 'วันที่ ' + formatThaiShortDate(pr.reviewDate) : 'วันที่ ......../......../........';
  const appSignHtml = pr.approverSignUrl
    ? '<div style="' + signBoxStyle + '"><img src="' + toDirectDriveImg(pr.approverSignUrl) + '" style="' + signImgStyle + '"></div>'
    : '<div style="' + signBoxStyle + '">ลงชื่อ........................................</div>';



  return (
    '<div class="a4-wrap" style="font-family:Tahoma,sans-serif; font-size:12px; color:#111; max-width:780px; margin:0 auto;">' +
      '<div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #2c2e33; padding-bottom:10px; margin-bottom:10px;">' +
        '<div style="display:flex; align-items:center; gap:14px;">' +
          (logoSrc ? '<img src="' + logoSrc + '" style="height:82px; width:auto; object-fit:contain;">' : '') +
          '<div style="line-height:1.45;">' +
            '<b style="font-size:15px;">บริษัท แอทคริสต์ จำกัด (ATKRIST CO., LTD.)</b><br>' +
            '<span style="font-size:11px; color:#374151;">37/17 ซอยลาดพร้าว 124 (สวัสดิการ) แขวงพลับพลา เขตวังทองหลาง กรุงเทพมหานคร 10310<br>' +
            'โทร. 02-731-0019<br>เลขประจำตัวผู้เสียภาษี: 0105549034319</span>' +
          '</div>' +
        '</div>' +
        '<div style="text-align:right; font-size:11px; line-height:1.45;">' +
          '<b>รหัสแบบฟอร์ม: FM-PUR-01 • Rev.00</b><br>' +
          'วันที่มีผลบังคับใช้: 1 ม.ค. 2569<br>' +
          'เลขที่เอกสาร: <b>' + escapeHtmlPR(pr.prId) + '</b><br>' +
          'วันที่เอกสาร: ' + formatThaiShortDate(pr.docDate) + ' • หน้า 1/1' +
          '<div style="border:1.5px solid #111; padding:5px 14px; text-align:center; margin-top:6px; font-weight:bold;">ใบเสนอขอซื้อทรัพย์สิน<br><span style="font-weight:normal; font-size:11px;">Purchase Requisition</span></div>' +
        '</div>' +
      '</div>' +
      '<div style="border:1px solid #9ca3af; padding:8px 10px; margin-bottom:10px; line-height:1.75;">' +
        '<div><b>ประเภทคำขอ:</b> &nbsp; ' + chkAdvance + ' ขอซื้อล่วงหน้า (Advance Purchase) &nbsp;&nbsp;&nbsp; ' + chkReimburse + ' ขอคืนเงินสำรองจ่าย (Reimbursement)</div>' +
        '<div style="border-bottom:1px solid #d1d5db; padding-bottom:4px; margin-bottom:4px;"><b>วัตถุประสงค์การจัดหา:</b> &nbsp; ' + chkNew + ' ซื้อใหม่ &nbsp;&nbsp; ' + chkReplace + ' ทดแทนของเดิม &nbsp;&nbsp; ' + chkProject + ' ใช้ในโครงการ</div>' +
        '<table style="width:100%; border-collapse:collapse;">' +
          '<tr><td width="50%"><b>ผู้เสนอขอซื้อ:</b> ' + escapeHtmlPR(pr.requesterName) + '</td><td width="50%"><b>หน่วยงาน:</b> ' + escapeHtmlPR(pr.department) + '</td></tr>' +
          '<tr><td><b>วันที่ต้องการใช้งาน:</b> ' + formatThaiShortDate(pr.requiredDate) + '</td><td><b>เงื่อนไขการชำระเงิน:</b> ' + escapeHtmlPR(pr.paymentTerm || '-') + '</td></tr>' +
          '<tr><td><b>หมวดทรัพย์สิน:</b> ' + escapeHtmlPR(pr.assetCategory) + '</td><td><b>ผู้ขาย/คู่ค้า:</b> ' + escapeHtmlPR(pr.vendorName || '-') + '</td></tr>' +
          '<tr><td colspan="2"><b>เหตุผลและความจำเป็น:</b> ' + escapeHtmlPR(pr.reasonDetail) + '</td></tr>' +
        '</table>' +
      '</div>' +
      '<table style="width:100%; border-collapse:collapse;">' +
        '<thead><tr>' +
          '<th width="45" style="background:#2c2e33; color:#fff; padding:7px 8px; border:1px solid #2c2e33;">ลำดับ</th>' +
          '<th style="background:#2c2e33; color:#fff; padding:7px 8px; border:1px solid #2c2e33; text-align:left;">รายการสินค้าและรหัส SKU</th>' +
          '<th width="65" style="background:#2c2e33; color:#fff; padding:7px 8px; border:1px solid #2c2e33;">จำนวน</th>' +
          '<th width="105" style="background:#2c2e33; color:#fff; padding:7px 8px; border:1px solid #2c2e33; text-align:right;">ราคาต่อหน่วย</th>' +
          '<th width="115" style="background:#2c2e33; color:#fff; padding:7px 8px; border:1px solid #2c2e33; text-align:right;">จำนวนเงิน</th>' +
        '</tr></thead>' +
        '<tbody>' + rowsHtml.replace(/<td>/g, '<td style="padding:6px 8px; border:1px solid #9ca3af; height:22px; vertical-align:top;">').replace(/<td align="center">/g, '<td align="center" style="padding:6px 8px; border:1px solid #9ca3af; height:22px; vertical-align:top;">').replace(/<td align="right">/g, '<td align="right" style="padding:6px 8px; border:1px solid #9ca3af; height:22px; vertical-align:top;">') + '</tbody>' +
      '</table>' +
      '<table style="width:100%; border-collapse:collapse;">' +
        '<tr>' +
          '<td width="51%" rowspan="3" style="border:1px solid #9ca3af; border-top:none; padding:5px 8px; vertical-align:middle; text-align:center;">' +
            '<b>ยอดสุทธิตัวอักษรไทย (NET TOTAL IN WORDS)</b><br>' +
            '<div style="font-size:13px; font-weight:bold; margin:4px 0;">(' + numberToThaiBaht(netTotal) + ')</div>' +
            '<span style="font-size:11px; color:#4b5563;">สถานะเอกสาร: <b>' + escapeHtmlPR(pr.status) + '</b></span>' +
          '</td>' +
          '<td width="31%" style="border:1px solid #9ca3af; border-top:none; padding:5px 8px; white-space:nowrap;">รวมราคาสินค้า / SUB TOTAL</td>' +
          '<td width="18%" align="right" style="border:1px solid #9ca3af; border-top:none; padding:5px 8px;"><b>' + fmtMoney(subTotal) + '</b></td>' +
        '</tr>' +
        '<tr><td style="border:1px solid #9ca3af; padding:5px 8px;">ส่วนลดท้ายบิล / DISCOUNT</td><td align="right" style="border:1px solid #9ca3af; padding:5px 8px;">-' + fmtMoney(discount) + '</td></tr>' +
        '<tr><td style="border:1px solid #9ca3af; padding:5px 8px;"><b>ยอดหลังหักส่วนลด</b></td><td align="right" style="border:1px solid #9ca3af; padding:5px 8px;"><b>' + fmtMoney(afterDiscount) + '</b></td></tr>' +
        '<tr>' +
          '<td rowspan="3" style="border:1px solid #9ca3af; padding:5px 8px; font-size:11px; vertical-align:top;"><b>หมายเหตุ / ลิงก์อ้างอิงสินค้า (Reference URL):</b><br><div style="margin-top:3px; white-space:pre-wrap; word-break:break-all; color:#1d4ed8;">' + escapeHtmlPR(pr.referenceNote || '-') + '</div></td>' +
          '<td style="border:1px solid #9ca3af; padding:5px 8px;">ภาษีมูลค่าเพิ่ม (7%)</td><td align="right" style="border:1px solid #9ca3af; padding:5px 8px;">' + fmtMoney(vatAmount) + '</td>' +
        '</tr>' +
        '<tr><td style="border:1px solid #9ca3af; padding:5px 8px;">หัก ภาษี ณ ที่จ่าย (' + (pr.whtRate || 0) + '%)</td><td align="right" style="border:1px solid #9ca3af; padding:5px 8px;">-' + fmtMoney(whtAmount) + '</td></tr>' +
        '<tr style="background:#f3f4f6;"><td style="border:1px solid #9ca3af; padding:5px 8px;"><b>ยอดจ่ายชำระสุทธิ / NET PAYABLE</b></td><td align="right" style="border:1px solid #9ca3af; padding:5px 8px;"><b style="font-size:13px;">' + fmtMoney(netTotal) + '</b></td></tr>' +
      '</table>' +
      '<table style="width:100%; table-layout:fixed; border-collapse:collapse; margin-top:22px;">' +
        '<tr>' +
          '<td style="width:33.33%; text-align:center; vertical-align:top; line-height:1.6; padding:0 6px;"><b>ผู้เสนอขอซื้อ / ผู้เบิก</b>' + reqSignHtml + '<div>(' + escapeHtmlPR(pr.requesterName) + ')</div><div>วันที่ ' + formatThaiShortDate(pr.docDate) + '</div></td>' +
          '<td style="width:33.33%; text-align:center; vertical-align:top; line-height:1.6; padding:0 6px;"><b>ผู้ตรวจสอบ / ฝ่ายจัดซื้อ-บัญชี</b>' + revSignHtml + '<div>' + revNameLine + '</div><div>' + revDateLine + '</div></td>' +
          '<td style="width:33.33%; text-align:center; vertical-align:top; line-height:1.6; padding:0 6px;"><b>ผู้อนุมัติสั่งซื้อ / จ่ายเงิน</b>' + appSignHtml + '<div>(' + escapeHtmlPR(pr.approverName || 'นายกฤษฎา วิวัฒน์เวคิน') + ')</div><div>กรรมการผู้จัดการ</div></td>' +
        '</tr>' +
      '</table>' +

    '</div>'
  );
}

function openPRA4Viewer(pr) {
  const modal = document.getElementById('pr-a4-viewer-modal');
  if (!modal) { printPurchaseRequestA4(pr); return; }
  const isStandalone = document.documentElement.classList.contains('standalone-mode');
  document.getElementById('a4-viewer-title').innerText = pr.prId + ' (' + pr.requesterName + ')';
  document.getElementById('a4-viewer-sheet').innerHTML = buildPRA4DocumentHtml(pr);
  document.getElementById('btn-a4-viewer-print').onclick = function() { printPurchaseRequestA4(pr); };
  const btnApr = document.getElementById('btn-a4-viewer-approve');
  btnApr.style.display = (activeApproveSig || adminToken) ? 'inline-block' : 'none';
  btnApr.onclick = function() { closePRA4Viewer(); openPRApproveModal(pr); };
  const btnClose = document.getElementById('btn-a4-viewer-close');
  if (btnClose) btnClose.style.display = isStandalone ? 'none' : 'inline-block';
  modal.style.display = 'flex';
}



function closePRA4Viewer() {
  const modal = document.getElementById('pr-a4-viewer-modal');
  if (modal) modal.style.display = 'none';
}

function printPurchaseRequestA4(pr) {
  const logoImg = document.querySelector('#logo-container img');
  const logoSrc = logoImg ? logoImg.src : '';

  let items = [];
  try {
    const rawItems = pr.itemsJson || pr.items || '[]';
    items = typeof rawItems === 'object' ? rawItems : JSON.parse(String(rawItems).trim());
  } catch (e) {
    items = [{ name: String(pr.itemsJson || 'รายการสินค้าตามใบขอซื้อ'), qty: 1, unitPrice: pr.subTotal || 0, total: pr.subTotal || 0 }];
  }

  const fmtMoney = function(val) {
    return Number(String(val || 0).replace(/,/g, '')).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const reqType = String(pr.requestType || '');
  const isReimburse = reqType.indexOf('คืนเงิน') !== -1 || reqType.indexOf('สำรองจ่าย') !== -1;
  const isAdvance = !isReimburse;

  const purpose = String(pr.objectiveType || pr.purpose || '');
  const isNew = purpose.indexOf('ซื้อใหม่') !== -1;
  const isReplace = purpose.indexOf('ทดแทน') !== -1;
  const isProject = purpose.indexOf('โครงการ') !== -1;


  let itemsRowsHtml = '';
  items.forEach(function(it, idx) {
    const skuTag = it.sku ? ' (SKU: ' + escapeHtmlPR(it.sku) + ')' : '';
    const snTag = it.serialNo ? '<div style="font-size:10.5px; color:#4b5563;">S/N: ' + escapeHtmlPR(it.serialNo) + '</div>' : '';
    const qty = Number(it.qty || 1);
    const uPrice = Number(it.unitPrice || 0);
    const lineTotal = it.total !== undefined ? Number(it.total) : (qty * uPrice);

    itemsRowsHtml +=
      '<tr>' +
        '<td style="text-align:center; vertical-align:top;">' + (idx + 1) + '</td>' +
        '<td style="text-align:left; vertical-align:top;">' + escapeHtmlPR(it.name || '-') + skuTag + snTag + '</td>' +
        '<td style="text-align:center; vertical-align:top;">' + qty + '</td>' +
        '<td style="text-align:right; vertical-align:top;">' + fmtMoney(uPrice) + '</td>' +
        '<td style="text-align:right; vertical-align:top;">' + fmtMoney(lineTotal) + '</td>' +
      '</tr>';
  });

  const minRows = 9;
  for (let i = items.length; i < minRows; i++) {
    itemsRowsHtml +=
      '<tr class="filler-row">' +
        '<td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td>' +
      '</tr>';
  }

  const subTotal = Number(String(pr.subTotal || 0).replace(/,/g, ''));
  const discount = Number(String(pr.discount || 0).replace(/,/g, ''));
  const afterDiscount = Math.max(0, subTotal - discount);
  const vatRate = pr.vatRate !== undefined ? pr.vatRate : 7;
  const vatAmount = Number(String(pr.vatAmount || 0).replace(/,/g, ''));
  const whtRate = pr.whtRate !== undefined ? pr.whtRate : 0;
  const whtAmount = Number(String(pr.whtAmount || 0).replace(/,/g, ''));
  const netPayable = Number(String(pr.netTotal || 0).replace(/,/g, ''));

  const thaiBahtStr = typeof numberToThaiBaht === 'function' ? numberToThaiBaht(netPayable) : '-';
  const statusDisplay = escapeHtmlPR(pr.status || '-') + (pr.importedAssetIds ? ' (รหัส: ' + escapeHtmlPR(pr.importedAssetIds) + ')' : '');
  const refNote = escapeHtmlPR(pr.referenceNote || pr.refUrl || '-');

  const reqSigHtml = pr.requesterSignUrl
    ? '<img src="' + toDirectDriveImg(pr.requesterSignUrl) + '" class="sig-img">'
    : '<div class="sig-space"></div>';
  const revSigHtml = pr.reviewerSignUrl
    ? '<img src="' + toDirectDriveImg(pr.reviewerSignUrl) + '" class="sig-img">'
    : '<div class="sig-space"></div>';
  const aprSigHtml = pr.approverSignUrl
    ? '<img src="' + toDirectDriveImg(pr.approverSignUrl) + '" class="sig-img">'
    : '<div class="sig-space"></div>';


  const revNameText = pr.reviewerName ? '(' + escapeHtmlPR(pr.reviewerName) + ')' : '(................................................)';
  const revDateText = pr.reviewDate ? 'วันที่ ' + formatThaiShortDate(pr.reviewDate) : 'วันที่ ......../......../........';
  const aprNameText = pr.approverName ? '(' + escapeHtmlPR(pr.approverName) + ')' : '(นายกฤษฎา วิวัฒน์เวคิน)';
  const aprPosText = pr.approverPosition || 'กรรมการผู้จัดการ';

  const win = window.open('', '_blank', 'width=900,height=1100');
  if (!win) {
    alert('กรุณาอนุญาต Pop-up เพื่อเปิดหน้าพิมพ์เอกสาร A4');
    return;
  }

  win.document.write(
    '<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8">' +
    '<title>' + escapeHtmlPR(pr.prId) + ' - FM-PUR-01</title>' +
    '<style>' +
      '@page { size: A4 portrait; margin: 10mm; }' +
      '* { box-sizing: border-box; }' +
      'body { font-family: Tahoma, "Sarabun", sans-serif; font-size: 11.5px; color: #111827; margin: 0; padding: 16px; background: #525659; }' +
      '.page-a4 { width: 190mm; min-height: 277mm; margin: 0 auto; background: #fff; padding: 8mm 9mm; box-shadow: 0 4px 16px rgba(0,0,0,0.3); display: flex; flex-direction: column; justify-content: space-between; }' +
      'table { width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed; }' +
      '.hdr-table td { vertical-align: middle; padding: 0; }' +
      '.company-name { font-size: 14.5px; font-weight: bold; color: #111827; line-height: 1.32; margin-bottom: 2px; }' +
      '.company-sub { font-size: 10.5px; color: #374151; line-height: 1.42; }' +
      '.doc-meta { text-align: right; font-size: 10px; color: #1f2937; line-height: 1.38; margin-bottom: 5px; }' +
      '.doc-title-box { border: 1px solid #111827; background: #f9fafb; padding: 4.5px 6px; text-align: center; }' +
      '.doc-title-th { font-size: 12.5px; font-weight: bold; color: #111827; }' +
      '.doc-title-en { font-size: 10px; color: #4b5563; }' +

      '.box-grid { border-top: 1px solid #111827; border-left: 1px solid #111827; margin-top: 7px; }' +
      '.box-grid td { border-right: 1px solid #111827; border-bottom: 1px solid #111827; padding: 5px 8px; font-size: 11px; line-height: 1.55; vertical-align: top; }' +
      '.items-table { margin-top: 7px; border-top: 1px solid #111827; border-left: 1px solid #111827; }' +
      '.items-table th { background: #1f2937; color: #ffffff; font-weight: bold; font-size: 11px; padding: 6px 7px; border-right: 1px solid #111827; border-bottom: 1px solid #111827; }' +
      '.items-table td { padding: 6px 7px; font-size: 11px; border-right: 1px solid #111827; line-height: 1.4; }' +
      '.items-table tr.filler-row td { padding: 5px 7px; height: 22px; }' +
      '.sum-table { border-top: 1px solid #111827; border-left: 1px solid #111827; }' +
      '.sum-table td { border-right: 1px solid #111827; border-bottom: 1px solid #111827; padding: 4.5px 8px; font-size: 11px; vertical-align: middle; }' +

      '.sum-lbl { text-align: left; color: #1f2937; }' +
      '.sum-val { text-align: right; font-weight: normal; }' +
      '.sum-net-row td { background: #f3f4f6; font-weight: bold; font-size: 11.5px; }' +

      '.sig-table { margin-top: 14px; }' +
      '.sig-table td { width: 33.33%; text-align: center; vertical-align: bottom; padding: 0 6px; font-size: 11px; line-height: 1.45; }' +
      '.sig-img { height: 42px; max-width: 140px; object-fit: contain; display: block; margin: 4px auto 2px auto; }' +
      '.sig-space { height: 46px; }' +
      '.sig-line { border-top: 1px dotted #4b5563; width: 82%; margin: 2px auto 4px auto; }' +
      '.doc-footer { margin-top: 10px; padding-top: 5px; border-top: 1px solid #d1d5db; font-size: 9.5px; color: #6b7280; text-align: center; }' +
      '@media print {' +
        'body { background: #fff; padding: 0; }' +
        '.no-print { display: none !important; }' +
        '.page-a4 { width: 100%; min-height: auto; padding: 0; box-shadow: none; margin: 0; }' +
        '.items-table th { background: #1f2937 !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }' +
        '.sum-net-row td { background: #f3f4f6 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }' +
      '}' +
    '</style></head><body>' +
    '<div class="no-print" style="width:190mm; margin:0 auto 10px auto; display:flex; justify-content:space-between; align-items:center; background:#2c2e33; color:#fff; padding:8px 14px; border-radius:4px; border-bottom:3px solid #f7941d;">' +
      '<div><b style="color:#f7941d;">📄 ตัวอย่างเอกสาร FM-PUR-01 Rev.00 (A4 แนวตั้ง)</b><br><small>ตรวจสอบความถูกต้องเรียบร้อยแล้ว กดปุ่มสั่งพิมพ์ด้านขวา</small></div>' +
      '<button onclick="window.print()" style="padding:7px 16px; background:#f7941d; color:#fff; border:none; border-radius:4px; font-weight:bold; cursor:pointer; font-size:12.5px;">🖨️ สั่งพิมพ์เอกสาร A4</button>' +
    '</div>' +

    '<div class="page-a4">' +
      '<div>' +
        '<table class="hdr-table">' +
          '<tr>' +
            '<td style="width:104px; vertical-align:middle;">' + (logoSrc ? '<img src="' + logoSrc + '" style="height:94px; width:100px; object-fit:contain; object-position:left center; display:block;">' : '') + '</td>' +
            '<td style="padding-left:10px; vertical-align:middle;">' +
              '<div class="company-name">บริษัท แอทคริสต์ จำกัด (ATKRIST CO., LTD.)</div>' +
              '<div class="company-sub">37/17 ซอยลาดพร้าว 124 (สวัสดิการ) แขวงพลับพลา</div>' +
              '<div class="company-sub">เขตวังทองหลาง กรุงเทพมหานคร 10310</div>' +
              '<div class="company-sub">โทร. 02-731-0019</div>' +
              '<div class="company-sub">เลขประจำตัวผู้เสียภาษี: 0105549034319</div>' +
            '</td>' +
            '<td style="width:205px; vertical-align:middle;">' +
              '<div class="doc-meta">' +
                'รหัสแบบฟอร์ม: <b>FM-PUR-01 • Rev.00</b><br>' +
                'วันที่มีผลบังคับใช้: 1 ม.ค. 2569<br>' +
                'เลขที่เอกสาร: <b>' + escapeHtmlPR(pr.prId) + '</b><br>' +
                'วันที่เอกสาร: ' + formatThaiShortDate(pr.docDate) + ' • หน้า 1/1' +
              '</div>' +
              '<div class="doc-title-box">' +
                '<div class="doc-title-th">ใบเสนอขอซื้อทรัพย์สิน</div>' +
                '<div class="doc-title-en">Purchase Requisition</div>' +
              '</div>' +
            '</td>' +
          '</tr>' +
        '</table>' +

        '<table class="box-grid">' +
          '<tr>' +
            '<td>' +
              '<b>ประเภทคำขอ:</b> &nbsp;[ ' + (isAdvance ? '✓' : '&nbsp;&nbsp;') + ' ] ขอซื้อล่วงหน้า (Advance Purchase) &nbsp;&nbsp;&nbsp;&nbsp;[ ' + (isReimburse ? '✓' : '&nbsp;&nbsp;') + ' ] ขอคืนเงินสำรองจ่าย (Reimbursement)<br>' +
              '<b>วัตถุประสงค์การจัดหา:</b> &nbsp;[ ' + (isNew ? '✓' : '&nbsp;&nbsp;') + ' ] ซื้อใหม่ &nbsp;&nbsp;&nbsp;&nbsp;[ ' + (isReplace ? '✓' : '&nbsp;&nbsp;') + ' ] ทดแทนของเดิม &nbsp;&nbsp;&nbsp;&nbsp;[ ' + (isProject ? '✓' : '&nbsp;&nbsp;') + ' ] ใช้ในโครงการ' +
            '</td>' +
          '</tr>' +
        '</table>' +

        '<table class="box-grid">' +
          '<tr>' +
            '<td style="width:58%; border-right:1px solid #111827;">' +

              '<b>ผู้เสนอขอซื้อ:</b> ' + escapeHtmlPR(pr.requesterName || '-') + '<br>' +
              '<b>วันที่ต้องการใช้งาน:</b> ' + formatThaiShortDate(pr.requiredDate) + '<br>' +
              '<b>หมวดทรัพย์สิน:</b> ' + escapeHtmlPR(pr.assetCategory || '-') + '<br>' +
              '<b>เหตุผลและความจำเป็น:</b> ' + escapeHtmlPR(pr.reasonDetail || '-') +
            '</td>' +

            '<td style="width:42%;">' +
              '<b>หน่วยงาน:</b> ' + escapeHtmlPR(pr.department) + '<br>' +
              '<b>เงื่อนไขการชำระเงิน:</b> ' + escapeHtmlPR(pr.paymentTerm || '-') + '<br>' +
              '<b>ผู้ขาย/คู่ค้า:</b> ' + escapeHtmlPR(pr.vendorName || '-') +
            '</td>' +
          '</tr>' +
        '</table>' +

        '<table class="items-table">' +
          '<thead>' +
            '<tr>' +
              '<th style="width:6%; text-align:center;">ลำดับ</th>' +
              '<th style="width:51%; text-align:left;">รายการสินค้าและรหัส SKU</th>' +
              '<th style="width:8%; text-align:center;">จำนวน</th>' +
              '<th style="width:21%; text-align:right;">ราคาต่อหน่วย</th>' +
              '<th style="width:14%; text-align:right;">จำนวนเงิน</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody>' + itemsRowsHtml + '</tbody>' +
        '</table>' +


        '<table class="sum-table">' +
          '<tr>' +
            '<td rowspan="3" style="width:65%; text-align:center; vertical-align:middle;">' +
              '<div style="font-weight:bold; font-size:11px;">ยอดสุทธิตัวอักษรไทย (NET TOTAL IN WORDS)</div>' +
              '<div style="font-weight:bold; font-size:12px; margin:3px 0;">(' + escapeHtmlPR(thaiBahtStr) + ')</div>' +
              '<div style="font-size:10.5px; color:#374151;">สถานะเอกสาร: ' + statusDisplay + '</div>' +
            '</td>' +
            '<td class="sum-lbl" style="width:21%;">รวมราคาสินค้า / SUB TOTAL</td>' +
            '<td class="sum-val" style="width:14%;">' + fmtMoney(subTotal) + '</td>' +
          '</tr>' +

          '<tr>' +
            '<td class="sum-lbl">ส่วนลดท้ายบิล / DISCOUNT</td>' +
            '<td class="sum-val">-' + fmtMoney(discount) + '</td>' +
          '</tr>' +
          '<tr>' +
            '<td class="sum-lbl">ยอดหลังหักส่วนลด</td>' +
            '<td class="sum-val">' + fmtMoney(afterDiscount) + '</td>' +
          '</tr>' +
          '<tr>' +
            '<td rowspan="3" style="text-align:left; vertical-align:top;">' +
              '<b>หมายเหตุ / ลิงก์อ้างอิงสินค้า (Reference URL):</b><br>' +
              '<span style="font-size:10.5px; color:#374151; word-break:break-all;">' + refNote + '</span>' +
            '</td>' +
            '<td class="sum-lbl">ภาษีมูลค่าเพิ่ม (' + vatRate + '%)</td>' +
            '<td class="sum-val">' + fmtMoney(vatAmount) + '</td>' +
          '</tr>' +
          '<tr>' +
            '<td class="sum-lbl">หัก ภาษี ณ ที่จ่าย (' + whtRate + '%)</td>' +
            '<td class="sum-val">' + fmtMoney(whtAmount) + '</td>' +
          '</tr>' +
          '<tr class="sum-net-row">' +
            '<td class="sum-lbl">ยอดจ่ายชำระสุทธิ / NET PAYABLE</td>' +
            '<td class="sum-val">' + fmtMoney(netPayable) + '</td>' +
          '</tr>' +
        '</table>' +
      '</div>' +


      '<div>' +
        '<table class="sig-table">' +
          '<tr>' +
            '<td>' +
              '<b>ผู้เสนอขอซื้อ / ผู้เบิก</b>' +
              reqSigHtml +
              '<div class="sig-line"></div>' +
              '(' + escapeHtmlPR(pr.requesterName || '................................................') + ')<br>' +
              'วันที่ ' + formatThaiShortDate(pr.docDate) +
            '</td>' +
            '<td>' +
              '<b>ผู้ตรวจสอบ / ฝ่ายจัดซื้อ-บัญชี</b>' +
              revSigHtml +
              '<div class="sig-line"></div>' +
              revNameText + '<br>' +
              revDateText +
            '</td>' +
            '<td>' +
              '<b>ผู้อนุมัติสั่งซื้อ / จ่ายเงิน</b>' +
              aprSigHtml +
              '<div class="sig-line"></div>' +
              aprNameText + '<br>' +
              escapeHtmlPR(aprPosText) +
            '</td>' +
          '</tr>' +
        '</table>' +
        '<div class="doc-footer">' +
          'เอกสารนี้จัดทำและลงนามผ่านระบบบริหารจัดการทรัพย์สินอิเล็กทรอนิกส์ ATKRIST Fixed Asset Portal (ISO 9001 / 55001)' +
        '</div>' +
      '</div>' +
    '</div>' +
    '</body></html>'
  );
  win.document.close();
}







