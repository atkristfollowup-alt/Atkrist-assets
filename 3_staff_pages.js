function previewSelectedFile(input) {
  const file = input.files.item(0);
  if (!file) return;
  compressImage(file, function(b64) {
    capturedPhotoB64 = b64;
    document.getElementById('photo-preview-img').src = b64;
    document.getElementById('photo-preview-box').style.display = 'block';
  });
}

function submitStaffReg() {
  const empId = document.getElementById('reg-empid').value.trim();
  const holder = document.getElementById('reg-holder').value.trim();
  const name = document.getElementById('reg-name').value.trim();
  const selectedStatus = document.getElementById('reg-status').value;

  if (!name) { alert('กรุณากรอกชื่ออุปกรณ์ให้ครบถ้วน'); return; }
  if (selectedStatus === 'ใช้งานอยู่' && (!empId || !holder)) {
    alert('กรณีสถานะ "ใช้งานอยู่" กรุณากรอก รหัสพนักงาน และ ชื่อ-สกุล ผู้ถือครองให้ครบถ้วน');
    return;
  }
  if (!capturedPhotoB64) { alert('กรุณากดปุ่ม Choose File เพื่อถ่ายรูปหรือเลือกรูปภาพอุปกรณ์ก่อนบันทึก'); return; }

  const btn = document.getElementById('btn-staff-reg');
  btn.disabled = true; btn.innerText = 'กำลังบันทึกข้อมูลและรูปภาพ...';

  const form = {
    empId: empId || '-',
    holderName: holder || 'คลังพัสดุ',
    
    department: document.getElementById('reg-dept').value.trim(),
    location: document.getElementById('reg-loc').value.trim(),
    category: document.getElementById('reg-cat').value,
    assetName: name,
    serialNo: document.getElementById('reg-serial').value.trim(),
    status: selectedStatus,
    photoBase64: capturedPhotoB64,
    photoName: "asset_photo.jpg"
  };
  apiPost({ action: "registerStaff", form: form })
    .then(function(res) {
      btn.disabled = false; btn.innerText = 'บันทึกข้อมูลทรัพย์สินเข้าระบบ';
      alert('ลงทะเบียนทรัพย์สินสำเร็จ!\nรหัสทรัพย์สินของคุณคือ: ' + res.assetId + '\n(สถานะ: ' + selectedStatus + ')');
      document.getElementById('reg-name').value = '';
      document.getElementById('reg-serial').value = '';
      document.getElementById('reg-photo').value = '';
      capturedPhotoB64 = "";
      document.getElementById('photo-preview-box').style.display = 'none';
      loadAssets();
    })
    .catch(function(err) { btn.disabled = false; btn.innerText = 'บันทึกข้อมูลทรัพย์สินเข้าระบบ'; alert(err.message); });
}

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
      const a = document.createElement('a');
      a.className = 'photo-link'; a.href = r.at(14); a.target = '_blank'; a.innerText = 'ดูรูปภาพ';
      tdPic.appendChild(a);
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
