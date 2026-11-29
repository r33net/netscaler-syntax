// © 2026 r33net.de – NetScaler Syntax (MIT)
// Index of a configuration: definitions (add …), references, diagnostics.
// Test: node -e "const {analyze}=require('./lib/analyze');console.log(analyze(require('fs').readFileSync('test/sample-ns.conf','utf8').split('\n')).diags.length)"
'use strict';

const { parseDocument } = require('./parser');

// Names that ship with NetScaler itself (profiles, monitors, internal services …)
const BUILTIN_RE = /^(ns[_-]|_|ns(https?|rpcs?|krpcs|ssh|dns)[-_]|nshttp_|nstcp_|nsquic_|nsdns_)/i;
const BUILTIN_MONITORS = new Set(['ping', 'tcp', 'http', 'tcp-ecv', 'http-ecv', 'udp-ecv', 'dns', 'ftp', 'tcps', 'https',
  'https-ecv', 'ping-default', 'tcp-default', 'arp', 'nd6', 'ldns-ping', 'ldns-tcp', 'ldns-dns', 'stasecure', 'sta',
  'http-inline', 'icmp', 'mysql', 'mssql-ecv']);
const BUILTIN_ACTIONS = /^(NOREWRITE|RESET|DROP|NOOP|ALLOW|DENY|RESPONDWITH|CACHE|NOCACHE|MAY_CACHE|MAY_NOCACHE|INVAL|COMPRESS|NOCOMPRESS|GZIP|DEFLATE|BROWSER|DEFAULT|NONE|ON|OFF)$/i;
const IP_RE = /^(\d{1,3}\.){3}\d{1,3}$|^[0-9a-f:]+:[0-9a-f:.]*$/i;

const VSERVER_KEYS = ['lb vserver', 'cs vserver', 'gslb vserver', 'vpn vserver', 'authentication vserver', 'cr vserver'];

// Commands whose name argument must refer to an object added before
const NAME_MUST_EXIST = {
  'lb vserver': ['lb vserver'], 'cs vserver': ['cs vserver'], 'gslb vserver': ['gslb vserver'],
  'vpn vserver': ['vpn vserver'], 'authentication vserver': ['authentication vserver'], 'cr vserver': ['cr vserver'],
  'ssl vserver': VSERVER_KEYS, 'ssl service': ['service', 'gslb service'], 'ssl servicegroup': ['servicegroup', 'gslb servicegroup'],
  'servicegroup': ['servicegroup'], 'service': ['service'], 'server': ['server'], 'lb monitor': ['lb monitor'],
  'ssl certkey': ['ssl certkey'], 'gslb service': ['gslb service'], 'gslb servicegroup': ['gslb servicegroup'],
};
const CHECK_VERBS = new Set(['bind', 'unbind', 'set', 'unset', 'link', 'unlink', 'enable', 'disable']);

// Parameters whose value must be an added object
const PARAM_MUST_EXIST = {
  certkeyname: ['ssl certkey'], monitorname: ['lb monitor'], targetlbvserver: ['lb vserver'],
  lbvserver: ['lb vserver'], servicegroupname: ['servicegroup', 'gslb servicegroup'], servicename: ['service', 'gslb service'],
};

