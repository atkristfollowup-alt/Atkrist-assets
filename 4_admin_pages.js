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

let currentAdminUser = { name: "Admin", role: "ผู้ดูแลระบบ" };
let allAuditLogs = [];

function unlockAdmin() {
  const pin = document.getElementById('admin-pin').value;
  apiPost({ action: "verifyPin", pin: pin }).then(function(res) {
    if (!res.ok) { alert(res.msg); return; }
    adminToken = res.token;
    if (res.user && res.user.name) currentAdminUser = res.user;
    document.getElementById('admin-lock').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'block';
    genNextId();
    loadAdminRequests();
    renderAdminAssets();
    loadAdminAuditLogs();
    if (typeof loadPurchaseRequests === 'function') loadPurchaseRequests();
  });
}

function loadAdminAuditLogs() {
  const tb = document.getElementById('tb-admin-audit');
  if (!tb) return;
  tb.innerHTML = '<tr><td colspan="7" align="center">กำลังโหลดประวัติ ISO Audit Trail...</td></tr>';
  apiGet({ action: "getAuditLogs", token: adminToken }).then(function(list) {
    allAuditLogs = Array.isArray(list) ? list : [];
    renderAdminAuditLogs();
  }).catch(function(err) {
    tb.innerHTML = '<tr><td colspan="7" align="center">' + err.message + '</td></tr>';
  });
}

