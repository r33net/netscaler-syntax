// © 2026 r33net.de – NetScaler Syntax (MIT)
// Zerlegt NetScaler-CLI-Zeilen (ns.conf, Batchdateien) in Befehle, Namen und Parameter.
// Bewusst ohne vscode-Abhängigkeit, damit es mit node getestet werden kann.
'use strict';

const commands = require('../data/commands.json');

const CMD_KEYS = new Set(Object.keys(commands.cmds));
const GROUPS = new Set(commands.groups);

/** Eine Zeile in Tokens zerlegen. Strings ("…", '…', q{…}, q/…/) bleiben ein Token. */
function tokenize(line) {
  const tokens = [];
  let i = 0;
  const n = line.length;
  while (i < n) {
    while (i < n && (line[i] === ' ' || line[i] === '\t')) i++;
    if (i >= n) break;
    const start = i;
    const c = line[i];
    if (c === '"' || c === "'") {
      i++;
      while (i < n && line[i] !== c) i += line[i] === '\\' ? 2 : 1;
      i = Math.min(i + 1, n);
      tokens.push({ text: line.slice(start + 1, Math.max(start + 1, i - 1)), start, end: i, quoted: true });
      continue;
    }
    if (c === 'q' && i + 1 < n && '{/|~^%[('.includes(line[i + 1]) ) {
      const open = line[i + 1];
      const close = { '{': '}', '[': ']', '(': ')' }[open] || open;
      const e = line.indexOf(close, i + 2);
      if (e !== -1) {
        i = e + 1;
        tokens.push({ text: line.slice(start + 2, e), start, end: i, quoted: true });
        continue;
      }
    }
    while (i < n && line[i] !== ' ' && line[i] !== '\t') i++;
    tokens.push({ text: line.slice(start, i), start, end: i, quoted: false });
  }
  return tokens;
}

const isParam = (t) => !t.quoted && /^-[A-Za-z]/.test(t.text);

/**
 * Eine Zeile analysieren.
 * @returns {null | {line, verb, key, head, name, positionals, params, tokens}}
 *   key   = Befehl in Kleinbuchstaben, z. B. "lb vserver" oder "server"
 *   head  = Tokens des Befehlskopfs (Verb, Bereich, Objekt)
 *   name  = erstes freies Argument (meist der Objektname)
 *   params = [{name, nameTok, values:[tok]}]
 */
function parseLine(text, lineNo) {
  const trimmed = text.trimStart();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const tokens = tokenize(text);
  if (!tokens.length) return null;
  const verb = tokens[0].text.toLowerCase();
  const t1 = tokens[1] && !tokens[1].quoted ? tokens[1].text.toLowerCase() : '';
  const t2 = tokens[2] && !tokens[2].quoted ? tokens[2].text.toLowerCase() : '';
  let headLen = 1;
  let key = '';
  if (t1 && t2 && CMD_KEYS.has(`${t1} ${t2}`)) { headLen = 3; key = `${t1} ${t2}`; }
  else if (t1 && CMD_KEYS.has(t1) && !GROUPS.has(t1)) { headLen = 2; key = t1; }
  else if (t1 && GROUPS.has(t1)) {
    if (t2 && !t2.startsWith('-')) { headLen = 3; key = `${t1} ${t2}`; } else { headLen = 2; key = t1; }
  } else if (t1 && !t1.startsWith('-')) { headLen = 2; key = t1; }

  const head = tokens.slice(0, headLen);
  const positionals = [];
  const params = [];
  let cur = null;
  for (const t of tokens.slice(headLen)) {
    if (isParam(t)) {
      cur = { name: t.text.slice(1).toLowerCase(), nameTok: t, values: [] };
      params.push(cur);
    } else if (cur) {
      cur.values.push(t);
    } else {
      positionals.push(t);
    }
  }
  return { line: lineNo, verb, key, head, name: positionals[0] || null, positionals, params, tokens };
}

/** Ganzes Dokument (Array von Zeilen) parsen. */
function parseDocument(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const p = parseLine(lines[i], i);
    if (p) out.push(p);
  }
  return out;
}

module.exports = { tokenize, parseLine, parseDocument, commands, CMD_KEYS, GROUPS };
