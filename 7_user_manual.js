let currentEbookPage = 0;
let isEbookFullscreen = false;
let cachedAiAvatar = sessionStorage.getItem('ATKRIST_AI_AVATAR') || '';

function fetchAiAvatarOnce() {
  if (cachedAiAvatar || typeof apiGet !== 'function') return;
  apiGet({ action: 'getAvatar' }).then(function(res) {
    if (res && res.avatar) {
      cachedAiAvatar = res.avatar;
      sessionStorage.setItem('ATKRIST_AI_AVATAR', cachedAiAvatar);
      renderManualEbook(currentEbookPage);
    }
  });
}

function toggleEbookFullscreen() {
  isEbookFullscreen = !isEbookFullscreen;
  renderManualEbook(currentEbookPage);
}

function createEl(tag, cls, txt) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (txt !== undefined) el.textContent = txt;
  return el;
}

function buildTopAiHeader(boldText, speechText) {
  const topWrap = createEl('div', 'ebook-ai-top');
  const barRow = createEl('div', 'ebook-top-bar');
  const lbl = createEl('span', '', 'คู่มือการใช้งานระบบ (Interactive E-Book)');
  lbl.style.cssText = 'font-size:13px; font-weight:bold; color:#94a3b8;';
  const fsBtn = createEl('button', 'ebook-fs-btn', isEbookFullscreen ? 'ย่อกลับปกติ' : 'ขยายเต็มหน้าจอ');
  fsBtn.type = 'button';
  fsBtn.onclick = toggleEbookFullscreen;
  barRow.appendChild(lbl);
  barRow.appendChild(fsBtn);

  const banner = createEl('div', 'ai-banner-wrap');
  const box = createEl('div', 'ai-box');
  if (cachedAiAvatar) {
    const img = createEl('img', 'ai-avatar-img');
    img.src = cachedAiAvatar;
    img.alt = 'ATKRIST AI';
    box.appendChild(img);
  }

  const speech = createEl('div', 'ai-speech');
  if (boldText) {
    const b = createEl('b', '', boldText + ' ');
    b.style.color = '#fbbf24';
    speech.appendChild(b);
  }
  speech.appendChild(document.createTextNode(speechText));
  box.appendChild(speech);
  box.appendChild(createEl('span', 'ai-triangle', '▼'));
  banner.appendChild(box);

  topWrap.appendChild(barRow);
  topWrap.appendChild(banner);
  return topWrap;
}

function renderManualEbook(pageIdx) {
  const root = document.getElementById('ebook-manual-root');
  if (!root) return;
  const pages = window.EBOOK_PAGES || [];
  if (!pages.length) {
    root.innerHTML = '<div style="padding:24px; text-align:center; color:#4b4f56; font-weight:bold;">⏳ กำลังโหลดข้อมูลคู่มือการใช้งานระบบ...</div>';
    setTimeout(function() { renderManualEbook(pageIdx); }, 300);
    return;
  }
  if (!cachedAiAvatar) fetchAiAvatarOnce();

  currentEbookPage = Math.max(0, Math.min(pages.length - 1, Number(pageIdx) || 0));
  const page = pages[currentEbookPage];
  root.innerHTML = '';

  const shell = createEl('div', 'ebook-shell' + (isEbookFullscreen ? ' is-fullscreen' : ''));
  const aiBold = page.isCover ? 'สวัสดีครับ!' : page.title + ' —';
  const aiText = page.isCover ? 'ยินดีต้อนรับสู่คู่มือการใช้งานระบบบริหารจัดการทรัพย์สินออนไลน์ เลือกบทเรียนด้านล่างหรือกดเริ่มอ่านได้เลยครับ' : page.purpose;
  shell.appendChild(buildTopAiHeader(aiBold, aiText));

  const tocGrid = createEl('div', 'ebook-toc-grid');
  pages.forEach(function(p, idx) {
    const btn = createEl('button', 'ebook-toc-btn' + (idx === currentEbookPage ? ' active' : ''), p.tab);
    btn.type = 'button';
    btn.onclick = function() { renderManualEbook(idx); };
    tocGrid.appendChild(btn);
  });
  shell.appendChild(tocGrid);

  const body = createEl('div', 'ebook-body');
  if (page.isCover) {
    const cover = createEl('div', 'ebook-cover');
    const h1 = createEl('div', '', 'คู่มือการใช้งานระบบบริหารจัดการทรัพย์สินออนไลน์');
    h1.style.cssText = 'font-size:21px; font-weight:bold; margin-bottom:10px;';
    const sub = createEl('div', '', 'ATKRIST Fixed Asset Management Portal (ISO 55001 / 9001 / 27001 & TAS 16)');
    sub.style.cssText = 'font-size:13.5px; color:#cbd5e1; margin-bottom:20px;';
    const startBtn = createEl('button', 'ebook-ui-mock is-btn', '▶ เริ่มอ่านคู่มือ (หน้าที่ 1)');
    startBtn.type = 'button';
    startBtn.style.cssText = 'display:inline-flex; padding:0 28px; height:44px; font-size:14px; cursor:pointer;';
    startBtn.onclick = function() { renderManualEbook(1); };
    cover.appendChild(h1);
    cover.appendChild(sub);
    cover.appendChild(startBtn);
    body.appendChild(cover);
  } else {
    const listEl = createEl('div', 'ebook-callout-list');
    page.items.forEach(function(it, i) {
      const row = createEl('div', 'ebook-callout-row');
      const mock = createEl('div', 'ebook-ui-mock' + (it.isBtn ? ' is-btn' : ''));
      mock.appendChild(createEl('span', '', it.label));
      mock.appendChild(createEl('span', 'ebook-dot'));
      const rail = createEl('div', 'ebook-rail');
      rail.appendChild(createEl('div', 'ebook-line'));
      const badge = createEl('div', 'ebook-badge');
      badge.appendChild(createEl('span', 'ebook-num', String(i + 1)));
      badge.appendChild(createEl('span', '', it.desc));
      rail.appendChild(badge);
      row.appendChild(mock);
      row.appendChild(rail);
      listEl.appendChild(row);
    });
    body.appendChild(listEl);
    body.appendChild(createEl('div', 'ebook-steps', page.steps));
  }
  shell.appendChild(body);

  const footer = createEl('div', 'ebook-footer');
  const prevBtn = createEl('button', 'ebook-nav-btn', '◀ หน้าก่อนหน้า');
  prevBtn.disabled = currentEbookPage === 0;
  prevBtn.onclick = function() { renderManualEbook(currentEbookPage - 1); };
  const pageInd = createEl('span', '', 'หน้า ' + (currentEbookPage + 1) + ' จาก ' + pages.length);
  pageInd.style.cssText = 'font-weight:bold; color:#cbd5e1; font-size:13.5px;';
  const nextBtn = createEl('button', 'ebook-nav-btn', 'หน้าถัดไป ▶');
  nextBtn.disabled = currentEbookPage === pages.length - 1;
  nextBtn.onclick = function() { renderManualEbook(currentEbookPage + 1); };
  footer.appendChild(prevBtn);
  footer.appendChild(pageInd);
  footer.appendChild(nextBtn);
  shell.appendChild(footer);
  root.appendChild(shell);
}