// Which added objects are expected to be used somewhere?
function unusedCandidate(key, def) {
  if (['server', 'servicegroup', 'service', 'lb monitor', 'ssl certkey', 'ssl profile', 'ssl cipher',
    'ns httpprofile', 'ns tcpprofile', 'policy patset', 'policy dataset', 'policy stringmap', 'policy httpcallout',
    'policy expression', 'gslb service', 'gslb servicegroup'].includes(key)) return true;
  if (/ (policy|action|policylabel)$/.test(key)) return true;
  if (/ (ldapaction|radiusaction|samlaction|oauthaction|certaction|loginschema|ldappolicy|radiuspolicy)$/.test(key)) return true;
  // LB vservers without their own IP (only useful behind content switching / GSLB)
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
  // Messages: English text is the key, translated via opts.t (in VS Code: vscode.l10n.t)
  const t = opts.t || ((msg, ...args) => msg.replace(/\{(\d+)\}/g, (_, i) => String(args[i])));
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

  /** name -> [{line, start, end, self, inString}] – all occurrences of an added name */
  const refs = new Map();
  const addRef = (name, r) => { const l = refs.get(name) || []; l.push(r); refs.set(name, l); };
  // Words inside strings that may be object names (names may contain _ # . : @ = -)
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
        // References inside expressions, e.g. CONTAINS_ANY(\"my_patset\") or SYS.HTTP_CALLOUT(co_x)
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

  // --- defined more than once
  for (const [name, list] of defs) {
    const byKey = {};
    for (const d of list) (byKey[d.key] = byKey[d.key] || []).push(d);
    for (const [key, ds] of Object.entries(byKey)) {
      if (ds.length < 2 || !/(vserver|servicegroup|^service$|^server$|policy$|action$|certkey$|monitor$)/.test(key)) continue;
      for (const d of ds.slice(1)) {
        diag(d.line, d.tok.start, d.tok.end, 'warning', t('{0} "{1}" is defined more than once (first in line {2}).', key, name, ds[0].line + 1), 'duplicate');
      }
    }
  }

  // --- undefined objects
  if (want(opts.undefinedObjects)) {
    for (const c of cmds) {
      if (!c.name) continue;
      const missing = (tok, keys, what) => {
        if (!tok || tok.quoted || isBuiltin(tok.text) || IP_RE.test(tok.text)) return;
        if (keys.includes('lb monitor') && BUILTIN_MONITORS.has(tok.text.toLowerCase())) return;
        if (definedAs(tok.text, keys)) return;
        diag(c.line, tok.start, tok.end, 'warning', t('{0} "{1}" is not defined in this configuration.', what, tok.text), 'undefined');
      };
      if (CHECK_VERBS.has(c.verb) && NAME_MUST_EXIST[c.key]) missing(c.name, NAME_MUST_EXIST[c.key], c.key);
      if (c.verb === 'bind' && c.key === 'lb vserver' && c.positionals[1]) missing(c.positionals[1], ['service', 'servicegroup'], 'service/serviceGroup');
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
              diag(c.line, v.start, v.end, 'warning', t('{0} "{1}" is not defined in this configuration.', 'policy', v.text), 'undefined');
            }
          }
          if (p.name === 'action' && c.verb === 'add' && / policy$/.test(c.key) && p.values[0] && !BUILTIN_ACTIONS.test(p.values[0].text)) {
            const v = p.values[0];
            if (!v.quoted && !isBuiltin(v.text) && !(defs.get(v.text) || []).some((d) => /action$/.test(d.key))) {
              diag(c.line, v.start, v.end, 'warning', t('{0} "{1}" is not defined in this configuration.', 'action', v.text), 'undefined');
            }
          }
        }
      }
    }
  }

  // --- unused objects
  if (want(opts.unusedObjects)) {
    for (const [name, list] of defs) {
      if (isBuiltin(name)) continue;
      const used = (refs.get(name) || []).some((r) => !r.def && !r.self);
      if (used) continue;
      for (const d of list) {
        if (!unusedCandidate(d.key, d)) continue;
        diag(d.line, d.tok.start, d.tok.end, 'hint', t('{0} "{1}" is not used anywhere.', d.key, name), 'unused', ['unnecessary']);
      }
    }
  }

  // --- weak cryptography
  if (opts.weakCrypto !== false) {
    for (const c of cmds) {
      for (const p of c.params) {
        const v = p.values[0];
        if (!v) continue;
        if (p.name === 'ciphername' && WEAK_CIPHER.test(v.text)) {
          diag(c.line, v.start, v.end, 'warning', t('Weak cipher "{0}" (RC4, DES/3DES, MD5, EXPORT, NULL or SSLv2/v3).', v.text), 'weak-cipher');
        }
        if (WEAK_PROTO_PARAMS[p.name] && /^ENABLED$/i.test(v.text)) {
          diag(c.line, p.nameTok.start, v.end, 'warning', t('{0} is enabled – outdated and insecure.', WEAK_PROTO_PARAMS[p.name]), 'weak-protocol');
        }
      }
    }
  }

  return { cmds, defs, refs, diags, fullConfig };
}

/** Find the token at a position */
function tokenAt(result, line, ch) {
  for (const c of result.cmds) {
    if (c.line !== line) continue;
    for (const t of c.tokens) if (ch >= t.start && ch <= t.end) return { cmd: c, tok: t };
  }
  return null;
}

/** Find an added name at a position (also inside strings) */
function nameAt(result, line, ch) {
  for (const [name, list] of result.refs) {
    for (const r of list) if (r.line === line && ch >= r.start && ch <= r.end) return name;
  }
  return null;
}

module.exports = { analyze, tokenAt, nameAt, VSERVER_KEYS };
