let regItems = [];
let regItemSeq = 0;

function initRegForm() {
  const container = document.getElementById('reg-items-container');
  if (container && regItems.length === 0) addRegItemCard();
}

function addRegItemCard() {
  const idx = regItemSeq++;
  regItems.push({ id: idx, photos: [] });
  const container = document.getElementById('reg-items-container');
  const div = document.createElement('div');
  div.id = 'reg-card-' + idx;
  div.style.cssText = 'background:#fff; border:1px solid #d1d5db; border-left:3px solid #686d76; padding:12px; margin-bottom:12px; border-radius:4px;';
  div.innerHTML =
    '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">' +
      '<b style="color:#d95d14;" class="reg-item-title">รายการอุปกรณ์</b>' +
      '<button type="button" class="btn-close-scan" style="font-size:12px; padding:3px 10px;" onclick="removeRegItemCard(' + idx + ')">ลบรายการนี้ [X]</button>' +
    '</div>' +
    '<div class="form-row">' +
      '<span class="form-label">หมวดหมู่ <span class="req-star">*</span> :</span>' +
      '<select id="reg-cat-' + idx + '" style="width:180px;"><option value="IT">IT (คอมพิวเตอร์/มือถือ)</option><option value="เฟอร์นิเจอร์">เฟอร์นิเจอร์</option><option value="เครื่องมือ/อุปกรณ์">เครื่องมือ/อุปกรณ์</option><option value="ยานพาหนะ">ยานพาหนะ</option><option value="อื่นๆ">อื่นๆ</option></select>' +
      '<span class="form-label" style="min-width:95px;">ชื่ออุปกรณ์ <span class="req-star">*</span> :</span>' +
      '<input type="text" id="reg-name-' + idx + '" placeholder="เช่น คีย์บอร์ด / เมาส์" style="width:220px;">' +
    '</div>' +
    '<div class="form-row">' +
      '<span class="form-label">สถานะอุปกรณ์ <span class="req-star">*</span> :</span>' +
      '<select id="reg-status-' + idx + '" style="width:260px;">' +
        '<option value="ใช้งานอยู่">ใช้งานอยู่ (พนักงานถือครองอยู่)</option>' +
        '<option value="ว่าง">ว่าง (เก็บเข้าคลังส่วนกลาง)</option>' +
        '<option value="รอซ่อม">รอซ่อม (อุปกรณ์ชำรุด/พัง)</option>' +
        '<option value="ตัดจำหน่าย">ตัดจำหน่าย (เลิกใช้งานถาวร)</option>' +
      '</select>' +
    '</div>' +
    '<div class="form-row">' +
      '<span class="form-label">Serial / Barcode :</span>' +
      '<input type="text" id="reg-serial-' + idx + '" placeholder="พิมพ์เลข หรือกดปุ่มสแกน" style="width:190px;">' +
      '<button type="button" class="btn btn-scan" onclick="toggleScanner(\'reg-serial-' + idx + '\', false)">สแกนบาร์โค้ด / QR</button>' +
    '</div>' +
    '<div class="form-row" style="margin-top:6px;">' +
      '<span class="form-label">แนบรูป (สูงสุด 4 รูป) :</span>' +
      '<input type="file" id="reg-photo-' + idx + '" accept="image/*" multiple onchange="handleMultiFiles(this, ' + idx + ')" style="font-size:13px;">' +
    '</div>' +
    '<div id="photo-preview-box-' + idx + '" style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;"></div>';
  container.appendChild(div);
  renumberRegItems();
}

function removeRegItemCard(idx) {
  if (regItems.length <= 1) { alert('ต้องมีรายการอุปกรณ์อย่างน้อย 1 รายการ'); return; }
  regItems = regItems.filter(function(item) { return item.id !== idx; });
  const el = document.getElementById('reg-card-' + idx);
  if (el) el.remove();
  renumberRegItems();
}

function renumberRegItems() {
  document.querySelectorAll('.reg-item-title').forEach(function(el, i) {
    el.innerText = 'รายการอุปกรณ์ที่ ' + (i + 1);
  });
}

