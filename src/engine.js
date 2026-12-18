/* DPP package engine: turns a Commission semantic-artefact zip into a readable model.
   Generic: discovers layers, views, attributes, rules, codes and examples from the files themselves. */
'use strict';
(function (root) {
  const NS = {
    rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
    skos: 'http://www.w3.org/2004/02/skos/core#',
    dct: 'http://purl.org/dc/terms/',
    owl: 'http://www.w3.org/2002/07/owl#',
    sh: 'http://www.w3.org/ns/shacl#',
    xsd: 'http://www.w3.org/2001/XMLSchema#',
    euvoc: 'http://publications.europa.eu/ontology/euvoc#'
  };
  const RDF_NIL = NS.rdf + 'nil';
  const VIEW_ORDER = ['pub', 'res1', 'res2', 'res3', 'res4', 'res5'];

  /* ---------- small helpers ---------- */
  const localName = (iri) => { if (!iri) return ''; const m = String(iri).match(/[#\/]([^#\/]+)\/?$/); return m ? m[1] : String(iri); };
  const tkey = (t) => (t.termType === 'BlankNode' ? '_:' + t.value : t.value);
  const uniq = (a) => [...new Set(a)];
  const viewRank = (v) => { const i = VIEW_ORDER.indexOf(v); return i < 0 ? 50 : i; };
  // Error code attached to a schema node. Release 1.x: message.type; release 2.x: ajv-errors
  // style errorMessage, either one string or one code per keyword (pass kw to pick one).
  function errCode(node, kw) {
    if (!node || typeof node !== 'object') return undefined;
    if (node.message && node.message.type) return node.message.type;
    const em = node.errorMessage;
    if (typeof em === 'string') return em;
    if (em && typeof em === 'object') { if (kw && typeof em[kw] === 'string') return em[kw]; const v = Object.values(em).find((x) => typeof x === 'string'); if (v) return v; }
    return undefined;
  }
  // `{ if: X, else: false }` (no `then`) is release 2.x's way of saying "must match X" with its own error code.
  const isIfElseFalse = (n) => n && typeof n === 'object' && n.if && typeof n.if === 'object' && n.else === false && !('then' in n);

  class Graph {
    constructor() { this.s = new Map(); this.fileOf = new Map(); }
    add(q, file) {
      const s = tkey(q.subject);
      let m = this.s.get(s); if (!m) { m = new Map(); this.s.set(s, m); }
      if (!this.fileOf.has(s)) this.fileOf.set(s, file);
      const p = q.predicate.value; if (!m.has(p)) m.set(p, []); m.get(p).push(q.object);
    }
    objs(s, p) { const m = this.s.get(typeof s === 'string' ? s : tkey(s)); return (m && m.get(p)) || []; }
    one(s, p) { return this.objs(s, p)[0]; }
    has(s, p) { return this.objs(s, p).length > 0; }
    lit(s, p) { const o = this.objs(s, p).filter((x) => x.termType === 'Literal'); const en = o.find((x) => !x.language || x.language.startsWith('en')); return en ? en.value : o[0] ? o[0].value : undefined; }
    lits(s, p) { return this.objs(s, p).filter((x) => x.termType === 'Literal').map((x) => x.value); }
    iris(s, p) { return this.objs(s, p).filter((x) => x.termType === 'NamedNode').map((x) => x.value); }
    list(head) {
      const out = []; let cur = head, guard = 0;
      while (cur && !(cur.termType === 'NamedNode' && cur.value === RDF_NIL) && guard++ < 500) {
        const f = this.one(cur, NS.rdf + 'first'); if (!f) break; out.push(f); cur = this.one(cur, NS.rdf + 'rest');
      }
      return out;
    }
    isType(s, iri) { return this.iris(s, NS.rdf + 'type').includes(iri); }
  }

  /* ---------- path classification ---------- */
  function classify(path) {
    // Release 1.x: core/…, product/<group>/…, product/<group>/subgroup/<code>/…
    // Release 2.x: core/…, products/<group>/…, products/<group>/subgroups/<code>/…
    const m = path.match(/(?:^|\/)(core|products?\/([^\/]+)(?:\/subgroups?\/([^\/]+))?)\/(\d+\.\d+\.\d+[^\/]*)\/(schemas|shapes|vocabs|contexts|tests)\/(.+)$/);
    if (!m) return { kind: 'other', layerKey: null };
    return {
      layerKey: m[1], product: m[2] || null, subgroup: m[3] || null, version: m[4], kind: m[5], rel: m[6],
      layerKind: m[1] === 'core' ? 'core' : m[3] ? 'subgroup' : 'product'
    };
  }

  /* ---------- scope note parser (regulation text inside vocab) ---------- */
  function parseScope(note) {
    if (!note) return null;
    const out = { raw: note, reference: '', access: '', entries: [], remark: '' };
    const m = note.match(/^([\s\S]*?)\.\s+(Public|Restricted[^.]*)\.\s*([\s\S]*)$/);
    let rest = note;
    if (m) { out.reference = m[1].trim(); out.access = m[2].trim(); rest = m[3]; }
    const re = /(?:^|,\s*)([A-Z][A-Za-z]{1,20}):\s*/g; const hits = []; let h;
    while ((h = re.exec(rest))) hits.push({ k: h[1], start: h.index, end: re.lastIndex });
    hits.forEach((x, i) => {
      let val = rest.slice(x.end, i + 1 < hits.length ? hits[i + 1].start : rest.length).trim();
      if (i === hits.length - 1) { const d = val.search(/\.(?=[A-Z])/); if (d >= 0) { out.remark = val.slice(d + 1).trim(); val = val.slice(0, d); } }
      out.entries.push({ key: x.k, text: val.replace(/\.\s*$/, '').trim() });
    });
    if (!hits.length && !m) out.remark = note;
    return out;
  }
  function scopeClass(t) {
    const s = (t || '').toLowerCase();
    if (/^mandatory\b/.test(s)) return 'M';
    if (/^not to be filled/.test(s)) return 'N';
    if (/^optional/.test(s)) return 'O';
    return 'C';
  }

  /* ---------- build ---------- */
  function buildModel(fileMap, zipName) {
    const { Parser, strFromU8 } = root.DPPLIB;
    const M = {
      zipName, loadedAt: new Date().toISOString(), files: [], layers: {}, layerOrder: [],
      schemes: {}, concepts: {}, attrConcepts: {}, errors: {}, schemaById: {}, schemaByFile: {}, schemaMetas: [],
      views: {}, viewOrder: [], attrs: {}, attrOrder: [], examples: [], contexts: {}, shapeRules: {},
      checks: [], warnings: [], productName: '', subgroups: [], graph: new Graph()
    };
    const G = M.graph;

    // 1. files
    let paths = Object.keys(fileMap).filter((p) => !p.endsWith('/') && !/(^|\/)(__MACOSX|\.DS_Store)/.test(p));
    for (const p of paths.sort()) {
      const c = classify(p);
      let text = null; try { text = strFromU8(fileMap[p]); } catch (e) { text = null; }
      const f = { path: p, name: p.split('/').pop(), size: fileMap[p].length, text, ...c };
      M.files.push(f);
      if (c.layerKey && !M.layers[c.layerKey]) {
        M.layers[c.layerKey] = { key: c.layerKey, kind: c.layerKind, product: c.product, subgroup: c.subgroup, version: c.version, files: 0, name: '', longName: '' };
      }
      if (c.layerKey) M.layers[c.layerKey].files++;
    }
    const kindRank = { core: 0, product: 1, subgroup: 2 };
    M.layerOrder = Object.values(M.layers).sort((a, b) => kindRank[a.kind] - kindRank[b.kind] || a.key.localeCompare(b.key)).map((l) => l.key);

    // 2. turtle -> graph
    for (const f of M.files) {
      if (!f.text || !/\.(ttl|n3|nt)$/i.test(f.name)) continue;
      try {
        const quads = new Parser({ baseIRI: 'https://repository.product-passport.ec.europa.eu/' }).parse(f.text);
        for (const q of quads) G.add(q, f.path);
        f.triples = quads.length;
      } catch (e) { M.warnings.push(`Could not read ${f.path}: ${e.message}`); }
    }

    // 3. vocabularies
    for (const [s] of G.s) {
      if (G.isType(s, NS.skos + 'ConceptScheme')) {
        const file = M.files.find((f) => f.path === G.fileOf.get(s));
        M.schemes[s] = {
          iri: s, notation: G.lit(s, NS.skos + 'notation') || localName(s), title: G.lit(s, NS.dct + 'title') || G.lit(s, NS.skos + 'prefLabel') || localName(s),
          definition: G.lit(s, NS.skos + 'definition'), version: G.lit(s, NS.owl + 'versionInfo'), versionIRI: G.iris(s, NS.owl + 'versionIRI')[0],
          created: G.lit(s, NS.dct + 'created'), sources: G.iris(s, NS.dct + 'source'), file: file && file.path, layerKey: file && file.layerKey, concepts: []
        };
      }
    }
    for (const [s] of G.s) {
      if (!G.isType(s, NS.skos + 'Concept')) continue;
      const c = {
        iri: s, notation: G.lit(s, NS.skos + 'notation') || localName(s), label: G.lit(s, NS.skos + 'prefLabel'), altLabels: G.lits(s, NS.skos + 'altLabel'),
        definition: G.lit(s, NS.skos + 'definition'), scopeNote: G.lit(s, NS.skos + 'scopeNote'), broader: G.iris(s, NS.skos + 'broader'),
        schemes: G.iris(s, NS.skos + 'inScheme'), access: G.iris(s, NS.dct + 'accessRights')[0], sources: G.iris(s, NS.dct + 'source'),
        status: localName(G.iris(s, NS.euvoc + 'status')[0] || ''), created: G.lit(s, NS.dct + 'created'), file: G.fileOf.get(s)
      };
      c.scope = parseScope(c.scopeNote);
      M.concepts[s] = c;
      for (const sc of c.schemes) if (M.schemes[sc]) M.schemes[sc].concepts.push(c);
    }
    M.byNotation = {};
    for (const sc of Object.values(M.schemes)) {
      sc.byNotation = {};
      for (const c of sc.concepts) { const k = String(c.notation).toLowerCase(); sc.byNotation[k] = c; if (!M.byNotation[k]) M.byNotation[k] = c; }
      sc.kind = /error/i.test(sc.notation) ? 'errors' : /(^|-)vocabulary$/i.test(sc.notation) ? 'attributes' : 'codelist';
      if (sc.kind === 'errors') for (const c of sc.concepts) M.errors[c.notation] = { code: c.notation, text: c.definition || c.label, scheme: sc.title, file: sc.file, usedBy: new Set() };
      if (sc.kind === 'attributes') for (const c of sc.concepts) { if (!M.attrConcepts[c.notation] || /common/.test(M.attrConcepts[c.notation].iri)) M.attrConcepts[c.notation] = c; }
    }

    // 4. JSON schemas
    for (const f of M.files.filter((x) => x.kind === 'schemas' && /\.json$/i.test(x.name))) {
      let j; try { j = JSON.parse(f.text); } catch (e) { M.warnings.push(`Invalid JSON in ${f.path}`); continue; }
      const id = j.$id || 'file:' + f.path;
      M.schemaById[id] = j; M.schemaByFile[f.name] = j;
      const vm = f.name.match(/^([a-z]+\d*)-/);
      const meta = { id, file: f.path, name: f.name, layerKey: f.layerKey, title: j.title || f.name, description: j.description, json: j, view: vm ? vm[1] : f.name.replace(/\.schema\.json$/, '') };
      j.__meta = meta; Object.defineProperty(j, '__meta', { enumerable: false });
      M.schemaMetas.push(meta);
    }
    const S = schemaTools(M);
    M.S = S;
    // which schemas pull in which (allOf chain)
    for (const m of M.schemaMetas) m.chain = S.chain(m.json).map((x) => x.__meta).filter(Boolean);
    const coreMeta = M.schemaMetas.filter((m) => M.layers[m.layerKey] && M.layers[m.layerKey].kind === 'core' && m.json.properties);
    for (const m of M.schemaMetas) {
      const L = M.layers[m.layerKey]; if (!L || L.kind === 'core') continue;
      const v = m.view; if (!M.views[v]) M.views[v] = { key: v, title: '', audience: '', short: v === 'pub' ? 'Public' : v.toUpperCase(), includesCore: false };
      const parts = (m.title || '').split(' - '); const vt = parts.slice(1).join(' - ').trim();
      if (vt && (!M.views[v].title || L.kind === 'product')) M.views[v].title = vt;
      if (m.chain.some((c) => coreMeta.includes(c))) M.views[v].includesCore = true;
      if (L.kind === 'product' && !M.productName) M.productName = parts[0].trim();
      if (L.kind === 'subgroup' && !L.longName) L.longName = parts[0].replace(/\s*product\s*sub-?group\s*$/i, '').trim();
    }
    for (const v of Object.values(M.views)) {
      let a = v.title.replace(/^Restricted:\s*/i, '').replace(/\s*\((RES\d+)\)\s*$/i, '').trim();
      if (/^public/i.test(a)) a = 'Everyone (publicly accessible)';
      v.audience = a || v.title;
    }
    M.viewOrder = Object.keys(M.views).sort((a, b) => viewRank(a) - viewRank(b) || a.localeCompare(b));
    for (const L of Object.values(M.layers)) {
      if (L.kind === 'core') { L.name = 'Core'; L.longName = 'Core — common to every Digital Product Passport'; }
      else if (L.kind === 'product') { L.name = M.productName || L.product; L.longName = (M.productName || L.product) + ' — product group'; }
      else { L.name = L.subgroup.toUpperCase(); const m = (L.longName || '').match(/\(([^)]+)\)\s*$/); if (m) L.name = m[1]; L.longName = L.longName || L.subgroup.toUpperCase(); }
    }
    M.subgroups = M.layerOrder.map((k) => M.layers[k]).filter((l) => l.kind === 'subgroup');

    // 5. attributes from schemas
    const order = (m) => [kindRank[M.layers[m.layerKey] ? M.layers[m.layerKey].kind : 'core'], viewRank(m.view), m.layerKey].join('|');
    const sortedMetas = M.schemaMetas.filter((m) => m.json.properties).sort((a, b) => order(a).localeCompare(order(b)));
    for (const meta of sortedMetas) {
      const L = M.layers[meta.layerKey];
      const views = L && L.kind === 'core' ? M.viewOrder.filter((v) => M.views[v].includesCore) : [meta.view];
      const root = meta.json; const req = new Set(root.required || []); const alt = anyOfNames(root);
      for (const [name, node] of Object.entries(root.properties)) {
        const fld = S.field(name, node, meta.id, '', req, alt, 0);
        register(M, fld, meta, views.length ? views : [meta.view], null);
      }
    }

    // 6. SHACL shapes -> rules + checks
    readShapes(M);
    // Release 2.x writes coded values as their notation ("validStatus") instead of the concept IRI.
    M.codesAsNotation = M.checks.some((c) => c.type === 'inScheme' && c.byNotation) ||
      (!M.checks.some((c) => c.type === 'inScheme') && !M.schemaMetas.some((m) => /"pattern":\s*"\^https?:[^"]*#/.test(JSON.stringify(m.json))));
    // One release identifier per layer: SHACL qualified shapes (1.x) or JSON Schema `contains` (2.x).
    M.releaseRules = {};
    for (const c of M.checks) if (c.type === 'qualified' && c.key === 'contentSpecificationIds') { const L = releaseLayerFor(M, c.pattern) || c.src.layerKey; if (!M.releaseRules[L]) M.releaseRules[L] = { pattern: c.pattern, layerKey: L, code: c.code }; }
    for (const meta of M.schemaMetas) {
      const node = meta.json.properties && meta.json.properties.contentSpecificationIds; if (!node) continue;
      for (const part of [node, ...(node.allOf || [])]) {
        const pat = part.contains && part.contains.pattern; if (!pat) continue;
        const L = releaseLayerFor(M, pat) || meta.layerKey;
        if (!M.releaseRules[L]) M.releaseRules[L] = { pattern: pat, layerKey: L, code: errCode(node, 'contains') };
      }
    }

    // Identifier each layer is declared by in contentSpecificationIds: the layer manifest's id where there is one
    // (release 2.x), else built from the folder path, with /semantics/ when the release rules use it.
    const relPats = Object.values(M.releaseRules).map((r) => r.pattern).join(' ');
    const base = 'https://repository.product-passport.ec.europa.eu/' + (/\/semantics\//.test(relPats) ? 'semantics/' : '');
    for (const L of Object.values(M.layers)) {
      L.specId = base + L.key + '/' + L.version;
      const mf = M.files.find((f) => f.name === 'manifest.json' && ('/' + f.path).endsWith('/' + L.key + '/' + L.version + '/manifest.json'));
      if (mf) { try { const j = JSON.parse(mf.text); if (typeof j.id === 'string' && /^https?:/.test(j.id)) L.specId = j.id; } catch (e) { /* not JSON */ } }
    }

    // 7. JSON-LD contexts
    for (const f of M.files.filter((x) => x.kind === 'contexts')) {
      try { const j = JSON.parse(f.text); flattenContext(j['@context'] || {}, {}, '', M.contexts, f); } catch (e) { M.warnings.push(`Invalid JSON-LD in ${f.path}`); }
    }

    // 8. examples
    for (const f of M.files.filter((x) => x.kind === 'tests' && /\.json(ld)?$/i.test(x.name))) {
      let j; try { j = JSON.parse(f.text); } catch (e) { M.warnings.push(`Invalid JSON in ${f.path}`); continue; }
      const vm = f.name.match(/^([a-z]+\d*)-/); const view = vm && (M.views[vm[1]]) ? vm[1] : 'all';
      const expect = /(^|\/)(conforms|valid|pass)/i.test(f.rel || '') ? 'pass' : /(fail|invalid|violat|nonconform)/i.test(f.rel || '') ? 'fail' : '';
      M.examples.push({ path: f.path, name: f.name, layerKey: f.layerKey, view, json: j, expect });
    }
    M.examples.sort((a, b) => kindRank[M.layers[b.layerKey].kind] - kindRank[M.layers[a.layerKey].kind] || viewRank(a.view === 'all' ? '' : a.view) - viewRank(b.view === 'all' ? '' : b.view) || a.path.localeCompare(b.path));

    // 9. finishing: error usage, labels, examples per attribute
    for (const a of Object.values(M.attrs)) {
      for (const c of attrCodes(M, a)) { if (M.errors[c]) M.errors[c].usedBy.add(a.key); }
      a.example = findExample(M, a.key);
    }
    return M;
  }

  // Which layer a release-identifier pattern belongs to, e.g. ".../products/batteries/subgroups/(evb|lmt|ind)/..." -> the product's sub-groups
  function releaseLayerFor(M, pat) {
    const s = pat.replace(/\\(.)/g, '$1');
    // a pattern that accepts several sub-groups, e.g. ".../subgroups/(evb|lmt|ind)/..."
    const sg = M.subgroups.find((l) => new RegExp('/' + l.product + '/subgroups?/\\(').test(s));
    if (sg) return '__subgroups:' + sg.product;
    const hits = M.layerOrder.filter((k) => s.includes('/' + k + '/'));
    return hits.length ? hits.sort((a, b) => b.length - a.length)[0] : null;
  }

  function anyOfNames(node) {
    const s = new Set();
    for (const alt of node.anyOf || node.oneOf || []) for (const r of alt.required || []) s.add(r);
    return s;
  }

  /* ---------- JSON Schema utilities ---------- */
  function schemaTools(M) {
    function findDoc(u, baseId) {
      if (!u) return M.schemaById[baseId];
      if (M.schemaById[u]) return M.schemaById[u];
      try { const abs = new URL(u, baseId).href; if (M.schemaById[abs]) return M.schemaById[abs]; } catch (e) { /* relative */ }
      return M.schemaByFile[u.split('/').pop()];
    }
    function resolveRef(ref, baseId) {
      const i = ref.indexOf('#'); const u = i < 0 ? ref : ref.slice(0, i); const frag = i < 0 ? '' : ref.slice(i + 1);
      const doc = findDoc(u, baseId); if (!doc) return { node: null };
      let node = doc;
      for (const seg of frag.split('/').filter(Boolean)) { node = node == null ? node : node[decodeURIComponent(seg).replace(/~1/g, '/').replace(/~0/g, '~')]; }
      return { node, baseId: doc.$id || baseId, defName: frag ? frag.split('/').pop() : null, doc };
    }
    function deref(node, baseId) {
      let merged = { ...node }; let b = baseId; let refName = null; let g = 0;
      if (isIfElseFalse(merged)) { const { if: cond, else: _e, ...rest } = merged; merged = { ...rest, allOf: [cond, ...(rest.allOf || [])] }; }
      while (merged.$ref && g++ < 10) {
        const r = resolveRef(merged.$ref, b); if (!r.node) { merged.__unresolved = merged.$ref; break; }
        refName = refName || r.defName;
        const { $ref, ...rest } = merged;
        const req = uniq([...(r.node.required || []), ...(rest.required || [])]);
        merged = { ...r.node, ...rest }; if (req.length) merged.required = req; b = r.baseId;
      }
      if (Array.isArray(merged.allOf) && g < 10) {
        const { allOf, ...rest } = merged; let acc = { ...rest };
        for (const part of allOf) {
          const d = deref(part, b); refName = refName || d.refName;
          const props = { ...(d.merged.properties || {}), ...(acc.properties || {}) };
          const req = uniq([...(d.merged.required || []), ...(acc.required || [])]);
          acc = { ...d.merged, ...acc }; if (Object.keys(props).length) acc.properties = props; if (req.length) acc.required = req;
          if (d.baseId !== b && d.merged.properties && !rest.properties) b = d.baseId;
        }
        merged = acc;
      }
      return { merged, baseId: b, refName };
    }
    function chain(json, seen = new Set()) {
      if (!json || seen.has(json)) return []; seen.add(json);
      const out = [json];
      for (const a of json.allOf || []) if (a.$ref) { const r = resolveRef(a.$ref, json.$id); if (r.doc) out.push(...chain(r.doc, seen)); }
      return out;
    }
    function field(name, node, baseId, parentKey, reqSet, altSet, depth) {
      const key = parentKey ? parentKey + '.' + name : name;
      const d = deref(node, baseId);
      const f = { name, key, parentKey, node, merged: d.merged, base: d.baseId, refName: d.refName, code: errCode(node) || errCode(d.merged), required: reqSet.has(name), conditional: altSet.has(name), children: [], depth };
      let target = d.merged, base = d.baseId;
      if (target.type === 'array' && target.items) { const it = deref(target.items, base); f.items = it; target = it.merged; base = it.baseId; }
      f.target = target;
      f.vocab = detectVocab(M, target);
      if (depth < 6 && (target.type === 'object' || target.properties)) {
        const rq = new Set(target.required || []); const al = anyOfNames(target);
        for (const [cn, cs] of Object.entries(target.properties || {})) f.children.push(field(cn, cs, base, key, rq, al, depth + 1));
      }
      return f;
    }
    return { resolveRef, deref, chain, field, findDoc };
  }

  function detectVocab(M, node) {
    if (!node) return null;
    let iri = null;
    if (typeof node.$comment === 'string') { const m = node.$comment.match(/Controlled vocabulary:\s*(\S+)/i); if (m) iri = m[1].replace(/[#.]+$/, ''); }
    if (!iri && typeof node.pattern === 'string') { const m = node.pattern.match(/^\^(https?:.+?)#/); if (m) iri = m[1].replace(/\\(.)/g, '$1'); }
    return iri;
  }

  function register(M, f, meta, views, parent) {
    let a = M.attrs[f.key];
    const concept = M.attrConcepts[f.name];
    if (!a) {
      a = M.attrs[f.key] = { key: f.key, name: f.name, parentKey: f.parentKey || null, depth: f.depth, label: concept && concept.label && concept.label !== f.name ? concept.label : humanize(f.name), concept, occurrences: [], children: [], field: f, shapeRules: [], checks: [] };
      M.attrOrder.push(f.key);
      if (parent && !parent.children.includes(f.key)) parent.children.push(f.key);
    } else if (parent && !parent.children.includes(f.key)) parent.children.push(f.key);
    for (const v of views) a.occurrences.push({ layerKey: meta.layerKey, view: v, schema: meta.file, schemaTitle: meta.title, required: f.required, conditional: f.conditional, field: f });
    for (const c of f.children) register(M, c, meta, views, a);
  }

  function humanize(n) { return String(n).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()); }

  /* ---------- SHACL ---------- */
  function readShapes(M) {
    const G = M.graph; const sh = (x) => NS.sh + x;
    const shapeFiles = M.files.filter((f) => f.kind === 'shapes');
    for (const [s] of G.s) {
      const file = M.files.find((f) => f.path === G.fileOf.get(s));
      if (!file || file.kind !== 'shapes') continue;
      if (!G.has(s, sh('targetClass')) && !G.has(s, sh('targetNode')) && !G.has(s, sh('targetSubjectsOf'))) continue;
      const vm = file.name.match(/^([a-z]+\d*)-/); const L = M.layers[file.layerKey];
      const view = L.kind === 'core' ? 'core' : vm ? vm[1] : 'all';
      const src = { file: file.path, layerKey: file.layerKey, view, shape: localName(s) };
      for (const p of G.objs(s, sh('property'))) attachPropertyShape(M, p, '', src);
      // node-level sparql (e.g. unknown property check)
      for (const q of G.objs(s, sh('sparql'))) {
        const msg = G.lit(s, sh('message')) || G.lit(q, sh('message'));
        const sel = G.lit(q, sh('select')) || '';
        const rule = { html: sparqlText(M, sel), code: msg, sparql: sel, src };
        (M.shapeRules['*'] = M.shapeRules['*'] || []).push(rule);
        if (/unknown/i.test(sel)) M.checks.push({ type: 'unknown', code: msg, src });
      }
    }
    void shapeFiles;
  }

  function pathOf(M, node) {
    const G = M.graph; const p = G.one(node, NS.sh + 'path'); if (!p) return null;
    if (p.termType === 'NamedNode') return [localName(p.value)];
    const items = G.list(p); if (items.length) return items.map((x) => localName(x.value));
    return ['(complex path)'];
  }

  function attachPropertyShape(M, node, prefix, src) {
    const G = M.graph; const sh = (x) => NS.sh + x;
    const path = pathOf(M, node); if (!path) return;
    const key = (prefix ? prefix + '.' : '') + path.join('.');
    const code = G.lit(node, sh('message'));
    const rules = ruleTree(M, node, 0, key, src);
    (M.shapeRules[key] = M.shapeRules[key] || []).push({ code, rules, src, path: key });
    // nested property shapes / nodes -> register for child keys too
    for (const p of G.objs(node, sh('property'))) attachPropertyShape(M, p, key, src);
    for (const n of G.objs(node, sh('node'))) for (const p of G.objs(n, sh('property'))) attachPropertyShape(M, p, key, src);
    // derive machine checks
    deriveChecks(M, node, key, code, src);
  }

  function termVal(t) {
    if (t.termType !== 'Literal') return t.value;
    const dt = t.datatype ? localName(t.datatype.value) : '';
    if (dt === 'boolean') return t.value === 'true' || t.value === '1';
    if (/^(integer|int|long|short|decimal|double|float|positiveInteger|nonNegativeInteger)$/.test(dt)) return Number(t.value);
    return t.value;
  }
  function deriveChecks(M, node, key, code, src) {
    const G = M.graph; const sh = (x) => NS.sh + x;
    const hv = G.objs(node, sh('hasValue')).map(termVal);
    if (hv.length) M.checks.push({ type: 'fixed', key, sub: [], allowed: hv, code, src });
    for (const q of G.objs(node, sh('sparql'))) {
      const sel = G.lit(q, sh('select')) || '';
      const m = sel.match(/skos:inScheme\s*<([^>]+)>/);
      // release 1.x compares the full concept IRI; release 2.x compares skos:notation, usually case-insensitively
      if (m) M.checks.push({ type: 'inScheme', key, scheme: m[1], code, src, byNotation: /skos:notation/.test(sel), ci: /LCASE|UCASE/i.test(sel) });
    }
    const qv = G.one(node, sh('qualifiedValueShape'));
    if (qv) {
      const pat = G.lit(qv, sh('pattern'));
      const min = +(G.lit(node, sh('qualifiedMinCount')) || 0); const maxL = G.lit(node, sh('qualifiedMaxCount'));
      if (pat) M.checks.push({ type: 'qualified', key, pattern: pat, min, max: maxL == null ? null : +maxL, code, src });
    }
    for (const lst of G.objs(node, sh('and'))) for (const mem of G.list(lst)) {
      const p = pathOf(M, mem); if (!p) continue;
      let allowed = G.objs(mem, sh('hasValue')).map(termVal);
      if (!allowed.length) for (const ol of G.objs(mem, sh('or'))) { const alts = G.list(ol).map((a) => G.objs(a, sh('hasValue')).map(termVal)); if (alts.every((x) => x.length)) allowed = alts.flat(); }
      if (!allowed.length) for (const il of G.objs(mem, sh('in'))) allowed = G.list(il).map(termVal);
      if (allowed.length) M.checks.push({ type: 'fixed', key, sub: p, allowed, code, src });
    }
  }

  const DT = {
    string: 'text', dateTime: 'a date & time (ISO 8601, e.g. 2026-03-01T12:00:00Z)', date: 'a date (YYYY-MM-DD)', gYearMonth: 'a year and month (YYYY-MM)',
    double: 'a number', decimal: 'a number', float: 'a number', integer: 'a whole number', positiveInteger: 'a whole number of 1 or more', nonNegativeInteger: 'a whole number of 0 or more',
    boolean: 'true or false', anyURI: 'a web address / URI', langString: 'text tagged with a language (e.g. en-IE)'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function iriLabel(M, iri) {
    const c = M.concepts[iri]; const sc = M.schemes[iri];
    const t = c ? (c.altLabels[0] && c.altLabels[0].length <= 6 ? `${c.label || c.notation} (${c.altLabels[0]})` : c.label || c.notation) : sc ? sc.title : localName(iri);
    return `<span class="iri" title="${esc(iri)}">${esc(t)}</span>`;
  }
  function cardText(min, max) {
    if (max === 0) return 'Must not be present';
    if (min >= 1 && max === 1) return 'Mandatory — exactly one value';
    if (min >= 1 && max == null) return min === 1 ? 'Mandatory — one or more values' : `Mandatory — at least ${min} values`;
    if (!min && max === 1) return 'Optional — at most one value';
    if (min >= 1 && max > 1) return `Between ${min} and ${max} values`;
    if (!min && max > 1) return `Optional — up to ${max} values`;
    return null;
  }
  function sparqlText(M, sel) {
    const m = sel.match(/skos:inScheme\s*<([^>]+)>/);
    if (m) return `Every value must be an existing entry of the code list ${iriLabel(M, m[1])}`;
    if (/lang\(/.test(sel)) { const r = sel.match(/regex\([^,]+,\s*"([^"]+)"/); return `Language tags must have the form <code>xx-YY</code> (e.g. en-IE)${r ? ` — pattern <code>${esc(r[1])}</code>` : ''}`; }
    if (/unknown/i.test(sel)) return 'No unknown / undeclared properties are allowed anywhere in the passport';
    return 'Custom rule (SPARQL query)';
  }

  function ruleTree(M, node, depth, key, src) {
    const G = M.graph; const sh = (x) => NS.sh + x; const out = [];
    if (depth > 8) return out;
    const n = (p) => { const v = G.lit(node, sh(p)); return v == null ? null : +v; };
    const card = cardText(n('minCount'), n('maxCount'));
    if (card) out.push({ html: card });
    const dt = G.iris(node, sh('datatype'))[0]; if (dt) out.push({ html: `Must be ${esc(DT[localName(dt)] || localName(dt))}` });
    const nk = G.iris(node, sh('nodeKind'))[0];
    if (nk) { const k = localName(nk); out.push({ html: k === 'IRI' ? 'Must be a code / identifier (IRI), not free text' : k === 'BlankNodeOrIRI' ? 'Must be a structured group of fields' : `Node kind: ${esc(k)}` }); }
    for (const hv of G.objs(node, sh('hasValue'))) out.push({ html: `Must be exactly ${hv.termType === 'NamedNode' ? iriLabel(M, hv.value) : '<code>' + esc(hv.value) + '</code>'}` });
    for (const l of G.objs(node, sh('in'))) out.push({ html: 'Must be one of: ' + G.list(l).map((x) => x.termType === 'NamedNode' ? iriLabel(M, x.value) : `<code>${esc(x.value)}</code>`).join(', ') });
    const pat = G.lit(node, sh('pattern')); if (pat) out.push({ html: `Must match the pattern <code>${esc(pat)}</code>` });
    for (const [k, t] of [['minLength', 'At least %s characters'], ['maxLength', 'At most %s characters'], ['minInclusive', 'Minimum value %s'], ['maxInclusive', 'Maximum value %s'], ['minExclusive', 'Greater than %s'], ['maxExclusive', 'Less than %s']]) { const v = G.lit(node, sh(k)); if (v != null) out.push({ html: t.replace('%s', esc(v)) }); }
    const qv = G.one(node, sh('qualifiedValueShape'));
    if (qv) {
      const inner = ruleTree(M, qv, depth + 1, key, src).map((r) => r.html).join('; ');
      const mn = n('qualifiedMinCount'), mx = n('qualifiedMaxCount');
      const cnt = mn != null && mn === mx ? `Exactly ${mn}` : mn != null && mx != null ? `Between ${mn} and ${mx}` : mn != null ? `At least ${mn}` : `At most ${mx}`;
      out.push({ html: `${cnt} value${mn === 1 && mx === 1 ? '' : '(s)'} must satisfy: ${inner}`, kind: 'qualified' });
    }
    for (const p of G.objs(node, sh('property'))) out.push(memberRule(M, p, depth, key, src));
    for (const nd of G.objs(node, sh('node'))) {
      const props = G.objs(nd, sh('property'));
      const kids = props.map((p) => memberRule(M, p, depth, key, src));
      kids.push(...ruleTree(M, nd, depth + 1, key, src).filter((r) => !r.fromProp));
      if (kids.length) out.push({ html: 'Inside this group:', children: dedupe(kids), ref: localName(nd.value) });
    }
    for (const l of G.objs(node, sh('and'))) out.push({ html: 'All of the following must hold:', children: G.list(l).map((m) => memberRule(M, m, depth, key, src)) });
    for (const l of G.objs(node, sh('or'))) out.push({ html: 'At least one of the following must hold:', children: G.list(l).map((m) => memberRule(M, m, depth, key, src)) });
    for (const l of G.objs(node, sh('xone'))) out.push({ html: 'Exactly one of the following must hold:', children: G.list(l).map((m) => memberRule(M, m, depth, key, src)) });
    for (const x of G.objs(node, sh('not'))) out.push({ html: 'The following must NOT hold:', children: [memberRule(M, x, depth, key, src)] });
    for (const q of G.objs(node, sh('sparql'))) { const sel = G.lit(q, sh('select')) || ''; out.push({ html: sparqlText(M, sel), sparql: sel }); }
    return out;
  }
  function dedupe(list) { const seen = new Set(); return list.filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }); }
  function memberRule(M, m, depth, key, src) {
    const G = M.graph; const p = pathOf(M, m);
    const code = G.lit(m, NS.sh + 'message');
    const kids = ruleTree(M, m, depth + 1, key, src);
    const named = m.termType === 'NamedNode' ? localName(m.value) : null;
    if (p) return { html: `<b>${esc(p.join(' → '))}</b>`, children: kids, code, fromProp: true, ref: named };
    if (named && !kids.length) return { html: `Shape <code>${esc(named)}</code>`, code };
    if (kids.length === 1 && !code) return { ...kids[0], ref: named || kids[0].ref };
    return { html: named ? `Shape <code>${esc(named)}</code>:` : 'All of:', children: kids, code, ref: named };
  }

  /* ---------- JSON-LD ---------- */
  function flattenContext(ctx, prefixes, parentKey, out, f) {
    if (Array.isArray(ctx)) { for (const c of ctx) if (typeof c === 'object') flattenContext(c, prefixes, parentKey, out, f); return; }
    const pre = { ...prefixes };
    for (const [k, v] of Object.entries(ctx)) if (typeof v === 'string' && !k.startsWith('@') && /^https?:|^urn:/.test(v)) pre[k] = v;
    const expand = (s) => { if (!s || typeof s !== 'string') return s; const i = s.indexOf(':'); if (i > 0 && pre[s.slice(0, i)] && !s.startsWith('http')) return pre[s.slice(0, i)] + s.slice(i + 1); return s; };
    for (const [k, v] of Object.entries(ctx)) {
      if (k.startsWith('@') || typeof v !== 'object' || !v) continue;
      const key = parentKey ? parentKey + '.' + k : k;
      const nested = v['@context'] || {};
      const t = { key, iri: expand(v['@id']), type: v['@type'] === '@vocab' ? 'code (@vocab)' : expand(v['@type']), container: v['@container'], vocab: nested['@vocab'], file: f.path };
      if (!out[key] || f.layerKey !== 'core') out[key] = t;
      if (typeof nested === 'object') flattenContext(nested, pre, key, out, f);
    }
  }

  /* ---------- per-attribute helpers ---------- */
  function attrCodes(M, a) {
    const codes = [];
    for (const o of a.occurrences) { if (o.field.code) codes.push(o.field.code); }
    for (const r of M.shapeRules[a.key] || []) { if (r.code) codes.push(r.code); collectCodes(r.rules, codes); }
    return uniq(codes);
  }
  function collectCodes(rules, out) { for (const r of rules || []) { if (r.code) out.push(r.code); collectCodes(r.children, out); } }
  function getPath(obj, key) {
    let cur = obj;
    for (const part of key.split('.')) {
      if (Array.isArray(cur)) cur = cur.find((x) => x && typeof x === 'object' && part in x);
      if (cur == null || typeof cur !== 'object' || !(part in cur)) return undefined;
      cur = cur[part];
    }
    return cur;
  }
  function findExample(M, key) {
    for (const ex of M.examples) { const v = getPath(ex.json, key); if (v !== undefined) return { value: v, file: ex.path }; }
    return null;
  }

  // Concept for a coded value: full IRI (1.x) or notation (2.x), optionally within one code list.
  function codeConcept(M, v, schemeIri) {
    if (typeof v !== 'string') return null;
    if (M.concepts[v]) return M.concepts[v];
    const sc = schemeIri && M.schemes[schemeIri]; const k = v.toLowerCase();
    return (sc ? sc.byNotation[k] : null) || (M.byNotation && M.byNotation[k]) || null;
  }
  // What to write in a passport for this concept.
  const codeValue = (M, c) => (c ? (M.codesAsNotation ? c.notation : c.iri) : '');

  root.DPPEngine = { buildModel, codeConcept, codeValue, errCode, parseScope, scopeClass, localName, humanize, attrCodes, getPath, esc, iriLabel, viewRank, collectCodes };
})(typeof window !== 'undefined' ? window : globalThis);
