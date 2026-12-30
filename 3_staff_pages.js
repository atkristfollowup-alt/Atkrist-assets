let isConvertingPhotos = false;

async function previewSelectedFiles(input) {
  const rawFiles = Array.from(input.files || []);
  if (!rawFiles.length) return;
  const remain = Math.max(0, 10 - capturedPhotos.length);
  if (remain === 0) {
    alert('แนบรูปภาพครบสูงสุด 10 รูปแล้ว (หากต้องการเปลี่ยนรูป กรุณากดปุ่ม X ลบรูปเดิมออกก่อน)');
    try { input.value = ''; } catch (e) {}
    return;
  }
  const files = rawFiles.slice(0, remain);
  const lbl = document.getElementById('photo-count-label');
  const failed = [];
  isConvertingPhotos = true;

  try {
    for (let i = 0; i < files.length; i++) {
      if (lbl) lbl.innerText = '⚡ กำลังแปลงรูปที่ ' + (i + 1) + '/' + files.length + ' (แปลงเสร็จแล้ว ' + capturedPhotos.length + ' รูป)...';
      const res = await new Promise(function(resolve) {
        compressImage(files[i], function(b64, fname) {
          resolve({ b64: b64, fname: fname });
        });
      });
      if (res.b64) {
        const isHeicData = /^data:image\/(heic|heif)/i.test(res.b64) || /\.(heic|heif)$/i.test(res.fname || '');
        if (isHeicData) {
          if (lbl) lbl.innerText = '⚡ กำลังดึงภาพจริงรูปที่ ' + (i + 1) + '/' + files.length + '...';
          try {
            const up = await apiPost({ action: "uploadTempPhoto", photoBase64: res.b64, photoName: res.fname });
            if (up && up.success && up.fileId) {
              capturedPhotos.push({ base64: "", thumbUrl: up.thumbUrl, fileId: up.fileId, name: res.fname });
            } else {
              capturedPhotos.push({ base64: res.b64, name: res.fname });
            }
          } catch (e) {
            capturedPhotos.push({ base64: res.b64, name: res.fname });
          }
        } else {
          capturedPhotos.push({ base64: res.b64, name: res.fname });
        }
        renderPhotoPreviews();
      } else {
        failed.push(files[i].name || ('รูปที่ ' + (i + 1)));
      }
    }
  } finally {
    isConvertingPhotos = false;
  }

  try { input.value = ''; } catch (e) {}
  renderPhotoPreviews();
  if (rawFiles.length > remain) {
    alert('ระบบจำกัดสูงสุด 10 รูปต่อรายการ (ระบบนำเข้าให้ ' + files.length + ' รูปแรกเรียบร้อยแล้ว)');
  }
  if (failed.length) {
    alert('ไม่สามารถอ่านไฟล์รูปภาพ: ' + failed.join(', ') + '\n(กรุณาลองเลือกไฟล์ใหม่อีกครั้ง)');
  }
}






const previewSelectedFile = previewSelectedFiles;

function renderPhotoPreviews() {
  const box = document.getElementById('photo-preview-box');
  const list = document.getElementById('photo-preview-list');
  const lbl = document.getElementById('photo-count-label');
  if (lbl) lbl.innerText = capturedPhotos.length ? 'เลือกแล้ว ' + capturedPhotos.length + ' รูป' : '';
  if (!capturedPhotos.length) { box.style.display = 'none'; list.innerHTML = ''; return; }

  box.style.display = 'block';
  list.innerHTML = '';
  capturedPhotos.forEach(function(p, idx) {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative; border:2px solid #f7941d; border-radius:4px; padding:2px; background:#fff;';
    const imgSrc = p.thumbUrl || p.base64 || '';
    const previewHtml = imgSrc && !/^data:image\/(heic|heif)/i.test(imgSrc)
      ? '<img src="' + imgSrc + '" style="height:100px; width:auto; max-width:140px; object-fit:cover; display:block;">'
      : '<div style="height:100px; width:92px; background:#1e293b; color:#38bdf8; display:flex; flex-direction:column; align-items:center; justify-content:center; font-weight:bold; font-size:12px; border-radius:2px;"><span>HEIC #' + (idx + 1) + '</span><span style="color:#fbbf24; font-size:10px; margin-top:4px;">พร้อมส่ง</span></div>';
    wrap.innerHTML =
      previewHtml +
      '<button type="button" onclick="removeCapturedPhoto(' + idx + ')" style="position:absolute; top:2px; right:2px; background:#dc2626; color:#fff; border:none; border-radius:3px; cursor:pointer; font-size:11px; padding:1px 5px;">X</button>';
    list.appendChild(wrap);
  });
}

function removeCapturedPhoto(idx) {
  capturedPhotos.splice(idx, 1);
  renderPhotoPreviews();
}

