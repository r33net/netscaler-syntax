// © 2026 r33net.de – NetScaler Syntax (MIT)
// Index über eine Konfiguration: Definitionen (add …), Verwendungen, Hinweise.
// Test: node -e "const {analyze}=require('./lib/analyze');console.log(analyze(require('fs').readFileSync('test/sample-ns.conf','utf8').split('\n')).diags.length)"
'use strict';

const { parseDocument } = require('./parser');

// Namen, die der NetScaler selbst mitbringt (Profile, Monitore, interne Services …)
const BUILTIN_RE = /^(ns[_-]|_|ns(https?|rpcs?|krpcs|ssh|dns)[-_]|nshttp_|nstcp_|nsquic_|nsdns_)/i;
const BUILTIN_MONITORS = new Set(['ping', 'tcp', 'http', 'tcp-ecv', 'http-ecv', 'udp-ecv', 'dns', 'ftp', 'tcps', 'https',
  'https-ecv', 'ping-default', 'tcp-default', 'arp', 'nd6', 'ldns-ping', 'ldns-tcp', 'ldns-dns', 'stasecure', 'sta',
  'http-inline', 'icmp', 'mysql', 'mssql-ecv']);
const BUILTIN_ACTIONS = /^(NOREWRITE|RESET|DROP|NOOP|ALLOW|DENY|RESPONDWITH|CACHE|NOCACHE|MAY_CACHE|MAY_NOCACHE|INVAL|COMPRESS|NOCOMPRESS|GZIP|DEFLATE|BROWSER|DEFAULT|NONE|ON|OFF)$/i;
const IP_RE = /^(\d{1,3}\.){3}\d{1,3}$|^[0-9a-f:]+:[0-9a-f:.]*$/i;

const VSERVER_KEYS = ['lb vserver', 'cs vserver', 'gslb vserver', 'vpn vserver', 'authentication vserver', 'cr vserver'];

// Welche Befehle verweisen über ihren Namen auf ein vorher angelegtes Objekt?
const NAME_MUST_EXIST = {
  'lb vserver': ['lb vserver'], 'cs vserver': ['cs vserver'], 'gslb vserver': ['gslb vserver'],
  'vpn vserver': ['vpn vserver'], 'authentication vserver': ['authentication vserver'], 'cr vserver': ['cr vserver'],
  'ssl vserver': VSERVER_KEYS, 'ssl service': ['service', 'gslb service'], 'ssl servicegroup': ['servicegroup', 'gslb servicegroup'],
  'servicegroup': ['servicegroup'], 'service': ['service'], 'server': ['server'], 'lb monitor': ['lb monitor'],
  'ssl certkey': ['ssl certkey'], 'gslb service': ['gslb service'], 'gslb servicegroup': ['gslb servicegroup'],
};
const CHECK_VERBS = new Set(['bind', 'unbind', 'set', 'unset', 'link', 'unlink', 'enable', 'disable']);

// Parameter, deren Wert ein angelegtes Objekt sein muss
const PARAM_MUST_EXIST = {
  certkeyname: ['ssl certkey'], monitorname: ['lb monitor'], targetlbvserver: ['lb vserver'],
  lbvserver: ['lb vserver'], servicegroupname: ['servicegroup', 'gslb servicegroup'], servicename: ['service', 'gslb service'],
};

// Welche angelegten Objekte sollten irgendwo verwendet werden?
function unusedCandidate(key, def) {
  if (['server', 'servicegroup', 'service', 'lb monitor', 'ssl certkey', 'ssl profile', 'ssl cipher',
    'ns httpprofile', 'ns tcpprofile', 'policy patset', 'policy dataset', 'policy stringmap', 'policy httpcallout',
    'policy expression', 'gslb service', 'gslb servicegroup'].includes(key)) return true;
  if (/ (policy|action|policylabel)$/.test(key)) return true;
  if (/ (ldapaction|radiusaction|samlaction|oauthaction|certaction|loginschema|ldappolicy|radiuspolicy)$/.test(key)) return true;
  // LB-VServer ohne eigene IP (nur hinter Content Switching / GSLB sinnvoll)
  if (key === 'lb vserver') {
    const ip = def.cmd.positionals[2];
    return !ip || ip.text === '0.0.0.0' || ip.text === '::';
  }
  return false;
}

