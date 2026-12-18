/* Lightweight passport checker: JSON Schema (2020-12 subset used by the Commission files)
   plus machine checks derived from the SHACL shapes (fixed units/values, code-list membership,
   one release id per layer). Every error carries the Commission's SEM-* code where one applies. */
'use strict';
(function (root) {
  const FORMATS = {
    'date-time': /^\d{4}-\d{2}-\d{2}[Tt]\d{2}:\d{2}:\d{2}(\.\d+)?([Zz]|[+-]\d{2}:\d{2})$/,
    date: /^\d{4}-\d{2}-\d{2}$/,
    uri: /^[A-Za-z][A-Za-z0-9+.-]*:[^\s]*$/,
    'uri-reference': /^[^\s]*$/,
    email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i
  };
  const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'number' ? (Number.isInteger(v) ? 'integer' : 'number') : typeof v);
  const typeOk = (v, t) => { const a = typeOf(v); return t === a || (t === 'number' && a === 'integer'); };
  const deepEq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const show = (v) => { if (typeof v === 'string' && /^https?:\/\/\S+#\S+$/.test(v)) return '"…#' + v.split('#').pop() + '"'; const s = JSON.stringify(v); return s && s.length > 90 ? s.slice(0, 87) + '…' : s; };

  function makeValidator(M) {
    const S = M.S;
    function validate(inst, schema, baseId, path, code, errs, depth) {
      if (schema === true || schema == null) return;
      if (schema === false) { errs.push({ path, code, msg: 'No value is allowed here' }); return; }
      if (depth > 60) return;
      const E = root.DPPEngine;
      const c = E.errCode(schema) || code;
      const ck = (kw) => E.errCode(schema, kw) || code; // code for a failure of one keyword (ajv-errors errorMessage)
      if (schema.$id) baseId = schema.$id;
      if (schema.$ref) {
        const r = S.resolveRef(schema.$ref, baseId);
        if (!r.node) errs.push({ path, code: c, msg: `Rule reference could not be resolved: ${schema.$ref}` });
        else validate(inst, r.node, r.baseId, path, c, errs, depth + 1);
      }
      for (const s of schema.allOf || []) validate(inst, s, baseId, path, c, errs, depth + 1);
      for (const kw of ['anyOf', 'oneOf']) {
        if (!schema[kw]) continue;
        const results = schema[kw].map((s) => { const e = []; validate(inst, s, baseId, path, c, e, depth + 1); return e; });
        const passing = results.filter((e) => !e.length).length;
        if (kw === 'anyOf' && passing === 0) errs.push({ path, code: ck('anyOf'), msg: `None of the allowed alternatives is satisfied: ${altText(schema[kw])}` });
        if (kw === 'oneOf' && passing !== 1) errs.push({ path, code: c, msg: passing ? 'More than one alternative matches (exactly one allowed)' : `None of the alternatives is satisfied: ${altText(schema[kw])}` });
      }
      if (schema.if !== undefined) {
        const ie = []; validate(inst, schema.if, baseId, path, c, ie, depth + 1);
        if (!ie.length) { if (schema.then !== undefined) validate(inst, schema.then, baseId, path, c, errs, depth + 1); }
        else if (schema.else === false) {
          // "must match the `if` schema": report why it did not, under this field's code
          const fc = ck('false');
          if (ie.length) ie.forEach((e) => errs.push({ ...e, code: fc || e.code }));
          else errs.push({ path, code: fc, msg: 'Value does not have the required form' });
        } else if (schema.else !== undefined) validate(inst, schema.else, baseId, path, c, errs, depth + 1);
      }
      if (schema.not) {
        const e = []; validate(inst, schema.not, baseId, path, c, e, depth + 1);
        if (!e.length) {
          const n = schema.not; const keys = Object.keys(n);
          const msg = !keys.length ? 'This field must not be given here (it does not apply to this battery type / view)'
            : keys.length === 1 && Array.isArray(n.required) ? `${n.required.map((r) => `"${r}"`).join(', ')} must not be given here`
            : 'Value matches a forbidden form';
          errs.push({ path: keys.length === 1 && Array.isArray(n.required) && n.required.length === 1 ? `${path}/${n.required[0]}` : path, code: ck('not'), msg });
        }
      }
      if (schema.type) {
        const ts = Array.isArray(schema.type) ? schema.type : [schema.type];
        if (!ts.some((t) => typeOk(inst, t))) { errs.push({ path, code: ck('type'), msg: `Wrong type: expected ${ts.join(' or ')}, got ${typeOf(inst)} ${show(inst)}` }); return; }
      }
      if ('const' in schema && !deepEq(inst, schema.const)) errs.push({ path, code: ck('const'), msg: `Must be exactly ${show(schema.const)} (got ${show(inst)})` });
      if (schema.enum && !schema.enum.some((e) => deepEq(e, inst))) errs.push({ path, code: ck('enum'), msg: `Must be one of ${schema.enum.map(show).join(', ')}` });
      if (typeof inst === 'string') {
        if (schema.minLength != null && [...inst].length < schema.minLength) errs.push({ path, code: ck('minLength'), msg: schema.minLength === 1 ? 'Must not be empty' : `Must be at least ${schema.minLength} characters` });
        if (schema.maxLength != null && [...inst].length > schema.maxLength) errs.push({ path, code: c, msg: `Must be at most ${schema.maxLength} characters` });
        if (schema.pattern) { let re; try { re = new RegExp(schema.pattern, 'u'); } catch (e) { re = new RegExp(schema.pattern); } if (!re.test(inst)) errs.push({ path, code: ck('pattern'), msg: `Value ${show(inst)} does not match the required pattern ${schema.pattern}` }); }
        if (schema.format && FORMATS[schema.format] && !FORMATS[schema.format].test(inst)) errs.push({ path, code: ck('format'), msg: `Value ${show(inst)} is not a valid ${schema.format}` });
      }
      if (typeof inst === 'number') {
        if (schema.minimum != null && inst < schema.minimum) errs.push({ path, code: ck('minimum'), msg: `Must be ${schema.minimum} or more (got ${inst})` });
        if (schema.maximum != null && inst > schema.maximum) errs.push({ path, code: c, msg: `Must be ${schema.maximum} or less (got ${inst})` });
        if (schema.exclusiveMinimum != null && inst <= schema.exclusiveMinimum) errs.push({ path, code: c, msg: `Must be greater than ${schema.exclusiveMinimum}` });
        if (schema.exclusiveMaximum != null && inst >= schema.exclusiveMaximum) errs.push({ path, code: c, msg: `Must be less than ${schema.exclusiveMaximum}` });
      }
      if (Array.isArray(inst)) {
        if (schema.minItems != null && inst.length < schema.minItems) errs.push({ path, code: ck('minItems'), msg: `Needs at least ${schema.minItems} entr${schema.minItems === 1 ? 'y' : 'ies'}` });
        if (schema.maxItems != null && inst.length > schema.maxItems) errs.push({ path, code: c, msg: `At most ${schema.maxItems} entries allowed` });
        if (schema.uniqueItems) { const seen = new Set(); inst.forEach((x) => { const k = JSON.stringify(x); if (seen.has(k)) errs.push({ path, code: ck('uniqueItems'), msg: `Duplicate entry ${show(x)}` }); seen.add(k); }); }
        if (schema.contains !== undefined) {
          const n = inst.filter((x) => { const e = []; validate(x, schema.contains, baseId, path, c, e, depth + 1); return !e.length; }).length;
          const mn = schema.minContains != null ? schema.minContains : 1, mx = schema.maxContains;
          const what = schema.contains && schema.contains.pattern ? `matching ${schema.contains.pattern}` : 'of the required form';
          if (n < mn) errs.push({ path, code: ck('contains'), msg: mn === 1 ? `The list needs an entry ${what}` : `The list needs at least ${mn} entries ${what} (found ${n})` });
          else if (mx != null && n > mx) errs.push({ path, code: ck('maxContains') || ck('contains'), msg: `The list may have at most ${mx} entr${mx === 1 ? 'y' : 'ies'} ${what} (found ${n})` });
        }
        if (schema.items && typeof schema.items === 'object') inst.forEach((x, i) => validate(x, schema.items, baseId, `${path}/${i}`, c, errs, depth + 1));
      }
      if (inst && typeof inst === 'object' && !Array.isArray(inst)) {
        const props = schema.properties || {};
        for (const k of schema.required || []) if (!(k in inst)) errs.push({ path: `${path}/${k}`, code: E.errCode(props[k]) || ck('required'), msg: `Mandatory field "${k}" is missing`, missing: true });
        for (const [k, ps] of Object.entries(props)) if (k in inst) validate(inst[k], ps, baseId, `${path}/${k}`, c, errs, depth + 1);
        if (schema.additionalProperties === false) for (const k of Object.keys(inst)) if (!(k in props)) errs.push({ path: `${path}/${k}`, code: ck('additionalProperties'), msg: `Field "${k}" is not allowed in this group` });
        else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') for (const k of Object.keys(inst)) if (!(k in props)) validate(inst[k], schema.additionalProperties, baseId, `${path}/${k}`, c, errs, depth + 1);
        if (schema.propertyNames) for (const k of Object.keys(inst)) { const e = []; validate(k, schema.propertyNames, baseId, path, c, e, depth + 1); if (e.length) errs.push({ path, code: ck('propertyNames'), msg: `Key "${k}" is not allowed here (${schema.propertyNames.pattern ? 'keys must match ' + schema.propertyNames.pattern : 'invalid key'})` }); }
        const n = Object.keys(inst).length;
        if (schema.minProperties != null && n < schema.minProperties) errs.push({ path, code: c, msg: `Needs at least ${schema.minProperties} entr${schema.minProperties === 1 ? 'y' : 'ies'}` });
        if (schema.maxProperties != null && n > schema.maxProperties) errs.push({ path, code: c, msg: `At most ${schema.maxProperties} entries allowed` });
        for (const [k, deps] of Object.entries(schema.dependentRequired || {})) if (k in inst) for (const d of deps) if (!(d in inst)) errs.push({ path: `${path}/${d}`, code: ck('dependentRequired'), msg: `"${d}" is required when "${k}" is given` });
      }
    }
    function altText(alts) { return alts.map((a) => (a.required ? a.required.join(' + ') : a.$ref ? a.$ref.split('/').pop() : 'alternative')).join('  |  '); }

    /* SHACL-derived checks */
    function navigate(val, sub) {
      let vals = Array.isArray(val) ? val : [val];
      for (const s of sub) vals = vals.flatMap((v) => (v && typeof v === 'object' && s in v ? (Array.isArray(v[s]) ? v[s] : [v[s]]) : []));
      return vals;
    }
    function runChecks(doc, checks) {
      const errs = [];
      for (const ch of checks) {
        if (ch.type === 'unknown') continue;
        const top = ch.key.split('.');
        const val = root.DPPEngine.getPath(doc, ch.key);
        if (val === undefined) continue;
        const where = '/' + top.join('/');
        if (ch.type === 'fixed') {
          for (const v of navigate(val, ch.sub)) if (['string', 'boolean', 'number'].includes(typeof v) && !ch.allowed.includes(v)) errs.push({ path: where + (ch.sub.length ? '/' + ch.sub.join('/') : ''), code: ch.code, msg: `Value ${show(v)} is not allowed here; expected ${ch.allowed.map((a) => labelOf(a)).join(' or ')}`, shacl: ch.src });
        } else if (ch.type === 'inScheme') {
          const sc = M.schemes[ch.scheme]; if (!sc) continue;
          const norm = (x) => (ch.ci ? String(x).toLowerCase() : String(x));
          const ok = new Set(sc.concepts.map((c) => norm(ch.byNotation ? c.notation : c.iri)));
          for (const v of navigate(val, [])) if (typeof v === 'string' && !ok.has(norm(v))) errs.push({ path: where, code: ch.code, msg: `${show(v)} is not an entry of the code list "${sc.title}"`, shacl: ch.src });
        } else if (ch.type === 'qualified') {
          const arr = Array.isArray(val) ? val : [val]; let re; try { re = new RegExp(ch.pattern); } catch (e) { continue; }
          const n = arr.filter((x) => typeof x === 'string' && re.test(x)).length;
          if (n < ch.min || (ch.max != null && n > ch.max)) errs.push({ path: where, code: ch.code, msg: `Expected ${ch.min === ch.max ? 'exactly ' + ch.min : 'between ' + ch.min + ' and ' + (ch.max == null ? 'any' : ch.max)} value(s) matching ${ch.pattern}, found ${n}`, shacl: ch.src });
        }
      }
      return errs;
    }
    function labelOf(v) { if (typeof v !== 'string') return JSON.stringify(v); const c = root.DPPEngine.codeConcept(M, v); return c ? (M.codesAsNotation ? `"${c.notation}" (${c.label || c.notation})` : `${c.label || c.notation} (…#${c.notation})`) : JSON.stringify(v); }

    /* public: check a document for a sub-group and a set of views */
    function check(doc, sgKey, views) {
      const out = [];
      const sg = sgKey && sgKey !== 'core' ? M.layers[sgKey] : null;
      const productKey = M.layerOrder.find((k) => M.layers[k].kind === 'product' && (!sg || M.layers[k].product === sg.product));
      for (const v of views) {
        const metas = M.schemaMetas.filter((m) => m.view === v);
        const coreMeta = M.schemaMetas.find((m) => M.layers[m.layerKey] && M.layers[m.layerKey].kind === 'core' && m.json.properties);
        const top = sgKey === 'core' ? coreMeta : (sg && metas.find((m) => m.layerKey === sgKey)) || metas.find((m) => m.layerKey === productKey) || null;
        if (!top) { out.push({ view: v, path: '', code: null, msg: `No schema for view ${v}${sg ? ' / ' + sg.name : ''} in this package`, level: 'warn' }); continue; }
        const errs = []; validate(doc, top.json, top.id, '', null, errs, 0);
        errs.forEach((e) => { e.view = v; e.source = 'JSON Schema'; e.schema = top.file; });
        out.push(...errs);
        const layersInChain = new Set(top.chain.map((c) => c.layerKey));
        const applicable = M.checks.filter((ch) => layersInChain.has(ch.src.layerKey) && (ch.src.view === v || (ch.src.view === 'core' && M.layers[ch.src.layerKey].kind === 'core') || ch.src.view === 'all'));
        const ce = runChecks(doc, applicable); ce.forEach((e) => { e.view = v; e.source = 'SHACL rule'; });
        out.push(...ce);
      }
      // unknown fields (SHACL unknown-properties rule)
      const unk = M.checks.find((c) => c.type === 'unknown');
      if (unk) {
        const walk = (obj, prefix) => {
          if (Array.isArray(obj)) { obj.forEach((x) => walk(x, prefix)); return; }
          if (!obj || typeof obj !== 'object') return;
          for (const k of Object.keys(obj)) {
            if (k.startsWith('@')) continue;
            const key = prefix ? prefix + '.' + k : k; const a = M.attrs[key];
            if (!a) { out.push({ view: '—', path: '/' + key.split('.').join('/'), code: unk.code, msg: `"${k}" is not a field defined anywhere in this package (check spelling / nesting)`, source: 'SHACL rule' }); continue; }
            const f = a.field; if (f.refName === 'multiLanguage' || (f.target && f.target.propertyNames)) continue;
            walk(obj[k], key);
          }
        };
        walk(doc, '');
      }
      // dedupe identical messages found by several views
      const seen = new Map();
      for (const e of out) { const k = [e.path, e.code, e.msg].join('|'); if (seen.has(k)) { const p = seen.get(k); if (!p.views.includes(e.view)) p.views.push(e.view); } else { e.views = [e.view]; seen.set(k, e); } }
      return [...seen.values()];
    }
    return { check, validate };
  }

  root.DPPValidator = { makeValidator };
})(typeof window !== 'undefined' ? window : globalThis);
