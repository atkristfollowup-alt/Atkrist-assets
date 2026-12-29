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
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  let dataUrl = "";

  if (isHeic && !isSafari && typeof window.heic2any === "function") {
    try {
      const converted = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.65 });
      const jpgBlob = Array.isArray(converted) ? converted[0] : converted;
      dataUrl = await fastDecode(jpgBlob);
    } catch (e) {}
  }
  if (!dataUrl) {
    dataUrl = await fastDecode(file);
  }
  if (!dataUrl && typeof window.heic2any === "function") {
    try {
      const converted = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.65 });
      const jpgBlob = Array.isArray(converted) ? converted[0] : converted;
      dataUrl = await fastDecode(jpgBlob);
    } catch (e) {}
  }
  callback(dataUrl || "", outName);
}




