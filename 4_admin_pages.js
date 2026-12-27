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

function renderAdminAssets() {
  const tb = document.getElementById('tb-admin-assets');
  if (!tb) return;
  syncAdminDeptAndYearOptions();
  const filtered = getAdminFilteredAssets();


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

function exportAssetsPdfA4() {
  const filtered = getAdminFilteredAssets();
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
  finRows.forEach(function(it, idx) {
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



