window.BegemotImporters = (() => {
  const ALLOWED = new Set(['P','BR','B','STRONG','I','EM','U','S','DEL','SUP','SUB','H1','H2','H3','H4','H5','H6',
    'UL','OL','LI','BLOCKQUOTE','HR','DIV','SPAN','A','TABLE','THEAD','TBODY','TR','TD','TH']);
  const DROP = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','IMG','SVG','FORM','INPUT','BUTTON','NOSCRIPT','LINK','META']);

  function sanitizeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    function clean(node) {
      for (const ch of [...node.childNodes]) {
        if (ch.nodeType === 1) {
          if (DROP.has(ch.tagName) || ch.hasAttribute('onclick') || ch.hasAttribute('style')) {
            ch.replaceWith(document.createTextNode(ch.textContent || ''));
            continue;
          }
          if (!ALLOWED.has(ch.tagName)) {
            clean(ch);
            const frag = document.createDocumentFragment();
            while (ch.firstChild) frag.appendChild(ch.firstChild);
            ch.replaceWith(frag);
            continue;
          }
          for (const attr of [...ch.attributes]) {
            if (!['href', 'title'].includes(attr.name.toLowerCase())) ch.removeAttribute(attr);
            if (attr.name.toLowerCase() === 'href' && !/^https?:\/\//i.test(attr.value)) ch.removeAttribute('href');
          }
          clean(ch);
        } else if (ch.nodeType === 8) ch.remove();
      }
    }
    clean(doc.body);
    return doc.body.innerHTML;
  }

  function normalizeTextHtml(html) {
    return sanitizeHtml(html)
      .replace(/(&nbsp;|\u00A0)+/g, ' ')
      .replace(/([>\n]) +/g, '$1')
      .replace(/^ +/gm, '')
      .replace(/ +\n/g, '\n')
      .replace(/\r/g, '');
  }

  async function inflateRaw(bytes) {
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter();
    w.write(bytes);
    w.close();
    return new Uint8Array(await new Response(ds.readable).arrayBuffer());
  }

  async function readZipEntry(buf, wanted) {
    const dv = new DataView(buf.buffer || buf, buf.byteOffset || 0, buf.byteLength);
    let eocd = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('not a zip');
    const count = dv.getUint16(eocd + 10, true);
    let cd = dv.getUint32(eocd + 16, true);
    const dec = new TextDecoder('utf-8');
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(cd, true) !== 0x02014b50) throw new Error('bad central header');
      const method = dv.getUint16(cd + 10, true);
      const csize = dv.getUint32(cd + 20, true);
      const nameLen = dv.getUint16(cd + 28, true);
      const extraLen = dv.getUint16(cd + 30, true);
      const commentLen = dv.getUint16(cd + 32, true);
      const localOff = dv.getUint32(cd + 42, true);
      const name = dec.decode(buf.subarray(cd + 46, cd + 46 + nameLen));
      cd += 46 + nameLen + extraLen + commentLen;
      if (name !== wanted) continue;
      if (dv.getUint32(localOff, true) !== 0x04034b50) throw new Error('bad local header');
      const lName = dv.getUint16(localOff + 26, true);
      const lExtra = dv.getUint16(localOff + 28, true);
      const start = localOff + 30 + lName + lExtra;
      const raw = buf.subarray(start, start + csize);
      return method === 8 ? await inflateRaw(raw) : raw;
    }
    throw new Error('entry not found: ' + wanted);
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const kids = (el, name) => [...el.children].filter(c => c.localName === name);
  const kid = (el, name) => kids(el, name)[0] || null;

  function docxRunToHtml(run) {
    let inner = '';
    for (const ch of run.childNodes) {
      if (ch.nodeType !== 1) continue;
      const tag = ch.localName;
      if (tag === 't') inner += escapeHtml(ch.textContent || '');
      else if (tag === 'tab') inner += ' ';
      else if (tag === 'br' || tag === 'cr') inner += '<br>';
    }
    if (!inner) return '';
    const rPr = kid(run, 'rPr');
    const props = [];
    if (rPr) {
      const has = name => {
        const el = kid(rPr, name);
        return el && el.getAttribute('w:val') !== '0' && el.getAttribute('w:val') !== 'false';
      };
      if (has('b')) props.push('b');
      if (has('i')) props.push('i');
      if (has('u')) props.push('u');
      if (has('strike') || has('dstrike')) props.push('s');
      const va = kid(rPr, 'vertAlign');
      if (va) {
        const v = va.getAttribute('w:val');
        if (v === 'superscript') props.push('sup');
        else if (v === 'subscript') props.push('sub');
      }
    }
    for (const p of props.reverse()) inner = `<${p}>${inner}</${p}>`;
    return inner;
  }

  function docxParaToHtml(p) {
    const pPr = kid(p, 'pPr');
    const style = pPr && kid(pPr, 'pStyle');
    const val = style ? (style.getAttribute('w:val') || '') : '';
    let tag = 'p';
    const hm = val.match(/^Heading([1-4])$/i);
    if (hm) tag = 'h' + Math.min(4, parseInt(hm[1], 10));
    else if (/^Title$/i.test(val)) tag = 'h1';
    let inner = '';
    for (const ch of p.childNodes) {
      if (ch.nodeType === 1 && ch.localName === 'r') inner += docxRunToHtml(ch);
      else if (ch.nodeType === 1 && ch.localName === 'hyperlink') {
        for (const r of kids(ch, 'r')) inner += docxRunToHtml(r);
      }
    }
    return inner.trim() ? `<${tag}>${inner}</${tag}>` : '';
  }

  function docxXmlToHtml(xmlText) {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('bad xml');
    const body = kid(doc.documentElement, 'body');
    if (!body) throw new Error('no body');
    let out = '';
    for (const ch of body.children) {
      if (ch.localName === 'p') out += docxParaToHtml(ch);
      else if (ch.localName === 'tbl') {
        const rows = kids(ch, 'tr').map(tr =>
          '<tr>' + kids(tr, 'tc').map(tc =>
            '<td>' + kids(tc, 'p').map(p => docxParaToHtml(p)).join('') + '</td>'
          ).join('') + '</tr>'
        ).join('');
        out += `<table>${rows}</table>`;
      }
    }
    return out;
  }

  async function importDocx(file) {
    const buf = await file.arrayBuffer();
    const xml = await readZipEntry(new Uint8Array(buf), 'word/document.xml');
    return normalizeTextHtml(docxXmlToHtml(new TextDecoder('utf-8').decode(xml)));
  }

  return { importDocx, sanitizeHtml, normalizeTextHtml };
})();
