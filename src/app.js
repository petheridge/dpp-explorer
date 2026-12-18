'use strict';
(function () {
  const PRISTINE = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
  const E = window.DPPEngine;
  const { esc, humanize, localName } = E;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');

  const st = {
    M: null, V: null, page: 'overview', sg: '', sel: null, dtab: 'overview',
    f: { q: '', mand: false, src: '', view: '', nested: false },
    codeScheme: null, errQ: '', exSel: 'tpl', exLabels: true,
    tpl: { views: new Set(['pub']), mand: false },
    chk: { text: '', auto: true, sg: '', views: new Set(), results: null },
    fileSel: null, B: null, diff: null, diffQ: '', diffArea: '', menu: false
  };

  /* ---------------- icons (inline, offline) ---------------- */
  const IP = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
    auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
    dots: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.6 2.6 14.4 0 17M12 3.5c-2.6 2.6-2.6 14.4 0 17"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.2v.3"/>',
    upload: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4.5 15v3.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V15"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 15v3.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V15"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r=".9" fill="currentColor"/><circle cx="4.8" cy="12" r=".9" fill="currentColor"/><circle cx="4.8" cy="17.5" r=".9" fill="currentColor"/>',
    braces: '<path d="M8.5 4H7.5a2 2 0 0 0-2 2v3.5L3.5 12l2 2.5V18a2 2 0 0 0 2 2h1M15.5 4h1a2 2 0 0 1 2 2v3.5l2 2.5-2 2.5V18a2 2 0 0 1-2 2h-1"/>',
    shield: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    diff: '<path d="M7 4v12M4 13l3 3 3-3M17 20V8M14 11l3-3 3 3"/>',
    folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h3.8l2 2h7.2a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    left: '<path d="M15 6l-6 6 6 6"/>',
    file: '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M14 3.5v5h5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
    save: '<path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'
  };
  let LIC = null; try { LIC = JSON.parse(($('#dpp-licences') || {}).textContent || 'null'); } catch (e) { LIC = null; }
  const ic = (n, s = 16) => `<svg class="i" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[n] || ''}</svg>`;

  /* ---------------- load ---------------- */
  function b64ToBytes(b64) { const bin = atob(b64.replace(/\s+/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function bytesToB64(u8) { let s = ''; const CH = 0x8000; for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
  function readZip(u8) { return window.DPPLIB.unzipSync(u8); }
  function defaultSg(M) { const s = M.subgroups.find((x) => /^ev/i.test(x.subgroup || '')) || M.subgroups[0] || null; return s ? s.key : ''; }
  function load(u8, name) {
    let files; try { files = readZip(u8); } catch (e) { toast('That file is not a readable zip.'); return false; }
    const M = E.buildModel(files, name);
    if (!M.schemaMetas.length && !Object.keys(M.schemes).length) { toast('No DPP schemas or vocabularies found in this zip.'); return false; }
    M.zipBytes = u8; st.M = M; st.V = window.DPPValidator.makeValidator(M);
    st.sel = null; st.codeScheme = null; st.fileSel = null; st.exSel = 'tpl'; st.chk.results = null;
    st.diff = st.B ? diffModels(M, st.B) : null;
    st.f = { q: '', mand: false, src: '', view: '', nested: false };
    st.sg = defaultSg(M);
    buildIndex();
    render();
    return true;
  }
  function boot() {
    applyTheme(loadTheme());
    const z = $('#dpp-zip'); const b64 = z && z.textContent.trim();
    if (b64) { try { if (load(b64ToBytes(b64), z.dataset.name || 'embedded package.zip')) return; } catch (e) { console.error(e); } }
    st.M = null; render();
  }
  function pickFile(accept, cb) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.onchange = async () => { const f = inp.files[0]; if (f) cb(f); }; inp.click(); }

  /* ---------------- theme ---------------- */
  function loadTheme() { try { return localStorage.getItem('dpp-explorer-theme') || 'auto'; } catch (e) { return 'auto'; } }
  function applyTheme(t) { st.theme = t; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('dpp-explorer-theme', t); } catch (e) { /* storage unavailable */ } }


  /* ================= reused logic (unchanged from v1) ================= */
  /* -- helpers -- */
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }
  function download(name, content, type) { const blob = content instanceof Blob ? content : new Blob([content], { type: type || 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  /* -- words -- */
  const productWord = () => (st.M.productName || 'Product').replace(/\s*Product$/i, '') || 'Product';
  const layerWord = (k) => { const L = st.M.layers[k]; return !L ? k : L.kind === 'core' ? 'Core' : L.kind === 'product' ? productWord() + '-wide' : L.name + '-specific'; };
  /* -- rlbl -- */
  const RLBL = { M: 'Mandatory', O: 'Optional', C: 'One-of', N: 'Not used' };
  /* -- refs -- */
  const REF_NAMES = { multiLanguage: 'Multilingual text', unitValue: 'Measured value (number + unit)', unitValueWithRange: 'Measured value + test conditions', relatedResource: 'Link to a document', valueRange: 'Value range', histogram: 'Histogram' };
  const LANG_RE = '^[A-Za-z]{2}-[A-Za-z]{2}$';
  function schemeOf(iri) { return iri && st.M.schemes[iri]; }
  const codeConcept = (v, scheme) => E.codeConcept(st.M, v, scheme);
  const codeValue = (c) => E.codeValue(st.M, c);
  function conceptLabel(iri) { if (typeof iri !== 'string') return JSON.stringify(iri); const c = codeConcept(iri); return c ? c.label || c.notation : localName(iri); }
  /* -- fieldlogic -- */
  function typeLabel(f) {
    const t = f.target || f.merged; const isArr = f.merged.type === 'array';
    const rn = f.items ? f.items.refName : f.refName; let base;
    if (rn && REF_NAMES[rn]) base = REF_NAMES[rn];
    else if (f.vocab) { const sc = schemeOf(f.vocab); base = 'Code from list' + (sc ? ` “${sc.title.replace(/\s*Vocabulary$/i, '')}”` : ''); }
    else if (rn) base = humanize(rn);
    else if (t.type === 'string') base = t.format === 'date-time' ? 'Date & time' : t.format === 'uri' ? 'URI / web address' : t.pattern === '^\\d{4}-\\d{2}$' ? 'Year-month (YYYY-MM)' : 'Text';
    else if (t.type === 'integer') base = 'Whole number';
    else if (t.type === 'number') base = 'Number';
    else if (t.type === 'boolean') base = 'True / false';
    else if (t.type === 'object' || t.properties) base = 'Group of fields';
    else base = t.type || 'Any value';
    return isArr ? `List of: ${base}` : base;
  }
  function patternText(p) {
    if (p === '^\\d{4}-\\d{2}$') return 'Year and month written as YYYY-MM (e.g. 2026-03)';
    if (p === '^[A-Z]{3}$') return 'Exactly three capital letters (e.g. ESP)';
    if (p === LANG_RE) return 'A language-region tag such as en-IE';
    if (/^\^https/.test(p) && /\\d\+\\\.\\d\+\\\.\\d\+/.test(p)) return `A release identifier ending in a version number, e.g. ${esc(releaseExample(p))}`;
    return `Must match the pattern <code>${esc(p)}</code>`;
  }
  function releaseExample(p) {
    const M = st.M; const r = Object.values(M.releaseRules || {}).find((x) => x.pattern === p);
    if (r) {
      if (M.layers[r.layerKey]) return M.layers[r.layerKey].specId;
      if (/^__subgroups:/.test(r.layerKey)) { const prod = r.layerKey.split(':')[1]; const sg = (st.sg && M.layers[st.sg]) || M.subgroups.find((l) => l.product === prod); if (sg) return sg.specId; }
    }
    const s = p.replace(/^\^/, '').replace(/\$$/, '').replace(/\\\./g, '.');
    const L = Object.values(st.M.layers).find((l) => s.includes('/' + l.key + '/')) || st.M.layers.core;
    return s.replace(/\(core\|[^$]*$/, 'core/' + (L ? L.version : '1.0.0')).replace(/\\d\+\.\\d\+\.\\d\+/, L ? L.version : '1.0.0');
  }
  function jsonRules(f) {
    const out = []; const m = f.merged; const t = f.target || m;
    const add = (x) => out.push(x);
    if (f.merged.type === 'array') {
      if (m.minItems) add(`At least ${m.minItems} entr${m.minItems === 1 ? 'y' : 'ies'} in the list`);
      if (m.uniqueItems) add('No duplicate entries in the list');
    }
    if (f.vocab) { const sc = schemeOf(f.vocab); add(`Use ${st.M.codesAsNotation ? 'the code' : 'the full code IRI'} from the list ${sc ? '“' + esc(sc.title) + '”' : `<code>${esc(f.vocab)}</code>`} — see allowed values below`); }
    else if (t.pattern) add(patternText(t.pattern));
    if (t.format === 'date-time') add('ISO 8601 date-time with time zone, e.g. 2025-08-22T03:12:00Z');
    if (t.format === 'uri') add('A complete URI, e.g. https://… or mailto:…');
    if (t.minLength === 1 && !f.vocab) add('Must not be empty');
    else if (t.minLength > 1) add(`At least ${t.minLength} characters`);
    if (t.maxLength != null) add(`At most ${t.maxLength} characters`);
    if (t.minimum != null) add(`Minimum value ${t.minimum}`);
    if (t.maximum != null) add(`Maximum value ${t.maximum}`);
    if ('const' in t) add(`Must be exactly <code>${esc(JSON.stringify(t.const))}</code>`);
    if (t.enum) add('Must be one of ' + t.enum.map((x) => `<code>${esc(JSON.stringify(x))}</code>`).join(', '));
    if (t.minProperties) add(`At least ${t.minProperties} entr${t.minProperties === 1 ? 'y' : 'ies'}`);
    if (t.propertyNames && t.propertyNames.pattern) add(t.propertyNames.pattern === LANG_RE ? 'One entry per language, keyed by a language-region tag, e.g. <code>{"en-IE": "…", "de-DE": "…"}</code>' : `Keys must match <code>${esc(t.propertyNames.pattern)}</code>`);
    const alts = t.anyOf || t.oneOf;
    if (alts && alts.every((a) => a.required)) add(`${t.oneOf ? 'Exactly' : 'At least'} one of these must be provided: ${alts.map((a) => a.required.map((r) => `<b>${esc(r)}</b>`).join(' + ')).join(' &nbsp;or&nbsp; ')}`);
    for (const [k, deps] of Object.entries(t.dependentRequired || {})) add(`If <b>${esc(k)}</b> is given, <b>${deps.map(esc).join(', ')}</b> must also be given`);
    if (t.required && f.children.length) add('Required inside this group: ' + t.required.map((r) => `<b>${esc(r)}</b>`).join(', '));
    if (t.additionalProperties === false) add('No other fields are allowed inside this group');
    return out;
  }

  /* requirement per sub-group */
  const forbidden = (o) => { const n = o.field && o.field.node; return !!(n && n.not && typeof n.not === 'object' && !Object.keys(n.not).length); };
  function reqStatus(a, sgKey) {
    if (sgKey) { const fb = a.occurrences.find((o) => o.layerKey === sgKey && forbidden(o)); if (fb) return { s: 'N', occ: fb }; }
    for (const o of a.occurrences) {
      if (forbidden(o)) continue;
      const L = st.M.layers[o.layerKey];
      if (!L || L.kind !== 'subgroup' || !sgKey || o.layerKey === sgKey) return { s: o.required ? 'M' : o.conditional ? 'C' : 'O', occ: o };
    }
    return { s: null };
  }
  function matchSg(key, sg) {
    const K = key.toUpperCase(); const N = (sg.name || '').toUpperCase(); const C = (sg.subgroup || '').toUpperCase();
    return N === K || C === K || N.startsWith(K) || C.startsWith(K) || K.startsWith(N);
  }
  function regFor(a, sg) {
    const sc = topConcept(a) && topConcept(a).scope; if (!sc || !sc.entries.length) return null;
    return sc.entries.find((e) => matchSg(e.key, sg)) || sc.entries.find((e) => (sg.longName || '').toUpperCase().includes(e.key.toUpperCase())) || null;
  }
  function topConcept(a) { return a.concept; }
  function isTop(a) { return !a.parentKey; }
  /* -- attrhelpers -- */
  function primaryView(a) { return a.occurrences[0] ? a.occurrences[0].view : ''; }
  function primaryLayer(a) { return a.occurrences[0] ? a.occurrences[0].layerKey : ''; }
  function unitsFor(a, sub) { const s = new Set(); st.M.checks.filter((c) => c.type === 'fixed' && c.key === a.key && c.sub.join('.') === sub).forEach((c) => c.allowed.forEach((x) => s.add(x))); return [...s]; }
  /* -- unitshort -- */
  function unitShort(iri) { const c = codeConcept(iri); return c ? (c.altLabels[0] || c.label || c.notation) : localName(iri); }
  /* -- template+json -- */
  function templateValue(f, mandOnly, depth = 0) {
    const t = f.target || f.merged; const isArr = f.merged.type === 'array';
    let v;
    const fx = st.M.checks.find((c) => c.type === 'fixed' && c.key === f.key && !c.sub.length);
    if (fx) v = fx.allowed[0];
    else if (f.vocab) { const sc = schemeOf(f.vocab); v = sc && sc.concepts[0] ? codeValue(sc.concepts[0]) : `<code from ${f.vocab}>`; }
    else if (f.children.length && depth < 6) {
      v = {}; const alts = (t.anyOf || []).filter((x) => x.required); const firstAlt = alts[0] ? new Set(alts[0].required) : null;
      for (const ch of f.children) {
        if (mandOnly && !ch.required && !(firstAlt && firstAlt.has(ch.name))) continue;
        const a = st.M.attrs[ch.key]; const u = a ? unitsFor(st.M.attrs[f.key] || a, ch.name) : [];
        v[ch.name] = u.length ? u[0] : templateValue(ch, mandOnly, depth + 1);
      }
      if (f.key && st.M.attrs[f.key]) { const units = unitsFor(st.M.attrs[f.key], 'unit'); if (units.length && 'unit' in v) v.unit = units[0]; const ru = unitsFor(st.M.attrs[f.key], 'valueRange.unit'); if (ru.length && v.valueRange && typeof v.valueRange === 'object') v.valueRange.unit = ru[0]; }
    } else if ((f.refName === 'multiLanguage' || (f.items && f.items.refName === 'multiLanguage')) || (t.propertyNames && t.propertyNames.pattern === LANG_RE)) v = { 'en-IE': '<text>' };
    else if (t.type === 'string') v = t.format === 'date-time' ? '2026-01-01T00:00:00Z' : t.format === 'uri' ? 'https://…' : t.pattern === '^\\d{4}-\\d{2}$' ? '2026-01' : t.pattern === '^[A-Z]{3}$' ? 'XXX' : '<text>';
    else if (t.type === 'integer') v = t.minimum != null ? Math.max(t.minimum, 1) : 0;
    else if (t.type === 'number') v = 0.0;
    else if (t.type === 'boolean') v = 'const' in t ? t.const : true;
    else v = null;
    return isArr ? [v] : v;
  }

  /* ---------------- JSON rendering ---------------- */
  function jsonHtml(v, path, ind, labels, linkKeys) {
    const pad = '  '.repeat(ind + 1), pad0 = '  '.repeat(ind);
    if (Array.isArray(v)) { if (!v.length) return '[]'; return '[\n' + v.map((x) => pad + jsonHtml(x, path, ind + 1, labels, linkKeys)).join(',\n') + '\n' + pad0 + ']'; }
    if (v && typeof v === 'object') {
      const ks = Object.keys(v); if (!ks.length) return '{}';
      return '{\n' + ks.map((k) => { const p = path ? path + '.' + k : k; const known = linkKeys && st.M.attrs[p]; return pad + (known ? `<a class="k" data-act="attr" data-key="${esc(p)}">"${esc(k)}"</a>` : `<span class="k" style="cursor:default">"${esc(k)}"</span>`) + ': ' + jsonHtml(v[k], p, ind + 1, labels, linkKeys); }).join(',\n') + '\n' + pad0 + '}';
    }
    if (typeof v === 'string') { const c = st.M.concepts[v] || (st.M.codesAsNotation && /^[A-Za-z][\w-]*$/.test(v) ? codeConcept(v) : null); return `<span class="s" ${c ? `title="${esc(c.label || c.notation)}"` : ''}>${esc(JSON.stringify(v))}</span>${labels && c ? ` <span class="lbl">// ${esc(c.label || c.notation)}</span>` : ''}`; }
    if (typeof v === 'number') return `<span class="n">${v}</span>`;
    return `<span class="b">${esc(JSON.stringify(v))}</span>`;
  }
  /* -- linklist -- */
  function linkList(keys) {
    const html = (ks) => ks.map((k) => `<a href="#" data-act="attr" data-key="${esc(k)}">${esc(k)}</a>`).join(', ');
    return keys.length <= 10 ? html(keys) : `${html(keys.slice(0, 6))} <details style="display:inline"><summary>and ${keys.length - 6} more</summary>${html(keys.slice(6))}</details>`;
  }
  function fixedFor(iri) {
    const ks = [...new Set(st.M.checks.filter((c) => c.type === 'fixed' && c.allowed.includes(iri)).map((c) => c.key + (c.sub.length ? '.' + c.sub.join('.') : '')))];
    if (!ks.length) return '';
    return `<div style="margin-top:2px"><span class="muted">Required value for:</span> ${linkList(ks.map((k) => k.replace(/\.(unit|valueRange\.unit)$/, '')).filter((k, i, s) => s.indexOf(k) === i))}</div>`;
  }
  /* -- buildTemplate -- */
  function buildTemplate(sgKey, views, mandOnly) {
    const M = st.M; const doc = {};
    const sg = sgKey ? M.layers[sgKey] : null;
    const exs = M.examples.slice().sort((a, b) => (b.layerKey === sgKey) - (a.layerKey === sgKey));
    const exVal = (k) => { for (const ex of exs) { const v = E.getPath(ex.json, k); if (v !== undefined) return v; } return undefined; };
    const tops = M.attrOrder.map((k) => M.attrs[k]).filter((a) => isTop(a) && a.occurrences.some((o) => views.has(o.view)));
    for (const a of tops) {
      const r = reqStatus(a, sgKey); if (!r.s || r.s === 'N') continue; if (mandOnly && r.s !== 'M') continue;
      if (a.key === 'contentSpecificationIds') { doc[a.key] = M.layerOrder.filter((k) => { const L = M.layers[k]; return L.kind === 'core' ? views.has('pub') : L.kind === 'product' || k === sgKey; }).map((k) => M.layers[k].specId); continue; }
      const ev = mandOnly ? undefined : exVal(a.key);
      doc[a.key] = ev !== undefined ? ev : templateValue(a.field, mandOnly);
    }
    if (sg) { const cat = Object.values(M.concepts).find((c) => /battery-category|category/.test((c.schemes[0] || '')) && matchSg(c.altLabels[0] || c.notation, sg)); if (cat && 'batteryCategory' in doc) doc.batteryCategory = codeValue(cat); }
    return doc;
  }
  /* -- detect -- */
  function detectFromDoc(doc) {
    const M = st.M; let sg = '';
    const ids = Array.isArray(doc.contentSpecificationIds) ? doc.contentSpecificationIds : [];
    for (const s of M.subgroups) if (ids.some((x) => typeof x === 'string' && x.includes('/' + s.key + '/'))) sg = s.key;
    const views = new Set();
    for (const k of Object.keys(doc)) { const a = M.attrs[k]; if (a && a.key !== 'contentSpecificationIds') a.occurrences.forEach((o) => views.add(o.view)); }
    if (!views.size) views.add(M.viewOrder[0]);
    return { sg, views };
  }
  /* -- breakDoc -- */
  function breakDoc() {
    const ta = $('#chkdoc'); let doc; try { doc = JSON.parse(ta.value || '{}'); } catch (e) { toast('Load a valid passport first'); return; }
    if (!Object.keys(doc).length) { const ex = st.M.examples[0]; doc = JSON.parse(JSON.stringify(ex.json)); }
    const firstReq = Object.keys(doc).find((k) => st.M.attrs[k] && st.M.attrs[k].occurrences.some((o) => o.required) && k !== 'contentSpecificationIds');
    if (firstReq) delete doc[firstReq];
    if (st.M.codesAsNotation) { for (const k of Object.keys(doc)) { const v = doc[k]; if (v && typeof v === 'object' && typeof v.unit === 'string') { v.unit = v.unit === 'volt' ? 'kilogram' : 'volt'; break; } } }
    else for (const k of Object.keys(doc)) { const v = doc[k]; if (v && typeof v === 'object' && typeof v.unit === 'string' && v.unit.includes('#')) { v.unit = v.unit.split('#')[0] + '#volt' === v.unit ? v.unit.split('#')[0] + '#kilogram' : v.unit.split('#')[0] + '#volt'; break; } }
    for (const k of Object.keys(doc)) { if (Array.isArray(doc[k]) && typeof doc[k][0] === 'string' && (st.M.codesAsNotation ? st.M.attrs[k] && st.M.attrs[k].field.vocab : doc[k][0].includes('#')) && k !== 'contentSpecificationIds') { doc[k] = [doc[k][0] + 'Typo']; break; } }
    for (const k of Object.keys(doc)) { const v = doc[k]; if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every((x) => /^[A-Za-z]{2}-[A-Za-z]{2}$/.test(x)) && Object.keys(v).length) { doc[k] = { english: Object.values(v)[0] }; break; } }
    doc.myCustomField = 'not in the model';
    st.chk.text = JSON.stringify(doc, null, 2); ta.value = st.chk.text; runCheck();
  }
  /* -- highlight -- */
  const TTL_RE = /("""[\s\S]*?"""|'''[\s\S]*?''')|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(<[^<>\s"{}|^`\\]*>)|(#[^\n]*)|(@prefix|@base|\bPREFIX\b|\bBASE\b)|(@[A-Za-z]+(?:-[A-Za-z0-9]+)*)|(\^\^)|(_:[\w.-]*[\w-])|([A-Za-z][\w-]*(?:\.[\w-]+)*)?:((?:[\w-]|\.(?=[\w-]))*)|(\b(?:a|true|false)\b)|([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([;,.()\[\]])/g;
  const JSON_RE = /("(?:[^"\\]|\\.)*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([{}\[\],])/g;
  function hlTurtle(src) {
    let out = '', last = 0, m; TTL_RE.lastIndex = 0;
    while ((m = TTL_RE.exec(src))) {
      if (m.index > last) out += esc(src.slice(last, m.index));
      const t = m[0];
      if (m[1]) out += `<span class="t-str3">${esc(t)}</span>`;
      else if (m[2]) out += `<span class="t-str">${esc(t)}</span>`;
      else if (m[3]) out += `<span class="t-iri">${esc(t)}</span>`;
      else if (m[4]) out += `<span class="t-com">${esc(t)}</span>`;
      else if (m[5]) out += `<span class="t-kw">${esc(t)}</span>`;
      else if (m[6]) out += `<span class="t-lang">${esc(t)}</span>`;
      else if (m[7]) out += `<span class="t-punc">${esc(t)}</span>`;
      else if (m[8]) out += `<span class="t-bn">${esc(t)}</span>`;
      else if (m[11]) out += `<span class="t-kw">${esc(t)}</span>`;
      else if (m[12]) out += `<span class="t-num">${esc(t)}</span>`;
      else if (m[13]) out += `<span class="t-punc">${esc(t)}</span>`;
      else if (t.includes(':')) out += `<span class="t-pfx">${esc(m[9] || '')}:</span><span class="t-loc">${esc(m[10] || '')}</span>`;
      else out += esc(t);
      last = TTL_RE.lastIndex; if (!t.length) TTL_RE.lastIndex++;
    }
    return out + esc(src.slice(last));
  }
  function hlJson(src) {
    let out = '', last = 0, m; JSON_RE.lastIndex = 0;
    while ((m = JSON_RE.exec(src))) {
      if (m.index > last) out += esc(src.slice(last, m.index));
      if (m[1]) {
        const k = m[1];
        if (m[2]) out += `<span class="${/^"[@$]/.test(k) ? 't-kw' : 't-key'}">${esc(k)}</span>${esc(m[2])}`;
        else out += `<span class="${/^"https?:/.test(k) ? 't-iri' : 't-str'}">${esc(k)}</span>`;
      } else if (m[3]) out += `<span class="t-num">${esc(m[3])}</span>`;
      else if (m[4]) out += `<span class="t-kw">${esc(m[4])}</span>`;
      else if (m[5]) out += `<span class="t-punc">${esc(m[5])}</span>`;
      last = JSON_RE.lastIndex;
    }
    return out + esc(src.slice(last));
  }
  /* -- diff -- */
  function stable(v) { if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']'; if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'; return JSON.stringify(v); }
  const stripHtml = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
  function ruleLines(rules, pre) {
    const out = [];
    for (const r of rules || []) {
      let t = stripHtml(r.html); const join = /^All of( the following must hold)?:?$|^Inside this group:$/.test(t);
      t = t.replace(/^At least one of the following must hold:$/, 'one of').replace(/^Exactly one of the following must hold:$/, 'exactly one of') + (r.code ? ` [${r.code}]` : '');
      const line = join ? pre : pre ? pre + ' › ' + t : t;
      if (!join && !(r.children && r.children.length)) out.push(line);
      out.push(...ruleLines(r.children, line));
    }
    return out;
  }
  function attrSig(M, a) {
    const schemaLines = [`Format: ${typeLabel(a.field)}`, ...jsonRules(a.field).map(stripHtml), ...(a.field.code ? [`Error code ${a.field.code}`] : [])];
    return { label: a.label, def: a.concept && a.concept.definition, scope: a.concept && a.concept.scopeNote,
      schema: { lines: schemaLines, raw: stable(a.field.merged) },
      occ: a.occurrences.map((o) => `${M.layers[o.layerKey] ? M.layers[o.layerKey].name : o.layerKey} (${o.view}): ${o.required ? 'Mandatory' : o.conditional ? 'One-of group' : 'Optional'}`).sort().join('; '),
      shacl: { lines: (M.shapeRules[a.key] || []).flatMap((s) => ruleLines(s.rules, '')), raw: stable((M.shapeRules[a.key] || []).map((s) => [s.code, s.rules])) } };
  }
  function lineDiff(A, B) { const sa = new Set(A), sb = new Set(B); return { removed: A.filter((x) => !sb.has(x)), added: B.filter((x) => !sa.has(x)) }; }
  function diffModels(A, B) {
    const rows = []; const add = (area, item, change, before, after, key) => rows.push({ area, item, change, before: before == null ? '' : String(before), after: after == null ? '' : String(after), key });
    for (const k of new Set([...Object.keys(A.layers), ...Object.keys(B.layers)])) { const a = A.layers[k], b = B.layers[k]; if (!a) add('Release', k, 'Added', '', b.version); else if (!b) add('Release', k, 'Removed', a.version, ''); else if (a.version !== b.version) add('Release', k, 'Version changed', a.version, b.version); }
    const lbl = { label: 'Business name', def: 'Definition', scope: 'Regulation note / obligations', schema: 'JSON structure or value rules', occ: 'Where defined / mandatory', shacl: 'SHACL rules' };
    for (const k of new Set([...A.attrOrder, ...B.attrOrder])) {
      const a = A.attrs[k], b = B.attrs[k];
      if (!a) { add('Field', k, 'Added', '', `${b.label} — ${b.occurrences.map((o) => o.view + (o.required ? ' (mandatory)' : '')).join(', ')}`, k); continue; }
      if (!b) { add('Field', k, 'Removed', `${a.label}`, '', k); continue; }
      const sa = attrSig(A, a), sb = attrSig(B, b);
      for (const p of Object.keys(sa)) {
        if (p === 'schema' || p === 'shacl') {
          if (sa[p].raw === sb[p].raw) continue;
          const d = lineDiff(sa[p].lines, sb[p].lines);
          if (d.removed.length || d.added.length) add('Field', k, lbl[p] + ' changed', d.removed.map((x) => '− ' + x).join('\n'), d.added.map((x) => '+ ' + x).join('\n'), k);
          else add('Field', k, lbl[p] + ' changed (technical detail only)', short(sa[p].raw), short(sb[p].raw), k);
        } else if (sa[p] !== sb[p]) add('Field', k, lbl[p] + ' changed', sa[p], sb[p], k);
      }
    }
    for (const c of new Set([...Object.keys(A.errors), ...Object.keys(B.errors)])) { const a = A.errors[c], b = B.errors[c]; if (!a) add('Error message', c, 'Added', '', b.text); else if (!b) add('Error message', c, 'Removed', a.text, ''); else if (a.text !== b.text) add('Error message', c, 'Text changed', a.text, b.text); }
    const sch = (M) => { const o = {}; Object.values(M.schemes).forEach((s) => { if (s.kind === 'codelist') o[s.notation] = s; }); return o; };
    const SA = sch(A), SB = sch(B);
    for (const n of new Set([...Object.keys(SA), ...Object.keys(SB)])) {
      const a = SA[n], b = SB[n];
      if (!a) { add('Code list', n, 'Added', '', `${b.concepts.length} values`); continue; } if (!b) { add('Code list', n, 'Removed', `${a.concepts.length} values`, ''); continue; }
      const ma = new Map(a.concepts.map((c) => [c.notation, c])), mb = new Map(b.concepts.map((c) => [c.notation, c]));
      for (const x of new Set([...ma.keys(), ...mb.keys()])) { const ca = ma.get(x), cb = mb.get(x); if (!ca) add('Code list', `${n} › ${x}`, 'Value added', '', cb.label); else if (!cb) add('Code list', `${n} › ${x}`, 'Value removed', ca.label, ''); else if ((ca.label || '') !== (cb.label || '') || (ca.status || '') !== (cb.status || '')) add('Code list', `${n} › ${x}`, 'Label/status changed', `${ca.label} ${ca.status}`, `${cb.label} ${cb.status}`); }
    }
    const fk = (f) => (f.layerKey ? `${f.layerKey}/${f.kind}/${f.rel}` : f.path.split('/').pop());
    const fa = new Map(A.files.map((f) => [fk(f), f])), fb = new Map(B.files.map((f) => [fk(f), f]));
    for (const p of new Set([...fa.keys(), ...fb.keys()])) { const a = fa.get(p), b = fb.get(p); if (!a) add('File', b.path, 'Added', '', `${(b.size / 1024).toFixed(1)} KB`); else if (!b) add('File', a.path, 'Removed', `${(a.size / 1024).toFixed(1)} KB`, ''); else if (a.text !== b.text) add('File', b.path, 'Content changed', `${(a.size / 1024).toFixed(1)} KB`, `${(b.size / 1024).toFixed(1)} KB`); }
    return rows;
  }
  function short(s) { return s && s.length > 400 ? s.slice(0, 397) + '…' : s; }
  /* -- csv -- */
  function csv(rows) { return '﻿' + rows.map((r) => r.map((x) => { const s = x == null ? '' : String(x); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n'); }
  function dictCsv() {
    const M = st.M; const sgs = M.subgroups;
    const head = ['View', 'Visible to', 'Rule source', 'Field path', 'JSON name', 'Business name', 'Definition', 'Format', 'Value rules', 'Allowed units', 'Code list', ...sgs.map((s) => `Schema: ${s.name}`), 'Legal basis', 'Access (regulation)', ...sgs.map((s) => `Regulation: ${s.name}`), 'Error code', 'Error message', 'Semantic IRI', 'JSON Schema file'];
    const out = [head];
    for (const g of dictRows()) for (const { a } of g.list) {
      const c = a.concept; const sc = c && c.scope; const top = isTop(a) ? a : M.attrs[a.key.split('.')[0]];
      out.push([M.views[g.view].short, M.views[g.view].audience, [...new Set(a.occurrences.map((o) => layerWord(o.layerKey)))].join(' / '), a.key, a.name, a.label, c ? c.definition : '', typeLabel(a.field), jsonRules(a.field).map((x) => x.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')).join(' | '), unitsFor(a, 'unit').map(unitShort).join(' / '), a.field.vocab ? (schemeOf(a.field.vocab) || { title: a.field.vocab }).title : '',
        ...sgs.map((s) => { if (!isTop(a)) return RLBL[reqStatus(a, null).s] + ' (in group)'; const r = reqStatus(a, s.key); return r.s ? RLBL[r.s] : 'Not in sub-group'; }),
        sc ? sc.reference : '', sc ? sc.access : '', ...sgs.map((s) => { const r = top ? regFor(top, s) : null; return r ? r.text : ''; }), a.field.code || '', a.field.code && M.errors[a.field.code] ? M.errors[a.field.code].text : '', c ? c.iri : '', [...new Set(a.occurrences.map((o) => o.schema))].join(' ')]);
    }
    return csv(out);
  }

  /* ================= new interface ================= */
  const PAGES = [
    ['Understand', [['overview', 'Overview', 'grid'], ['dictionary', 'Data dictionary', 'book'], ['codes', 'Code lists', 'list'], ['errors', 'Error messages', 'alert']]],
    ['Work', [['templates', 'Templates', 'braces'], ['check', 'Check a passport', 'shield'], ['compare', 'Compare versions', 'diff']]],
    ['Source', [['files', 'Package files', 'folder']]]
  ];
  const copyBtn = (t) => `<button class="copy" data-act="copy" data-text="${esc(t)}" title="Copy" aria-label="Copy">${ic('copy', 13)}</button>`;
  const codeLink = (c) => (c ? `<button class="code-link" data-act="err" data-code="${esc(c)}" title="${esc((st.M.errors[c] || {}).text || '')}">${esc(c)}</button>` : '');
  const sgName = (k) => (k && st.M.layers[k] ? st.M.layers[k].name : 'all types');
  const typeWord = () => productWord() + ' type';
  const viewIcon = (v) => ic(v === 'pub' ? 'globe' : 'lock', 14);
  const viewName = (v) => { const V = st.M.views[v]; return V ? (V.short === 'Public' ? 'Public' : V.short) : v; };
  const tops = () => st.M.attrOrder.map((k) => st.M.attrs[k]).filter(isTop);
  const applicable = (a) => { if (!st.sg) return true; const s = reqStatus(a, st.sg).s; return !!s && s !== 'N'; };
  const isMand = (a) => (st.sg ? reqStatus(a, st.sg).s === 'M' : a.occurrences.some((o) => o.required));
  function srcWord(a) {
    const ks = [...new Set(a.occurrences.map((o) => o.layerKey))];
    const subs = ks.filter((k) => st.M.layers[k] && st.M.layers[k].kind === 'subgroup');
    if (subs.length) { if (st.sg && subs.includes(st.sg)) return layerWord(st.sg); return subs.map((k) => st.M.layers[k].name).join(' / ') + '-specific'; }
    return layerWord(ks[0]);
  }
  function regFlag(a, sgKey) {
    if (!isTop(a)) return null; const sg = st.M.layers[sgKey]; if (!sg) return null;
    const r = reqStatus(a, sgKey); const reg = regFor(a, sg); if (!r.s || !reg) return null;
    const rc = E.scopeClass(reg.text);
    return rc !== r.s && !(rc === 'M' && r.s === 'C') ? reg.text : null;
  }
  function statusHtml(a) {
    if (!isTop(a)) { const r = reqStatus(a, null); return `<span class="st st-${r.s}">${r.s === 'M' ? 'Required' : RLBL[r.s]}</span>`; }
    if (!st.M.subgroups.length) { const r = reqStatus(a, null); return `<span class="st st-${r.s}">${RLBL[r.s]}</span>`; }
    if (st.sg) { const r = reqStatus(a, st.sg); const fl = regFlag(a, st.sg); return r.s ? `<span class="st st-${r.s}">${RLBL[r.s]}${fl ? `<span class="flag" title="Regulation says: ${esc(fl)}"></span>` : ''}</span>` : ''; }
    return `<span class="multi">${st.M.subgroups.map((sg) => { const r = reqStatus(a, sg.key); return `${esc(sg.name)} <b class="st-${r.s || 'N'}">${r.s || '–'}</b>`; }).join(' · ')}</span>`;
  }
  function pillFor(a, sgKey) {
    const r = reqStatus(a, sgKey);
    return r.s ? `<span class="pill ${r.s}">${RLBL[r.s]}${sgKey ? ' for ' + esc(sgName(sgKey)) : ''}</span>` : `<span class="pill N">Not used for ${esc(sgName(sgKey))}</span>`;
  }

  /* ---------------- search index / palette ---------------- */
  let INDEX = [];
  function buildIndex() {
    const M = st.M; const out = [];
    PAGES.forEach(([, ps]) => ps.forEach(([k, t]) => out.push({ ty: 'Page', lb: t, sb: '', hay: t.toLowerCase(), go: () => go(k) })));
    for (const a of M.attrOrder.map((k) => M.attrs[k])) out.push({ ty: 'Field', lb: a.label, sb: a.key, hay: (a.label + ' ' + a.key + ' ' + (a.concept ? a.concept.definition || '' : '')).toLowerCase(), go: () => openAttr(a.key) });
    for (const e of Object.values(M.errors)) out.push({ ty: 'Error', lb: e.text, sb: e.code, hay: (e.code + ' ' + e.text).toLowerCase(), go: () => openErr(e.code) });
    for (const s of Object.values(M.schemes)) {
      if (s.kind !== 'codelist') continue;
      out.push({ ty: 'Code list', lb: s.title, sb: s.notation, hay: (s.title + ' ' + s.notation).toLowerCase(), go: () => openScheme(s.iri) });
      for (const c of s.concepts) out.push({ ty: 'Code', lb: (c.label || c.notation) + (c.altLabels[0] ? ' (' + c.altLabels[0] + ')' : ''), sb: s.notation + '#' + c.notation, hay: ((c.label || '') + ' ' + c.notation + ' ' + c.altLabels.join(' ')).toLowerCase(), go: () => openScheme(s.iri) });
    }
    for (const f of M.files) out.push({ ty: 'File', lb: f.name, sb: f.path, hay: f.path.toLowerCase(), go: () => openFile(f.path) });
    INDEX = out;
  }
  let pal = null;
  function openPalette() {
    closeOverlays();
    const ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'palette'; ov.dataset.act = 'closeov';
    ov.innerHTML = `<div class="palette" role="dialog" aria-label="Search"><input id="palq" placeholder="Search fields, codes, error messages, files…" autocomplete="off"><div class="res" id="palres"></div><div class="hintbar">↑ ↓ to move · Enter to open · Esc to close</div></div>`;
    document.body.appendChild(ov); pal = { items: [], i: 0 };
    const q = $('#palq'); q.focus(); palRender('');
  }
  function palRender(q) {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    let items = terms.length ? INDEX.filter((x) => terms.every((t) => x.hay.includes(t))) : INDEX.filter((x) => x.ty === 'Page');
    if (terms.length) items.sort((a, b) => (b.lb.toLowerCase().startsWith(terms[0]) - a.lb.toLowerCase().startsWith(terms[0])) || (a.ty === 'Field' ? -1 : 0) - (b.ty === 'Field' ? -1 : 0));
    items = items.slice(0, 60); pal.items = items; pal.i = 0;
    $('#palres').innerHTML = items.length ? items.map((x, i) => `<div class="it ${i === 0 ? 'on' : ''}" data-act="pitem" data-i="${i}"><span class="ty">${esc(x.ty)}</span><span class="lb">${esc(x.lb)}</span><span class="sb">${esc(x.sb)}</span></div>`).join('') : '<div class="empty" style="min-height:120px">No matches</div>';
  }
  function palMove(d) { if (!pal || !pal.items.length) return; pal.i = (pal.i + d + pal.items.length) % pal.items.length; $$('#palres .it').forEach((el, i) => el.classList.toggle('on', i === pal.i)); const on = $('#palres .it.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
  function palPick(i) { const it = pal && pal.items[i]; closeOverlays(); if (it) it.go(); }
  function closeOverlays() { $$('.overlay').forEach((o) => o.remove()); pal = null; }

  /* ---------------- shell ---------------- */
  function render() {
    const M = st.M;
    if (!M) {
      app.innerHTML = `<div class="welcome"><div class="mark" style="margin:0 auto 14px;width:36px;height:36px;font-size:14px">DP</div><h1>DPP Explorer</h1><p class="lead" style="margin:0 auto">Open a Digital Product Passport semantic package (the zip published for the DPP Registry) to browse its fields, rules, code lists and error messages. Everything runs in your browser and nothing is uploaded.</p>
        <div class="drop"><button class="btn primary" data-act="load">${ic('upload')} Choose zip file</button><p class="small faint" style="margin:12px 0 0">or drop it anywhere on this page</p></div></div>`;
      return;
    }
    const vers = [...new Set(M.layerOrder.map((k) => M.layers[k].version))];
    const relTitle = M.layerOrder.map((k) => `${M.layers[k].name} ${M.layers[k].version}`).join(' · ');
    const themeIc = st.theme === 'dark' ? 'moon' : st.theme === 'light' ? 'sun' : 'auto';
    app.innerHTML = `<div class="layout">
      <header class="bar">
        <div class="brand"><span class="mark">DP</span><span class="txt">DPP Explorer</span></div>
        <button class="pkg" data-act="about" title="${esc(M.zipName + ' — ' + relTitle)}"><b>${esc(productWord())} passport</b><span class="badge">${vers.length === 1 ? 'Release ' + esc(vers[0]) : vers.length + ' releases'}</span></button>
        <span class="spacer"></span>
        ${M.subgroups.length ? `<span class="seg-label">${esc(typeWord())}</span><div class="seg" role="group" aria-label="${esc(typeWord())}"><button class="${!st.sg ? 'on' : ''}" data-act="sg" data-sg="">All</button>${M.subgroups.map((s) => `<button class="${st.sg === s.key ? 'on' : ''}" data-act="sg" data-sg="${esc(s.key)}" title="${esc(s.longName)}">${esc(s.name)}</button>`).join('')}</div>` : ''}
        <button class="searchbtn" data-act="palette">${ic('search', 15)}<span class="lbl">Search everything</span><kbd>Ctrl K</kbd></button>
        <button class="iconbtn" data-act="theme" title="Theme: ${st.theme}" aria-label="Change theme">${ic(themeIc, 17)}</button>
        <button class="iconbtn" data-act="menu" aria-label="More actions">${ic('dots', 18)}</button>
      </header>
      <nav class="side" id="side">${sideHtml()}</nav>
      <main id="main"></main>
    </div>`;
    renderMain();
  }
  function sideHtml() {
    const M = st.M;
    const cnt = { dictionary: tops().filter(applicable).length, codes: Object.values(M.schemes).filter((s) => s.kind === 'codelist').length, errors: Object.keys(M.errors).length, templates: M.examples.length + 1, files: M.files.length };
    return PAGES.map(([g, ps]) => `<div class="grp">${g}</div>` + ps.map(([k, t, i]) => `<button class="${st.page === k ? 'on' : ''}" data-act="nav" data-page="${k}">${ic(i)}<span>${t}</span>${cnt[k] != null ? `<span class="count">${cnt[k]}</span>` : ''}</button>`).join('')).join('') +
      `<div class="foot">Independent, unofficial reading aid. The published package and EU law remain authoritative.<br><a data-act="about">About, licence and disclaimer</a></div>`;
  }
  function renderMain() {
    const el = $('#main'); if (!el) return;
    const fn = { overview: pOverview, dictionary: pDictionary, codes: pCodes, errors: pErrors, templates: pTemplates, check: pCheck, compare: pCompare, files: pFiles }[st.page];
    el.innerHTML = fn();
    el.scrollTop = 0;
    if (st.page === 'check') { const ta = $('#chkdoc'); if (ta) ta.value = st.chk.text; }
    if (st.page === 'dictionary') { updateCount(); const on = $('#dlist .row.on'); if (on) on.scrollIntoView({ block: 'center' }); }
    if (st.page === 'files' || st.page === 'codes' || st.page === 'templates') { const on = $('.listpane .row.on'); if (on) on.scrollIntoView({ block: 'center' }); }
  }
  function go(page) { st.page = page; $('#side').innerHTML = sideHtml(); renderMain(); }
  function openAttr(key) { st.sel = key; st.dtab = 'overview'; if (st.M.attrs[key] && !isTop(st.M.attrs[key])) st.f.nested = true; go('dictionary'); }
  function openErr(code) { st.errQ = code; go('errors'); }
  function openScheme(iri) { st.codeScheme = iri; go('codes'); }
  function openFile(path) { st.fileSel = path; go('files'); }

  /* ---------------- overview ---------------- */
  function pOverview() {
    const M = st.M; const T = tops().filter(applicable); const mand = T.filter(isMand).length;
    const layersShown = M.layerOrder.filter((k) => { const L = M.layers[k]; return L.kind !== 'subgroup' || !st.sg || k === st.sg; });
    const layerRows = layersShown.map((k, i) => {
      const L = M.layers[k]; const n = T.filter((a) => a.occurrences.some((o) => o.layerKey === k)).length;
      const desc = L.kind === 'core' ? 'common to every Digital Product Passport' : L.kind === 'product' ? `applies to every ${productWord().toLowerCase()} type` : L.longName;
      return `<div class="lay"><span class="num">${i + 1}</span><div><b>${esc(layerWord(k))}</b> <span class="muted small">— ${esc(desc)}</span></div><div class="small muted" style="text-align:right;white-space:nowrap">${n} field${n === 1 ? '' : 's'} <span class="badge" style="margin-left:6px">${esc(L.version)}</span></div></div>`;
    }).join('');
    const views = M.viewOrder.map((v) => {
      const list = T.filter((a) => primaryView(a) === v); const m = list.filter(isMand).length;
      return `<button class="view" data-act="gofilter" data-view="${esc(v)}"><div class="h">${viewIcon(v)}${esc(viewName(v))}</div><div class="a">${esc(M.views[v].audience)}</div><div class="c">${list.length} field${list.length === 1 ? '' : 's'} · ${m} mandatory</div></button>`;
    }).join('');
    const core = M.schemaMetas.find((m) => M.layers[m.layerKey] && M.layers[m.layerKey].kind === 'core' && m.json.required);
    const coreReq = core ? core.json.required : [];
    const relRules = Object.values(M.releaseRules || {}).sort((a, b) => (M.layerOrder.indexOf(a.layerKey) + 1 || 99) - (M.layerOrder.indexOf(b.layerKey) + 1 || 99));
    const fixedTop = M.checks.filter((c) => c.type === 'fixed' && c.sub.length === 0 && !c.key.includes('.'));
    const unk = M.checks.find((c) => c.type === 'unknown');
    const fk = {}; M.files.forEach((f) => { fk[f.kind] = (fk[f.kind] || 0) + 1; });
    const kinds = [['vocabs', 'Vocabularies', 'Meaning of each field, legal basis, access level, code lists and error messages'], ['shapes', 'SHACL shapes', 'The master validation rules, with the error code for each'], ['schemas', 'JSON Schemas', 'Field names, nesting and value rules for JSON passports'], ['contexts', 'JSON-LD contexts', 'Link each JSON field to its formal semantic identifier'], ['tests', 'Examples', 'Example passports that pass the rules']];
    return `<div class="page">
      <h1>${esc(productWord())} passport data model</h1>
      <p class="lead">What a passport must contain, how each field is written in JSON, the rules it must pass at registration and the error you get when it doesn't. Generated from <span class="mono small">${esc(M.zipName)}</span>${st.sg ? ` and shown for <b>${esc(sgName(st.sg))}</b> (${esc(M.layers[st.sg].longName)})` : ''}.</p>
      <div class="metrics">
        <div class="metric"><b>${T.length}</b><span>fields${st.sg ? ' for ' + esc(sgName(st.sg)) : ''}</span></div>
        <div class="metric"><b>${mand}</b><span>mandatory</span></div>
        <div class="metric"><b>${Object.keys(M.errors).length}</b><span>error messages</span></div>
        <div class="metric"><b>${Object.values(M.schemes).filter((s) => s.kind === 'codelist').length}</b><span>code lists</span></div>
      </div>
      <h2>How a passport is built</h2>
      <p class="muted small">One JSON document; its fields come from layers that stack on each other, each with its own release.</p>
      <div class="stack">${layerRows}</div>
      <h2>Who can see what</h2>
      <p class="muted small">Fields are grouped into access views. Restricted views are separate parts of the passport.</p>
      <div class="views">${views}</div>
      <h2>Rules every passport must pass</h2>
      <div class="rulelist">
        <div class="card"><h3 style="margin-top:0">Mandatory core fields</h3><ul class="rules">${coreReq.map((k) => `<li><a data-act="attr" data-key="${esc(k)}">${esc(M.attrs[k] ? M.attrs[k].label : k)}</a> <span class="faint mono xs">${esc(k)}</span></li>`).join('')}</ul></div>
        <div class="card"><h3 style="margin-top:0">Declare the releases you follow</h3><p class="small muted" style="margin:0 0 6px"><code>contentSpecificationIds</code> lists one release per layer:</p><ul class="rules">${relRules.filter((r) => !st.sg || !M.layers[r.layerKey] || M.layers[r.layerKey].kind !== 'subgroup' || r.layerKey === st.sg).map((r) => `<li><span class="mono xs">${esc(releaseExample(r.pattern))}</span></li>`).join('') || '<li class="faint">None found</li>'}</ul></div>
        <div class="card"><h3 style="margin-top:0">Fixed values</h3><ul class="rules">${fixedTop.map((c) => `<li><a data-act="attr" data-key="${esc(c.key)}">${esc(c.key)}</a> must be <b>${c.allowed.map((x) => esc(conceptLabel(x))).join(' or ')}</b></li>`).join('')}<li>Each measured value has a fixed unit (see the field's Values tab)</li>${unk ? '<li>No fields outside the data model</li>' : ''}</ul></div>
        <div class="card"><h3 style="margin-top:0">Value formats</h3><ul class="rules"><li><b>Codes</b> are ${M.codesAsNotation ? 'short codes from a code list, e.g. <code>"validStatus"</code>' : 'full web addresses from a code list'}</li><li><b>Measured values</b> are <code>{"unit": …, "value": …}</code></li><li><b>Multilingual text</b> is keyed by language: <code>{"en-IE": "…"}</code></li><li><b>Documents</b> are links with a content type</li></ul></div>
      </div>
      <h2>What's in the package</h2>
      <div class="card flush"><table class="tbl"><tr><th>Part</th><th>Files</th><th>What it holds</th></tr>${kinds.map(([k, t, d]) => `<tr><td>${t}</td><td>${fk[k] || 0}</td><td class="muted">${d}</td></tr>`).join('')}</table></div>
      ${M.warnings.length ? `<div class="note">${M.warnings.map(esc).join('<br>')}</div>` : ''}
      <p class="footnote">DPP Explorer is an independent, unofficial reading aid, not affiliated with the European Commission or the DPP Registry. Not legal advice; provided “as is” under the MIT licence. <a data-act="about">About, licence and disclaimer</a>. Loaded ${esc(new Date(M.loadedAt).toLocaleString())}.</p>
    </div>`;
  }

  /* ---------------- dictionary ---------------- */
  function attrMatches(a, q) { if (!q) return true; const hay = [a.key, a.label, a.concept && a.concept.definition, a.concept && a.concept.scopeNote, ...E.attrCodes(st.M, a)].join(' ').toLowerCase(); return q.toLowerCase().split(/\s+/).every((t) => hay.includes(t)); }
  function srcOk(a) { const s = st.f.src; if (!s) return true; if (s === '__sub') return a.occurrences.some((o) => st.M.layers[o.layerKey] && st.M.layers[o.layerKey].kind === 'subgroup'); return a.occurrences.some((o) => o.layerKey === s); }
  function dictRows() {
    const M = st.M, f = st.f; const out = [];
    const collect = (a, depth, into) => {
      for (const ck of a.children) {
        const c = M.attrs[ck]; if (!c) continue; const sub = []; collect(c, depth + 1, sub);
        const self = attrMatches(c, f.q);
        if (!f.q || self || sub.length) { into.push({ a: c, depth, dim: !!f.q && !self }); into.push(...sub); }
      }
    };
    for (const v of M.viewOrder.filter((x) => !f.view || f.view === x)) {
      const list = [];
      for (const a of tops().filter((x) => primaryView(x) === v)) {
        if (!srcOk(a) || !applicable(a) || (f.mand && !isMand(a))) continue;
        const kids = []; if (f.nested || f.q) collect(a, 1, kids);
        const self = attrMatches(a, f.q);
        if (self || kids.length) { list.push({ a, depth: 0, dim: !self }); list.push(...kids); }
      }
      if (list.length) out.push({ view: v, list });
    }
    return out;
  }
  function listHtml() {
    const g = dictRows(); const M = st.M;
    if (!g.length) return '<div class="empty"><div><h2>No fields match</h2><p class="small">Try clearing the filters.</p></div></div>';
    return g.map((x) => `<div class="sect">${viewIcon(x.view)}<b>${esc(viewName(x.view))}</b><span class="aud" title="${esc(M.views[x.view].audience)}">${esc(M.views[x.view].audience)}</span></div>` + x.list.map(({ a, depth, dim }) =>
      `<button class="row d${Math.min(depth, 3)} ${st.sel === a.key ? 'on' : ''} ${dim ? 'dim' : ''}" data-act="attr" data-key="${esc(a.key)}"><div class="t"><span class="nm">${esc(a.label)}</span>${statusHtml(a)}</div><div class="sub">${esc(a.name)}${depth ? '' : ' · ' + esc(srcWord(a))}</div></button>`).join('')).join('');
  }
  function updateCount() { const n = dictRows().reduce((s, g) => s + g.list.length, 0); const c = $('#dcount'); if (c) c.textContent = `${n} field${n === 1 ? '' : 's'}${st.sg ? ' for ' + sgName(st.sg) : ''}`; }
  function refreshList() { const el = $('#dlist'); if (!el) return; const y = el.scrollTop; el.innerHTML = listHtml(); el.scrollTop = y; updateCount(); }
  function pDictionary() {
    const M = st.M; const f = st.f; const sgL = st.sg ? M.layers[st.sg] : null;
    const srcOpts = [['', 'Any source'], ...M.layerOrder.filter((k) => M.layers[k].kind !== 'subgroup').map((k) => [k, layerWord(k)]), sgL ? [sgL.key, sgL.name + '-specific'] : M.subgroups.length ? ['__sub', 'Type-specific'] : null].filter(Boolean);
    return `<div class="split ${st.sel ? 'has-sel' : ''}" id="split">
      <div class="listpane">
        <div class="tools">
          <input class="input" id="q" type="search" placeholder="Filter by name, description, article or error code" value="${esc(f.q)}" aria-label="Filter fields">
          <div class="ctl">
            <select class="select" data-act="f-view" aria-label="Access view"><option value="">All views</option>${M.viewOrder.map((v) => `<option value="${esc(v)}" ${f.view === v ? 'selected' : ''}>${esc(viewName(v))}</option>`).join('')}</select>
            <select class="select" data-act="f-src" aria-label="Rule source">${srcOpts.map(([k, t]) => `<option value="${esc(k)}" ${f.src === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
          </div>
          <div class="ctl"><label><input type="checkbox" class="toggle" data-act="f-mand" ${f.mand ? 'checked' : ''}>Mandatory only</label>
            <label><input type="checkbox" class="toggle" data-act="f-nested" ${f.nested ? 'checked' : ''}>Nested fields</label></div>
          <div class="ctl xs faint"><span id="dcount"></span><span class="spacer"></span>${f.q || f.view || f.src || f.mand || f.nested ? '<a data-act="f-clear">Reset filters</a>' : ''}<a data-act="csv">Export CSV</a></div>
        </div>
        <div class="scroll" id="dlist">${listHtml()}</div>
      </div>
      <div class="pane detail" id="detail">${detailHtml()}</div>
    </div>`;
  }
  function detailHtml() {
    const a = st.sel && st.M.attrs[st.sel];
    if (!a) return `<div class="empty"><div>${ic('book', 28)}<h2>Select a field</h2><p class="small">Pick a field on the left to see what it means, how to fill it in, the rules it must pass and the errors it can raise.</p><p class="small">Tip: press <kbd style="margin:0">Ctrl K</kbd> to search everything.</p></div></div>`;
    const M = st.M; const f = a.field; const c = a.concept;
    const crumbs = []; let p = a.parentKey; while (p) { crumbs.unshift(p); p = M.attrs[p] && M.attrs[p].parentKey; }
    const top = M.attrs[a.key.split('.')[0]] || a;
    const shapes = M.shapeRules[a.key] || [];
    const codes = E.attrCodes(M, a); const kidCodes = []; const walk = (x) => x.children.forEach((k) => { const ch = M.attrs[k]; if (ch) { E.attrCodes(M, ch).forEach((cc) => kidCodes.push([cc, ch])); walk(ch); } }); walk(a);
    const allCodes = [...new Set([...codes, ...kidCodes.map((x) => x[0])])];
    const sc = schemeOf(f.vocab);
    const tabs = [['overview', 'Overview'], ['values', 'Values', sc ? sc.concepts.length : null], ['rules', 'Rules', a.occurrences.length + shapes.length], ['errors', 'Errors', allCodes.length], ['technical', 'Technical']];
    const views = [...new Set(a.occurrences.map((o) => o.view))];
    return `<div class="inner">
      <button class="btn ghost sm back" data-act="back">${ic('left', 14)} All fields</button>
      ${crumbs.length ? `<div class="crumbs">${crumbs.map((k) => `<a data-act="attr" data-key="${esc(k)}">${esc(M.attrs[k] ? M.attrs[k].label : k)}</a>`).join(' › ')} ›</div>` : ''}
      <div class="dhead"><h1>${esc(a.label)}</h1><div class="jname">${esc(a.key)} ${copyBtn(a.name)}</div></div>
      <div class="meta">${views.map((v) => `<span title="${esc(M.views[v].audience)}">${viewIcon(v)}${esc(viewName(v))}</span>`).join('')}<span>${esc(srcWord(a))}</span><span>${esc(typeLabel(f))}</span>${isTop(a) ? (st.sg ? pillFor(a, st.sg) : '') : `<span class="pill ${reqStatus(a, null).s}">${reqStatus(a, null).s === 'M' ? 'Required in group' : RLBL[reqStatus(a, null).s]}</span>`}</div>
      <div class="tabs" role="tablist">${tabs.map(([k, t, n]) => `<button class="${st.dtab === k ? 'on' : ''}" data-act="dtab" data-tab="${k}" role="tab">${t}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>
      ${{ overview: tOverview, values: tValues, rules: tRules, errors: tErrors, technical: tTech }[st.dtab](a, { f, c, top, shapes, codes, kidCodes, allCodes, sc })}
    </div>`;
  }
  function tOverview(a, x) {
    const M = st.M; const sc = x.c && x.c.scope;
    const sgList = st.sg ? M.subgroups.filter((s) => s.key === st.sg) : M.subgroups;
    const rows = sgList.map((sg) => { const r = reqStatus(x.top, sg.key); const reg = regFor(x.top, sg); return `<tr><td><b>${esc(sg.name)}</b> <span class="faint small">${esc(sg.longName)}</span></td><td>${r.s ? `<span class="pill ${r.s}">${RLBL[r.s]}</span>` : '<span class="pill N">Not used</span>'}</td><td class="muted">${reg ? esc(reg.text) : '—'}</td></tr>`; }).join('');
    return `<p class="def">${esc(x.c ? x.c.definition || '—' : 'No vocabulary entry found for this field.')}</p>
      <dl class="facts">
        ${sc && sc.reference ? `<dt>Legal basis</dt><dd>${esc(sc.reference)}</dd>` : ''}
        ${sc && sc.access ? `<dt>Access</dt><dd>${esc(sc.access)}</dd>` : ''}
        <dt>Format</dt><dd>${esc(typeLabel(x.f))}</dd>
        ${x.f.code ? `<dt>Error code</dt><dd>${codeLink(x.f.code)} <span class="muted small">${esc((M.errors[x.f.code] || {}).text || '')}</span></dd>` : ''}
        ${sc && sc.remark ? `<dt>Remark</dt><dd>${esc(sc.remark)}</dd>` : ''}
      </dl>
      ${M.subgroups.length ? `<h3>${st.sg ? 'For ' + esc(sgName(st.sg)) : 'By ' + esc(typeWord().toLowerCase())}</h3><div class="card flush"><table class="tbl"><tr><th>Type</th><th>Schema enforces</th><th>Regulation says</th></tr>${rows}</table></div>${!isTop(a) ? `<p class="small faint" style="margin-top:6px">Shown for the parent field <b>${esc(x.top.label)}</b>.</p>` : ''}` : ''}
      ${a.example ? `<h3>Example</h3><div class="small faint">From <a data-act="file" data-path="${esc(a.example.file)}">${esc(a.example.file.split('/').pop())}</a></div><pre class="json">${jsonHtml({ [a.name]: a.example.value }, '', 0, true, false)}</pre>` : ''}
      ${a.children.length ? `<h3>Fields inside this group</h3><div class="card flush"><table class="tbl">${a.children.map((k) => M.attrs[k]).filter(Boolean).map((ch) => { const r = reqStatus(ch, null); return `<tr class="click" data-act="attr" data-key="${esc(ch.key)}"><td>${esc(ch.label)}<div class="mono xs faint">${esc(ch.name)}</div></td><td class="muted small">${esc(typeLabel(ch.field))}</td><td><span class="st st-${r.s}">${r.s === 'M' ? 'Required' : RLBL[r.s]}</span></td></tr>`; }).join('')}</table></div>` : ''}`;
  }
  function tValues(a, x) {
    const units = unitsFor(a, 'unit'), ru = unitsFor(a, 'valueRange.unit');
    return `<ul class="rules"><li><b>Format:</b> ${esc(typeLabel(x.f))}</li>${jsonRules(x.f).map((r) => `<li>${r}</li>`).join('')}
        ${units.length ? `<li><b>Unit:</b> ${units.map((u) => `${esc(conceptLabel(u))} <code>${esc(u)}</code>`).join(' or ')}</li>` : ''}
        ${ru.length ? `<li><b>Test-condition unit:</b> ${ru.map((u) => `${esc(conceptLabel(u))} <code>${esc(u)}</code>`).join(' or ')}</li>` : ''}</ul>
      ${x.sc ? `<h3>Allowed values · ${esc(x.sc.title)}</h3><div class="card flush"><table class="tbl"><tr><th>Label</th><th>Value to use in the JSON</th></tr>${x.sc.concepts.map((v) => `<tr><td>${esc(v.label || v.notation)}${v.altLabels.length ? `<div class="xs faint">${esc(v.altLabels.join(' · '))}</div>` : ''}</td><td class="mono xs">${esc(codeValue(v))} ${copyBtn(codeValue(v))}</td></tr>`).join('')}</table></div>` : x.f.vocab ? `<div class="note">Values come from <code>${esc(x.f.vocab)}</code>, which is not in this package.</div>` : ''}
      <h3>Template</h3><pre class="json">${jsonHtml({ [a.name]: templateValue(x.f, false) }, '', 0, true, false)}</pre>`;
  }
  function rulesHtml(rules) { if (!rules || !rules.length) return ''; return `<ul class="rules">${rules.map((r) => `<li>${r.html}${r.code ? ' ' + codeLink(r.code) : ''}${r.sparql ? ` <details style="display:inline"><summary>query</summary><pre class="json">${esc(r.sparql.trim())}</pre></details>` : ''}${rulesHtml(r.children)}</li>`).join('')}</ul>`; }
  function tRules(a, x) {
    return `<div class="rsrc">JSON Schema · checked at registration</div>
      <ul class="rules">${a.occurrences.map((o) => `<li>${o.required ? '<b>Mandatory</b>' : o.conditional ? '<b>One of a group</b>' : 'Optional'} in <a data-act="file" data-path="${esc(o.schema)}">${esc(o.schema.split('/').pop())}</a> <span class="faint">(${esc(viewName(o.view))})</span></li>`).join('')}${jsonRules(x.f).map((r) => `<li>${r}</li>`).join('')}</ul>
      ${x.shapes.length ? x.shapes.map((s) => `<div class="rsrc">SHACL · <a data-act="file" data-path="${esc(s.src.file)}">${esc(s.src.file.split('/').pop())}</a> ${s.code ? codeLink(s.code) : ''}</div>${rulesHtml(s.rules)}`).join('') : '<div class="rsrc">No separate SHACL rule targets this field; its parent group\'s rules cover it.</div>'}`;
  }
  function tErrors(a, x) {
    const M = st.M;
    if (!x.allCodes.length) return '<p class="muted">No error code is attached to this field.</p>';
    return x.allCodes.map((cc) => { const e = M.errors[cc]; const via = x.kidCodes.find((k) => k[0] === cc && !x.codes.includes(cc)); return `<div class="errline">${codeLink(cc)}<div>${e ? esc(e.text) : '<span class="faint">Not found in the error catalogues</span>'}${via ? ` <span class="faint small">via ${esc(via[1].name)}</span>` : ''}</div></div>`; }).join('');
  }
  function tTech(a, x) {
    const M = st.M; const c = x.c; const ctx = M.contexts[a.key];
    const fileLinks = (arr) => [...new Set(arr)].map((p) => `<a data-act="file" data-path="${esc(p)}">${esc(p)}</a>`).join('<br>');
    return `<dl class="facts">
      ${c ? `<dt>Semantic concept</dt><dd class="mono xs">${esc(c.iri)} ${copyBtn(c.iri)}</dd>` : ''}
      ${ctx ? `<dt>JSON-LD mapping</dt><dd class="mono xs">${esc(ctx.iri || '')}${ctx.type ? `<br>type ${esc(ctx.type)}` : ''}${ctx.container ? `<br>container ${esc(ctx.container)}` : ''}${ctx.vocab ? `<br>codes from ${esc(ctx.vocab)}` : ''}</dd>` : ''}
      <dt>JSON Schema</dt><dd class="small">${fileLinks(a.occurrences.map((o) => o.schema))}</dd>
      ${x.shapes.length ? `<dt>SHACL</dt><dd class="small">${fileLinks(x.shapes.map((s) => s.src.file))}</dd>` : ''}
      ${c && c.file ? `<dt>Vocabulary</dt><dd class="small">${fileLinks([c.file])}</dd>` : ''}
      ${c && c.sources.length ? `<dt>Source</dt><dd class="small">${c.sources.map((s) => `<a href="${esc(s)}" target="_blank" rel="noopener">${esc(s)}</a>`).join('<br>')}</dd>` : ''}
      ${c && c.access ? `<dt>Information type</dt><dd>${esc(conceptLabel(c.access))} <span class="faint mono xs">${esc(localName(c.access))}</span></dd>` : ''}
      ${c ? `<dt>Status</dt><dd>${esc(c.status || '—')} · created ${esc(c.created || '—')}</dd>` : ''}
    </dl>`;
  }
  function refreshDetail() { const d = $('#detail'); if (d) { d.innerHTML = detailHtml(); d.scrollTop = 0; } const s = $('#split'); if (s) s.classList.toggle('has-sel', !!st.sel); }

  /* ---------------- code lists ---------------- */
  function pCodes() {
    const M = st.M; const lists = Object.values(M.schemes).filter((s) => s.kind === 'codelist').sort((a, b) => a.title.localeCompare(b.title));
    const sel = (st.codeScheme && M.schemes[st.codeScheme]) || lists[0];
    if (!sel) return '<div class="empty"><div><h2>No code lists in this package</h2></div></div>';
    const users = M.attrOrder.map((k) => M.attrs[k]).filter((a) => a.field.vocab === sel.iri);
    const unitUsers = [...new Set(M.checks.filter((c) => c.type === 'fixed' && c.allowed.some((x) => typeof x === 'string' && (M.codesAsNotation ? !!sel.byNotation[x.toLowerCase()] : x.startsWith(sel.iri + '#')))).map((c) => c.key))];
    return `<div class="split wide-list has-sel">
      <div class="listpane"><div class="tools"><span class="small muted">${lists.length} code lists. Fields marked “Code from list” take one of these values, written as ${M.codesAsNotation ? 'the code shown' : 'the full web address'}.</span></div><div class="scroll">
        ${lists.map((s) => `<button class="row ${s === sel ? 'on' : ''}" data-act="scheme" data-iri="${esc(s.iri)}"><div class="t"><span class="nm">${esc(s.title.replace(/\s*Vocabulary$/i, ''))}</span><span class="st st-O">${s.concepts.length}</span></div><div class="sub">${esc(s.notation)} · ${esc(M.layers[s.layerKey] ? layerWord(s.layerKey) : '')}</div></button>`).join('')}
      </div></div>
      <div class="pane detail"><div class="inner">
        <h1>${esc(sel.title)}</h1><p class="def">${esc(sel.definition || '')}</p>
        <dl class="facts"><dt>Identifier</dt><dd class="mono xs">${esc(sel.iri)} ${copyBtn(sel.iri)}</dd><dt>Version</dt><dd>${esc(sel.version || '—')}${sel.created ? ' · created ' + esc(sel.created) : ''}</dd><dt>File</dt><dd class="small"><a data-act="file" data-path="${esc(sel.file)}">${esc(sel.file)}</a></dd>
        ${users.length ? `<dt>Used by</dt><dd class="small">${linkList(users.map((a) => a.key))}</dd>` : ''}${unitUsers.length ? `<dt>Units fixed for</dt><dd class="small">${linkList(unitUsers)}</dd>` : ''}</dl>
        <h3>${sel.concepts.length} values</h3>
        <div class="card flush"><table class="tbl"><tr><th>Label</th><th>Value to use in the JSON</th><th>Notes</th></tr>
        ${sel.concepts.map((x) => `<tr><td><b style="font-weight:500">${esc(x.label || x.notation)}</b>${x.altLabels.length ? `<div class="xs faint">${esc(x.altLabels.join(' · '))}</div>` : ''}</td><td class="mono xs">${esc(codeValue(x))} ${copyBtn(codeValue(x))}</td><td class="small muted">${esc(x.definition || x.scopeNote || '')}${fixedFor(x.iri)}${x.status && x.status !== 'CURRENT' ? ` <span class="pill C">${esc(x.status)}</span>` : ''}</td></tr>`).join('')}</table></div>
      </div></div></div>`;
  }

  /* ---------------- errors ---------------- */
  function errRows() {
    const M = st.M; const q = st.errQ.toLowerCase();
    const list = Object.values(M.errors).filter((e) => !q || (e.code + ' ' + e.text + ' ' + [...e.usedBy].join(' ')).toLowerCase().includes(q)).sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
    return { list, html: list.length ? list.map((e) => `<tr><td class="mono xs" style="white-space:nowrap">${esc(e.code)}</td><td>${esc(e.text)}</td><td class="small">${linkList([...e.usedBy]) || '<span class="faint">—</span>'}</td></tr>`).join('') : '<tr><td colspan="3" class="faint" style="padding:24px">No messages match.</td></tr>' };
  }
  function pErrors() {
    const M = st.M; const r = errRows();
    return `<div class="page" style="max-width:1200px">
      <h1>Error messages</h1><p class="lead">The registry reports one of these codes when a passport fails a rule. Each code belongs to one field or to a shared structure such as a measured value.</p>
      <div class="ctl" style="margin-bottom:12px"><input class="input" id="errq" type="search" placeholder="Search by code, message or field" value="${esc(st.errQ)}" style="max-width:420px"><span class="small faint" id="errcount">${r.list.length} of ${Object.keys(M.errors).length}</span><span class="spacer"></span><button class="btn sm" data-act="errcsv">${ic('download', 14)} Export CSV</button></div>
      <div class="card flush"><table class="tbl"><thead><tr><th style="width:150px">Code</th><th>Message</th><th style="width:28%">Raised for</th></tr></thead><tbody id="errbody">${r.html}</tbody></table></div>
    </div>`;
  }

  /* ---------------- templates & examples ---------------- */
  function pTemplates() {
    const M = st.M; const sel = st.exSel;
    const groups = {}; M.examples.forEach((e, i) => { const g = layerWord(e.layerKey).replace(/-specific$/, '').replace(/-wide$/, ''); (groups[g] = groups[g] || []).push([e, i]); });
    const list = `<button class="row ${sel === 'tpl' ? 'on' : ''}" data-act="ex" data-sel="tpl"><div class="t"><span class="nm">Template builder</span></div><div class="sub">Blank passport for ${esc(sgName(st.sg))}</div></button>` +
      Object.entries(groups).map(([g, items]) => `<div class="sect"><b>${esc(g)}</b><span class="aud">Commission examples</span></div>` + items.map(([e, i]) => `<button class="row ${String(sel) === String(i) ? 'on' : ''}" data-act="ex" data-sel="${i}"><div class="t"><span class="nm">${esc(e.name)}</span><span class="st st-O">${e.view === 'all' ? 'All views' : esc(viewName(e.view))}</span></div><div class="sub">${esc(e.path)}</div></button>`).join('')).join('');
    let detail;
    if (sel === 'tpl') {
      const doc = buildTemplate(st.sg, st.tpl.views, st.tpl.mand);
      detail = `<h1>Template builder</h1><p class="muted">A starting passport for <b>${esc(sgName(st.sg))}</b>${st.sg ? '' : ' (pick a type in the top bar for type-specific fields)'}. Values come from the Commission examples where available, otherwise placeholders.</p>
        <div class="ctl" style="margin:12px 0"><span class="small muted">Views</span>${M.viewOrder.map((v) => `<label><input type="checkbox" class="toggle" data-act="tpl-view" data-view="${esc(v)}" ${st.tpl.views.has(v) ? 'checked' : ''}>${esc(viewName(v))}</label>`).join('')}<label><input type="checkbox" class="toggle" data-act="tpl-mand" ${st.tpl.mand ? 'checked' : ''}>Mandatory only</label><span class="spacer"></span><button class="btn sm" data-act="tpldl">${ic('download', 14)} Download</button><button class="btn sm" data-act="tplcheck">${ic('shield', 14)} Check it</button></div>
        <pre class="json">${jsonHtml(doc, '', 0, st.exLabels, true)}</pre>`;
    } else {
      const ex = M.examples[+sel] || M.examples[0];
      detail = `<h1>${esc(ex.name)}</h1><div class="meta" style="margin-top:0"><span>${esc(layerWord(ex.layerKey))}</span><span>${ex.view === 'all' ? 'All views' : viewIcon(ex.view) + esc(viewName(ex.view))}</span>${ex.expect === 'pass' ? '<span class="pill M">Expected to pass</span>' : ''}</div>
        <div class="ctl" style="margin:14px 0"><label><input type="checkbox" class="toggle" data-act="exlabels" ${st.exLabels ? 'checked' : ''}>Show labels for codes</label><span class="spacer"></span><button class="btn sm" data-act="exdl">${ic('download', 14)} Download</button><button class="btn sm" data-act="excheck">${ic('shield', 14)} Check it</button></div>
        <p class="small faint">Field names are links to the data dictionary.</p>
        <pre class="json">${jsonHtml(ex.json, '', 0, st.exLabels, true)}</pre>`;
    }
    return `<div class="split wide-list has-sel"><div class="listpane"><div class="scroll">${list}</div></div><div class="pane detail"><div class="inner">${detail}</div></div></div>`;
  }

  /* ---------------- checker ---------------- */
  function lineOf(text, path) {
    const lines = text.split('\n'); let at = -1;
    for (const seg of path.split('/').filter(Boolean)) {
      if (/^\d+$/.test(seg)) continue;
      const re = new RegExp('"' + seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"\\s*:');
      let found = -1; for (let i = Math.max(at, 0); i < lines.length; i++) if (re.test(lines[i])) { found = i; break; }
      if (found < 0) break; at = found;
    }
    return at >= 0 ? at + 1 : null;
  }
  function selectLine(n) {
    const ta = $('#chkdoc'); if (!ta || !n) return; const lines = ta.value.split('\n');
    let s = 0; for (let i = 0; i < n - 1; i++) s += lines[i].length + 1;
    ta.focus(); ta.setSelectionRange(s, s + (lines[n - 1] || '').length);
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 20; ta.scrollTop = Math.max(0, (n - 6) * lh);
  }
  function keyFromPath(path) { let k = path.replace(/^\//, '').split('/').filter((x) => !/^\d+$/.test(x)).join('.'); while (k && !st.M.attrs[k]) k = k.split('.').slice(0, -1).join('.'); return k; }
  function hintFor(a, e) {
    if (!a) return 'Remove it, or check its spelling and where it sits in the structure.';
    const units = unitsFor(a, 'unit'); const sc = schemeOf(a.field.vocab);
    if (e.missing && keyFromPath(e.path) !== a.key) return 'Add the missing field inside this group.';
    if (e.missing) return `Add this field (${typeLabel(a.field)}).`;
    if (/unit|valueRange/.test(e.path) && units.length) return `Unit must be ${units.map(conceptLabel).join(' or ')}.`;
    if (sc) return `Use a value from “${sc.title}” (see the field's Values tab).`;
    const r = jsonRules(a.field).map(stripHtml)[0];
    return `Expected ${typeLabel(a.field)}${r ? ' — ' + r : ''}.`;
  }
  function pCheck() {
    const M = st.M; const c = st.chk; const r = c.results;
    let res = '';
    if (r && r.parseError) res = `<div class="banner bad">${ic('alert')} Not valid JSON: ${esc(r.parseError)}</div>`;
    else if (r) {
      const errs = r.errors; const groups = new Map();
      for (const e of errs) { const k = keyFromPath(e.path) || ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
      res = (errs.length ? `<div class="banner bad">${ic('alert')} ${errs.length} problem${errs.length === 1 ? '' : 's'} in ${groups.size} field${groups.size === 1 ? '' : 's'}</div>` : `<div class="banner ok">${ic('check')} No problems found</div>`) +
        `<div class="verdicts">${r.views.map((v) => { const n = errs.filter((e) => (e.views || [e.view]).includes(v)).length; return `<div class="verdict ${n ? 'fail' : 'pass'}"><div class="v">${viewIcon(v)} ${esc(viewName(v))} · ${esc(r.sgName)}</div><b>${n ? ic('x', 15) + n + ' problem' + (n === 1 ? '' : 's') : ic('check', 15) + 'Passes'}</b></div>`; }).join('')}</div>` +
        [...groups.entries()].map(([k, list]) => { const a = M.attrs[k]; const par = a && a.parentKey && M.attrs[a.parentKey]; return `<div class="egroup"><div class="eh">${a ? `<b>${par ? esc(par.label) + ' › ' : ''}${esc(a.label)}</b><span class="mono xs faint">${esc(k)}</span><span class="spacer"></span><a class="small" data-act="attr" data-key="${esc(k)}">Open field</a>` : '<b>Unrecognised fields</b>'}</div>` +
          list.map((e) => { const ln = lineOf(c.text, e.path); return `<div class="eitem"><div>${e.code ? codeLink(e.code) : ''} <span class="msg">${esc(e.code && M.errors[e.code] ? M.errors[e.code].text : e.msg)}</span></div><div class="hint">${esc(hintFor(a, e))}</div><div class="det">${esc(e.path || '/')} — ${esc(e.msg)} <span class="faint">(${esc(e.source)})</span> ${ln ? `<button class="linebtn" data-act="line" data-n="${ln}">line ${ln}</button>` : ''}</div></div>`; }).join('') + '</div>'; }).join('');
    }
    return `<div class="checkgrid">
      <div class="editor"><div class="tools"><button class="btn sm" data-act="chkopen">${ic('upload', 14)} Open file</button>
        <select class="select" data-act="chkex" aria-label="Load an example"><option value="">Load an example…</option>${M.examples.map((e, i) => `<option value="${i}">${esc(e.name)} · ${esc(layerWord(e.layerKey))}</option>`).join('')}</select>
        <span class="spacer"></span><button class="btn ghost sm" data-act="chkbreak" title="Introduce typical mistakes to see how errors look">Demo mistakes</button></div>
        <textarea id="chkdoc" wrap="off" spellcheck="false" aria-label="Passport JSON" placeholder="Paste a passport in JSON, open a file, or drop one on the page"></textarea></div>
      <div class="pane detail"><div class="inner">
        <h1>Check a passport</h1><p class="muted">Runs the package's JSON Schemas plus the key SHACL rules: fixed units and values, code-list membership, release declarations and unknown fields. Nothing leaves your computer.</p>
        <div class="card" style="margin:14px 0"><div class="ctl"><label><input type="checkbox" class="toggle" data-act="chk-auto" ${c.auto ? 'checked' : ''}>Detect ${esc(typeWord().toLowerCase())} and views from the passport</label></div>
          ${c.auto ? '' : `<div class="ctl" style="margin-top:10px"><span class="small muted">Checking as <b>${esc(sgName(st.sg))}</b> (set in the top bar) for views</span>${M.viewOrder.map((v) => `<label><input type="checkbox" class="toggle" data-act="chk-view" data-view="${esc(v)}" ${c.views.has(v) ? 'checked' : ''}>${esc(viewName(v))}</label>`).join('')}</div>`}
          <div style="margin-top:12px"><button class="btn primary" data-act="chkrun">${ic('shield', 15)} Check passport</button></div></div>
        ${res}
        <p class="small faint" style="margin-top:18px">A reading aid that reproduces the package's rules; not the registry's official validator.</p>
      </div></div></div>`;
  }
  function runCheck() {
    const M = st.M; const c = st.chk; const ta = $('#chkdoc'); if (ta) c.text = ta.value;
    let doc; try { doc = JSON.parse(c.text); } catch (e) { c.results = { parseError: e.message }; renderMain(); return; }
    let sg = st.sg; let views;
    if (c.auto) {
      const d = detectFromDoc(doc); sg = d.sg; views = d.views; c.views = new Set(d.views);
      const ids = Array.isArray(doc.contentSpecificationIds) ? doc.contentSpecificationIds.filter((x) => typeof x === 'string') : [];
      if (ids.length && !ids.some((x) => /\/products?\//.test(x))) { sg = 'core'; views = new Set([M.viewOrder.find((v) => M.views[v].includesCore) || M.viewOrder[0]]); }
    } else { views = c.views.size ? c.views : new Set([M.viewOrder[0]]); }
    const vlist = M.viewOrder.filter((v) => views.has(v));
    c.results = { errors: st.V.check(doc, sg || null, vlist), views: vlist, sgName: sg === 'core' ? 'Core only' : sg ? M.layers[sg].name : 'product level' };
    renderMain();
  }

  /* ---------------- compare ---------------- */
  function pCompare() {
    const M = st.M; const B = st.B;
    const head = `<h1>Compare versions</h1><p class="lead">Load another package to see what changed: fields added or removed, new mandatory requirements, changed rules, error messages and code-list values.</p>`;
    if (!B) return `<div class="page">${head}<div class="card"><p>Open package (A): <b>${esc(M.zipName)}</b></p><button class="btn primary" data-act="cmpopen">${ic('upload', 15)} Choose package B</button><p class="small faint" style="margin:12px 0 0">Tip: open the older release as A and compare with the newer one, so “added” means new.</p></div></div>`;
    const rows = st.diff || []; const q = st.diffQ.toLowerCase(); const areas = [...new Set(rows.map((r) => r.area))];
    const shown = rows.filter((r) => (!st.diffArea || r.area === st.diffArea) && (!q || (r.item + r.change + r.before + r.after).toLowerCase().includes(q)));
    const pk = (X, lbl) => `<div class="card"><div class="small faint">${lbl}</div><b>${esc(X.zipName)}</b><div class="xs mono muted" style="margin-top:4px">${X.layerOrder.map((k) => esc(X.layers[k].name + ' ' + X.layers[k].version)).join(' · ')}</div></div>`;
    return `<div class="page" style="max-width:1200px">${head}
      <div class="metrics" style="grid-template-columns:1fr 1fr">${pk(M, 'A · open package')}${pk(B, 'B · compared')}</div>
      <div class="ctl" style="margin:6px 0 14px"><button class="btn sm" data-act="cmpopen">Change B</button><button class="btn sm" data-act="cmpswap">Swap A and B</button><button class="btn ghost sm" data-act="cmpclear">Close comparison</button></div>
      ${!rows.length ? `<div class="banner ok">${ic('check')} The two packages have identical content</div>` : `
      <div class="ctl" style="margin-bottom:12px"><input class="input" id="diffq" type="search" placeholder="Filter changes" value="${esc(st.diffQ)}" style="max-width:300px"><div class="seg"><button class="${!st.diffArea ? 'on' : ''}" data-act="diffarea" data-area="">All ${rows.length}</button>${areas.map((a) => `<button class="${st.diffArea === a ? 'on' : ''}" data-act="diffarea" data-area="${esc(a)}">${esc(a)} ${rows.filter((r) => r.area === a).length}</button>`).join('')}</div><span class="spacer"></span><button class="btn sm" data-act="diffcsv">${ic('download', 14)} Export CSV</button></div>
      <div class="card flush"><table class="tbl"><thead><tr><th>Area</th><th>Item</th><th>Change</th><th>Before (A)</th><th>After (B)</th></tr></thead><tbody>
      ${shown.map((r) => `<tr><td class="small muted">${esc(r.area)}</td><td>${r.key && M.attrs[r.key] ? `<a class="mono xs" data-act="attr" data-key="${esc(r.key)}">${esc(r.item)}</a>` : `<span class="mono xs">${esc(r.item)}</span>`}</td><td class="small ${/Added/.test(r.change) ? 'd-add' : /Removed/.test(r.change) ? 'd-rem' : 'd-chg'}">${esc(r.change)}</td><td class="diffval">${esc(r.before)}</td><td class="diffval">${esc(r.after)}</td></tr>`).join('')}</tbody></table></div>`}</div>`;
  }

  /* ---------------- files ---------------- */
  const FILE_WHAT = { schemas: 'JSON Schema: field names, nesting and value rules for JSON passports.', shapes: 'SHACL shapes: the master validation rules (RDF / Turtle).', vocabs: 'SKOS vocabulary: definitions, code lists or error messages (RDF / Turtle).', contexts: 'JSON-LD context: maps JSON field names to semantic identifiers.', tests: 'Example passport from the Commission.' };
  function selFile() { const M = st.M; return M.files.find((f) => f.path === st.fileSel) || M.files.find((f) => f.kind === 'schemas') || M.files[0]; }
  function codeView(text, name) {
    const isJson = /\.json(ld)?$/i.test(name), isTtl = /\.(ttl|n3|nt)$/i.test(name);
    let src = text; if (isJson) { try { src = JSON.stringify(JSON.parse(text), null, 2); } catch (e) { /* show raw */ } }
    const body = isJson ? hlJson(src) : isTtl ? hlTurtle(src) : esc(src);
    const n = src.split('\n').length; let gutter = ''; for (let i = 1; i <= n; i++) gutter += i + '\n';
    return `<div class="codebox" id="codebox"><pre class="gutter" aria-hidden="true">${gutter}</pre><pre class="code-src">${body}</pre></div>`;
  }
  function filePaneHtml(sel) {
    if (!sel) return '';
    return `<div class="inner" style="max-width:none"><div class="ctl"><h1 style="margin:0;font-size:18px" class="mono">${esc(sel.name)}</h1><span class="spacer"></span><span class="small faint">${(sel.size / 1024).toFixed(1)} KB</span><button class="btn sm" data-act="filedl">${ic('download', 14)} Download</button></div>
      <p class="small muted" style="margin:4px 0 12px"><span class="mono xs">${esc(sel.path)}</span><br>${esc(FILE_WHAT[sel.kind] || '')}${sel.triples ? ` · ${sel.triples} RDF statements` : ''}</p>
      ${sel.text != null ? codeView(sel.text, sel.name) : '<p class="faint">(binary file)</p>'}</div>`;
  }
  function pFiles() {
    const M = st.M; const sel = selFile(); const groups = {};
    M.files.forEach((f) => { const g = f.layerKey ? `${layerWord(f.layerKey)} · ${f.kind}` : 'Other'; (groups[g] = groups[g] || []).push(f); });
    return `<div class="split wide-list has-sel"><div class="listpane"><div class="scroll" id="filelist">${Object.entries(groups).map(([g, fs]) => `<div class="sect"><b>${esc(g)}</b></div>${fs.map((f) => `<button class="row ${f === sel ? 'on' : ''}" data-act="file" data-path="${esc(f.path)}"><div class="t"><span class="nm">${esc(f.name)}</span><span class="st st-O">${(f.size / 1024).toFixed(1)} KB</span></div></button>`).join('')}`).join('')}</div></div>
      <div class="pane detail" id="filepane">${filePaneHtml(sel)}</div></div>`;
  }

  /* ---------------- menu & about ---------------- */
  function toggleMenu(force) {
    st.menu = force != null ? force : !st.menu; const old = $('#menu'); if (old) old.remove();
    if (!st.menu) return;
    const m = document.createElement('div'); m.className = 'menu'; m.id = 'menu';
    m.innerHTML = `<button data-act="load">${ic('upload')} Load another package…</button><button data-act="savehtml">${ic('save')} Save viewer with this package</button><hr><button data-act="csv">${ic('download')} Export data dictionary (CSV)</button><button data-act="errcsv">${ic('download')} Export error messages (CSV)</button><hr><button data-act="about">${ic('info')} About this tool</button>`;
    document.body.appendChild(m);
  }
  function showAbout() {
    closeOverlays(); toggleMenu(false); const M = st.M;
    const para = (t) => esc(t).split(/\n\n+/).map((p) => `<p class="small muted">${p}</p>`).join('');
    const ov = document.createElement('div'); ov.className = 'overlay'; ov.dataset.act = 'closeov'; ov.style.alignItems = 'flex-start'; ov.style.paddingTop = '6vh';
    ov.innerHTML = `<div class="modal" role="dialog" aria-label="About" style="width:min(640px,94vw);max-height:86vh;overflow:auto"><div class="ctl"><h1 style="margin:0">About DPP Explorer</h1><span class="badge">${esc(LIC ? 'v' + LIC.version : '')}</span><span class="spacer"></span><button class="iconbtn" data-act="closeov" aria-label="Close">${ic('x')}</button></div>
      <p class="muted" style="margin-top:10px">A single-file, offline viewer for Digital Product Passport semantic packages: JSON Schemas, SHACL shapes, SKOS vocabularies and JSON-LD contexts.</p>
      ${M ? `<h3>Loaded package</h3><dl class="facts"><dt>File</dt><dd class="mono xs">${esc(M.zipName)}</dd>${M.layerOrder.map((k) => `<dt>${esc(layerWord(k))}</dt><dd>${esc(M.layers[k].longName)} · <b>${esc(M.layers[k].version)}</b></dd>`).join('')}</dl>` : ''}
      <h3>Updating</h3><p class="small muted">Drop a newer package zip onto the page, then use “Save viewer with this package” in the ⋯ menu to share an updated copy.</p>
      <h3>Disclaimer</h3>${LIC ? para(LIC.disclaimer) : '<p class="small muted">Independent, unofficial reading aid. Provided “as is”, without warranty. Not legal advice.</p>'}
      ${LIC ? `<h3>Licence</h3><p class="small muted">DPP Explorer is released under the ${esc(LIC.license)} licence.</p><details><summary>Show licence text</summary><pre class="json" style="white-space:pre-wrap">${esc(LIC.licenseText)}</pre></details>
      <h3>Open-source components</h3><p class="small muted">This file includes the following components, each under its own licence:</p>
      <div class="card flush"><table class="tbl">${LIC.components.map((c) => `<tr><td class="mono xs">${esc(c.name)} ${esc(c.version)}</td><td class="small muted">${esc(c.license)}</td><td><details><summary>Notice</summary><pre class="json" style="white-space:pre-wrap;max-height:240px">${esc(c.text)}</pre></details></td></tr>`).join('')}</table></div>
      <div class="ctl" style="margin-top:12px"><button class="btn sm" data-act="licdl">${ic('download', 14)} Download licence and notices</button></div>` : ''}
    </div>`;
    document.body.appendChild(ov);
  }
  function licenceText() {
    if (!LIC) return '';
    return `DPP Explorer ${LIC.version}\n\nLICENCE\n=======\n\n${LIC.licenseText}\n\n\nDISCLAIMER\n==========\n\n${LIC.disclaimer}\n\n\nTHIRD-PARTY NOTICES\n===================\n\n` + LIC.components.map((c) => `--- ${c.name} ${c.version} (${c.license}) ---\n\n${c.text}`).join('\n\n\n') + '\n';
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', (ev) => {
    if (st.menu && !ev.target.closest('#menu') && !ev.target.closest('[data-act="menu"]')) toggleMenu(false);
    const t = ev.target.closest('[data-act]'); if (!t) return;
    const act = t.dataset.act; const M = st.M;
    if (act === 'closeov') { if (ev.target === t || t.tagName === 'BUTTON') closeOverlays(); return; }
    if (t.tagName === 'A') ev.preventDefault();
    switch (act) {
      case 'nav': go(t.dataset.page); break;
      case 'sg': st.sg = t.dataset.sg; if (st.f.src === '__sub' || (M.layers[st.f.src] && M.layers[st.f.src].kind === 'subgroup')) st.f.src = st.sg || '__sub'; render(); break;
      case 'palette': openPalette(); break;
      case 'pitem': palPick(+t.dataset.i); break;
      case 'theme': applyTheme(st.theme === 'auto' ? 'light' : st.theme === 'light' ? 'dark' : 'auto'); render(); toast('Theme: ' + st.theme); break;
      case 'menu': toggleMenu(); break;
      case 'about': toggleMenu(false); showAbout(); break;
      case 'licdl': download('DPP_Explorer_licence_and_notices.txt', licenceText(), 'text/plain'); break;
      case 'load': toggleMenu(false); pickFile('.zip,application/zip', async (f) => { if (load(new Uint8Array(await f.arrayBuffer()), f.name)) toast('Loaded ' + f.name); }); break;
      case 'savehtml': {
        toggleMenu(false);
        const tag = `<script id="dpp-zip" type="application/octet-stream" data-name="${esc(M.zipName)}">${bytesToB64(M.zipBytes)}<\/script>`;
        const html = PRISTINE.replace(/<script id="dpp-zip"[^>]*>[\s\S]*?<\/script>/, () => tag);
        download(`DPP_Explorer_${M.zipName.replace(/\.zip$/i, '').replace(/[^\w.-]+/g, '_').slice(0, 60)}.html`, html, 'text/html');
        toast('Saved: one file that opens offline in any browser'); break;
      }
      case 'csv': toggleMenu(false); download('DPP_data_dictionary.csv', dictCsv(), 'text/csv'); break;
      case 'errcsv': toggleMenu(false); download('DPP_error_messages.csv', csv([['Code', 'Message', 'Fields', 'Catalogue'], ...Object.values(M.errors).map((e) => [e.code, e.text, [...e.usedBy].join(' '), e.scheme])]), 'text/csv'); break;
      case 'attr': {
        const k = t.dataset.key; if (!M.attrs[k]) break;
        if (st.page === 'dictionary' && t.closest('#split')) { st.sel = k; if (!t.closest('#dlist')) st.dtab = 'overview'; else st.dtab = st.dtab || 'overview'; $$('#dlist .row.on').forEach((r) => r.classList.remove('on')); const row = $$('#dlist .row').find((r) => r.dataset.key === k); if (row) row.classList.add('on'); refreshDetail(); }
        else openAttr(k);
        break;
      }
      case 'dtab': st.dtab = t.dataset.tab; refreshDetail(); break;
      case 'back': st.sel = null; refreshDetail(); break;
      case 'err': openErr(t.dataset.code); break;
      case 'copy': (navigator.clipboard ? navigator.clipboard.writeText(t.dataset.text) : Promise.reject()).then(() => toast('Copied'), () => toast('Copy is blocked in this browser')); break;
      case 'gofilter': st.f = { q: '', mand: false, src: '', view: t.dataset.view, nested: false }; go('dictionary'); break;
      case 'f-clear': st.f = { q: '', mand: false, src: '', view: '', nested: false }; renderMain(); break;
      case 'scheme': st.codeScheme = t.dataset.iri; renderMain(); break;
      case 'ex': st.exSel = t.dataset.sel; renderMain(); break;
      case 'exdl': { const ex = M.examples[+st.exSel]; download(ex.name, JSON.stringify(ex.json, null, 2), 'application/json'); break; }
      case 'excheck': { const ex = M.examples[+st.exSel]; st.chk.text = JSON.stringify(ex.json, null, 2); st.chk.auto = true; go('check'); runCheck(); break; }
      case 'tpldl': download('passport_template.json', JSON.stringify(buildTemplate(st.sg, st.tpl.views, st.tpl.mand), null, 2), 'application/json'); break;
      case 'tplcheck': st.chk.text = JSON.stringify(buildTemplate(st.sg, st.tpl.views, st.tpl.mand), null, 2); st.chk.auto = true; go('check'); runCheck(); break;
      case 'chkopen': pickFile('.json,.jsonld,application/json', async (f) => { st.chk.text = await f.text(); st.chk.auto = true; $('#chkdoc').value = st.chk.text; runCheck(); }); break;
      case 'chkrun': runCheck(); break;
      case 'chkbreak': breakDoc(); break;
      case 'line': selectLine(+t.dataset.n); break;
      case 'file': {
        st.fileSel = t.dataset.path; const pane = $('#filepane');
        if (st.page === 'files' && pane && t.closest('#filelist')) { $$('#filelist .row.on').forEach((r) => r.classList.remove('on')); t.classList.add('on'); pane.innerHTML = filePaneHtml(selFile()); pane.scrollTop = 0; }
        else openFile(t.dataset.path);
        break;
      }
      case 'filedl': { const f = selFile(); download(f.name, f.text || '', 'text/plain'); break; }
      case 'cmpopen': pickFile('.zip,application/zip', async (f) => { const u8 = new Uint8Array(await f.arrayBuffer()); let files; try { files = readZip(u8); } catch (e) { toast('That file is not a readable zip.'); return; } st.B = E.buildModel(files, f.name); st.B.zipBytes = u8; st.diff = diffModels(st.M, st.B); st.diffArea = ''; renderMain(); }); break;
      case 'cmpswap': { const A = st.M, B = st.B; load(B.zipBytes, B.zipName); st.B = A; st.diff = diffModels(st.M, st.B); st.page = 'compare'; render(); break; }
      case 'cmpclear': st.B = null; st.diff = null; renderMain(); break;
      case 'diffarea': st.diffArea = t.dataset.area; renderMain(); break;
      case 'diffcsv': download('DPP_version_changes.csv', csv([['Area', 'Item', 'Change', 'Before', 'After'], ...st.diff.map((r) => [r.area, r.item, r.change, r.before, r.after])]), 'text/csv'); break;
      default: break;
    }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target; const act = t.dataset && t.dataset.act; if (!act) return;
    if (act === 'f-view') { st.f.view = t.value; refreshList(); }
    else if (act === 'f-src') { st.f.src = t.value; refreshList(); }
    else if (act === 'f-mand') { st.f.mand = t.checked; refreshList(); }
    else if (act === 'f-nested') { st.f.nested = t.checked; refreshList(); }
    else if (act === 'exlabels') { st.exLabels = t.checked; renderMain(); }
    else if (act === 'tpl-view') { t.checked ? st.tpl.views.add(t.dataset.view) : st.tpl.views.delete(t.dataset.view); renderMain(); }
    else if (act === 'tpl-mand') { st.tpl.mand = t.checked; renderMain(); }
    else if (act === 'chkex') { if (t.value === '') return; const ex = st.M.examples[+t.value]; st.chk.text = JSON.stringify(ex.json, null, 2); st.chk.auto = true; $('#chkdoc').value = st.chk.text; runCheck(); }
    else if (act === 'chk-auto') { st.chk.auto = t.checked; st.chk.text = $('#chkdoc').value; if (!t.checked && !st.chk.views.size) st.chk.views = new Set([st.M.viewOrder[0]]); renderMain(); }
    else if (act === 'chk-view') { st.chk.text = $('#chkdoc').value; t.checked ? st.chk.views.add(t.dataset.view) : st.chk.views.delete(t.dataset.view); }
  });
  let qTimer;
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'q') { clearTimeout(qTimer); qTimer = setTimeout(() => { st.f.q = t.value; refreshList(); }, 140); }
    else if (t.id === 'errq') { clearTimeout(qTimer); qTimer = setTimeout(() => { st.errQ = t.value; const r = errRows(); $('#errbody').innerHTML = r.html; $('#errcount').textContent = `${r.list.length} of ${Object.keys(st.M.errors).length}`; }, 140); }
    else if (t.id === 'diffq') { clearTimeout(qTimer); qTimer = setTimeout(() => { st.diffQ = t.value; const pos = t.selectionStart; renderMain(); const n = $('#diffq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 200); }
    else if (t.id === 'palq') palRender(t.value);
    else if (t.id === 'chkdoc') st.chk.text = t.value;
  });
  document.addEventListener('keydown', (ev) => {
    const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k' && st.M) { ev.preventDefault(); openPalette(); return; }
    if (ev.key === '/' && !inField && st.M) { ev.preventDefault(); openPalette(); return; }
    if (pal) { if (ev.key === 'ArrowDown') { ev.preventDefault(); palMove(1); } else if (ev.key === 'ArrowUp') { ev.preventDefault(); palMove(-1); } else if (ev.key === 'Enter') { ev.preventDefault(); palPick(pal.i); } }
    if (ev.key === 'Escape') { if ($('.overlay')) closeOverlays(); else if (st.menu) toggleMenu(false); else if (st.page === 'dictionary' && st.sel) { st.sel = null; refreshDetail(); $$('#dlist .row.on').forEach((r) => r.classList.remove('on')); } }
  });

  // drag & drop
  let dz = null, depth = 0;
  window.addEventListener('dragenter', (e) => { if (![...(e.dataTransfer.types || [])].includes('Files')) return; depth++; if (!dz) { dz = document.createElement('div'); dz.className = 'dropzone'; dz.textContent = 'Drop a package zip to load it, or a passport .json to check it'; document.body.appendChild(dz); } });
  window.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth && dz) { dz.remove(); dz = null; } });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', async (e) => {
    e.preventDefault(); depth = 0; if (dz) { dz.remove(); dz = null; }
    const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return;
    if (/\.json(ld)?$/i.test(f.name) && st.M) { st.chk.text = await f.text(); st.chk.auto = true; go('check'); runCheck(); return; }
    const u8 = new Uint8Array(await f.arrayBuffer());
    if (st.page === 'compare' && st.M) { try { st.B = E.buildModel(readZip(u8), f.name); st.B.zipBytes = u8; st.diff = diffModels(st.M, st.B); renderMain(); } catch (err) { toast('That file is not a readable zip.'); } return; }
    if (load(u8, f.name)) toast('Loaded ' + f.name);
  });

  boot();
})();