const ASSET_PRESETS = {
  "IT": ["Notebook", "คอมพิวเตอร์ตั้งโต๊ะ (PC)", "จอภาพ (Monitor)", "คีย์บอร์ด (Keyboard)", "เมาส์ (Mouse)", "โทรศัพท์มือถือ / แท็บเล็ต", "เครื่องพิมพ์ (Printer)", "เครื่องสแกนบาร์โค้ด (Scanner)", "เราเตอร์ / อุปกรณ์เครือข่าย", "เครื่องสำรองไฟ (UPS)", "อุปกรณ์เสริม IT"],
  "เฟอร์นิเจอร์": ["โต๊ะทำงาน", "เก้าอี้สำนักงาน", "ตู้เก็บเอกสาร", "ชั้นวางของ", "โต๊ะประชุม", "โซฟา / ชุดรับแขก"],
  "เครื่องมือ/อุปกรณ์": ["เครื่องวัดระดับเสียง (Sound Level Meter)", "ไมโครโฟนวัดเสียง (Microphone)", "เครื่องสอบเทียบเสียง (Calibrator)", "ขาตั้งกล้อง / ขาตั้งไมโครโฟน", "ตลับเมตร / เครื่องวัดระยะเลเซอร์", "สว่านไฟฟ้า / ชุดเครื่องมือช่าง", "กล้องถ่ายรูป / กล้องวิดีโอ"],
  "ยานพาหนะ": ["รถยนต์บริษัท", "รถกระบะ", "รถจักรยานยนต์"],
  "อื่นๆ": []
};

function updateAssetNameOptions() {
  const catEl = document.getElementById('reg-cat');
  const selEl = document.getElementById('reg-name-select');
  if (!catEl || !selEl) return;
  const items = ASSET_PRESETS[catEl.value] || [];
  selEl.innerHTML = '';
  if (items.length > 0) {
    const defOpt = document.createElement('option');
    defOpt.value = '';
    defOpt.innerText = '-- เลือกชื่ออุปกรณ์ --';
    selEl.appendChild(defOpt);
    items.forEach(function(item) {
      const opt = document.createElement('option');
      opt.value = item;
      opt.innerText = item;
      selEl.appendChild(opt);
    });
  }
  const customOpt = document.createElement('option');
  customOpt.value = '__CUSTOM__';
  customOpt.innerText = 'อื่นๆ (ระบุชื่อเอง)...';
  selEl.appendChild(customOpt);
  if (items.length === 0) selEl.value = '__CUSTOM__';
  toggleCustomAssetName();
}

function toggleCustomAssetName() {
  const selEl = document.getElementById('reg-name-select');
  const boxEl = document.getElementById('reg-custom-name-box');
  const inputEl = document.getElementById('reg-name');
  const backBtn = document.getElementById('btn-back-select');
  if (!selEl || !boxEl || !inputEl) return;
  if (selEl.value === '__CUSTOM__') {
    selEl.style.display = 'none';
    boxEl.style.display = 'inline-flex';
    if (backBtn) backBtn.style.display = selEl.options.length > 1 ? 'inline-block' : 'none';
    inputEl.value = '';
    inputEl.focus();
  } else {
    selEl.style.display = 'inline-block';
    boxEl.style.display = 'none';
    inputEl.value = selEl.value;
  }
}

const BUNDLE_SERIAL_PRESETS = {
  "คอมพิวเตอร์ตั้งโต๊ะ (PC)": ["เคส (CPU)", "จอภาพ (Monitor)", "คีย์บอร์ด", "เมาส์"],
  "เครื่องวัดระดับเสียง (Sound Level Meter)": ["ตัวเครื่อง (Meter)", "ไมโครโฟน (Mic)", "ตัวสอบเทียบ (Calibrator)"],
  "เราเตอร์ / อุปกรณ์เครือข่าย": ["ตัวเครื่อง (Main Unit)", "อะแดปเตอร์ (Adapter)"],
  "โต๊ะประชุม": ["โต๊ะ", "เก้าอี้"],
  "โซฟา / ชุดรับแขก": ["โซฟาตัวหลัก", "โต๊ะกลาง / เก้าอี้เสริม"]
};

let serialRowSeq = 1;

function resetSerialRows(labels) {
  const container = document.getElementById('serial-rows-container');
  if (!container) return;
  container.innerHTML = '';
  const list = Array.isArray(labels) && labels.length > 0 ? labels : [""];
  list.forEach(function(lbl, idx) {
    addSerialRow(lbl, idx === 0);
  });
}