function renderAdminAuditLogs() {
  const tb = document.getElementById('tb-admin-audit');
  if (!tb) return;
  const kw = (document.getElementById('audit-filter-kw')?.value || '').toLowerCase().trim();
  const filtered = (allAuditLogs || []).filter(function(r) {
    if (!kw) return true;
    return [r.at(0), r.at(1), r.at(2), r.at(3), r.at(4), r.at(5), r.at(6)].some(function(v) {
      return String(v || '').toLowerCase().indexOf(kw) !== -1;
    });
  });

  tb.innerHTML = '';
  if (!filtered.length) {
    tb.innerHTML = '<tr><td colspan="7" align="center">ไม่พบประวัติการทำรายการที่ตรงกับเงื่อนไข</td></tr>';
    return;
  }
  filtered.forEach(function(r) {
    const tr = document.createElement('tr');
    [r.at(0), r.at(1), r.at(2), r.at(3), r.at(4), r.at(5), r.at(6)].forEach(function(val, idx) {
      const td = document.createElement('td');
      td.innerText = val || '-';
      td.style.fontSize = '12px';
      td.style.verticalAlign = 'top';
      if (idx === 0 || idx === 1 || idx === 3) td.style.whiteSpace = 'nowrap';
      if (idx === 2) { td.style.fontWeight = 'bold'; td.style.minWidth = '130px'; td.style.color = '#d95d14'; }
      if (idx === 4) { td.style.minWidth = '210px'; td.style.lineHeight = '1.4'; }
      if (idx === 5) { td.style.minWidth = '140px'; td.style.lineHeight = '1.4'; }
      if (idx === 6) { td.style.fontWeight = 'bold'; td.style.whiteSpace = 'nowrap'; }
      tr.appendChild(td);
    });
    tb.appendChild(tr);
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
      location: document.getElementById('n-loc').value.trim(),
      nextDueDate: (document.getElementById('n-due-date')?.value || '').trim(),
      photoBase64: firstImg.base64, photoName: firstImg.name,
      actor: currentAdminUser.name || "Admin"
    };

    const res = await apiPost({ action: "addAsset", form: form, token: adminToken });
    for (let i = 1; i < files.length; i++) {
      btn.innerText = 'กำลังอัปโหลดรูปที่ ' + (i + 1) + '/' + files.length + '...';
      const img = await compressFileAsync(files[i]);
      await apiPost({ action: "appendAssetPhoto", assetId: res.assetId, photoBase64: img.base64, photoName: img.name, token: adminToken });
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

function syncAdminDeptAndYearOptions() {
  const deptSel = document.getElementById('adm-search-dept');
  if (deptSel) {
    const currentDept = deptSel.value;
    const deptSet = new Set();
    (allAssets || []).forEach(function(r) {
      const d = String(r.at(8) || '').trim();
      if (d && d !== '-') deptSet.add(d);
    });
    const sortedDepts = Array.from(deptSet).sort();
    deptSel.innerHTML = '<option value="">ทุกแผนก/ทีม</option>';
    sortedDepts.forEach(function(d) {
      const opt = document.createElement('option');
      opt.value = d;
      opt.innerText = d;
      deptSel.appendChild(opt);
    });
    if (sortedDepts.indexOf(currentDept) !== -1) deptSel.value = currentDept;
  }

  const yearSel = document.getElementById('adm-report-year');
  if (yearSel && yearSel.options.length === 0) {
    const curYear = new Date().getFullYear();
    for (let y = curYear + 1; y >= curYear - 5; y--) {
      const opt = document.createElement('option');
      opt.value = String(y);
      opt.innerText = 'ปี ' + (y + 543);
      if (y === curYear) opt.selected = true;
      yearSel.appendChild(opt);
    }
  }
}

function toggleAdminReportYear() {
  const period = document.getElementById('adm-report-period')?.value || 'CURRENT';
  const yearSel = document.getElementById('adm-report-year');
  if (yearSel) yearSel.style.display = (period === 'CURRENT') ? 'none' : 'inline-block';
}

function getAdminFilteredAssets() {
  const kw = (document.getElementById('adm-search-kw')?.value || '').toLowerCase().trim();
  const cat = (document.getElementById('adm-search-cat')?.value || '').toLowerCase();
  const dept = (document.getElementById('adm-search-dept')?.value || '').trim();
  const st = (document.getElementById('adm-search-status')?.value || '').toLowerCase();

  return (allAssets || []).filter(function(r) {
    const mCat = !cat || (r.at(1) || '').toLowerCase() === cat;
    const mDept = !dept || String(r.at(8) || '').trim() === dept;
    const mSt = !st || (r.at(10) || '').toLowerCase() === st;
    const mKw = !kw || [r.at(0), r.at(2), r.at(3), r.at(7), r.at(8), r.at(13)].some(v => (v || '').toLowerCase().includes(kw));
    return mCat && mDept && mSt && mKw;
  });
}

function toggleAllAdminAssetChecks(checked) {
  document.querySelectorAll('.adm-asset-chk').forEach(function(cb) {
    cb.checked = checked;
  });
}

const collapsedAdminGroups = {};

function toggleAdminAssetGroup(gKey) {
  collapsedAdminGroups[gKey] = !collapsedAdminGroups[gKey];
  const rows = document.querySelectorAll('tr[data-adm-group="' + gKey + '"]');
  const icon = document.getElementById('adm-cat-icon-' + gKey);
  const isHidden = Boolean(collapsedAdminGroups[gKey]);
  rows.forEach(function(tr) { tr.style.display = isHidden ? 'none' : ''; });
  if (icon) icon.innerText = isHidden ? '▶' : '▼';
}

function renderAdminAssets() {
  const tb = document.getElementById('tb-admin-assets');
  if (!tb) return;
  syncAdminDeptAndYearOptions();
  const filtered = getAdminFilteredAssets();
  const chkAllEl = document.getElementById('adm-chk-all');
  if (chkAllEl) chkAllEl.checked = false;

  tb.innerHTML = '';
  if (!filtered.length) { tb.innerHTML = '<tr><td colspan="11" align="center">ไม่พบรายการทรัพย์สิน</td></tr>'; return; }

  const catOrder = ['IT', 'เฟอร์นิเจอร์', 'เครื่องมือ/อุปกรณ์', 'ยานพาหนะ', 'อื่นๆ'];
  const sorted = filtered.slice().sort(function(a, b) {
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
    const gKey = 'adm_grp_' + gIdx;
    const isCollapsed = Boolean(collapsedAdminGroups[gKey]);
    const trHead = document.createElement('tr');
    trHead.className = 'cat-group-header';
    trHead.onclick = function() { toggleAdminAssetGroup(gKey); };
    trHead.innerHTML =
      '<td colspan="11">' +
        '<span id="adm-cat-icon-' + gKey + '" style="color:#f7941d; margin-right:8px;">' + (isCollapsed ? '▶' : '▼') + '</span>' +
        '<span>หมวดหมู่ : ' + escapeHtmlAsset(cat) + '</span>' +
        '<span class="cat-group-badge">' + groups[cat].length + ' รายการ</span>' +
      '</td>';
    tb.appendChild(trHead);

    groups[cat].forEach(function(r) {
      const tr = document.createElement('tr');
      tr.setAttribute('data-adm-group', gKey);
      if (isCollapsed) tr.style.display = 'none';

      const tdChk = document.createElement('td');
      tdChk.style.textAlign = 'center';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'adm-asset-chk';
      cb.value = r.at(0) || '';
      tdChk.appendChild(cb);
      tr.appendChild(tdChk);

      const costNum = Number(String(r.at(5) || '0').replace(/,/g, '')) || 0;
      const costFmt = costNum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const statusText = r.at(10) || '-';
      const stClass = stClassMap[statusText] || 'st-wait';

      const cols = [
        { text: r.at(0) || '', cls: 'col-id', align: 'left' },
        { text: r.at(1) || '', cls: '', align: 'center' },
        { text: r.at(2) || '', cls: 'col-name', align: 'left' },
        { text: r.at(3) || '-', cls: 'col-sn', align: 'left' },
        { text: r.at(7) || '-', cls: '', align: 'left' },
        { text: costFmt, cls: 'col-cost', align: 'right' },
        { text: r.at(6) || '3', cls: '', align: 'center' }
      ];

      cols.forEach(function(c) {
        const td = document.createElement('td');
        td.innerText = c.text;
        if (c.cls) td.className = c.cls;
        td.style.textAlign = c.align;
        tr.appendChild(td);
      });

      const tdSt = document.createElement('td');
      tdSt.style.textAlign = 'center';
      tdSt.innerHTML = '<span class="st-badge ' + stClass + '">' + escapeHtmlAsset(statusText) + '</span>';
      tr.appendChild(tdSt);

      const tdPic = buildPhotoCell(r.at(14), (r.at(0) || '') + ' - ' + (r.at(2) || ''));
      tdPic.style.textAlign = 'center';
      tr.appendChild(tdPic);

      const tdAct = document.createElement('td');
      tdAct.style.cssText = 'white-space:nowrap; text-align:center;';
      const btnEd = document.createElement('button');
      btnEd.className = 'btn'; btnEd.style.cssText = 'padding:4px 8px; font-size:11.5px; margin-right:3px;';
      btnEd.innerText = 'แก้ไข';
      btnEd.onclick = function() { openEditAssetModal(r); };

      const btnDel = document.createElement('button');
      btnDel.className = 'btn'; btnDel.style.cssText = 'padding:4px 8px; font-size:11.5px; background:#dc2626; border-color:#991b1b;';
      btnDel.innerText = 'ลบ';
      btnDel.onclick = function() { promptDeleteAsset(r.at(0), r.at(2)); };

      tdAct.appendChild(btnEd); tdAct.appendChild(btnDel);
      tr.appendChild(tdAct);
      tb.appendChild(tr);
    });
  });
}

function openCleanupTestModal() {
  const checkedIds = Array.from(document.querySelectorAll('.adm-asset-chk:checked')).map(function(cb) { return cb.value; });
  const cntEl = document.getElementById('cln-ticked-count');
  const chkTicked = document.getElementById('cln-chk-ticked');
  if (cntEl) cntEl.innerText = checkedIds.length;
  if (chkTicked) chkTicked.checked = checkedIds.length > 0;
  document.getElementById('cleanup-test-modal').style.display = 'flex';
}

function closeCleanupTestModal() {
  const m = document.getElementById('cleanup-test-modal');
  if (m) m.style.display = 'none';
}

async function submitCleanupTestData() {
  const checkedIds = Array.from(document.querySelectorAll('.adm-asset-chk:checked')).map(function(cb) { return cb.value; });
  const options = {
    selectedAssetIds: document.getElementById('cln-chk-ticked')?.checked ? checkedIds : [],
    deleteTestAssets: Boolean(document.getElementById('cln-chk-assets')?.checked),
    deleteTestPR: Boolean(document.getElementById('cln-chk-pr')?.checked),
    reindexAssets: Boolean(document.getElementById('cln-chk-reindex')?.checked),
    deleteTestLogs: Boolean(document.getElementById('cln-chk-logs')?.checked)
  };
  if (!confirm('⚠️ ยืนยันการล้างข้อมูลทดสอบและรันเลขรหัสทรัพย์สินใหม่ตามรายการที่เลือกใช่หรือไม่?')) return;

  const btn = document.getElementById('btn-run-cleanup');
  btn.disabled = true;
  btn.innerText = 'กำลังล้างข้อมูลและรันเลขใหม่...';
  try {
    const res = await apiPost({ action: 'cleanupTestData', options: options, token: adminToken });
    btn.disabled = false;
    btn.innerText = 'ยืนยันดำเนินการทันที';
    closeCleanupTestModal();
    alert('✅ ดำเนินการเรียบร้อย!\n' + (res.message || ''));
    genNextId();
    loadAdminAuditLogs();
    if (typeof loadPurchaseRequests === 'function') loadPurchaseRequests();
    apiGet({ action: 'getAssets' }).then(function(data) {
      allAssets = data || [];
      renderAssets(allAssets);
      renderAdminAssets();
      if (typeof renderCalibrationAlerts === 'function') renderCalibrationAlerts(allAssets);
    });
  } catch (err) {
    btn.disabled = false;
    btn.innerText = 'ยืนยันดำเนินการทันที';
    alert(err.message);
  }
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
  const dueEl = document.getElementById('ed-due-date');
  if (dueEl) dueEl.value = r.at(15) || '';
  const actorEl = document.getElementById('ed-actor');
  if (actorEl && currentAdminUser.name && currentAdminUser.name !== 'Admin') actorEl.value = currentAdminUser.name;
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
      location: document.getElementById('ed-loc').value.trim(),
      nextDueDate: (document.getElementById('ed-due-date')?.value || '').trim(),
      status: document.getElementById('ed-status').value,
      reason: reason, actor: actor
    };
    await apiPost({ action: "editAsset", form: form, token: adminToken });

    const files = Array.from(document.getElementById('ed-photos').files || []);
    for (let i = 0; i < files.length; i++) {
      btn.innerText = 'กำลังอัปโหลดรูปเพิ่ม (' + (i + 1) + '/' + files.length + ')...';
      const img = await compressFileAsync(files[i]);
      await apiPost({ action: "appendAssetPhoto", assetId: assetId, photoBase64: img.base64, photoName: img.name, token: adminToken });
    }
    btn.disabled = false; btn.innerText = 'บันทึกการแก้ไขและเก็บประวัติ';
    closeEditAssetModal();
    alert('แก้ไขข้อมูล ' + assetId + ' และบันทึกประวัติลง Audit_Logs เรียบร้อยแล้ว');
    loadAdminAuditLogs();
    apiGet({ action: "getAssets" }).then(function(data) { allAssets = data || []; renderAssets(allAssets); renderAdminAssets(); renderCalibrationAlerts(allAssets); });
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

function getAdminReportPeriodMeta() {
  const period = document.getElementById('adm-report-period')?.value || 'CURRENT';
  const year = parseInt(document.getElementById('adm-report-year')?.value || new Date().getFullYear(), 10);
  const beYear = year + 543;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === 'Q1') return { code: 'Q1_' + beYear, label: 'ประจำไตรมาสที่ 1/' + beYear + ' (1 ม.ค. - 31 มี.ค. ' + beYear + ')', start: new Date(year, 0, 1), end: new Date(year, 2, 31) };
  if (period === 'Q2') return { code: 'Q2_' + beYear, label: 'ประจำไตรมาสที่ 2/' + beYear + ' (1 เม.ย. - 30 มิ.ย. ' + beYear + ')', start: new Date(year, 3, 1), end: new Date(year, 5, 30) };
  if (period === 'Q3') return { code: 'Q3_' + beYear, label: 'ประจำไตรมาสที่ 3/' + beYear + ' (1 ก.ค. - 30 ก.ย. ' + beYear + ')', start: new Date(year, 6, 1), end: new Date(year, 8, 30) };
  if (period === 'Q4') return { code: 'Q4_' + beYear, label: 'ประจำไตรมาสที่ 4/' + beYear + ' (1 ต.ค. - 31 ธ.ค. ' + beYear + ')', start: new Date(year, 9, 1), end: new Date(year, 11, 31) };
  if (period === 'YEAR') return { code: 'FY_' + beYear, label: 'ประจำปีบัญชี ' + beYear + ' (1 ม.ค. - 31 ธ.ค. ' + beYear + ')', start: new Date(year, 0, 1), end: new Date(year, 11, 31) };

  const thMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const asOfStr = now.getDate() + ' ' + thMonths[now.getMonth()] + ' ' + (now.getFullYear() + 543);
  return { code: 'ASOF_' + now.toISOString().slice(0, 10), label: 'ณ วันที่ ' + asOfStr, start: new Date(now.getFullYear(), 0, 1), end: todayMidnight };
}

function parseAssetIsoDate(dateStr) {
  const m = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
}

function buildAssetFinancialRows(list, meta) {
  const msPerDay = 86400000;
  return list.map(function(r) {
    const cost = Math.max(0, Number(String(r.at(5) || '0').replace(/,/g, '')) || 0);
    const lifeYears = Math.max(1, Number(r.at(6) || 3) || 3);
    const annualDep = cost / lifeYears;
    const dailyDep = annualDep / 365;
    const pDate = parseAssetIsoDate(r.at(4));

    let periodDep = 0;
    let accumDep = 0;
    let nbv = cost;

    if (pDate && cost > 0) {
      const usefulEnd = new Date(pDate.getTime() + Math.round(lifeYears * 365) * msPerDay);
      const effectiveEnd = meta.end < usefulEnd ? meta.end : usefulEnd;

      if (effectiveEnd >= pDate) {
        const totalDays = Math.max(0, Math.floor((effectiveEnd - pDate) / msPerDay) + 1);
        const maxDep = cost > 1 ? cost - 1 : cost;
        accumDep = Math.min(maxDep, totalDays * dailyDep);
        nbv = Math.max(cost > 0 ? 1 : 0, cost - accumDep);


        const pStart = pDate > meta.start ? pDate : meta.start;
        if (effectiveEnd >= pStart) {
          const periodDays = Math.floor((effectiveEnd - pStart) / msPerDay) + 1;
          periodDep = Math.min(accumDep, Math.max(0, periodDays * dailyDep));
        }
      }
    }

    return {
      assetId: r.at(0) || '', category: r.at(1) || 'อื่นๆ', assetName: r.at(2) || '',
      serialNo: r.at(3) || '-', purchaseDate: r.at(4) || '-', cost: cost, lifeYears: lifeYears,
      holderName: r.at(7) || '-', department: String(r.at(8) || '-').trim() || '-',
      location: r.at(9) || '-', status: r.at(10) || '-', empId: r.at(13) || '-',
      annualDep: annualDep, periodDep: periodDep, accumDep: accumDep, nbv: nbv
    };
  });
}

function summarizeAssetRowsByKey(finRows, keyName) {
  const map = {};
  finRows.forEach(function(item) {
    const k = item[keyName] || 'ไม่ระบุ';
    if (!map[k]) map[k] = { group: k, count: 0, cost: 0, annualDep: 0, periodDep: 0, accumDep: 0, nbv: 0 };
    map[k].count += 1; map[k].cost += item.cost; map[k].annualDep += item.annualDep;
    map[k].periodDep += item.periodDep; map[k].accumDep += item.accumDep; map[k].nbv += item.nbv;
  });
  return Object.values(map);
}

function escapeHtmlAsset(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function sortAssetsByCategoryAndId(list) {
  const catOrder = ['IT', 'เฟอร์นิเจอร์', 'เครื่องมือ/อุปกรณ์', 'ยานพาหนะ', 'อื่นๆ'];
  return (list || []).slice().sort(function(a, b) {
    const cA = a.at(1) || 'อื่นๆ';
    const cB = b.at(1) || 'อื่นๆ';
    const idxA = catOrder.indexOf(cA) !== -1 ? catOrder.indexOf(cA) : 99;
    const idxB = catOrder.indexOf(cB) !== -1 ? catOrder.indexOf(cB) : 99;
    if (idxA !== idxB) return idxA - idxB;
    return String(a.at(0) || '').localeCompare(String(b.at(0) || ''), undefined, { numeric: true, sensitivity: 'base' });
  });
}

function exportAssetsExcel() {
  if (typeof XLSX === 'undefined') { alert('กำลังโหลดโมดูลสร้างไฟล์ Excel กรุณารอสักครู่แล้วกดใหม่อีกครั้ง'); return; }
  const filtered = sortAssetsByCategoryAndId(getAdminFilteredAssets());
  if (!filtered.length) { alert('ไม่พบข้อมูลทรัพย์สินตามเงื่อนไขที่กรอง'); return; }
  const meta = getAdminReportPeriodMeta();
  const finRows = buildAssetFinancialRows(filtered, meta);
  const catSummary = summarizeAssetRowsByKey(finRows, 'category');
  const deptSummary = summarizeAssetRowsByKey(finRows, 'department');


  const wb = XLSX.utils.book_new();
  const r2 = function(n) { return Math.round((Number(n) || 0) * 100) / 100; };

  const catData = [
    ['บริษัท แอทคริสต์ จำกัด (ATKRIST CO., LTD.) - รายงานสรุปทะเบียนทรัพย์สินและค่าเสื่อมราคาแยกตามหมวดบัญชี'],
    ['รอบระยะเวลารายงาน: ' + meta.label + ' | รหัสเอกสาร: FM-AST-01 Rev.00'],
    [],
    ['หมวดหมู่ทรัพย์สิน', 'จำนวนรายการ', 'ราคาทุนรวม (บาท)', 'ค่าเสื่อมราคา/ปี (บาท)', 'ค่าเสื่อมราคาประจำงวด (บาท)', 'ค่าเสื่อมราคาสะสม (บาท)', 'มูลค่าคงเหลือสุทธิ NBV (บาท)']
  ];
  let cTot = { count: 0, cost: 0, annualDep: 0, periodDep: 0, accumDep: 0, nbv: 0 };
  catSummary.forEach(function(s) {
    cTot.count += s.count; cTot.cost += s.cost; cTot.annualDep += s.annualDep;
    cTot.periodDep += s.periodDep; cTot.accumDep += s.accumDep; cTot.nbv += s.nbv;
    catData.push([s.group, s.count, r2(s.cost), r2(s.annualDep), r2(s.periodDep), r2(s.accumDep), r2(s.nbv)]);
  });
  catData.push(['รวมทั้งสิ้น (Grand Total)', cTot.count, r2(cTot.cost), r2(cTot.annualDep), r2(cTot.periodDep), r2(cTot.accumDep), r2(cTot.nbv)]);
  const wsCat = XLSX.utils.aoa_to_sheet(catData);
  wsCat['!cols'] = [{ wch: 24 }, { wch: 15 }, { wch: 18 }, { wch: 20 }, { wch: 24 }, { wch: 22 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsCat, 'สรุปตามหมวดบัญชี');

  const deptData = [
    ['บริษัท แอทคริสต์ จำกัด (ATKRIST CO., LTD.) - รายงานสรุปมูลค่าทรัพย์สินแยกตามแผนก / ทีมผู้รับผิดชอบ'],
    ['รอบระยะเวลารายงาน: ' + meta.label + ' | มาตรฐาน ISO 55001'],
    [],
    ['แผนก / ทีม', 'จำนวนรายการ', 'ราคาทุนรวม (บาท)', 'ค่าเสื่อมราคาประจำงวด (บาท)', 'ค่าเสื่อมราคาสะสม (บาท)', 'มูลค่าคงเหลือสุทธิ NBV (บาท)']
  ];
  deptSummary.forEach(function(s) {
    deptData.push([s.group, s.count, r2(s.cost), r2(s.periodDep), r2(s.accumDep), r2(s.nbv)]);
  });
  deptData.push(['รวมทั้งสิ้น (Grand Total)', cTot.count, r2(cTot.cost), r2(cTot.periodDep), r2(cTot.accumDep), r2(cTot.nbv)]);
  const wsDept = XLSX.utils.aoa_to_sheet(deptData);
  wsDept['!cols'] = [{ wch: 24 }, { wch: 15 }, { wch: 18 }, { wch: 24 }, { wch: 22 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsDept, 'สรุปตามแผนก-ทีม');

  const detailData = [
    ['บริษัท แอทคริสต์ จำกัด (ATKRIST CO., LTD.) - ทะเบียนคุมทรัพย์สินรายตัว (Fixed Asset Register)'],
    ['รอบระยะเวลารายงาน: ' + meta.label + ' | รหัสแบบฟอร์ม: FM-AST-01 Rev.00'],
    [],
    ['ลำดับ', 'รหัสทรัพย์สิน', 'หมวดหมู่', 'ชื่อทรัพย์สิน', 'Serial No.', 'วันที่ซื้อ', 'อายุใช้งาน(ปี)', 'ผู้ถือครอง', 'รหัสพนักงาน', 'แผนก/ทีม', 'สถานที่เก็บ', 'สถานะ', 'ราคาทุน (บาท)', 'ค่าเสื่อม/ปี (บาท)', 'ค่าเสื่อมประจำงวด (บาท)', 'ค่าเสื่อมสะสม (บาท)', 'มูลค่าคงเหลือ NBV (บาท)']
  ];
  finRows.forEach(function(item, idx) {
    detailData.push([
      idx + 1, item.assetId, item.category, item.assetName, item.serialNo, item.purchaseDate, item.lifeYears,
      item.holderName, item.empId, item.department, item.location, item.status,
      r2(item.cost), r2(item.annualDep), r2(item.periodDep), r2(item.accumDep), r2(item.nbv)
    ]);
  });
  detailData.push([
    '', '', '', 'รวมทั้งสิ้น (' + finRows.length + ' รายการ)', '', '', '', '', '', '', '', '',
    r2(cTot.cost), r2(cTot.annualDep), r2(cTot.periodDep), r2(cTot.accumDep), r2(cTot.nbv)
  ]);
  const wsDetail = XLSX.utils.aoa_to_sheet(detailData);
  wsDetail['!cols'] = [
    { wch: 7 }, { wch: 14 }, { wch: 16 }, { wch: 28 }, { wch: 20 }, { wch: 13 }, { wch: 12 },
    { wch: 18 }, { wch: 13 }, { wch: 16 }, { wch: 16 }, { wch: 13 }, { wch: 16 }, { wch: 16 }, { wch: 20 }, { wch: 18 }, { wch: 20 }
  ];
  XLSX.utils.book_append_sheet(wb, wsDetail, 'ทะเบียนทรัพย์สินรายตัว');

  XLSX.writeFile(wb, 'ATKRIST_Asset_Report_' + meta.code + '.xlsx');
}

function exportAssetsPdfA4() {
  const filtered = sortAssetsByCategoryAndId(getAdminFilteredAssets());
  if (!filtered.length) {
    alert('ไม่พบข้อมูลทรัพย์สินตามเงื่อนไขที่กรอง');
    return;
  }
  const meta = getAdminReportPeriodMeta();
  const finRows = buildAssetFinancialRows(filtered, meta);
  const catSummary = summarizeAssetRowsByKey(finRows, 'category');


  const logoImg = document.querySelector('#logo-container img');
  const logoSrc = logoImg ? logoImg.src : '';
  const fmtMoney = function(n) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };

  const catFilter = document.getElementById('adm-search-cat')?.value || 'ทั้งหมด';
  const deptFilter = document.getElementById('adm-search-dept')?.value || 'ทุกแผนก/ทีม';
  const stFilter = document.getElementById('adm-search-status')?.value || 'ทุกสถานะ';

  let cTot = { count: 0, cost: 0, annualDep: 0, periodDep: 0, accumDep: 0, nbv: 0 };
  let sumRowsHtml = '';
  catSummary.forEach(function(s) {
    cTot.count += s.count; cTot.cost += s.cost; cTot.annualDep += s.annualDep;
    cTot.periodDep += s.periodDep; cTot.accumDep += s.accumDep; cTot.nbv += s.nbv;
    sumRowsHtml +=
      '<tr>' +
        '<td style="padding:5px 8px; border:1px solid #9ca3af;">' + escapeHtmlAsset(s.group) + '</td>' +
        '<td align="center" style="padding:5px 8px; border:1px solid #9ca3af;">' + s.count + '</td>' +
        '<td align="right" style="padding:5px 8px; border:1px solid #9ca3af;">' + fmtMoney(s.cost) + '</td>' +
        '<td align="right" style="padding:5px 8px; border:1px solid #9ca3af;">' + fmtMoney(s.periodDep) + '</td>' +
        '<td align="right" style="padding:5px 8px; border:1px solid #9ca3af;">' + fmtMoney(s.accumDep) + '</td>' +
        '<td align="right" style="padding:5px 8px; border:1px solid #9ca3af;"><b>' + fmtMoney(s.nbv) + '</b></td>' +
      '</tr>';
  });

  let itemRowsHtml = '';
  let lastCat = '';
  finRows.forEach(function(it, idx) {
    if (it.category !== lastCat) {
      lastCat = it.category;
      const catCount = finRows.filter(function(x) { return x.category === lastCat; }).length;
      itemRowsHtml +=
        '<tr style="background:#e5e7eb; font-weight:bold;">' +
          '<td colspan="9" style="padding:5px 8px; border:1px solid #9ca3af; color:#111827;">หมวดหมู่ : ' + escapeHtmlAsset(lastCat) + ' (' + catCount + ' รายการ)</td>' +
        '</tr>';
    }
    itemRowsHtml +=
      '<tr>' +
        '<td align="center" style="padding:5px 6px; border:1px solid #9ca3af;">' + (idx + 1) + '</td>' +
        '<td style="padding:5px 6px; border:1px solid #9ca3af; white-space:nowrap;"><b>' + escapeHtmlAsset(it.assetId) + '</b></td>' +
        '<td style="padding:5px 6px; border:1px solid #9ca3af;">' + escapeHtmlAsset(it.category) + '</td>' +
        '<td style="padding:5px 6px; border:1px solid #9ca3af;">' + escapeHtmlAsset(it.assetName) + '<br><small style="color:#4b5563;">S/N: ' + escapeHtmlAsset(it.serialNo) + '</small></td>' +
        '<td align="center" style="padding:5px 6px; border:1px solid #9ca3af; white-space:nowrap;">' + escapeHtmlAsset(it.purchaseDate) + '</td>' +
        '<td style="padding:5px 6px; border:1px solid #9ca3af;">' + escapeHtmlAsset(it.holderName) + '<br><small style="color:#4b5563;">' + escapeHtmlAsset(it.department) + ' (' + escapeHtmlAsset(it.status) + ')</small></td>' +
        '<td align="right" style="padding:5px 6px; border:1px solid #9ca3af;">' + fmtMoney(it.cost) + '</td>' +
        '<td align="right" style="padding:5px 6px; border:1px solid #9ca3af;">' + fmtMoney(it.periodDep) + '</td>' +
        '<td align="right" style="padding:5px 6px; border:1px solid #9ca3af;"><b>' + fmtMoney(it.nbv) + '</b></td>' +
      '</tr>';
  });


  const win = window.open('', '_blank', 'width=1120,height=900');
  if (!win) {
    alert('กรุณาอนุญาต Pop-up เพื่อเปิดหน้าพิมพ์เอกสารรายงาน PDF (A4)');
    return;
  }

  win.document.write(
    '<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8">' +
    '<title>FM-AST-01 รายงานทะเบียนทรัพย์สิน - ATKRIST</title>' +
    '<style>' +
      '@page { size: A4 landscape; margin: 10mm; }' +
      'body { font-family: Tahoma, sans-serif; font-size: 11px; color: #111; margin: 0; padding: 14px; }' +
      'table { width: 100%; border-collapse: collapse; }' +
      'th { background: #2c2e33; color: #fff; padding: 6px; border: 1px solid #2c2e33; font-size: 11px; }' +
      'tr { page-break-inside: avoid; }' +
      '@media print { .no-print { display: none !important; } body { padding: 0; } }' +
    '</style></head><body>' +
    '<div class="no-print" style="text-align:right; margin-bottom:10px;">' +
      '<button onclick="window.print()" style="padding:8px 18px; background:#f7941d; color:#fff; border:none; border-radius:4px; font-weight:bold; cursor:pointer; font-size:13px;">🖨️ สั่งพิมพ์ / บันทึกเป็น PDF (A4)</button>' +
    '</div>' +
    '<div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #2c2e33; padding-bottom:8px; margin-bottom:10px;">' +
      '<div style="display:flex; align-items:center; gap:12px;">' +
        (logoSrc ? '<img src="' + logoSrc + '" style="height:68px; width:auto; object-fit:contain;">' : '') +
        '<div style="line-height:1.45;">' +
          '<b style="font-size:14px;">บริษัท แอทคริสต์ จำกัด (ATKRIST CO., LTD.)</b><br>' +
          '<span style="font-size:10.5px; color:#374151;">37/17 ซอยลาดพร้าว 124 (สวัสดิการ) แขวงพลับพลา เขตวังทองหลาง กรุงเทพมหานคร 10310<br>' +
          'โทร. 02-731-0019 | เลขประจำตัวผู้เสียภาษี: 0105549034319</span>' +
        '</div>' +
      '</div>' +
      '<div style="text-align:right; font-size:10.5px; line-height:1.45;">' +
        '<b>รหัสแบบฟอร์ม: FM-AST-01 • Rev.00</b><br>' +
        'มาตรฐานอ้างอิง: TAS 16 &amp; ISO 55001<br>' +
        '<div style="border:1.5px solid #111; padding:4px 12px; text-align:center; margin-top:4px; font-weight:bold;">รายงานทะเบียนคุมทรัพย์สินและค่าเสื่อมราคา<br><span style="font-weight:normal; font-size:10px;">Fixed Asset &amp; Depreciation Register</span></div>' +
      '</div>' +
    '</div>' +
    '<div style="background:#f3f4f6; border:1px solid #9ca3af; padding:6px 10px; margin-bottom:10px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">' +
      '<div><b>รอบระยะเวลารายงาน:</b> ' + escapeHtmlAsset(meta.label) + '</div>' +
      '<div><b>เงื่อนไขกรอง:</b> หมวดหมู่: ' + escapeHtmlAsset(catFilter) + ' | แผนก/ทีม: ' + escapeHtmlAsset(deptFilter) + ' | สถานะ: ' + escapeHtmlAsset(stFilter) + '</div>' +
    '</div>' +
    '<div style="font-weight:bold; margin-bottom:4px; color:#2c2e33;">ส่วนที่ 1: สรุปยอดทรัพย์สินและค่าเสื่อมราคาแยกตามหมวดบัญชี (Category Summary)</div>' +
    '<table style="margin-bottom:14px;">' +
      '<thead><tr>' +
        '<th style="text-align:left;">หมวดหมู่ทรัพย์สิน</th><th width="85">จำนวน (ชิ้น)</th>' +
        '<th width="130" style="text-align:right;">ราคาทุนรวม (บาท)</th><th width="145" style="text-align:right;">ค่าเสื่อมประจำงวด (บาท)</th>' +
        '<th width="140" style="text-align:right;">ค่าเสื่อมสะสม (บาท)</th><th width="145" style="text-align:right;">มูลค่าคงเหลือ NBV (บาท)</th>' +
      '</tr></thead>' +
      '<tbody>' + sumRowsHtml +
        '<tr style="background:#f3f4f6; font-weight:bold;">' +
          '<td style="padding:6px 8px; border:1px solid #9ca3af;">รวมทั้งสิ้น (Grand Total)</td>' +
          '<td align="center" style="padding:6px 8px; border:1px solid #9ca3af;">' + cTot.count + '</td>' +
          '<td align="right" style="padding:6px 8px; border:1px solid #9ca3af;">' + fmtMoney(cTot.cost) + '</td>' +
          '<td align="right" style="padding:6px 8px; border:1px solid #9ca3af;">' + fmtMoney(cTot.periodDep) + '</td>' +
          '<td align="right" style="padding:6px 8px; border:1px solid #9ca3af;">' + fmtMoney(cTot.accumDep) + '</td>' +
          '<td align="right" style="padding:6px 8px; border:1px solid #9ca3af;">' + fmtMoney(cTot.nbv) + '</td>' +
        '</tr>' +
      '</tbody>' +
    '</table>' +
    '<div style="font-weight:bold; margin-bottom:4px; color:#2c2e33;">ส่วนที่ 2: รายละเอียดทะเบียนทรัพย์สินรายตัว (Asset Register Detail)</div>' +
    '<table>' +
      '<thead><tr>' +
        '<th width="36">ลำดับ</th><th width="72">รหัส</th><th width="90">หมวดหมู่</th>' +
        '<th style="text-align:left;">ชื่อทรัพย์สิน / Serial No.</th><th width="74">วันที่ซื้อ</th>' +
        '<th width="135" style="text-align:left;">ผู้ถือครอง / แผนก / สถานะ</th>' +
        '<th width="92" style="text-align:right;">ราคาทุน</th><th width="92" style="text-align:right;">ค่าเสื่อมงวดนี้</th><th width="95" style="text-align:right;">คงเหลือ NBV</th>' +
      '</tr></thead>' +
      '<tbody>' + itemRowsHtml +
        '<tr style="background:#f3f4f6; font-weight:bold;">' +
          '<td colspan="6" align="right" style="padding:6px 8px; border:1px solid #9ca3af;">รวมทั้งสิ้น (' + finRows.length + ' รายการ)</td>' +
          '<td align="right" style="padding:6px 6px; border:1px solid #9ca3af;">' + fmtMoney(cTot.cost) + '</td>' +
          '<td align="right" style="padding:6px 6px; border:1px solid #9ca3af;">' + fmtMoney(cTot.periodDep) + '</td>' +
          '<td align="right" style="padding:6px 6px; border:1px solid #9ca3af;">' + fmtMoney(cTot.nbv) + '</td>' +
        '</tr>' +
      '</tbody>' +
    '</table>' +
    '<table style="width:100%; table-layout:fixed; margin-top:24px;">' +
      '<tr>' +
        '<td style="width:33.33%; text-align:center; line-height:1.7;"><b>ผู้จัดทำรายงาน (Admin)</b><br><br>ลงชื่อ................................................<br>(................................................)<br>วันที่ ......../......../........</td>' +
        '<td style="width:33.33%; text-align:center; line-height:1.7;"><b>ผู้ตรวจสอบ (ฝ่ายบัญชี / พัสดุ)</b><br><br>ลงชื่อ................................................<br>(................................................)<br>วันที่ ......../......../........</td>' +
        '<td style="width:33.33%; text-align:center; line-height:1.7;"><b>ผู้อนุมัติ (กรรมการผู้จัดการ)</b><br><br>ลงชื่อ................................................<br>(นายกฤษฎา วิวัฒน์เวคิน)<br>วันที่ ......../......../........</td>' +
      '</tr>' +
    '</table>' +
    '</body></html>'
  );
  win.document.close();
}

function generateQRDataUrl(text, sizePx) {
  return new Promise(function(resolve) {
    const tempDiv = document.createElement('div');
    tempDiv.style.cssText = 'position:fixed; left:-9999px; top:-9999px;';
    document.body.appendChild(tempDiv);
    new QRCode(tempDiv, {
      text: text,
      width: sizePx || 140,
      height: sizePx || 140,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
    setTimeout(function() {
      const canvas = tempDiv.querySelector('canvas');
      const img = tempDiv.querySelector('img');
      const dataUrl = canvas ? canvas.toDataURL('image/png') : (img ? img.src : '');
      tempDiv.remove();
      resolve(dataUrl);
    }, 30);
  });
}

async function printAssetQRLabels() {
  if (typeof QRCode === 'undefined') {
    alert('กำลังโหลดโมดูลสร้าง QR Code กรุณารอสักครู่แล้วกดใหม่อีกครั้ง');
    return;
  }
  const filtered = getAdminFilteredAssets();
  if (!filtered.length) {
    alert('ไม่พบรายการทรัพย์สินตามเงื่อนไขที่กรอง');
    return;
  }

  const checkedIds = Array.from(document.querySelectorAll('.adm-asset-chk:checked')).map(function(cb) { return cb.value; });
  let targetList = [];
  if (checkedIds.length > 0) {
    targetList = filtered.filter(function(r) { return checkedIds.indexOf(r.at(0) || '') !== -1; });
  } else {
    if (!confirm('คุณยังไม่ได้ติ๊กเลือกรายการเฉพาะเจาะจง\nต้องการพิมพ์สติกเกอร์ QR Code ทั้งหมด ' + filtered.length + ' รายการที่แสดงอยู่ใช่หรือไม่?')) {
      return;
    }
    targetList = filtered;
  }

  const logoImg = document.querySelector('#logo-container img');
  const logoSrc = logoImg ? logoImg.src : '';
  const basePortalUrl = 'https://' + ['atkristfollowup-alt', 'github', 'io'].join('.') + '/Atkrist-assets/?assetId=';

  let labelsHtml = '';
  for (let i = 0; i < targetList.length; i++) {
    const r = targetList[i];
    const assetId = r.at(0) || '';
    const assetName = r.at(2) || '';
    const dept = (r.at(8) && r.at(8) !== '-') ? r.at(8) : (r.at(1) || 'ATKRIST');
    const qrUrl = await generateQRDataUrl(basePortalUrl + encodeURIComponent(assetId), 150);

    labelsHtml +=
      '<div class="qr-label">' +
        '<div class="qr-code-box"><img src="' + qrUrl + '" alt="QR"></div>' +
        '<div class="qr-info-box">' +
          '<div class="qr-brand">' +
            (logoSrc ? '<img src="' + logoSrc + '" class="qr-logo">' : '') +
            '<span>ATKRIST CO., LTD.</span>' +
          '</div>' +
          '<div class="qr-id">' + escapeHtmlAsset(assetId) + '</div>' +
          '<div class="qr-name">' + escapeHtmlAsset(assetName) + '</div>' +
          '<div class="qr-dept">แผนก: ' + escapeHtmlAsset(dept) + '</div>' +
        '</div>' +
      '</div>';
  }

  const win = window.open('', '_blank', 'width=920,height=1100');
  if (!win) {
    alert('กรุณาอนุญาต Pop-up เพื่อเปิดหน้าพิมพ์สติกเกอร์ QR Code');
    return;
  }

  win.document.write(
    '<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8">' +
    '<title>พิมพ์ป้ายสติกเกอร์ QR Code ทรัพย์สิน - ATKRIST (5x2.5 cm)</title>' +
    '<style>' +
      '@page { size: A4 portrait; margin: 12mm 18mm; }' +
      '* { box-sizing: border-box; }' +
      'body { font-family: Tahoma, sans-serif; margin: 0; padding: 14px; background: #f3f4f6; }' +
      '.sheet-wrap { width: 174mm; margin: 0 auto; background: #fff; padding: 6mm; box-shadow: 0 2px 10px rgba(0,0,0,0.12); }' +
      '.label-grid { display: grid; grid-template-columns: repeat(3, 50mm); gap: 3mm 6mm; justify-content: center; }' +
      '.qr-label { width: 50mm; height: 25mm; border: 1px dashed #9ca3af; border-radius: 1.5mm; padding: 1.8mm 2mm; display: flex; align-items: center; gap: 2mm; background: #fff; page-break-inside: avoid; overflow: hidden; }' +
      '.qr-code-box { width: 20.5mm; height: 20.5mm; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }' +
      '.qr-code-box img { width: 100%; height: 100%; display: block; }' +
      '.qr-info-box { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; line-height: 1.2; }' +
      '.qr-brand { display: flex; align-items: center; gap: 1mm; font-size: 6.5pt; font-weight: bold; color: #4b5563; border-bottom: 0.5pt solid #f7941d; padding-bottom: 0.6mm; margin-bottom: 0.8mm; white-space: nowrap; }' +
      '.qr-logo { height: 3.2mm; width: auto; object-fit: contain; }' +
      '.qr-id { font-size: 10.5pt; font-weight: bold; color: #111827; letter-spacing: 0.2px; white-space: nowrap; }' +
      '.qr-name { font-size: 7.2pt; color: #1f2937; margin-top: 0.6mm; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }' +
      '.qr-dept { font-size: 6.5pt; color: #d95d14; font-weight: bold; margin-top: 0.6mm; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }' +
      '@media print {' +
        'body { background: #fff; padding: 0; }' +
        '.no-print { display: none !important; }' +
        '.sheet-wrap { width: 100%; padding: 0; box-shadow: none; }' +
      '}' +
    '</style></head><body>' +
    '<div class="no-print" style="max-width:174mm; margin:0 auto 12px auto; display:flex; justify-content:space-between; align-items:center; background:#2c2e33; color:#fff; padding:10px 14px; border-radius:4px; border-bottom:3px solid #f7941d;">' +
      '<div><b style="color:#f7941d;">🏷️ ตัวอย่างป้ายสติกเกอร์ QR Code (ขนาด 5 x 2.5 ซม.)</b><br><small>จำนวนทั้งหมด ' + targetList.length + ' ดวง (จัดเรียง 3 คอลัมน์ x 10 แถว = 30 ดวง/แผ่น A4)</small></div>' +
      '<button onclick="window.print()" style="padding:8px 18px; background:#f7941d; color:#fff; border:none; border-radius:4px; font-weight:bold; cursor:pointer; font-size:13px;">🖨️ สั่งพิมพ์สติกเกอร์ A4</button>' +
    '</div>' +
    '<div class="sheet-wrap"><div class="label-grid">' + labelsHtml + '</div></div>' +
    '</body></html>'
  );
  win.document.close();
}