function handleMultiFiles(input, idx) {
  const item = regItems.find(function(x) { return x.id === idx; });
  if (!item) return;
  const files = Array.from(input.files || []);
  if (!files.length) return;
  const remain = 4 - item.photos.length;
  if (remain <= 0) { alert('แนบได้สูงสุด 4 รูปต่อ 1 รายการอุปกรณ์'); input.value = ''; return; }
  const toProcess = files.slice(0, remain);
  if (files.length > remain) alert('ระบบเลือกให้สูงสุด 4 รูปต่อรายการ (ตัดส่วนเกินออกอัตโนมัติ)');

  toProcess.forEach(function(file) {
    compressImage(file, function(b64, fname) {
      item.photos.push({ base64: b64, name: fname });
      renderItemPreviews(idx);
    });
  });
  input.value = '';
}

function renderItemPreviews(idx) {
  const item = regItems.find(function(x) { return x.id === idx; });
  const box = document.getElementById('photo-preview-box-' + idx);
  if (!item || !box) return;
  box.innerHTML = '';
  item.photos.forEach(function(p, pIdx) {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative; border:2px solid #f7941d; border-radius:4px; padding:2px; background:#fff;';
    wrap.innerHTML =
      '<img src="' + p.base64 + '" style="height:85px; width:auto; display:block;">' +
      '<button type="button" onclick="removeItemPhoto(' + idx + ',' + pIdx + ')" style="position:absolute; top:2px; right:2px; background:#dc2626; color:#fff; border:none; border-radius:3px; cursor:pointer; font-size:11px; padding:1px 5px;">X</button>';
    box.appendChild(wrap);
  });
}

function removeItemPhoto(idx, pIdx) {
  const item = regItems.find(function(x) { return x.id === idx; });
  if (!item) return;
  item.photos.splice(pIdx, 1);
  renderItemPreviews(idx);
}

async function submitStaffReg() {
  const empId = document.getElementById('reg-empid').value.trim();
  const holder = document.getElementById('reg-holder').value.trim();
  const dept = document.getElementById('reg-dept').value.trim();
  const loc = document.getElementById('reg-loc').value.trim();

  if (regItems.length === 0) { alert('ไม่พบรายการอุปกรณ์'); return; }
  const payloads = [];
  for (let i = 0; i < regItems.length; i++) {
    const idx = regItems[i].id;
    const name = document.getElementById('reg-name-' + idx).value.trim();
    const status = document.getElementById('reg-status-' + idx).value;
    if (!name) { alert('กรุณากรอกชื่ออุปกรณ์ในรายการที่ ' + (i + 1)); return; }
    if (status === 'ใช้งานอยู่' && (!empId || !holder)) {
      alert('รายการที่ ' + (i + 1) + ' เลือกสถานะ "ใช้งานอยู่" กรุณากรอก รหัสพนักงาน และ ชื่อ-สกุล ผู้ถือครองให้ครบถ้วน');
      return;
    }
    payloads.push({
      domId: idx,
      form: {
        empId: empId || '-',
        holderName: holder || 'คลังพัสดุ',
        department: dept,
        location: loc,
        category: document.getElementById('reg-cat-' + idx).value,
        assetName: name,
        serialNo: document.getElementById('reg-serial-' + idx).value.trim(),
        status: status,
        photos: regItems[i].photos
      }
    });
  }

  const btn = document.getElementById('btn-staff-reg');
  const progBox = document.getElementById('reg-progress-box');
  btn.disabled = true;
  progBox.style.display = 'block';

  const savedIds = [];
  for (let i = 0; i < payloads.length; i++) {
    btn.innerText = 'กำลังบันทึกชิ้นที่ ' + (i + 1) + ' จาก ' + payloads.length + '...';
    progBox.innerText = '⏳ กำลังส่งข้อมูลและรูปภาพรายการที่ ' + (i + 1) + ' / ' + payloads.length + ' (' + payloads[i].form.assetName + ')...';
    try {
      const res = await apiPost({ action: "registerStaff", form: payloads[i].form });
      savedIds.push(res.assetId + ' (' + payloads[i].form.assetName + ')');
      if (regItems.length > 1) {
        removeRegItemCard(payloads[i].domId);
      } else {
        const lastId = payloads[i].domId;
        document.getElementById('reg-name-' + lastId).value = '';
        document.getElementById('reg-serial-' + lastId).value = '';
        regItems[0].photos = [];
        renderItemPreviews(lastId);
      }
    } catch (err) {
      btn.disabled = false;
      btn.innerText = 'บันทึกข้อมูลทรัพย์สินทั้งหมดเข้าระบบ';
      progBox.innerText = '❌ หยุดทำงานที่รายการที่ ' + (i + 1) + ': ' + err.message + ' (รายการที่บันทึกสำเร็จแล้วถูกนำออกอัตโนมัติ สามารถกดบันทึกต่อได้ทันที)';
      loadAssets();
      return;
    }
  }

  btn.disabled = false;
  btn.innerText = 'บันทึกข้อมูลทรัพย์สินทั้งหมดเข้าระบบ';
  progBox.style.display = 'none';
  alert('ลงทะเบียนทรัพย์สินสำเร็จทั้งหมด ' + savedIds.length + ' รายการ!\n' + savedIds.join('\n'));
  loadAssets();
}

