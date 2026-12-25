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

function unlockAdmin() {
  const pin = document.getElementById('admin-pin').value;
  apiPost({ action: "verifyPin", pin: pin }).then(function(res) {
    if (!res.ok) { alert(res.msg); return; }
    adminToken = res.token;
    document.getElementById('admin-lock').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'block';
    genNextId();
    loadAdminRequests();
  });
}

function genNextId() {
  const cat = document.getElementById('n-cat').value;
  const map = { 'IT':'IT', 'เฟอร์นิเจอร์':'FUR', 'เครื่องมือ/อุปกรณ์':'EQP', 'ยานพาหนะ':'VEH', 'อื่นๆ':'AST' };
  apiGet({ action: "nextId", prefix: map[cat] || 'AST' }).then(function(res) {
    document.getElementById('n-id').value = res.id;
  });
}

function saveNewAsset() {
  const name = document.getElementById('n-name').value.trim();
  if (!name) { alert('กรุณาระบุชื่อทรัพย์สิน'); return; }
  const btn = document.getElementById('btn-save-asset');
  btn.disabled = true; btn.innerText = 'กำลังบันทึก...';

  const file = document.getElementById('n-photo').files.item(0);
  compressImage(file, function(b64, fname) {
    const form = {
      assetId: document.getElementById('n-id').value, category: document.getElementById('n-cat').value,
      assetName: name, serialNo: document.getElementById('n-serial').value.trim(),
      status: document.getElementById('n-status').value,
      purchaseDate: document.getElementById('n-date').value.trim(), cost: document.getElementById('n-cost').value,
      lifeYears: document.getElementById('n-life').value, empId: document.getElementById('n-empid').value.trim(),
      holderName: document.getElementById('n-holder').value.trim(), department: document.getElementById('n-dept').value.trim(),
      location: document.getElementById('n-loc').value.trim(), photoBase64: b64, photoName: fname
    };

    apiPost({ action: "addAsset", form: form, token: adminToken })
      .then(function(res) {
        btn.disabled = false; btn.innerText = 'บันทึกทรัพย์สินใหม่';
        alert('เพิ่มทรัพย์สินสำเร็จ รหัส: ' + res.assetId);
        document.getElementById('n-name').value = ''; document.getElementById('n-serial').value = '';
        genNextId(); loadAssets();
      })
      .catch(function(err) { btn.disabled = false; btn.innerText = 'บันทึกทรัพย์สินใหม่'; alert(err.message); });
  });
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


