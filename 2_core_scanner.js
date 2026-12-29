if (/Line\//i.test(navigator.userAgent) && !window.location.search.includes('openExternalBrowser=1')) {
  window.location.href = window.location.href + (window.location.search ? '&' : '?') + 'openExternalBrowser=1';
}

const host = "https://" + "script" + ".google.com";
const API_URL = host + "/macros/s/AKfycbxBSBH9Vpmx0E-fb8ryW0CJQtfV7uotDi3ukC3obrKHXYnBIZ_FYW_JzzTCjrGkTqJYpQ/exec";
let allAssets = [];
let adminToken = "";
let html5QrScanner = null;
let capturedPhotos = [];
let activeRegScanTarget = "reg-serial-0";


function apiGet(params) {
  const qs = Object.keys(params).map(function(k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
  return fetch(API_URL + "?" + qs).then(function(r) { return r.json(); });
}

function apiPost(payload) {
  return fetch(API_URL, {
    method: "POST",
    body: JSON.stringify(payload)
  }).then(function(r) { return r.json(); }).then(function(res) {
    if (!res.ok) throw new Error(res.error || "เกิดข้อผิดพลาด");
    return res.data;
  });
}

window.onload = function() {
  updateClock();
  setInterval(updateClock, 1000);
  setThaiDate();
  loadLogo();
  const urlParams = new URLSearchParams(window.location.search);
  const qrAssetId = urlParams.get('assetId');
  if (qrAssetId) {
    const sIdEl = document.getElementById('s-id');
    if (sIdEl) sIdEl.value = qrAssetId.toUpperCase();
  }
  loadAssets();
};


function loadLogo() {
  apiGet({ action: "getLogo" }).then(function(res) {
    if (res && res.logo) document.getElementById('logo-container').innerHTML = '<img src="' + res.logo + '" alt="ATKRIST">';
  });
}

function updateClock() {
  document.getElementById('live-clock').innerText = 'เวลา ' + new Date().toTimeString().split(' ')[0];
}

function setThaiDate() {
  const days = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
  const months = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  const d = new Date();
  document.getElementById('thai-date').innerText = 'วัน' + days[d.getDay()] + ' ' + d.getDate() + ' ' + months[d.getMonth()] + ', ' + (d.getFullYear() + 543);
}

function showPage(pageId, el) {
  stopScanner();
  document.querySelectorAll('.section-page').forEach(function(p) { p.classList.remove('active'); });
  document.querySelectorAll('.menu-item').forEach(function(m) { m.classList.remove('active'); });
  document.getElementById(pageId).classList.add('active');
  if (el) el.classList.add('active');
  if (pageId === 'page-status') loadRequests();
}

function handleScanSuccess(decodedText, targetInputId, autoSearch) {
  stopScanner();
  if (autoSearch) {
    document.getElementById(targetInputId).value = decodedText;
    searchAssets();
  } else {
    const verified = prompt("ตรวจสอบความถูกต้องของรหัส S/N ที่สแกนได้ (แก้ไขได้หากมีตัวอักษรนำหน้าเกิน):", decodedText);
    if (verified !== null && verified.trim() !== "") {
      document.getElementById(targetInputId).value = verified.trim();
    }
  }
}

function toggleScanner(targetInputId, autoSearch) {
  stopScanner();
  if (!autoSearch) activeRegScanTarget = targetInputId;
  const isSearch = targetInputId === 's-id';
  const wrapId = isSearch ? 'scanner-wrapper' : 'scanner-reg-wrapper';
  const readerId = isSearch ? 'qr-reader' : 'qr-reader-reg';
  document.getElementById(wrapId).style.display = 'flex';
  document.getElementById(readerId).style.display = 'block';

  html5QrScanner = new Html5Qrcode(readerId);
  html5QrScanner.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: { width: 650, height: 160 } },
    function(decodedText) {
      handleScanSuccess(decodedText, targetInputId, autoSearch);
    }
  ).catch(function() {
    document.getElementById(readerId).style.display = 'none';
  });
}

function scanFromFile(input, targetInputId, autoSearch) {
  const file = input.files.item(0);
  if (!file) return;
  const isSearch = targetInputId === 's-id';
  const readerId = isSearch ? 'qr-reader' : 'qr-reader-reg';
  const fileScanner = new Html5Qrcode(readerId);

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      const maxW = 1200;
      let w = img.width, h = img.height;
      if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);

      canvas.toBlob(function(blob) {
        const resizedFile = new File([blob || file], "scan.jpg", { type: "image/jpeg" });
        fileScanner.scanFile(resizedFile, true)
          .then(function(decodedText) {
            input.value = '';
            handleScanSuccess(decodedText, targetInputId, autoSearch);
          })
          .catch(function() {
            input.value = '';
            alert('ไม่พบบาร์โค้ดในภาพ กรุณาถ่ายใกล้ๆ ให้เห็นแท่งบาร์โค้ดชัดเจนแล้วลองใหม่');
          });
      }, 'image/jpeg', 0.9);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}


function stopScanner() {
  document.getElementById('scanner-wrapper').style.display = 'none';
  document.getElementById('scanner-reg-wrapper').style.display = 'none';
  if (html5QrScanner) {
    html5QrScanner.stop().then(function() { html5QrScanner.clear(); html5QrScanner = null; }).catch(function() { html5QrScanner = null; });
  }
}

async function compressImage(file, callback) {
  if (!file) { callback("", ""); return; }
  const rawName = file.name || "photo";
  const outName = rawName.replace(/\.[^/.]+$/, "") + ".jpg";
  const isHeic = /\.(heic|heif)$/i.test(rawName) || /heic|heif/i.test(file.type || "");
  if (isHeic && typeof window.heic2any === "function") {
    try {
      const converted = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.75 });
      file = Array.isArray(converted) ? converted[0] : converted;
    } catch (err) {
      callback("", outName);
      return;
    }
  }

  let finished = false;
  function done(b64) {
    if (finished) return;
    finished = true;
    callback(b64, outName);
  }
  function processImg(srcUrl, revokeFn) {
    const img = new Image();
    img.onload = function() {
      try {
        const canvas = document.createElement('canvas');
        const maxW = 720;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (!w || !h) { if (revokeFn) revokeFn(); done(""); return; }
        if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        if (revokeFn) revokeFn();
        done(dataUrl);
      } catch (e) {
        if (revokeFn) revokeFn();
        done("");
      }
    };
    img.onerror = function() {
      if (revokeFn) revokeFn();
      done("");
    };
    img.src = srcUrl;
  }
  if (window.URL && URL.createObjectURL) {
    try {
      const objUrl = URL.createObjectURL(file);
      processImg(objUrl, function() { try { URL.revokeObjectURL(objUrl); } catch (e) {} });
      return;
    } catch (e) {}
  }
  const reader = new FileReader();
  reader.onload = function(e) { processImg(e.target.result, null); };
  reader.onerror = function() { done(""); };
  reader.readAsDataURL(file);
}


