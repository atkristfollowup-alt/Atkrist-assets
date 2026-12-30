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

let scannerTorchOn = false;
let scannerZoomLevel = 1;

function cleanScannedSerial(raw) {
  return String(raw || "")
    .replace(/^(S\/N|SN|SERIAL\s*NO\.?|SERIAL)\s*[:\-]?\s*/i, "")
    .trim()
    .toUpperCase();
}

function handleScanSuccess(decodedText, targetInputId, autoSearch) {
  stopScanner();
  const cleaned = cleanScannedSerial(decodedText);
  if (autoSearch) {
    document.getElementById(targetInputId).value = cleaned;
    searchAssets();
  } else {
    const verified = prompt("ตรวจสอบความถูกต้องของรหัส S/N ที่สแกนได้ (แก้ไขได้หากมีตัวอักษรนำหน้าเกิน):", cleaned);
    if (verified !== null && verified.trim() !== "") {
      document.getElementById(targetInputId).value = verified.trim().toUpperCase();
    }
  }
}

function getAllSupportedBarcodeFormats() {
  if (typeof Html5QrcodeSupportedFormats === "undefined") return undefined;
  const F = Html5QrcodeSupportedFormats;
  return [
    F.QR_CODE, F.DATA_MATRIX, F.CODE_128, F.CODE_39, F.CODE_93,
    F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.ITF, F.CODABAR, F.AZTEC, F.PDF_417
  ].filter(function(x) { return x !== undefined; });
}

function toggleScanner(targetInputId, autoSearch) {
  stopScanner();
  scannerTorchOn = false;
  scannerZoomLevel = 1;
  if (!autoSearch) activeRegScanTarget = targetInputId;
  const isSearch = targetInputId === 's-id';
  const wrapId = isSearch ? 'scanner-wrapper' : 'scanner-reg-wrapper';
  const readerId = isSearch ? 'qr-reader' : 'qr-reader-reg';
  document.getElementById(wrapId).style.display = 'flex';
  document.getElementById(readerId).style.display = 'block';

  const formats = getAllSupportedBarcodeFormats();
  const cfg = { experimentalFeatures: { useBarCodeDetectorIfSupported: true } };
  if (formats) cfg.formatsToSupport = formats;

  html5QrScanner = new Html5Qrcode(readerId, cfg);
  html5QrScanner.start(
    { facingMode: "environment" },
    {
      fps: 15,
      qrbox: function(vw, vh) {
        return { width: Math.min(Math.round(vw * 0.85), 520), height: Math.min(Math.round(vh * 0.45), 180) };
      }
    },
    function(decodedText) {
      handleScanSuccess(decodedText, targetInputId, autoSearch);
    }
  ).catch(function() {
    document.getElementById(readerId).style.display = 'none';
  });
}

function toggleScannerTorch() {
  if (!html5QrScanner) return;
  scannerTorchOn = !scannerTorchOn;
  try {
    html5QrScanner.applyVideoConstraints({ advanced: [{ torch: scannerTorchOn }] });
  } catch (e) {
    scannerTorchOn = false;
    alert("อุปกรณ์นี้ไม่รองรับการเปิดไฟฉายผ่านเบราว์เซอร์");
  }
}

function toggleScannerZoom() {
  if (!html5QrScanner) return;
  scannerZoomLevel = scannerZoomLevel === 1 ? 2 : 1;
  try {
    html5QrScanner.applyVideoConstraints({ advanced: [{ zoom: scannerZoomLevel }] });
  } catch (e) {
    scannerZoomLevel = 1;
    alert("กล้องของอุปกรณ์นี้ไม่รองรับการซูมผ่านเบราว์เซอร์");
  }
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
  const maxW = 640;

  function drawToJpeg(source, w, h) {
    if (!w || !h) return "";
    if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", 0.62);
  }

  function decodeViaImg(blob) {
    return new Promise(function(resolve) {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = function() {
        const res = drawToJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
        URL.revokeObjectURL(url);
        resolve(res);
      };
      img.onerror = function() { URL.revokeObjectURL(url); resolve(""); };
      img.src = url;
    });
  }

  async function fastDecode(blob) {
    if (typeof createImageBitmap === "function") {
      try {
        const bmp = await createImageBitmap(blob, { resizeWidth: maxW, resizeQuality: "medium" });
        const res = drawToJpeg(bmp, bmp.width, bmp.height);
        if (bmp.close) bmp.close();
        if (res) return res;
      } catch (e) {}
    }
    return await decodeViaImg(blob);
  }

  const isHeic = /\.(heic|heif)$/i.test(rawName) || /heic|heif/i.test(file.type || "");
  if (!isHeic) {
    const dataUrl = await fastDecode(file);
    if (dataUrl) {
      callback(dataUrl, outName);
      return;
    }
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    let b64 = String(e.target.result || "");
    if (!b64 || !b64.startsWith("data:")) {
      callback("", outName);
      return;
    }
    if (isHeic) {
      b64 = b64.replace(/^data:[^;]+;/, "data:image/heic;");
    }
    const extMatch = rawName.match(/\.[a-z0-9]+$/i);
    const keepName = isHeic
      ? rawName.replace(/\.[^/.]+$/, "") + (extMatch ? extMatch[0].toLowerCase() : ".heic")
      : outName;
    callback(b64, keepName);
  };
  reader.onerror = function() { callback("", outName); };
  reader.readAsDataURL(file);
}