function addSerialRow(defaultLabel, isFirstRow) {
  const container = document.getElementById('serial-rows-container');
  if (!container) return;
  const rowId = 'reg-serial-' + (serialRowSeq++);
  const hasMultiple = container.children.length > 0 || Boolean(defaultLabel);

  if (hasMultiple && container.children.length === 1) {
    const firstLbl = container.children[0].querySelector('.sn-label-inp');
    if (firstLbl && firstLbl.style.display === 'none') {
      firstLbl.style.display = 'inline-block';
      firstLbl.placeholder = 'ชิ้นส่วนที่ 1';
    }
  }

  const row = document.createElement('div');
  row.className = 'serial-item-row';
  row.style.cssText = 'display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;';

  const lblInp = document.createElement('input');
  lblInp.type = 'text';
  lblInp.className = 'sn-label-inp';
  lblInp.value = defaultLabel || '';
  lblInp.placeholder = 'ชื่อชิ้นส่วน (เช่น จอภาพ)';
  lblInp.style.cssText = 'width:140px; background:#f8f9fa; font-weight:bold; color:#4b4f56; display:' + (hasMultiple ? 'inline-block' : 'none') + ';';

  const valInp = document.createElement('input');
  valInp.type = 'text';
  valInp.id = rowId;
  valInp.className = 'sn-val-inp';
  valInp.placeholder = 'พิมพ์เลข หรือ "-" หากไม่มี';
  valInp.style.cssText = 'width:190px; text-transform:uppercase;';
  valInp.oninput = function() { this.value = this.value.toUpperCase(); };

  const scanBtn = document.createElement('button');
  scanBtn.type = 'button';
  scanBtn.className = 'btn btn-scan';
  scanBtn.innerText = 'สแกนบาร์โค้ด / QR';
  scanBtn.onclick = function() { toggleScanner(rowId, false); };

  row.appendChild(lblInp);
  row.appendChild(valInp);
  row.appendChild(scanBtn);

  if (isFirstRow || container.children.length === 0) {
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.innerText = '+ เพิ่ม S/N';
    addBtn.style.cssText = 'height:31px; padding:0 10px; border:1px solid #9ca3af; background:#e5e7eb; color:#374151; border-radius:3px; cursor:pointer; font-weight:bold; font-size:12px;';
    addBtn.onclick = function() { addSerialRow('', false); };
    row.appendChild(addBtn);
  } else {
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.innerText = 'ลบ';
    delBtn.style.cssText = 'height:31px; padding:0 9px; border:1px solid #dc2626; background:#fee2e2; color:#b91c1c; border-radius:3px; cursor:pointer; font-weight:bold; font-size:12px;';
    delBtn.onclick = function() {
      row.remove();
      if (container.children.length === 1) {
        const onlyLbl = container.children[0].querySelector('.sn-label-inp');
        if (onlyLbl && !onlyLbl.value.trim()) onlyLbl.style.display = 'none';
      }
    };
    row.appendChild(delBtn);
  }

  container.appendChild(row);
}

function getCombinedSerialValue() {
  const rows = Array.from(document.querySelectorAll('#serial-rows-container .serial-item-row'));
  if (!rows.length) return "";
  const parts = [];
  for (let i = 0; i < rows.length; i++) {
    const lbl = (rows[i].querySelector('.sn-label-inp').value || "").trim();
    const val = (rows[i].querySelector('.sn-val-inp').value || "").trim();
    if (!val) return "";
    if (rows.length === 1 && !lbl) {
      parts.push(val);
    } else {
      parts.push((lbl || ('ชิ้นที่ ' + (i + 1))) + ': ' + val);
    }
  }
  return parts.join(' | ');
}

function toggleCustomAssetName() {
  const selEl = document.getElementById('reg-name-select');
  const boxEl = document.getElementById('reg-custom-name-box');
  const inputEl = document.getElementById('reg-name');
  const backBtn = document.getElementById('btn-back-select');
  if (!selEl || !boxEl || !inputEl) return;
  if (selEl.value === '__CUSTOM__') {
    selEl.style.display = 'none';
    boxEl.style.display = 'inline-flex';
    if (backBtn) backBtn.style.display = selEl.options.length > 1 ? 'inline-block' : 'none';
    inputEl.value = '';
    inputEl.focus();
    resetSerialRows([]);
  } else {
    selEl.style.display = 'inline-block';
    boxEl.style.display = 'none';
    inputEl.value = selEl.value;
    resetSerialRows(BUNDLE_SERIAL_PRESETS[selEl.value] || []);
  }
}

function resetToNameSelect() {
  const selEl = document.getElementById('reg-name-select');
  if (!selEl) return;
  selEl.value = '';
  toggleCustomAssetName();
}

document.addEventListener('DOMContentLoaded', updateAssetNameOptions);