document.addEventListener('DOMContentLoaded', initRegForm);


function loadAssets() {
  apiGet({ action: "getAssets" }).then(function(data) {
    allAssets = data || [];
    renderAssets(allAssets);
  });
}

function renderAssets(list) {
  const tb = document.getElementById('tb-assets');
  tb.innerHTML = '';
  if (!list.length) { tb.innerHTML = '<tr><td colspan="9" align="center">ไม่พบข้อมูลทรัพย์สิน</td></tr>'; return; }
  list.forEach(function(r) {
    const tr = document.createElement('tr');
    [r.at(0), r.at(1), r.at(2), r.at(3), r.at(7), r.at(13), r.at(9), r.at(10)].forEach(function(val) {
      const td = document.createElement('td');
      td.innerText = val || '';
      tr.appendChild(td);
    });
    const tdPic = document.createElement('td');
    if (r.at(14)) {
      const urls = String(r.at(14)).split(',').map(function(u) { return u.trim(); }).filter(Boolean);
      urls.forEach(function(u, idx) {
        const a = document.createElement('a');
        a.className = 'photo-link'; a.href = u; a.target = '_blank';
        a.innerText = urls.length > 1 ? 'รูปที่ ' + (idx + 1) : 'ดูรูปภาพ';
        a.style.marginRight = '6px';
        tdPic.appendChild(a);
      });
    } else { tdPic.innerText = '-'; }
    tr.appendChild(tdPic);
    tb.appendChild(tr);
  });
}

function searchAssets() {
  const cat = document.getElementById('s-cat').value.toLowerCase();
  const status = document.getElementById('s-status').value.toLowerCase();
  const id = document.getElementById('s-id').value.toLowerCase().trim();
  const name = document.getElementById('s-name').value.toLowerCase().trim();

  const filtered = allAssets.filter(function(r) {
    const mCat = !cat || (r.at(1) || '').toLowerCase() === cat;
    const mStatus = !status || (r.at(10) || '').toLowerCase() === status;
    const mId = !id || (r.at(0) || '').toLowerCase().includes(id) || (r.at(3) || '').toLowerCase().includes(id);
    const mName = !name || (r.at(2) || '').toLowerCase().includes(name) || (r.at(3) || '').toLowerCase().includes(name);
    return mCat && mStatus && mId && mName;
  });
  renderAssets(filtered);
}

function searchByHolder() {
  const kw = document.getElementById('h-name').value.toLowerCase().trim();
  const limit = parseInt(document.getElementById('h-limit').value, 10);
  const tb = document.getElementById('tb-holder');
  tb.innerHTML = '';
  if (!kw) { tb.innerHTML = '<tr><td colspan="8" align="center">กรุณาระบุชื่อหรือรหัสพนักงาน</td></tr>'; return; }

  const filtered = allAssets.filter(function(r) {
    return (r.at(7) || '').toLowerCase().includes(kw) || (r.at(13) || '').toLowerCase().includes(kw);
  }).slice(0, limit);
  if (!filtered.length) { tb.innerHTML = '<tr><td colspan="8" align="center">ไม่พบทรัพย์สินของผู้ถือครองรายนี้</td></tr>'; return; }
  filtered.forEach(function(r) {
    const tr = document.createElement('tr');
    [r.at(13), r.at(7), r.at(8), r.at(0), r.at(2), r.at(3), r.at(10)].forEach(function(val) {
      const td = document.createElement('td');
      td.innerText = val || '';
      tr.appendChild(td);
    });
    const tdPic = document.createElement('td');
    if (r.at(14)) {
      const a = document.createElement('a');
      a.className = 'photo-link'; a.href = r.at(14); a.target = '_blank'; a.innerText = 'ดูรูปภาพ';
      tdPic.appendChild(a);
    } else { tdPic.innerText = '-'; }
    tr.appendChild(tdPic);
    tb.appendChild(tr);
  });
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
