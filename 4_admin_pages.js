function loadRequests() {
  const tb = document.getElementById('tb-requests');
  tb.innerHTML = '<tr><td colspan="8" align="center">กำลังโหลดข้อมูล...</td></tr>';
  apiGet({ action: "getRequests" }).then(function(list) {
    tb.innerHTML = '';
    if (!list || !list.length) { tb.innerHTML = '<tr><td colspan="8" align="center">ยังไม่มีรายการคำร้อง</td></tr>'; return; }
    list.slice().reverse().forEach(function(r) {
      const tr = document.createElement('tr');
      [r.at(0), r.at(1), r.at(2), r.at(3) + ' / ' + r.at(4), r.at(5), r.at(6), r.at(7), r.at(8)].forEach(function(val, idx) {
        const td = document.createElement('td');
        td.innerText = val || '';
        if (idx === 7) td.style.fontWeight = 'bold';
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
  });
}

function countChars() { document.getElementById('char-count').value = document.getElementById('a-msg').value.length; }

function sendAudit() {
  const msg = document.getElementById('a-msg').value.trim();
  if (!msg) { alert('กรุณากรอกรายละเอียดข้อความก่อนส่ง'); return; }
  const form = { topic: document.getElementById('a-topic').value, message: msg, inspector: document.getElementById('a-inspector').value.trim() };
  apiPost({ action: "submitAudit", form: form }).then(function(res) {
    alert('บันทึกข้อมูลเรียบร้อยแล้ว รหัสอ้างอิง: ' + res.logId);
    document.getElementById('a-msg').value = '';
    countChars();
  });
}

function compressFileAsync(file) {
  return new Promise(function(resolve) {
    compressImage(file, function(b64, fname) { resolve({ base64: b64, name: fname }); });
  });
}

function unlockAdmin() {
  const pin = document.getElementById('admin-pin').value;
  apiPost({ action: "verifyPin", pin: pin }).then(function(res) {
    if (!res.ok) { alert(res.msg); return; }
    adminToken = res.token;
    document.getElementById('admin-lock').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'block';
    genNextId();
    loadAdminRequests();
    renderAdminAssets();
    if (typeof loadPurchaseRequests === 'function') loadPurchaseRequests();
  });
}


function genNextId() {
  const cat = document.getElementById('n-cat').value;
  const map = { 'IT':'IT', 'เฟอร์นิเจอร์':'FUR', 'เครื่องมือ/อุปกรณ์':'EQP', 'ยานพาหนะ':'VEH', 'อื่นๆ':'AST' };
  apiGet({ action: "nextId", prefix: map[cat] || 'AST' }).then(function(res) {
    document.getElementById('n-id').value = res.id;
  });
}

async function saveNewAsset() {
  const name = document.getElementById('n-name').value.trim();
  if (!name) { alert('กรุณาระบุชื่อทรัพย์สิน'); return; }
  const btn = document.getElementById('btn-save-asset');
  btn.disabled = true; btn.innerText = 'กำลังบันทึกข้อมูล...';

  try {
    const files = Array.from(document.getElementById('n-photo').files || []);
    const firstImg = files.length > 0 ? await compressFileAsync(files[0]) : { base64: "", name: "" };
    const form = {
      assetId: document.getElementById('n-id').value, category: document.getElementById('n-cat').value,
      assetName: name, serialNo: document.getElementById('n-serial').value.trim(),
      status: document.getElementById('n-status').value,
      purchaseDate: document.getElementById('n-date').value.trim(), cost: document.getElementById('n-cost').value,
      lifeYears: document.getElementById('n-life').value, empId: document.getElementById('n-empid').value.trim(),
      holderName: document.getElementById('n-holder').value.trim(), department: document.getElementById('n-dept').value.trim(),
      location: document.getElementById('n-loc').value.trim(), photoBase64: firstImg.base64, photoName: firstImg.name,
      actor: "Admin"
    };

    const res = await apiPost({ action: "addAsset", form: form, token: adminToken });
    for (let i = 1; i < files.length; i++) {
      btn.innerText = 'กำลังอัปโหลดรูปที่ ' + (i + 1) + '/' + files.length + '...';
      const img = await compressFileAsync(files[i]);
      await apiPost({ action: "appendAssetPhoto", assetId: res.assetId, photoBase64: img.base64, photoName: img.name });
    }
    btn.disabled = false; btn.innerText = 'บันทึกทรัพย์สินใหม่';
    alert('เพิ่มทรัพย์สินสำเร็จ รหัส: ' + res.assetId + (files.length ? ' (แนบ ' + files.length + ' รูป)' : ''));
    document.getElementById('n-name').value = ''; document.getElementById('n-serial').value = '';
    document.getElementById('n-photo').value = '';
    genNextId();
    apiGet({ action: "getAssets" }).then(function(data) { allAssets = data || []; renderAssets(allAssets); renderAdminAssets(); });
  } catch (err) {
    btn.disabled = false; btn.innerText = 'บันทึกทรัพย์สินใหม่'; alert(err.message);
  }
}

function renderAdminAssets() {
  const tb = document.getElementById('tb-admin-assets');
  if (!tb) return;
  const kw = (document.getElementById('adm-search-kw')?.value || '').toLowerCase().trim();
  const cat = (document.getElementById('adm-search-cat')?.value || '').toLowerCase();
  const st = (document.getElementById('adm-search-status')?.value || '').toLowerCase();

  const filtered = allAssets.filter(function(r) {
    const mCat = !cat || (r.at(1) || '').toLowerCase() === cat;
    const mSt = !st || (r.at(10) || '').toLowerCase() === st;
    const mKw = !kw || [r.at(0), r.at(2), r.at(3), r.at(7), r.at(13)].some(v => (v || '').toLowerCase().includes(kw));
    return mCat && mSt && mKw;
  });

  tb.innerHTML = '';
  if (!filtered.length) { tb.innerHTML = '<tr><td colspan="10" align="center">ไม่พบรายการทรัพย์สิน</td></tr>'; return; }
  filtered.forEach(function(r) {
    const tr = document.createElement('tr');
    [r.at(0), r.at(1), r.at(2), r.at(3), r.at(7), r.at(5) || '0', r.at(6) || '3', r.at(10)].forEach(function(val) {
      const td = document.createElement('td'); td.innerText = val || ''; tr.appendChild(td);
    });
    tr.appendChild(buildPhotoCell(r.at(14), (r.at(0) || '') + ' - ' + (r.at(2) || '')));

    const tdAct = document.createElement('td');
    tdAct.style.whiteSpace = 'nowrap';
    const btnEd = document.createElement('button');
    btnEd.className = 'btn'; btnEd.style.cssText = 'padding:4px 8px; font-size:12px; margin-right:4px;';
    btnEd.innerText = 'แก้ไข';
    btnEd.onclick = function() { openEditAssetModal(r); };

    const btnDel = document.createElement('button');
    btnDel.className = 'btn'; btnDel.style.cssText = 'padding:4px 8px; font-size:12px; background:#dc2626; border-color:#991b1b;';
    btnDel.innerText = 'ลบ';
    btnDel.onclick = function() { promptDeleteAsset(r.at(0), r.at(2)); };

    tdAct.appendChild(btnEd); tdAct.appendChild(btnDel);
    tr.appendChild(tdAct);
    tb.appendChild(tr);
  });
}

function openEditAssetModal(r) {
  document.getElementById('ed-id').value = r.at(0) || '';
  document.getElementById('ed-id-title').innerText = (r.at(0) || '') + ' - ' + (r.at(2) || '');
  document.getElementById('ed-cat').value = r.at(1) || 'IT';
  document.getElementById('ed-name').value = r.at(2) || '';
  document.getElementById('ed-serial').value = r.at(3) || '';
  document.getElementById('ed-date').value = r.at(4) || '';
  document.getElementById('ed-cost').value = String(r.at(5) || '0').replace(/,/g, '');
  document.getElementById('ed-life').value = r.at(6) || '3';
  document.getElementById('ed-holder').value = r.at(7) || '';
  document.getElementById('ed-dept').value = r.at(8) || '';
  document.getElementById('ed-loc').value = r.at(9) || '';
  document.getElementById('ed-status').value = r.at(10) || 'ใช้งานอยู่';
  document.getElementById('ed-empid').value = r.at(13) || '';
  document.getElementById('ed-photos').value = '';
  document.getElementById('ed-reason').value = '';
  document.getElementById('edit-asset-modal').style.display = 'flex';
}

function closeEditAssetModal() {
  document.getElementById('edit-asset-modal').style.display = 'none';
}

async function submitEditAsset() {
  const assetId = document.getElementById('ed-id').value;
  const reason = document.getElementById('ed-reason').value.trim();
  const actor = document.getElementById('ed-actor').value.trim();
  if (!reason || !actor) { alert('ตามมาตรฐาน ISO กรุณากรอก "เหตุผลการแก้ไข" และ "ชื่อผู้ดำเนินการ" ให้ครบถ้วน'); return; }

  const btn = document.getElementById('btn-save-edit');
  btn.disabled = true; btn.innerText = 'กำลังบันทึกการแก้ไข...';
  try {
    const form = {
      assetId: assetId, category: document.getElementById('ed-cat').value,
      assetName: document.getElementById('ed-name').value.trim(), serialNo: document.getElementById('ed-serial').value.trim(),
      purchaseDate: document.getElementById('ed-date').value.trim(), cost: document.getElementById('ed-cost').value,
      lifeYears: document.getElementById('ed-life').value, empId: document.getElementById('ed-empid').value.trim(),
      holderName: document.getElementById('ed-holder').value.trim(), department: document.getElementById('ed-dept').value.trim(),
      location: document.getElementById('ed-loc').value.trim(), status: document.getElementById('ed-status').value,
      reason: reason, actor: actor
    };
    await apiPost({ action: "editAsset", form: form, token: adminToken });

    const files = Array.from(document.getElementById('ed-photos').files || []);
    for (let i = 0; i < files.length; i++) {
      btn.innerText = 'กำลังอัปโหลดรูปเพิ่ม (' + (i + 1) + '/' + files.length + ')...';
      const img = await compressFileAsync(files[i]);
      await apiPost({ action: "appendAssetPhoto", assetId: assetId, photoBase64: img.base64, photoName: img.name });
    }
    btn.disabled = false; btn.innerText = 'บันทึกการแก้ไขและเก็บประวัติ';
    closeEditAssetModal();
    alert('แก้ไขข้อมูล ' + assetId + ' และบันทึกประวัติลง Audit_Logs เรียบร้อยแล้ว');
    apiGet({ action: "getAssets" }).then(function(data) { allAssets = data || []; renderAssets(allAssets); renderAdminAssets(); });
  } catch (err) {
    btn.disabled = false; btn.innerText = 'บันทึกการแก้ไขและเก็บประวัติ'; alert(err.message);
  }
}

function promptDeleteAsset(assetId, assetName) {
  const reason = prompt('⚠️ ยืนยันการลบทรัพย์สิน: ' + assetId + ' (' + assetName + ')\n\n[มาตรฐาน ISO 27001 / 55001] กรุณาระบุเหตุผลในการลบ (เช่น ข้อมูลทดสอบระบบ / ลงซ้ำ):');
  if (reason === null) return;
  if (!reason.trim()) { alert('กรุณาระบุเหตุผลการลบก่อนดำเนินการ'); return; }
  const actor = prompt('ระบุชื่อแอดมินผู้ดำเนินการลบ:');
  if (!actor || !actor.trim()) { alert('กรุณาระบุชื่อผู้ดำเนินการ'); return; }

  apiPost({ action: "deleteAsset", assetId: assetId, reason: reason.trim(), actor: actor.trim(), token: adminToken })
    .then(function() {
      alert('ลบรายการ ' + assetId + ' และสำเนาข้อมูลเก็บไว้ในประวัติ Audit_Logs เรียบร้อยแล้ว');
      apiGet({ action: "getAssets" }).then(function(data) { allAssets = data || []; renderAssets(allAssets); renderAdminAssets(); });
    })
    .catch(function(err) { alert(err.message); });
}


function loadAdminRequests() {
  apiGet({ action: "getRequests" }).then(function(list) {
    const tb = document.getElementById('tb-admin-req');
    tb.innerHTML = '';
    (list || []).slice().reverse().forEach(function(r) {
      const tr = document.createElement('tr');
      [r.at(0), r.at(2), r.at(3) + ' / ' + r.at(4), r.at(6), r.at(7), r.at(8)].forEach(function(val, idx) {
        const td = document.createElement('td'); td.innerText = val || '';
        if (idx === 5) td.style.fontWeight = 'bold';
        tr.appendChild(td);
      });
      const tdAct = document.createElement('td');
      const sel = document.createElement('select');
      ['-- เปลี่ยนสถานะ --', 'รอดำเนินการ', 'อนุมัติแล้ว', 'ดำเนินการเสร็จสิ้น', 'ไม่อนุมัติ'].forEach(function(st, i) {
        const opt = document.createElement('option'); opt.value = i === 0 ? '' : st; opt.innerText = st; sel.appendChild(opt);
      });
      sel.onchange = function() { changeReqStatus(r.at(0), sel.value); };
      tdAct.appendChild(sel); tr.appendChild(tdAct); tb.appendChild(tr);
    });
  });
}

function changeReqStatus(reqId, status) {
  if (!status) return;
  apiPost({ action: "updateStatus", reqId: reqId, status: status, token: adminToken })
    .then(function() { alert('อัปเดตสถานะเรียบร้อย'); loadAdminRequests(); })
    .catch(function(err) { alert(err.message); });
}

function runBackupDrive() {
  apiPost({ action: "backupDrive", token: adminToken })
    .then(function(res) {
      const blob = new Blob([res.content], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = res.fileName; a.click();
      alert('สำรองโค้ดทับไฟล์ล่าสุด (' + res.fileName + ') ลง Google Drive และดาวน์โหลดลงเครื่องเรียบร้อยแล้ว!');
    })
    .catch(function(err) { alert(err.message); });
}