async function submitStaffReg() {
  const empId = document.getElementById('reg-empid').value.trim();
  const holder = document.getElementById('reg-holder').value.trim();
  const dept = document.getElementById('reg-dept').value.trim();
  const loc = document.getElementById('reg-loc').value.trim();
  const name = document.getElementById('reg-name').value.trim();
  const serial = getCombinedSerialValue();
  const selectedStatus = document.getElementById('reg-status').value;

  if (!dept || !loc || !name || !serial) {
    alert('กรุณากรอกข้อมูลในช่องที่มีเครื่องหมาย * ให้ครบทุกช่อง (หากชิ้นส่วนใดไม่มี Serial ให้ใส่เครื่องหมาย -)');
    return;
  }
  if (selectedStatus === 'ใช้งานอยู่' && (!empId || !holder)) {
    alert('กรณีสถานะ "ใช้งานอยู่" กรุณากรอก รหัสพนักงาน และ ชื่อ-สกุล ผู้ถือครองให้ครบถ้วน');
    return;
  }
  if (serial !== '-' && Array.isArray(allAssets)) {
    const dup = allAssets.find(function(r) {
      const existingSn = String(r.at(3) || '').trim().toUpperCase();
      return existingSn && existingSn !== '-' && existingSn === serial.toUpperCase();
    });
    if (dup) {
      const okDup = confirm('⚠️ พบเลข Serial No. "' + serial + '" อยู่ในระบบแล้ว!\n\nรหัสทรัพย์สิน: ' + dup.at(0) + ' (' + dup.at(2) + ')\nผู้ถือครองปัจจุบัน: ' + (dup.at(7) || '-') + '\n\nคุณยืนยันที่จะลงทะเบียนซ้ำหรือไม่?');
      if (!okDup) return;
    }
  }
  if (!capturedPhotos.length && !isConvertingPhotos) {

    alert('กรุณากดปุ่ม ถ่ายรูป / แนบรูป เพื่อเลือกรูปภาพอุปกรณ์อย่างน้อย 1 รูปก่อนบันทึก');
    return;
  }

  const btn = document.getElementById('btn-staff-reg');
  btn.disabled = true;

  try {
    while (capturedPhotos.length === 0 && isConvertingPhotos) {
      btn.innerText = '⏳ กำลังเตรียมรูปภาพใบแรก...';
      await new Promise(function(r) { setTimeout(r, 250); });
    }
    if (!capturedPhotos.length) {
      btn.disabled = false;
      btn.innerText = 'บันทึกข้อมูลทรัพย์สินเข้าระบบ';
      alert('ไม่พบรูปภาพที่พร้อมอัปโหลด กรุณาเลือกรูปใหม่อีกครั้ง');
      return;
    }

    const firstBatch = capturedPhotos.slice(0, 5);
    btn.innerText = 'กำลังบันทึกข้อมูลและรูปชุดที่ 1 (' + firstBatch.length + ' รูป)...';
    const form = {
      empId: empId || '-',
      holderName: holder || 'คลังพัสดุ',
      department: dept,
      location: loc,
      category: document.getElementById('reg-cat').value,
      assetName: name,
      serialNo: serial,
      status: selectedStatus,
      photos: firstBatch
    };
    const res = await apiPost({ action: "registerStaff", form: form });

    while (isConvertingPhotos) {
      btn.innerText = '⏳ รอแปลงรูปที่เหลือให้ครบ (' + capturedPhotos.length + ' รูป)...';
      await new Promise(function(r) { setTimeout(r, 250); });
    }

    const allPics = capturedPhotos.slice(0, 10);
    const secondBatch = allPics.slice(firstBatch.length, 10);
    if (secondBatch.length > 0) {
      btn.innerText = 'กำลังอัปโหลดรูปชุดที่ 2 (' + (firstBatch.length + 1) + '-' + allPics.length + '/' + allPics.length + ')...';
      await apiPost({
        action: "appendAssetPhoto",
        assetId: res.assetId,
        photos: secondBatch,
        uploadTicket: res.uploadTicket || ""
      });
    }

    btn.disabled = false;
    btn.innerText = 'บันทึกข้อมูลทรัพย์สินเข้าระบบ';
    alert('ลงทะเบียนทรัพย์สินสำเร็จ!\nรหัสทรัพย์สินของคุณคือ: ' + res.assetId + '\n(แนบรูปทั้งหมด ' + allPics.length + ' รูป)');

    updateAssetNameOptions();
    document.getElementById('reg-photo').value = '';
    capturedPhotos = [];
    renderPhotoPreviews();
    loadAssets();
  } catch (err) {
    btn.disabled = false;
    btn.innerText = 'บันทึกข้อมูลทรัพย์สินเข้าระบบ';
    alert(err.message);
  }
}








