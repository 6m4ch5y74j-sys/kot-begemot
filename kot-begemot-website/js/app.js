(() => {
  const I = () => window.BegemotI18n[uiLang];
  const LEX = window.BegemotLexicons;
  const A = window.BegemotAnalyzer;
  const IMP = window.BegemotImporters;
  const C = window.BegemotCommentary;
  let uiLang = 'ru';
  let forcedLang = null;
  let lastStats = null;
  let stampTimer = null;
  let stampPlayed = false;
  let runId = 0;

  const $ = id => document.getElementById(id);
  const editorEl = $('editorEl'), statusEl = $('statusEl'), metricsEl = $('metricsEl');
  const commentarySectionEl = $('commentarySectionEl'), stampZoneEl = $('stampZoneEl');
  const stampToolEl = $('stampToolEl'), stampMarkEl = $('stampMarkEl');
  const analyzeBtn = $('analyzeBtn'), langBadgeEl = $('langBadgeEl');
  const docxInput = $('docxInput');

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fmt(n) { return Number(n).toLocaleString(uiLang === 'ru' ? 'ru-RU' : 'en-US'); }

  function setStatus(msg, busy = true) {
    statusEl.hidden = !msg;
    statusEl.innerHTML = msg ? `<span class="loading-dots"></span><span>${msg}</span>` : '';
    analyzeBtn.disabled = busy && Boolean(msg);
    analyzeBtn.classList.toggle('busy', busy);
  }

  function applyI18n() {
    document.documentElement.lang = uiLang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      const val = I()[key];
      if (val == null) return;
      if (el.dataset.i18nAttr === 'placeholder') el.setAttribute('placeholder', val);
      else el.textContent = val;
    });
    $('titleEl').textContent = window.BegemotI18n.ru.title;
    $('btnRu').classList.toggle('active', uiLang === 'ru');
    $('btnEn').classList.toggle('active', uiLang === 'en');
    renderLangBadge(lastStats);
    if (lastStats) { renderMetrics(lastStats); renderCommentary(lastStats); }
  }

  function renderLangBadge(stats) {
    if (!stats || !stats.lang) { langBadgeEl.hidden = true; return; }
    langBadgeEl.hidden = false;
    langBadgeEl.textContent = stats.lang === 'ru' ? I().langDetected : I().langDetectedEn;
  }

  function renderRing(el, density) {
    const pct = Math.min(1, density / 55);
    const CIRC = 2 * Math.PI * 42;
    el.innerHTML = `
      <svg viewBox="0 0 110 110" class="ring-svg" aria-hidden="true">
        <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#c0392b"/><stop offset="100%" stop-color="#7d1c14"/>
        </linearGradient></defs>
        <circle cx="55" cy="55" r="42" class="ring-bg"/>
        <circle cx="55" cy="55" r="42" class="ring-fg" stroke="url(#ringGrad)"
          stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC * (1 - pct)}"/>
      </svg>
      <div class="ring-value"><strong>${density.toFixed(1)}</strong><small>${I().perThousand}</small></div>`;
  }

  function renderTropeBar(el, stats) {
    const items = [
      { key: 'metaphors', cls: 'purple' },
      { key: 'personifications', cls: 'pink' },
      { key: 'parcelations', cls: 'blue' },
      { key: 'soundWriting', cls: 'blue2' },
      { key: 'epithets', cls: 'green' }
    ];
    const total = Math.max(1, stats.tropeTotal);
    const segs = items.map(it => {
      const n = stats.tropes[it.key];
      const h = (n / total * 100).toFixed(2);
      return `<div class="bar-seg seg-${it.cls}" style="height:${h}%"
        title="${I()[it.key]}: ${n}"></div>`;
    }).join('');
    el.innerHTML = `
      <div class="bar-wrap"><div class="bar-track">${segs}</div></div>
      <div class="bar-readout"><strong>${stats.tropeDensity.toFixed(1)}</strong><small>${I().perThousand}</small></div>`;
  }

  function renderRhythm(el, rhythm) {
    const score = rhythm.score;
    const angle = 180 - score * 1.8;
    el.innerHTML = `
      <svg viewBox="0 0 180 108" class="rhythm-svg" aria-hidden="true">
        <defs><linearGradient id="rhythmGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#3f8d4f"/>
          <stop offset="35%" stop-color="#9db248"/>
          <stop offset="65%" stop-color="#d98a2b"/>
          <stop offset="100%" stop-color="#b03024"/>
        </linearGradient></defs>
        <path d="M 14 96 A 76 76 0 0 1 166 96" fill="none" stroke="url(#rhythmGrad)"
          stroke-width="16" stroke-linecap="round"/>
        <g transform="rotate(${angle} 90 96)">
          <polygon points="90,19 85,96 95,96" fill="#3a2312" stroke="#f2e3c4" stroke-width="1"/>
          <circle cx="90" cy="96" r="6" fill="#8a5a2b" stroke="#f2e3c4" stroke-width="1.5"/>
        </g>
        <text x="90" y="72" text-anchor="middle" class="rhythm-num">${score}</text>
      </svg>
      <div class="rhythm-sub">${I().rhythmNote}</div>`;
  }

  function renderCandles(el, level) {
    let html = '<div class="candle-row">';
    for (let i = 0; i < 5; i++) {
      const lit = i < level;
      html += `<svg class="candle ${lit ? 'lit' : 'unlit'}" viewBox="0 0 26 54" aria-hidden="true">
        ${lit ? `<path class="flame" d="M13 2 C17 8 18 12 16 16 C15 18 11 18 10 16 C8 12 9 8 13 2 Z"/>` : ''}
        <line x1="13" y1="16" x2="13" y2="21" stroke="#4b341e" stroke-width="1.4"/>
        <rect x="8" y="21" width="10" height="27" rx="2" fill="${lit ? '#f4e4bd' : '#cfc2a8'}" stroke="#6d4c2a" stroke-width="1"/>
        <path d="M8 48 Q13 51 18 48" stroke="#8c622f" stroke-width="2" fill="none"/>
      </svg>`;
    }
    html += '</div>';
    html += `<div class="candles-readout"><strong>${level}</strong> / 5</div>`;
    html += `<div class="candles-sub">${I().candleNote}</div>`;
    el.innerHTML = html;
  }

  function renderMetrics(stats) {
    $('wordCountEl').textContent = fmt(stats.wordCount);
    $('charsWithEl').textContent = fmt(stats.charsWithSpaces);
    $('charsWithoutEl').textContent = fmt(stats.charsWithoutSpaces);
    $('mistakeCountEl').textContent = fmt(stats.mistakes);
    $('mistakeBreakdownEl').textContent = `${I().misspellings}: ${fmt(stats.misspellings)} · ${I().punctuation}: ${fmt(stats.punctErrors)}`;
    $('overviewCaptionEl').textContent = I().overviewCaption;
    $('legendCtn').innerHTML = Object.entries(A.CLASS_LABEL_KEY)
      .map(([cls, key]) => `<span class="legend-chip"><i class="swatch hl-${cls}"></i>${I()[key]}</span>`).join('');
    renderRing($('ringCtn'), stats.combinedDensity);
    renderTropeBar($('barCtn'), stats);
    renderRhythm($('rhythmCtn'), stats.rhythm);
    renderCandles($('candlesCtn'), stats.overall.level);
    $('ringNoteEl').textContent = `${I().cliches}: ${fmt(stats.cliches)} · ${I().repetitions}: ${fmt(stats.repetitions)}`;
    $('barNoteEl').textContent = `${I().tropes}: ${fmt(stats.tropeTotal)}`;
    if (stats.truncated) setStatus(I().tooLong, false);
  }

  function renderCommentary(stats) {
    const b = C[uiLang];
    const rhythmTier = stats.rhythm.score >= 75 ? 'good' : stats.rhythm.score >= 45 ? 'mid' : 'bad';
    const tropeTier = stats.tropeDensity > 28 ? 'overflow' : stats.tropeDensity >= 10 ? 'rich' : stats.tropeDensity >= 3 ? 'moderate' : 'scarce';
    const clicheTier = stats.combinedDensity > 22 ? 'swamp' : stats.combinedDensity >= 10 ? 'many' : stats.combinedDensity >= 3 ? 'some' : 'clean';
    $('commentOverallEl').textContent = pick(b.overall[stats.overall.level]);
    $('commentRhythmEl').textContent = pick(b.rhythm[rhythmTier]);
    $('commentTropesEl').textContent = pick(b.tropes[tropeTier]);
    $('commentClichesEl').textContent = pick(b.cliches[clicheTier]);
    $('commentAdviceEl').textContent = pick(b.advice);
  }

  function showResults() {
    metricsEl.hidden = false;
    commentarySectionEl.hidden = false;
    stampZoneEl.hidden = false;
  }
  function hideResults() {
    metricsEl.hidden = true;
    commentarySectionEl.hidden = true;
    stampZoneEl.hidden = true;
  }

  function resetStamp() {
    stampPlayed = false;
    stampToolEl.className = 'stamp-tool';
    stampMarkEl.className = 'stamp-mark';
    $('stampHintEl').hidden = false;
    $('resetStampBtn').hidden = true;
    if (stampTimer) { clearInterval(stampTimer); stampTimer = null; }
    stampTimer = setInterval(checkStamp, 350);
  }

  function checkStamp() {
    if (stampPlayed || commentarySectionEl.hidden) return;
    const rect = commentarySectionEl.getBoundingClientRect();
    if (window.scrollY > 30 && rect.top < window.innerHeight * 0.92) {
      playStamp();
    }
  }

  function playStamp() {
    stampPlayed = true;
    if (stampTimer) { clearInterval(stampTimer); stampTimer = null; }
    $('stampHintEl').hidden = true;
    stampToolEl.classList.add('stamp-drop');
    setTimeout(() => {
      stampMarkEl.classList.add('stamped');
      stampToolEl.classList.add('stamp-lift');
    }, 620);
    setTimeout(() => {
      stampToolEl.classList.remove('stamp-drop', 'stamp-lift');
      $('resetStampBtn').hidden = false;
    }, 1550);
  }

  async function runAnalysis(overrideLang = null) {
    const myRun = ++runId;
    const text = editorEl.textContent.trim();
    if (!text || text.length < 12) { setStatus(I().shortText, false); hideResults(); return; }
    setStatus(I().loadingDict, true);
    const toAnalyze = text.length > 120000;
    if (toAnalyze) {
      const walker = document.createTreeWalker(editorEl, NodeFilter.SHOW_TEXT);
      let left = 120000, n;
      while ((n = walker.nextNode())) {
        if (left <= 0) { n.nodeValue = ''; continue; }
        if (n.nodeValue.length > left) n.nodeValue = n.nodeValue.slice(0, left);
        left -= n.nodeValue.length;
      }
    }
    try {
      const stats = await A.analyze(editorEl, uiLang, overrideLang);
      if (myRun !== runId) return;
      if (stats.error) {
        setStatus(I()[stats.error], false);
        hideResults();
        return;
      }
      stats.truncated = toAnalyze;
      lastStats = stats;
      renderLangBadge(stats);
      renderMetrics(stats);
      renderCommentary(stats);
      showResults();
      setStatus(toAnalyze ? I().tooLong : '', false);
      resetStamp();
      checkStamp();
    } catch (err) {
      if (myRun !== runId) return;
      console.error('Analysis error', err);
      setStatus(I().docxError, false);
      hideResults();
    }
  }

  function setEditorHtml(html) {
    A.stripHighlights(editorEl);
    editorEl.innerHTML = IMP.normalizeTextHtml(html);
    editorEl.scrollTop = 0;
    runAnalysis();
  }

  function makeDust() {
    const ctn = $('dustLayer');
    for (let i = 0; i < 20; i++) {
      const d = document.createElement('span');
      d.className = 'mote';
      d.style.left = (Math.random() * 100).toFixed(2) + '%';
      d.style.top = (Math.random() * 100).toFixed(2) + '%';
      d.style.animationDuration = (11 + Math.random() * 16).toFixed(1) + 's';
      d.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's';
      d.style.width = d.style.height = (2 + Math.random() * 4).toFixed(1) + 'px';
      ctn.appendChild(d);
    }
  }

  function bindEvents() {
    $('btnRu').addEventListener('click', () => { uiLang = 'ru'; applyI18n(); if (lastStats) runAnalysis(); });
    $('btnEn').addEventListener('click', () => { uiLang = 'en'; applyI18n(); if (lastStats) runAnalysis(); });
    $('langSelect').addEventListener('change', e => { forcedLang = e.target.value || null; if (lastStats) runAnalysis(forcedLang); });
    analyzeBtn.addEventListener('click', () => runAnalysis(forcedLang));
    $('clearBtn').addEventListener('click', () => {
      editorEl.innerHTML = '';
      lastStats = null; hideResults(); setStatus('');
      editorEl.focus();
    });
    editorEl.addEventListener('paste', () => setTimeout(() => runAnalysis(forcedLang), 120));
    editorEl.addEventListener('blur', () => {
      if (editorEl.textContent.trim().length >= 30 && (!lastStats || editorEl.textContent.length !== lastStats.charsWithSpaces)) {
        runAnalysis(forcedLang);
      }
    });
    docxInput.addEventListener('change', async () => {
      const file = docxInput.files && docxInput.files[0];
      if (!file) return;
      setStatus(I().loadingDict, true);
      try {
        const html = await IMP.importDocx(file);
        setEditorHtml(html);
      } catch (err) {
        console.error('DOCX error', err);
        setStatus(I().docxError, false);
      }
      docxInput.value = '';
    });
    window.addEventListener('scroll', checkStamp, { passive: true });
    $('resetStampBtn').addEventListener('click', () => { resetStamp(); checkStamp(); });
  }

  makeDust();
  bindEvents();
  applyI18n();
  setStatus('', false);
})();
