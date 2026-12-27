window.BegemotAnalyzer = (() => {
  const LEX = window.BegemotLexicons;
  const I18N = window.BegemotI18n;

  const CLASS_PRIORITY = {
    punct: 100, spell: 90, cliche: 75, repeat: 70, person: 62,
    metaphor: 56, parcel: 52, sound: 47, epithet: 30
  };
  const CLASS_LABEL_KEY = {
    punct: 'doublePunct', spell: 'misspellings', cliche: 'cliches', repeat: 'repetitions',
    person: 'personification', metaphor: 'metaphors', parcel: 'parcelation',
    sound: 'soundWriting', epithet: 'epithets'
  };

  const cache = { hunspell: {}, regex: {} };
  const assetUrl = p => new URL(p, document.baseURI).href;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordBoundary = s => `(?<![\\p{L}\\p{N}])${s}(?![\\p{L}\\p{N}])`;
  const rx = (pattern, flags='giu') => new RegExp(pattern, flags);
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));

  function getRegex(key, build) {
    if (!cache.regex[key]) cache.regex[key] = build();
    return cache.regex[key];
  }

  async function decompressGzip(buf) {
    const ds = new DecompressionStream('gzip');
    const w = ds.writable.getWriter();
    w.write(buf);
    w.close();
    return new Response(ds.readable).arrayBuffer();
  }

  async function getHunspell(lang) {
    if (!cache.hunspell[lang]) {
      cache.hunspell[lang] = (async () => {
        const hunspellUrl = assetUrl('hunspell/index.js');
        const { createHunspellFromStrings } = await import(hunspellUrl);
        const [aff, gz] = await Promise.all([
          fetch(assetUrl(`dicts/${lang}.aff`)).then(r => {
            if (!r.ok) throw new Error('aff failed');
            return r.text();
          }),
          fetch(assetUrl(`dicts/${lang}.dic.gz`)).then(r => {
            if (!r.ok) throw new Error('dic failed');
            return r.arrayBuffer();
          }).then(decompressGzip)
        ]);
        const dic = new TextDecoder('utf-8').decode(gz);
        const hs = await createHunspellFromStrings(aff, dic);
        for (const w of LEX[lang].extraDictWords) {
          try { hs.addWord(w); } catch (_) {}
        }
        return hs;
      })();
    }
    return cache.hunspell[lang];
  }

  function collectSegments(rootEl) {
    const BLOCK = /^(P|DIV|H[1-6]|LI|BLOCKQUOTE|TR|PRE|SECTION|ARTICLE|TABLE)$/;
    const segs = [];
    let pos = 0;
    const pushSep = () => { segs.push({ separator: '\n', start: pos, end: pos + 1 }); pos++; };
    function visit(node) {
      if (node.nodeType === 3) {
        const text = node.nodeValue;
        if (text) { segs.push({ node, text, start: pos, end: pos + text.length }); pos += text.length; }
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.tagName;
      if (tag === 'BR') { pushSep(); return; }
      const isBlock = BLOCK.test(tag);
      if (isBlock && segs.length) pushSep();
      for (const ch of node.childNodes) visit(ch);
      if (isBlock) pushSep();
    }
    visit(rootEl);
    return { segs, full: segs.map(s => s.separator || s.text).join('') };
  }

  function detectLanguage(full) {
    const cyr = (full.match(/\p{Script=Cyrillic}/gu) || []).length;
    const lat = (full.match(/\p{Script=Latin}/gu) || []).length;
    const letters = (full.match(/\p{L}/gu) || []).length;
    const other = letters - cyr - lat;
    if (letters < 20) return 'short';
    if (other > (cyr + lat) * 0.18) return 'unsupported';
    const ruStop = new Set(LEX.ru.stopwords), enStop = new Set(LEX.en.stopwords);
    const tokens = (full.match(/\p{L}+/gu) || []).map(w => w.toLowerCase());
    const ruHits = tokens.filter(w => ruStop.has(w)).length;
    const enHits = tokens.filter(w => enStop.has(w)).length;
    const ukr = (full.match(/[іїєґІЇЄҐ]/g) || []).length;
    const accents = (full.match(/[äöüßáéíóúñçàèìòùâêîôû]/gi) || []).length;
    if (cyr >= lat) {
      if (ukr >= 2 && ukr / Math.max(1, cyr) > 0.012) return 'unsupported';
      if (tokens.length >= 10 && ruHits === 0 && enHits === 0) return 'unsupported';
      if (Math.abs(cyr - lat) < letters * 0.12 && enHits > ruHits * 2) return 'en';
      return 'ru';
    }
    if (accents >= 2 && accents / Math.max(1, lat) > 0.015) return 'unsupported';
    if (tokens.length >= 10 && enHits === 0 && ruHits === 0) return 'unsupported';
    if (Math.abs(cyr - lat) < letters * 0.12 && ruHits > enHits * 2) return 'ru';
    return 'en';
  }

  function getWords(full) {
    const list = [];
    for (const m of full.matchAll(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)) {
      list.push({ text: m[0], lower: m[0].toLowerCase(), start: m.index, end: m.index + m[0].length });
    }
    return list;
  }

  function getSentences(full) {
    const out = [];
    const re = /[^\n.!?…]+(?:[.!?…]+|$)/gu;
    for (const m of full.matchAll(re)) {
      const raw = m[0];
      const trimmed = raw.replace(/^\s+/, '');
      const start = m.index + (raw.length - trimmed.length);
      const text = trimmed.trimEnd();
      if (!text) continue;
      const end = start + text.length;
      const wc = (text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || []).filter(w => /\p{L}/u.test(w)).length;
      out.push({ start, end, text, words: wc, trimmed: text.replace(/^[\s«"“'()\[\]—–-]+/, '') });
    }
    return out;
  }

  function addRange(ranges, start, end, cls, uiLang, extraTitles = [], maxEnd = 0) {
    if (end <= start) return;
    if (maxEnd) { start = clamp(start, 0, maxEnd); end = clamp(end, 0, maxEnd); }
    if (end <= start) return;
    const label = I18N[uiLang][CLASS_LABEL_KEY[cls]];
    ranges.push({ start, end, cls, priority: CLASS_PRIORITY[cls], title: [label, ...extraTitles].filter(Boolean).join(' · ') });
  }

  function matchClichés(full, lang, ranges, uiLang) {
    const phrases = LEX[lang].cliches;
    let count = 0;
    for (const phrase of phrases) {
      const key = `${lang}:${phrase}`;
      const re = getRegex('cliche:' + key, () => rx(wordBoundary(esc(phrase).replace(/\\?\s+/g, '\\s+'))));
      for (const m of full.matchAll(re)) {
        count++;
        addRange(ranges, m.index, m.index + m[0].length, 'cliche', uiLang);
      }
    }
    return count;
  }

  function matchRepetitions(full, words, lang, ranges, uiLang, stop) {
    const minLen = lang === 'ru' ? 4 : 3;
    const counts = new Map();
    const positions = new Map();
    for (const w of words) {
      if (w.lower.length < minLen) continue;
      if (!new RegExp(`^[\\p{Script=${lang === 'ru' ? 'Cyrillic' : 'Latin'}}]+$`, 'u').test(w.lower)) continue;
      if (stop.has(w.lower)) continue;
      counts.set(w.lower, (counts.get(w.lower) || 0) + 1);
      if (!positions.has(w.lower)) positions.set(w.lower, []);
      positions.get(w.lower).push(w);
    }
    const contentTotal = [...counts.values()].reduce((a, b) => a + b, 0);
    const threshold = Math.max(4, Math.ceil(contentTotal * 0.014));
    const excessive = [];
    for (const [w, n] of counts) {
      if (n >= threshold) {
        for (const p of positions.get(w)) excessive.push({ start: p.start, end: p.end, lower: w, kind: 'freq' });
      }
      // local cluster: 3+ occurrences within any 110-word window
      const ps = positions.get(w);
      for (let i = 0; i + 2 < ps.length; i++) {
        const spanWords = Math.max(1, Math.round((ps[i + 2].start - ps[i].start) / 6));
        if (ps[i + 2].start - ps[i].start < 650 && spanWords <= 110) {
          for (let j = i; j <= i + 2; j++) excessive.push({ start: ps[j].start, end: ps[j].end, lower: w, kind: 'cluster' });
        }
      }
    }
    const seen = new Set();
    let count = 0;
    for (const e of excessive) {
      const key = e.start + ':' + e.lower;
      if (seen.has(key)) continue;
      seen.add(key);
      count++;
      addRange(ranges, e.start, e.end, 'repeat', uiLang);
    }
    // immediate duplicate words
    const dupRe = getRegex('dup:' + lang, () => rx(wordBoundary('(\\p{L}{2,})') + '\\s+\\1'));
    for (const m of full.matchAll(dupRe)) {
      count++;
      addRange(ranges, m.index, m.index + m[0].length, 'repeat', uiLang);
    }
    return count;
  }

  function matchSimilesAndMetaphors(full, lang, sentences, ranges, uiLang) {
    const L = LEX[lang];
    const simileRe = getRegex('simile:' + lang, () =>
      rx(wordBoundary(`(?:${L.simileMarkers.map(x => esc(x).replace(/ +/g, '\\s+')).join('|')})`))
    );
    let count = 0;
    const stop = new Set(L.stopwords);
    for (const s of sentences) {
      const seg = full.slice(s.start, s.end);
      for (const m of seg.matchAll(simileRe)) {
        let after = seg.slice(m.index + m[0].length);
        const m2 = after.match(/^\s+(?:[\p{L}\p{N}]+[\s-]+){0,5}[\p{L}\p{N}]+/u);
        if (!m2) continue;
        const phrase = m2[0].trim();
        const wordsHere = phrase.split(/[\s-]+/).filter(w => w.length >= 3 && !stop.has(w.toLowerCase()));
        if (!wordsHere.length && lang === 'en') continue;
        if (lang === 'ru' && /^(же|бы|то|ли|все|всё|никогда|теперь|тут|там|снова|опять)$/i.test(wordsHere[0] || '')) continue;
        const start = s.start + m.index;
        const end = start + m[0].length + m2[0].length;
        count++;
        addRange(ranges, start, end, 'metaphor', uiLang);
      }
    }
    const metRe = getRegex('metaphor:' + lang, () => rx(wordBoundary(`(?:${L.metaphorFrames.join('|')})`)));
    const added = new Set();
    for (const m of full.matchAll(metRe)) {
      const k = m.index + ':' + m[0].length;
      if (added.has(k)) continue;
      added.add(k);
      count++;
      addRange(ranges, m.index, m.index + m[0].length, 'metaphor', uiLang);
    }
    return count;
  }

  function matchPersonification(full, lang, sentences, ranges, uiLang) {
    const L = LEX[lang];
    const re = getRegex('person:' + lang, () =>
      rx(wordBoundary(`(?:${L.inanimate.map(esc).join('|')})\\s+(?:\\p{L}+\\s+){0,2}(?:${L.animateVerbs.join('|')})`), 'giu')
    );
    let count = 0;
    for (const s of sentences) {
      const seg = full.slice(s.start, s.end);
      for (const m of seg.matchAll(re)) {
        count++;
        addRange(ranges, s.start + m.index, s.start + m.index + m[0].length, 'person', uiLang);
      }
    }
    return count;
  }

  function hasVerb(text, lang) {
    if (lang === 'ru') {
      return /\b[\p{Script=Cyrillic}]{3,}(?:лся|лась|лись|ется|ются|ится|ятся|ть|ли|ла|ло|ет|ют|ут|ат|ят|ит)\b/iu.test(text);
    }
    return /\b(?:is|am|are|was|were|be|been|has|have|had|do|does|did|can|could|will|would|shall|should|may|might|must|[\p{Script=Latin}]{2,}(?:ed|ing))\b/iu.test(text)
      || /\b(?:came|went|said|told|knew|saw|felt|took|gave|made|ran|rose|fell|stood|sat|looked|turned|opened|closed|whispered|smiled|walked)\b/iu.test(text);
  }

  function matchParcelation(sentences, lang, ranges, uiLang) {
    const starters = new Set(LEX[lang].parcelStarters);
    let count = 0;
    for (let i = 1; i < sentences.length; i++) {
      const cur = sentences[i], prev = sentences[i - 1];
      if (prev.words < 7 || cur.words === 0) continue;
      const first = cur.trimmed.split(/[\s,;:—–-]+/)[0]?.toLowerCase() || '';
      const verb = hasVerb(cur.text, lang);
      const veryShort = cur.words <= (lang === 'ru' ? 2 : 2);
      const shortPhrase = cur.words <= 3 && !verb && starters.has(first);
      const adverbial = cur.words <= 4 && !verb && starters.has(first) && /^(?:и|а|но|да|же|only|just|still|even|almost|perhaps|maybe|suddenly|then)/i.test(first);
      if (!veryShort && !shortPhrase && !adverbial) continue;
      if (/^[«"“']/.test(cur.trimmed) && cur.words <= 2) continue;
      count++;
      addRange(ranges, cur.start, cur.end, 'parcel', uiLang);
    }
    return count;
  }

  function matchSoundWriting(full, lang, sentences, ranges, uiLang) {
    const L = LEX[lang];
    const onomRe = getRegex('onom:' + lang, () => rx(wordBoundary(`(?:${L.soundWords.map(esc).join('|')})`)));
    const added = new Set();
    let count = 0;
    for (const m of full.matchAll(onomRe)) {
      const k = m.index + ':' + m[0].length;
      if (added.has(k)) continue;
      added.add(k);
      count++;
      addRange(ranges, m.index, m.index + m[0].length, 'sound', uiLang);
    }
    // alliteration: 3+ consecutive words with the same initial consonant
    const consonants = lang === 'ru' ? 'бвгджзйклмнпрстфхцчшщ' : 'bcdfghjklmnpqrstvwxz';
    for (const s of sentences) {
      const seg = full.slice(s.start, s.end);
      const ws = [...seg.matchAll(/[\p{L}]{3,}/gu)].map(m => ({ text: m[0], index: m.index }));
      let run = [];
      const flush = () => {
        if (run.length >= 3 && !added.has('allit:' + run[0].index)) {
          const start = s.start + run[0].index;
          const end = s.start + run[run.length - 1].index + run[run.length - 1].text.length;
          added.add('allit:' + run[0].index);
          count++;
          addRange(ranges, start, end, 'sound', uiLang);
        }
        run = [];
      };
      for (let i = 0; i < ws.length; i++) {
        const c = ws[i].text[0].toLowerCase();
        const gap = i === 0 ? 99 : ws[i].index - (ws[i - 1].index + ws[i - 1].text.length);
        if (consonants.includes(c) && gap <= 2 && (run.length === 0 || run[0].text[0].toLowerCase() === c)) {
          run.push(ws[i]);
        } else {
          flush();
          if (consonants.includes(c)) run.push(ws[i]);
        }
      }
      flush();
    }
    return count;
  }

  function matchEpithets(full, lang, sentences, ranges, uiLang) {
    const L = LEX[lang];
    const re = getRegex('epithet:' + lang, () =>
      rx(wordBoundary(`(?:${L.expressiveAdjs.map(esc).join('|')})\\s+(?:\\p{L}[\\s-]+){0,1}\\p{L}{3,}`))
    );
    let count = 0;
    for (const s of sentences) {
      const seg = full.slice(s.start, s.end);
      for (const m of seg.matchAll(re)) {
        count++;
        addRange(ranges, s.start + m.index, s.start + m.index + m[0].length, 'epithet', uiLang);
      }
    }
    return count;
  }

  function matchPunctuation(full, ranges, uiLang) {
    let count = 0;
    for (const m of full.matchAll(/[ \t\u00A0]{2,}/g)) {
      count++;
      addRange(ranges, m.index, m.index + m[0].length, 'punct', uiLang);
    }
    for (const m of full.matchAll(/([,;:!?\-])\1+/g)) {
      count++;
      addRange(ranges, m.index, m.index + m[0].length, 'punct', uiLang);
    }
    return count;
  }

  async function matchSpelling(full, words, lang, ranges, uiLang) {
    const hs = await getHunspell(lang);
    const script = lang === 'ru' ? 'Cyrillic' : 'Latin';
    const okRe = new RegExp(`^[\\p{Script=${script}}]+(?:['’-][\\p{Script=${script}}]+)*$`, 'u');
    const stop = new Set(LEX[lang].stopwords);
    const extra = new Set(LEX[lang].extraDictWords);
    const candidates = new Map();
    for (const w of words) {
      const t = w.text;
      if (t.length < 3 || /\d/.test(t)) continue;
      if (!okRe.test(t) && !t.includes('-')) continue;
      if (extra.has(t.toLowerCase()) || stop.has(t.toLowerCase())) continue;
      if (/^[A-ZА-ЯЁ]{2,5}$/u.test(t)) continue;
      if (!candidates.has(t)) candidates.set(t, []);
      candidates.get(t).push(w);
    }
    const verdict = new Map();
    for (const [t, occ] of candidates) {
      let good = false;
      if (t.includes('-')) {
        good = t.split(/['’-]/).filter(Boolean).every(part => part.length < 3 || hs.testSpelling(part));
      } else {
        try { good = hs.testSpelling(t); } catch (_) { good = true; }
      }
      if (good) continue;
      let suggestion = '';
      if (t.length <= 25 && verdict.size < 300) {
        try { suggestion = (hs.getSpellingSuggestions(t) || []).slice(0, 3).join(', '); } catch (_) {}
      }
      for (const o of occ) {
        verdict.set(o.start, suggestion);
        addRange(ranges, o.start, o.end, 'spell', uiLang,
          suggestion ? [`${I18N[uiLang].unknownWord}: ${suggestion}`] : []);
      }
    }
    return verdict.size;
  }

  function computeRhythm(sentences) {
    const lens = sentences.map(s => s.words).filter(n => n >= 2);
    if (lens.length < 2) return { score: 50, cv: 0, mean: lens[0] || 0, count: lens.length };
    const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
    const variance = lens.reduce((a, b) => a + (b - mean) ** 2, 0) / lens.length;
    const sd = Math.sqrt(variance);
    const cv = sd / Math.max(1, mean);
    let score = 100 * Math.exp(-Math.pow(Math.max(0, cv - 0.22) / 0.62, 1.55));
    if (mean > 40) score -= Math.min(25, (mean - 40) * 0.6);
    if (mean < 5) score -= 12;
    return { score: Math.round(clamp(score, 0, 100)), cv: +cv.toFixed(2), mean: +mean.toFixed(1), count: lens.length };
  }

  function computeOverall(stats, rhythm, words, sentences, full, lang) {
    const n = Math.max(1, words.length);
    const spellRate = stats.misspellings / n;
    const punctRate = stats.punctErrors / Math.max(1, sentences.length);
    const repRate = stats.repetitions / n;
    const unique = new Set(words.filter(w => /\p{L}/u.test(w.text)).map(w => w.lower)).size;
    const rootTTR = unique / Math.sqrt(Math.max(1, words.filter(w => /\p{L}/u.test(w.text)).length));
    const lexScore = clamp((rootTTR - 6.5) / 7.5, 0, 1);
    const connRe = getRegex('conn:' + lang, () => rx(wordBoundary(`(?:${LEX[lang].connectives.map(esc).join('|')})`)));
    const connCount = (full.match(connRe) || []).length;
    const connDensity = connCount / n * 1000;
    const connScore = clamp(1 - Math.abs(connDensity - 10) / 22, 0, 1);
    const paraCount = (full.match(/\n\s*\n/g) || []).length + 1;
    const paraScore = paraCount >= 2 ? clamp(1 - Math.abs(sentences.length / paraCount - 4) / 12, 0.3, 1) : 0.55;

    let raw =
      0.24 * (rhythm.score / 100) +
      0.24 * lexScore +
      0.16 * connScore +
      0.12 * paraScore +
      0.24 * clamp(1 - (spellRate * 9 + punctRate * 0.55 + repRate * 7), 0, 1);
    if (words.length < 30) raw = Math.min(raw, 0.42);
    return { level: Math.round(clamp(raw * 5, 0, 5)), rootTTR: +rootTTR.toFixed(1), connDensity: +connDensity.toFixed(1) };
  }

  function applyHighlights(rootEl, segs, ranges, uiLang) {
    const len = segs.length ? segs[segs.length - 1].end : 0;
    const marks = new Array(len).fill(null);
    for (const r of ranges) {
      const s = clamp(r.start, 0, len), e = clamp(r.end, 0, len);
      const mark = { cls: r.cls, priority: r.priority, title: r.title, all: new Set([r.title]) };
      for (let i = s; i < e; i++) {
        const prev = marks[i];
        if (!prev || mark.priority > prev.priority) {
          if (prev) for (const t of prev.all) mark.all.add(t);
          marks[i] = mark;
        } else if (prev !== mark) {
          prev.all.add(r.title);
        }
      }
    }
    const bounds = new Set([0, len]);
    for (let i = 1; i < len; i++) {
      if (marks[i] !== marks[i - 1]) bounds.add(i);
    }
    const cuts = [...bounds].sort((a, b) => a - b);
    for (const seg of segs) {
      if (seg.separator) continue;
      const inside = cuts.filter(c => c > seg.start && c < seg.end);
      const pieces = [{ node: seg.node, start: seg.start }];
      let cur = seg.node, segPos = seg.start;
      for (const cut of inside) {
        const local = cut - segPos;
        if (local > 0 && local < cur.nodeValue.length) cur = cur.splitText(local);
        pieces.push({ node: cur, start: cut });
        segPos = cut;
      }
      for (const p of pieces) {
        const m = marks[p.start];
        if (!m || p.node.nodeType !== 3 || !p.node.nodeValue) continue;
        const span = document.createElement('span');
        span.className = 'hl-' + m.cls;
        span.title = [...m.all].join(' · ');
        p.node.parentNode.insertBefore(span, p.node);
        span.appendChild(p.node);
      }
    }
  }

  function stripHighlights(rootEl) {
    for (const sp of [...rootEl.querySelectorAll('span[class^="hl-"]')]) {
      const parent = sp.parentNode;
      while (sp.firstChild) parent.insertBefore(sp.firstChild, sp);
      parent.removeChild(sp);
    }
    rootEl.normalize();
  }

  async function analyze(rootEl, uiLang, forcedLang = null) {
    stripHighlights(rootEl);
    const { segs, full } = collectSegments(rootEl);
    const plain = full.replace(/\n/g, ' ');
    const words = getWords(full);
    const wordCount = words.filter(w => /\p{L}/u.test(w.text)).length;
    const sentences = getSentences(full);
    const detected = forcedLang || detectLanguage(full);
    if (detected === 'short' || (detected !== 'ru' && detected !== 'en')) {
      return { error: detected === 'short' ? 'shortText' : 'unsupportedLang', detected, wordCount };
    }
    const lang = detected;
    const ranges = [];
    const stop = new Set(LEX[lang].stopwords);

    const cliches = matchClichés(full, lang, ranges, uiLang);
    const repetitions = matchRepetitions(full, words, lang, ranges, uiLang, stop);
    const metaphors = matchSimilesAndMetaphors(full, lang, sentences, ranges, uiLang);
    const personifications = matchPersonification(full, lang, sentences, ranges, uiLang);
    const parcelations = matchParcelation(sentences, lang, ranges, uiLang);
    const soundWriting = matchSoundWriting(full, lang, sentences, ranges, uiLang);
    const epithets = matchEpithets(full, lang, sentences, ranges, uiLang);
    const punctErrors = matchPunctuation(full, ranges, uiLang);
    const misspellings = await matchSpelling(full, words, lang, ranges, uiLang);

    const tropes = {
      metaphors, personifications, parcelations, soundWriting, epithets
    };
    const tropeTotal = Object.values(tropes).reduce((a, b) => a + b, 0);
    const per1000 = n => +(wordCount ? n / wordCount * 1000 : 0).toFixed(1);
    const stats = {
      wordCount,
      charsWithSpaces: plain.length,
      charsWithoutSpaces: plain.replace(/\s/g, '').length,
      sentenceCount: sentences.length,
      cliches,
      repetitions,
      clicheDensity: per1000(cliches),
      repDensity: per1000(repetitions),
      combinedDensity: per1000(cliches + repetitions),
      tropes,
      tropeTotal,
      tropeDensity: per1000(tropeTotal),
      tropeDensities: Object.fromEntries(Object.entries(tropes).map(([k, v]) => [k, per1000(v)])),
      misspellings,
      punctErrors,
      mistakes: misspellings + punctErrors,
      truncated: null
    };
    stats.rhythm = computeRhythm(sentences);
    stats.overall = computeOverall(stats, stats.rhythm, words, sentences, full, lang);
    stats.lang = lang;

    applyHighlights(rootEl, segs, ranges, uiLang);
    return stats;
  }

  return { analyze, detectLanguage, stripHighlights, getHunspell, CLASS_LABEL_KEY };
})();