function renderCalibrationAlerts(list) {
  const box = document.getElementById('calibration-alert-box');
  if (!box) return;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msDay = 86400000;
  const alerts = [];

  (list || []).forEach(function(r) {
    const dueStr = String(r.at(15) || '').trim();
    const st = String(r.at(10) || '').trim();
    if (!dueStr || st === 'ตัดจำหน่าย') return;
    const m = dueStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return;
    const dueDate = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
    const diffDays = Math.round((dueDate - today) / msDay);
    if (diffDays <= 30) {
      alerts.push({ id: r.at(0), name: r.at(2), sn: r.at(3), holder: r.at(7), dueStr: dueStr, diffDays: diffDays });
    }
  });

  if (!alerts.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
  alerts.sort(function(a, b) { return a.diffDays - b.diffDays; });

  const itemsHtml = alerts.map(function(a) {
    const badge = a.diffDays < 0
      ? '<span style="color:#dc2626; font-weight:bold;">เกินกำหนดแล้ว ' + Math.abs(a.diffDays) + ' วัน (' + a.dueStr + ')</span>'
      : (a.diffDays === 0
        ? '<span style="color:#dc2626; font-weight:bold;">ครบกำหนดวันนี้ (' + a.dueStr + ')</span>'
        : '<span style="color:#d97706; font-weight:bold;">ครบกำหนด ' + a.dueStr + ' (เหลืออีก ' + a.diffDays + ' วัน)</span>');
    return '<li><b>' + a.id + '</b> : ' + a.name + ' (S/N: ' + (a.sn || '-') + ' | ผู้ถือครอง: ' + (a.holder || '-') + ') — ' + badge + '</li>';
  }).join('');

  box.innerHTML =
    '<b style="color:#b91c1c; font-size:13.5px;">🔔 แจ้งเตือนอุปกรณ์ครบกำหนดสอบเทียบ (Calibration) / หมดประกัน (ภายใน 30 วัน):</b>' +
    '<ul style="margin:6px 0 0 20px; line-height:1.65; font-size:13px;">' + itemsHtml + '</ul>';
  box.style.display = 'block';
}

function loadAssets() {
  apiGet({ action: "getAssets" }).then(function(data) {
    allAssets = data || [];
    renderAssets(allAssets);
    renderCalibrationAlerts(allAssets);
  });
}


let modalPhotoUrls = [];
let modalPhotoIndex = 0;
let modalAssetLabel = "";

function toDirectDriveImg(url) {
  const m = String(url || "").match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (!m) return url;
  const host = "drive." + "google" + ".com";
  return "https://" + host + "/thumbnail?id=" + m[1] + "&sz=w1000";
}


function openPhotoModal(urls, startIndex, assetLabel) {
  modalPhotoUrls = urls;
  modalPhotoIndex = startIndex || 0;
  modalAssetLabel = assetLabel || "";
  updatePhotoModalView();
  document.getElementById('photo-modal').style.display = 'flex';
}

function stepPhotoModal(delta) {
  if (!modalPhotoUrls.length) return;
  modalPhotoIndex = (modalPhotoIndex + delta + modalPhotoUrls.length) % modalPhotoUrls.length;
  updatePhotoModalView();
}

function updatePhotoModalView() {
  const rawUrl = modalPhotoUrls[modalPhotoIndex];
  document.getElementById('photo-modal-title').innerText = 'รูปภาพทรัพย์สิน : ' + modalAssetLabel;
  document.getElementById('photo-modal-img').src = toDirectDriveImg(rawUrl);
  document.getElementById('photo-modal-raw').href = rawUrl;
  document.getElementById('photo-modal-counter').innerText = 'รูปที่ ' + (modalPhotoIndex + 1) + ' จาก ' + modalPhotoUrls.length;
  const showNav = modalPhotoUrls.length > 1 ? 'block' : 'none';
  document.getElementById('btn-prev-photo').style.display = showNav;
  document.getElementById('btn-next-photo').style.display = showNav;
}

function closePhotoModal() {
  document.getElementById('photo-modal').style.display = 'none';
  document.getElementById('photo-modal-img').src = '';
}

function buildPhotoCell(rawStr, assetLabel) {
  const tdPic = document.createElement('td');
  tdPic.style.whiteSpace = 'nowrap';
  if (rawStr) {
    const urls = String(rawStr).split(',').map(function(u) { return u.trim(); }).filter(Boolean);
    if (urls.length > 0) {
      const a = document.createElement('a');
      a.className = 'photo-link';
      a.href = 'javascript:void(0)';
      a.innerText = 'ดูรูป (' + urls.length + ')';
      a.onclick = function() { openPhotoModal(urls, 0, assetLabel); };
      tdPic.appendChild(a);
    } else {
      tdPic.innerText = '-';
    }
  } else {
    tdPic.innerText = '-';
  }
  return tdPic;
}


const collapsedAssetGroups = {};

function toggleAssetCategoryGroup(catKey) {
  collapsedAssetGroups[catKey] = !collapsedAssetGroups[catKey];
  const rows = document.querySelectorAll('tr[data-cat-group="' + catKey + '"]');
  const icon = document.getElementById('cat-icon-' + catKey);
  const isHidden = Boolean(collapsedAssetGroups[catKey]);
  rows.forEach(function(tr) { tr.style.display = isHidden ? 'none' : ''; });
  if (icon) icon.innerText = isHidden ? '▶' : '▼';
}

function renderAssets(list) {
  const tb = document.getElementById('tb-assets');
  tb.innerHTML = '';
  if (!list.length) { tb.innerHTML = '<tr><td colspan="9" align="center">ไม่พบข้อมูลทรัพย์สิน</td></tr>'; return; }

  const catOrder = ['IT', 'เฟอร์นิเจอร์', 'เครื่องมือ/อุปกรณ์', 'ยานพาหนะ', 'อื่นๆ'];
  const sorted = list.slice().sort(function(a, b) {
    const cA = a.at(1) || 'อื่นๆ';
    const cB = b.at(1) || 'อื่นๆ';
    const idxA = catOrder.indexOf(cA) !== -1 ? catOrder.indexOf(cA) : 99;
    const idxB = catOrder.indexOf(cB) !== -1 ? catOrder.indexOf(cB) : 99;
    if (idxA !== idxB) return idxA - idxB;
    return String(a.at(0) || '').localeCompare(String(b.at(0) || ''), undefined, { numeric: true, sensitivity: 'base' });
  });

  const groups = {};
  const groupKeys = [];
  sorted.forEach(function(r) {
    const cat = r.at(1) || 'อื่นๆ';
    if (!groups[cat]) { groups[cat] = []; groupKeys.push(cat); }
    groups[cat].push(r);
  });

  const stClassMap = { 'ใช้งานอยู่': 'st-active', 'ว่าง': 'st-free', 'รอตรวจสอบ': 'st-wait', 'รอซ่อม': 'st-repair', 'ตัดจำหน่าย': 'st-dispose' };

  groupKeys.forEach(function(cat, gIdx) {
    const gKey = 'grp_' + gIdx;
    const isCollapsed = Boolean(collapsedAssetGroups[gKey]);
    const trHead = document.createElement('tr');
    trHead.className = 'cat-group-header';
    trHead.onclick = function() { toggleAssetCategoryGroup(gKey); };
    trHead.innerHTML =
      '<td colspan="9">' +
        '<div class="cat-group-sticky">' +
          '<span id="cat-icon-' + gKey + '" style="color:#f7941d; margin-right:8px;">' + (isCollapsed ? '▶' : '▼') + '</span>' +
          '<span>หมวดหมู่ : ' + cat + '</span>' +
          '<span class="cat-group-badge">' + groups[cat].length + ' รายการ</span>' +
        '</div>' +
      '</td>';
    tb.appendChild(trHead);

    groups[cat].forEach(function(r) {
      const tr = document.createElement('tr');
      tr.setAttribute('data-cat-group', gKey);
      if (isCollapsed) tr.style.display = 'none';

      const cols = [
        { val: r.at(0), nowrap: true, bold: true },
        { val: r.at(1), nowrap: true },
        { val: r.at(2), nowrap: false },
        { val: r.at(3), nowrap: true },
        { val: r.at(7), nowrap: false },
        { val: r.at(13), nowrap: true },
        { val: r.at(9), nowrap: false }
      ];
      cols.forEach(function(c) {
        const td = document.createElement('td');
        td.innerText = c.val || '';
        if (c.nowrap) td.className = 'col-nowrap';
        if (c.bold) td.style.fontWeight = 'bold';
        tr.appendChild(td);
      });

      const tdSt = document.createElement('td');
      tdSt.className = 'col-nowrap';
      const stTxt = r.at(10) || '-';
      tdSt.innerHTML = '<span class="st-badge ' + (stClassMap[stTxt] || 'st-wait') + '">' + stTxt + '</span>';
      tr.appendChild(tdSt);

      const tdPic = buildPhotoCell(r.at(14), (r.at(0) || '') + ' - ' + (r.at(2) || ''));
      tdPic.className = 'col-nowrap';
      tr.appendChild(tdPic);
      tb.appendChild(tr);
    });
  });
}


function filterAssets() {
  const cat = document.getElementById('s-cat').value.toLowerCase();
  const status = document.getElementById('s-status').value.toLowerCase();
  const id = document.getElementById('s-id').value.toLowerCase().trim();
  const kw = document.getElementById('s-kw').value.toLowerCase().trim();

  const filtered = allAssets.filter(function(r) {
    const mCat = !cat || (r.at(1) || '').toLowerCase() === cat;
    const mStatus = !status || (r.at(10) || '').toLowerCase() === status;
    const mId = !id || (r.at(0) || '').toLowerCase().includes(id) || (r.at(3) || '').toLowerCase().includes(id);
    const mKw = !kw || (r.at(2) || '').toLowerCase().includes(kw) || (r.at(3) || '').toLowerCase().includes(kw);
    return mCat && mStatus && mId && mKw;
  });
  renderAssets(filtered);
}
const searchAssets = filterAssets;

let currentHolderPrintRows = [];

function searchByHolder() {
  const kw = document.getElementById('h-name').value.toLowerCase().trim();
  const limit = parseInt(document.getElementById('h-limit').value, 10);
  const tb = document.getElementById('tb-holder');
  const btnPrint = document.getElementById('btn-print-handover');
  tb.innerHTML = '';
  currentHolderPrintRows = [];
  if (btnPrint) btnPrint.style.display = 'none';
  if (!kw) { tb.innerHTML = '<tr><td colspan="8" align="center">กรุณาระบุชื่อหรือรหัสพนักงาน</td></tr>'; return; }

  const filtered = allAssets.filter(function(r) {
    return (r.at(7) || '').toLowerCase().includes(kw) || (r.at(13) || '').toLowerCase().includes(kw);
  }).slice(0, limit);
  if (!filtered.length) { tb.innerHTML = '<tr><td colspan="8" align="center">ไม่พบทรัพย์สินของผู้ถือครองรายนี้</td></tr>'; return; }

  currentHolderPrintRows = filtered;
  if (btnPrint) btnPrint.style.display = 'inline-block';

  filtered.forEach(function(r) {
    const tr = document.createElement('tr');
    [r.at(13), r.at(7), r.at(8), r.at(0), r.at(2), r.at(3), r.at(10)].forEach(function(val) {
      const td = document.createElement('td');
      td.innerText = val || '';
      tr.appendChild(td);
    });
    tr.appendChild(buildPhotoCell(r.at(14), (r.at(0) || '') + ' - ' + (r.at(2) || '')));
    tb.appendChild(tr);
  });
}

function printHolderHandoverA4() {
  if (!currentHolderPrintRows.length) return;
  const first = currentHolderPrintRows[0];
  const empId = first.at(13) || '-';
  const holderName = first.at(7) || '-';
  const dept = first.at(8) || '-';
  const logoImg = document.querySelector('#logo-container img');
  const logoSrc = logoImg ? logoImg.src : '';
  const todayTh = document.getElementById('thai-date')?.innerText || new Date().toLocaleDateString('th-TH');

  let rowsHtml = '';
  currentHolderPrintRows.forEach(function(r, idx) {
    rowsHtml +=
      '<tr>' +
        '<td align="center" style="padding:6px; border:1px solid #111;">' + (idx + 1) + '</td>' +
        '<td style="padding:6px; border:1px solid #111; white-space:nowrap;"><b>' + (r.at(0) || '') + '</b></td>' +
        '<td style="padding:6px; border:1px solid #111;">' + (r.at(2) || '') + '</td>' +
        '<td style="padding:6px; border:1px solid #111; font-family:Consolas,monospace;">' + (r.at(3) || '-') + '</td>' +
        '<td style="padding:6px; border:1px solid #111;">' + (r.at(9) || '-') + '</td>' +
        '<td align="center" style="padding:6px; border:1px solid #111;">[ &nbsp; ] ปกติ &nbsp; [ &nbsp; ] ชำรุด</td>' +
      '</tr>';
  });

  const win = window.open('', '_blank', 'width=900,height=1100');
  if (!win) { alert('กรุณาอนุญาต Pop-up เพื่อเปิดหน้าพิมพ์ใบส่งมอบทรัพย์สิน'); return; }
  win.document.write(
    '<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8">' +
    '<title>FM-AST-02 ใบส่งมอบ/รับคืนทรัพย์สิน - ' + holderName + '</title>' +
    '<style>' +
      '@page { size: A4 portrait; margin: 12mm; }' +
      'body { font-family: Tahoma, sans-serif; font-size: 11.5px; color: #111; margin: 0; padding: 14px; }' +
      'table { width: 100%; border-collapse: collapse; }' +
      'th { background: #2c2e33; color: #fff; padding: 7px 6px; border: 1px solid #111; font-size: 11px; }' +
      '@media print { .no-print { display: none !important; } body { padding: 0; } th { background: #2c2e33 !important; color: #fff !important; -webkit-print-color-adjust: exact; } }' +
    '</style></head><body>' +
    '<div class="no-print" style="text-align:right; margin-bottom:10px;">' +
      '<button onclick="window.print()" style="padding:8px 18px; background:#f7941d; color:#fff; border:none; border-radius:4px; font-weight:bold; cursor:pointer;">🖨️ สั่งพิมพ์ใบส่งมอบ / รับคืน (A4)</button>' +
    '</div>' +
    '<div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #111; padding-bottom:8px; margin-bottom:10px;">' +
      '<div style="display:flex; align-items:center; gap:12px;">' +
        (logoSrc ? '<img src="' + logoSrc + '" style="height:68px; width:auto; object-fit:contain;">' : '') +
        '<div style="line-height:1.45;"><b style="font-size:14px;">บริษัท แอทคริสต์ จำกัด (ATKRIST CO., LTD.)</b><br><span style="font-size:10.5px;">37/17 ซอยลาดพร้าว 124 (สวัสดิการ) แขวงพลับพลา เขตวังทองหลาง กรุงเทพฯ 10310<br>โทร. 02-731-0019 | เลขประจำตัวผู้เสียภาษี: 0105549034319</span></div>' +
      '</div>' +
      '<div style="text-align:right; font-size:10.5px; line-height:1.45;"><b>รหัสแบบฟอร์ม: FM-AST-02 • Rev.00</b><br>มาตรฐานอ้างอิง: ISO 55001 / 9001<div style="border:1.5px solid #111; padding:4px 12px; text-align:center; margin-top:4px; font-weight:bold;">ใบส่งมอบ / รับคืนทรัพย์สินประจำตัวพนักงาน<br><span style="font-weight:normal; font-size:10px;">Employee Asset Handover / Return Form</span></div></div>' +
    '</div>' +
    '<div style="border:1px solid #111; padding:8px 10px; margin-bottom:10px; line-height:1.7;">' +
      '<b>ประเภทเอกสาร:</b> &nbsp; [ &nbsp; ] ส่งมอบทรัพย์สิน (เบิกใช้งานใหม่) &nbsp;&nbsp;&nbsp; [ &nbsp; ] รับคืนทรัพย์สิน (โอนย้าย / ลาออก / ส่งซ่อม)<br>' +
      '<b>ชื่อ-สกุล ผู้ถือครอง:</b> ' + holderName + ' &nbsp;&nbsp;&nbsp;&nbsp; <b>รหัสพนักงาน:</b> ' + empId + ' &nbsp;&nbsp;&nbsp;&nbsp; <b>แผนก/ฝ่าย:</b> ' + dept + '<br>' +
      '<b>วันที่ทำรายการ:</b> ' + todayTh +
    '</div>' +
    '<table><thead><tr><th width="42">ลำดับ</th><th width="75">รหัสทรัพย์สิน</th><th>รายการทรัพย์สิน</th><th width="135">Serial No.</th><th width="110">สถานที่เก็บ</th><th width="115">สภาพอุปกรณ์</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
    '<div style="margin-top:10px; font-size:10.5px; line-height:1.5; color:#374151;">ข้าพเจ้าได้รับมอบ/ส่งคืนรายการทรัพย์สินข้างต้นครบถ้วนถูกต้อง และตกลงที่จะดูแลรักษาอุปกรณ์ให้อยู่ในสภาพพร้อมใช้งานตามระเบียบของบริษัท แอทคริสต์ จำกัด หากเกิดการสูญหายหรือเสียหายจากการใช้งานผิดประเภท ข้าพเจ้ายินดีรับผิดชอบตามเงื่อนไขของบริษัท</div>' +
    '<table style="width:100%; table-layout:fixed; margin-top:28px;"><tr>' +
      '<td style="width:33.33%; text-align:center; line-height:1.7;"><b>ผู้ส่งมอบ (ฝ่ายพัสดุ / Admin)</b><br><br>ลงชื่อ................................................<br>(................................................)<br>วันที่ ......../......../........</td>' +
      '<td style="width:33.33%; text-align:center; line-height:1.7;"><b>ผู้รับมอบ (พนักงานผู้ถือครอง)</b><br><br>ลงชื่อ................................................<br>(' + holderName + ')<br>วันที่ ......../......../........</td>' +
      '<td style="width:33.33%; text-align:center; line-height:1.7;"><b>ผู้อนุมัติ (หัวหน้าแผนก / ผู้บริหาร)</b><br><br>ลงชื่อ................................................<br>(................................................)<br>วันที่ ......../......../........</td>' +
    '</tr></table></body></html>'
  );
  win.document.close();
}



function sendRequest() {
  const contact = document.getElementById('r-contact').value.trim();
  if (!contact) { alert('กรุณาระบุข้อมูลติดต่อ (ช่องที่มีเครื่องหมาย *)'); return; }
  const form = {
    reqType: document.getElementById('r-type').value,
    assetId: document.getElementById('r-id').value.trim(),
    assetName: document.getElementById('r-name').value.trim(),
    qty: document.getElementById('r-qty').value,
    reason: document.getElementById('r-reason').value.trim(),
    contact: contact
  };
  apiPost({ action: "submitRequest", form: form }).then(function(res) {
    alert('ส่งคำร้องเรียบร้อยแล้ว เลขที่อ้างอิง: ' + res.reqId);
    document.getElementById('r-id').value = '';
    document.getElementById('r-name').value = '';
    document.getElementById('r-reason').value = '';
  });
}