const WEAK_CIPHER = /(RC4|3DES|DES-CBC|-DES-|EXP-|EXPORT|NULL|ANON|ADH-|AECDH|MD5|SSL2|SSL3)/i;
const WEAK_PROTO_PARAMS = { ssl3: 'SSLv3', tls1: 'TLS 1.0', tls11: 'TLS 1.1', ssl2: 'SSLv2' };

/**
 * @param {string[]} lines
 * @param {{undefinedObjects?:'auto'|'always'|'never', unusedObjects?:'auto'|'always'|'never', weakCrypto?:boolean}} opts
 */
function analyze(lines, opts = {}) {
  const cmds = parseDocument(lines);
  const firstLine = lines.find((l) => l.trim()) || '';
  const fullConfig = /^#NS\d/.test(firstLine.trim());
  const want = (o) => o === 'always' || ((o === undefined || o === 'auto') && fullConfig);

  /** name -> [{key, cmd, tok}] */
  const defs = new Map();
  for (const c of cmds) {
    if (c.verb !== 'add' || !c.key || !c.name) continue;
    const list = defs.get(c.name.text) || [];
    list.push({ key: c.key, cmd: c, tok: c.name, line: c.line });
    defs.set(c.name.text, list);
  }

  /** name -> [{line, start, end, self, inString}] – alle Vorkommen eines angelegten Namens */
  const refs = new Map();
  const addRef = (name, r) => { const l = refs.get(name) || []; l.push(r); refs.set(name, l); };
  // Wörter in Strings, die ein Objektname sein könnten (Namen dürfen _ # . : @ = - enthalten)
  const WORD_RE = /[A-Za-z0-9_][A-Za-z0-9_#.:@=-]*/g;

  for (const c of cmds) {
    for (const t of c.tokens) {
      if (c.head.includes(t)) continue;
      if (!t.quoted) {
        if (defs.has(t.text)) {
          const isDef = c.verb === 'add' && t === c.name;
          const self = t === c.name && defs.get(t.text).some((d) => d.key === c.key);
          addRef(t.text, { line: c.line, start: t.start, end: t.end, def: isDef, self, cmd: c });
        }
      } else if (t.text.length) {
        // Verweise in Expressions, z. B. CONTAINS_ANY(\"my_patset\") oder SYS.HTTP_CALLOUT(co_x)
        const raw = lines[c.line].slice(t.start, t.end);
        WORD_RE.lastIndex = 0;
        let m;
        while ((m = WORD_RE.exec(raw))) {
          if (!defs.has(m[0])) continue;
          const s = t.start + m.index;
          addRef(m[0], { line: c.line, start: s, end: s + m[0].length, def: false, self: false, inString: true, cmd: c });
        }
      }
    }
  }

  const diags = [];
  const diag = (line, start, end, severity, message, code, tags) => diags.push({ line, start, end, severity, message, code, tags });
  const definedAs = (name, keys) => (defs.get(name) || []).some((d) => keys.includes(d.key));
  const isBuiltin = (name) => BUILTIN_RE.test(name);

  // --- doppelt angelegt
  for (const [name, list] of defs) {
    const byKey = {};
    for (const d of list) (byKey[d.key] = byKey[d.key] || []).push(d);
    for (const [key, ds] of Object.entries(byKey)) {
      if (ds.length < 2 || !/(vserver|servicegroup|^service$|^server$|policy$|action$|certkey$|monitor$)/.test(key)) continue;
      for (const d of ds.slice(1)) {
        diag(d.line, d.tok.start, d.tok.end, 'warning', `${key} „${name}“ wird mehrfach angelegt (zuerst in Zeile ${ds[0].line + 1}).`, 'duplicate');
      }
    }
  }

  // --- nicht angelegte Objekte
  if (want(opts.undefinedObjects)) {
    for (const c of cmds) {
      if (!c.name) continue;
      const missing = (tok, keys, what) => {
        if (!tok || tok.quoted || isBuiltin(tok.text) || IP_RE.test(tok.text)) return;
        if (keys.includes('lb monitor') && BUILTIN_MONITORS.has(tok.text.toLowerCase())) return;
        if (definedAs(tok.text, keys)) return;
        diag(c.line, tok.start, tok.end, 'warning', `${what} „${tok.text}“ ist in dieser Konfiguration nicht angelegt.`, 'undefined');
      };
      if (CHECK_VERBS.has(c.verb) && NAME_MUST_EXIST[c.key]) missing(c.name, NAME_MUST_EXIST[c.key], c.key);
      if (c.verb === 'bind' && c.key === 'lb vserver' && c.positionals[1]) missing(c.positionals[1], ['service', 'servicegroup'], 'Service/Service Group');
      if (c.verb === 'bind' && c.key === 'servicegroup' && c.positionals[1] && !/^\d+$/.test(c.positionals[1].text)) missing(c.positionals[1], ['server'], 'server');
      if (c.verb === 'add' && c.key === 'service' && c.positionals[1]) missing(c.positionals[1], ['server'], 'server');
      if (c.verb === 'add' && /^(rewrite|responder) policy$/.test(c.key) && c.positionals[2] && !BUILTIN_ACTIONS.test(c.positionals[2].text)) {
        missing(c.positionals[2], [c.key.replace('policy', 'action')], c.key.replace('policy', 'action'));
      }
      if (['bind', 'unbind', 'link', 'set', 'add'].includes(c.verb)) {
        for (const p of c.params) {
          if (PARAM_MUST_EXIST[p.name] && p.values[0]) missing(p.values[0], PARAM_MUST_EXIST[p.name], PARAM_MUST_EXIST[p.name][0]);
          if (p.name === 'policyname' && c.verb === 'bind' && p.values[0]) {
            const v = p.values[0];
            if (!v.quoted && !isBuiltin(v.text) && !(defs.get(v.text) || []).some((d) => / (policy|policylabel)$|^policy /.test(d.key) || /policy$/.test(d.key))) {
              diag(c.line, v.start, v.end, 'warning', `Policy „${v.text}“ ist in dieser Konfiguration nicht angelegt.`, 'undefined');
            }
          }
          if (p.name === 'action' && c.verb === 'add' && / policy$/.test(c.key) && p.values[0] && !BUILTIN_ACTIONS.test(p.values[0].text)) {
            const v = p.values[0];
            if (!v.quoted && !isBuiltin(v.text) && !(defs.get(v.text) || []).some((d) => /action$/.test(d.key))) {
              diag(c.line, v.start, v.end, 'warning', `Action „${v.text}“ ist in dieser Konfiguration nicht angelegt.`, 'undefined');
            }
          }
        }
      }
    }
  }

  // --- ungenutzte Objekte
  if (want(opts.unusedObjects)) {
    for (const [name, list] of defs) {
      if (isBuiltin(name)) continue;
      const used = (refs.get(name) || []).some((r) => !r.def && !r.self);
      if (used) continue;
      for (const d of list) {
        if (!unusedCandidate(d.key, d)) continue;
        diag(d.line, d.tok.start, d.tok.end, 'hint', `${d.key} „${name}“ wird nirgends verwendet.`, 'unused', ['unnecessary']);
      }
    }
  }

  // --- schwache Kryptografie
  if (opts.weakCrypto !== false) {
    for (const c of cmds) {
      for (const p of c.params) {
        const v = p.values[0];
        if (!v) continue;
        if (p.name === 'ciphername' && WEAK_CIPHER.test(v.text)) {
          diag(c.line, v.start, v.end, 'warning', `Schwacher Cipher „${v.text}“ (RC4, DES/3DES, MD5, EXPORT, NULL oder SSLv2/v3).`, 'weak-cipher');
        }
        if (WEAK_PROTO_PARAMS[p.name] && /^ENABLED$/i.test(v.text)) {
          diag(c.line, p.nameTok.start, v.end, 'warning', `${WEAK_PROTO_PARAMS[p.name]} ist aktiviert – veraltet und unsicher.`, 'weak-protocol');
        }
      }
    }
  }

  return { cmds, defs, refs, diags, fullConfig };
}

/** Token an einer Position finden */
function tokenAt(result, line, ch) {
  for (const c of result.cmds) {
    if (c.line !== line) continue;
    for (const t of c.tokens) if (ch >= t.start && ch <= t.end) return { cmd: c, tok: t };
  }
  return null;
}

/** Angelegten Namen an einer Position finden (auch innerhalb von Strings) */
function nameAt(result, line, ch) {
  for (const [name, list] of result.refs) {
    for (const r of list) if (r.line === line && ch >= r.start && ch <= r.end) return name;
  }
  return null;
}

module.exports = { analyze, tokenAt, nameAt, VSERVER_KEYS };
