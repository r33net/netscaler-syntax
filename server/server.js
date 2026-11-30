// © 2026 r33net.de – NetScaler Syntax (MIT)
// Language Server for NetScaler / Citrix ADC configurations (ns.conf).
// Same features as the VS Code extension: outline, definition, references, highlight,
// rename, hover and diagnostics. Works with any LSP client (Neovim, Vim, Helix, Emacs, Sublime …).
'use strict';

const path = require('path');
const fs = require('fs');
const {
  createConnection, ProposedFeatures, TextDocuments, TextDocumentSyncKind,
  SymbolKind, DiagnosticSeverity, DiagnosticTag, DocumentHighlightKind, MarkupKind, ResponseError,
} = require('vscode-languageserver/node');
const { TextDocument } = require('vscode-languageserver-textdocument');

// lib/, data/ and l10n/ are copied next to this file when the package is built (see scripts/copy-shared.js)
const base = fs.existsSync(path.join(__dirname, 'lib')) ? __dirname : path.join(__dirname, '..');
const { analyze, tokenAt, nameAt } = require(path.join(base, 'lib', 'analyze'));
const { commands } = require(path.join(base, 'lib', 'parser'));

const CLI_REF = 'https://developer-docs.netscaler.com/us/en/adc-command-reference-int/current-release';
const refUrl = (verb, key) => {
  const page = key.replace(/\s+/g, '-');
  return `${CLI_REF}/${page}.html#${verb}-${page}`;
};

const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments(TextDocument);
const cache = new Map(); // uri -> {version, result}

let settings = { undefinedObjects: 'auto', unusedObjects: 'auto', weakCrypto: true };
let bundle = {};

// Messages: English text is the key; German from l10n/bundle.l10n.de.json
function t(msg, ...args) {
  return (bundle[msg] || msg).replace(/\{(\d+)\}/g, (_, i) => String(args[i]));
}

function applySettings(s) {
  const d = (s && (s.netscaler || s)) || {};
  const diag = d.diagnostics || d;
  for (const k of ['undefinedObjects', 'unusedObjects', 'weakCrypto']) {
    if (diag[k] !== undefined) settings[k] = diag[k];
  }
  if (d.locale) loadLocale(d.locale);
}

function loadLocale(locale) {
  bundle = {};
  const lang = String(locale || '').toLowerCase().split(/[-_]/)[0];
  if (lang && lang !== 'en') {
    try { bundle = JSON.parse(fs.readFileSync(path.join(base, 'l10n', `bundle.l10n.${lang}.json`), 'utf8')); } catch { /* English */ }
  }
}

function get(doc) {
  const hit = cache.get(doc.uri);
  if (hit && hit.version === doc.version) return hit.result;
  const lines = doc.getText().split(/\r?\n/);
  const result = analyze(lines, { ...settings, t });
  result.lines = lines;
  cache.set(doc.uri, { version: doc.version, result });
  return result;
}

const range = (r) => ({ start: { line: r.line, character: r.start }, end: { line: r.line, character: r.end } });
const lineRange = (doc, line) => ({ start: { line, character: 0 }, end: { line, character: (get(doc).lines[line] || '').length } });

// ---------------------------------------------------------------- Outline
const KIND = (key) => {
  if (/vserver$/.test(key)) return SymbolKind.Class;
  if (/^(servicegroup|service|gslb service|gslb servicegroup)$/.test(key)) return SymbolKind.Module;
  if (key === 'server') return SymbolKind.Constant;
  if (/monitor$/.test(key)) return SymbolKind.Event;
  if (/policy$|policylabel$/.test(key)) return SymbolKind.Function;
  if (/action$/.test(key)) return SymbolKind.Method;
  if (/certkey$|cipher$|profile$/.test(key)) return SymbolKind.Struct;
  if (/^policy (patset|dataset|stringmap)$/.test(key)) return SymbolKind.Array;
  if (/^ns ip6?$|^route6?$|^vlan$/.test(key)) return SymbolKind.Number;
  return SymbolKind.Variable;
};
const ORDER = ['cs vserver', 'lb vserver', 'gslb vserver', 'vpn vserver', 'authentication vserver', 'servicegroup', 'service', 'server', 'lb monitor'];

function symbols(doc) {
  const res = get(doc);
  const groups = new Map();
  for (const c of res.cmds) {
    if (c.verb !== 'add' || !c.name || !c.key) continue;
    if (!groups.has(c.key)) groups.set(c.key, []);
    groups.get(c.key).push({
      name: c.name.text,
      detail: c.positionals.slice(1).map((x) => x.text).join(' '),
      kind: KIND(c.key),
      range: lineRange(doc, c.line),
      selectionRange: range({ line: c.line, ...c.name }),
    });
  }
  const keys = [...groups.keys()].sort((a, b) => {
    const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.localeCompare(b);
  });
  return keys.map((k) => {
    const children = groups.get(k);
    return {
      name: k, detail: String(children.length), kind: KIND(k),
      range: { start: children[0].range.start, end: children[children.length - 1].range.end },
      selectionRange: children[0].selectionRange, children,
    };
  });
}

// ---------------------------------------------------------------- Hover
function hover(doc, pos) {
  const res = get(doc);
  const name = nameAt(res, pos.line, pos.character);
  if (name) {
    const defs = res.defs.get(name) || [];
    const refs = (res.refs.get(name) || []).filter((r) => !r.def);
    let md = '';
    for (const d of defs) {
      md += `**${d.key}** \`${name}\` · ${t('line {0}', d.line + 1)}\n\n\`\`\`netscaler\n${res.lines[d.line].trim()}\n\`\`\`\n\n`;
    }
    md += refs.length === 1 ? t('1 reference – `Shift+F12` shows all') : t('{0} references – `Shift+F12` shows all', refs.length);
    return { contents: { kind: MarkupKind.Markdown, value: md } };
  }
  const at = tokenAt(res, pos.line, pos.character);
  if (!at) return null;
  const info = commands.cmds[at.cmd.key];
  if (!info) return null;
  const link = `[${t('CLI reference: {0}', `${at.cmd.verb} ${at.cmd.key}`)}](${refUrl(at.cmd.verb, at.cmd.key)})`;
  if (at.cmd.head.indexOf(at.tok) > 0) {
    return { contents: { kind: MarkupKind.Markdown, value: `**${at.cmd.verb} ${at.cmd.key}**\n\n${info.d}\n\n${link}` } };
  }
  const p = at.cmd.params.find((x) => x.nameTok === at.tok);
  if (p && info.p[p.name]) {
    return { contents: { kind: MarkupKind.Markdown, value: `**${at.tok.text}** · ${at.cmd.key}\n\n${info.p[p.name]}\n\n${link}` } };
  }
  return null;
}

// ---------------------------------------------------------------- Diagnostics
const SEV = { error: DiagnosticSeverity.Error, warning: DiagnosticSeverity.Warning, info: DiagnosticSeverity.Information, hint: DiagnosticSeverity.Hint };
function validate(doc) {
  const res = get(doc);
  connection.sendDiagnostics({
    uri: doc.uri,
    diagnostics: res.diags.map((d) => ({
      range: range(d), message: d.message, severity: SEV[d.severity], source: 'NetScaler', code: d.code,
      ...(d.tags ? { tags: [DiagnosticTag.Unnecessary] } : {}),
    })),
  });
}

// ---------------------------------------------------------------- Wiring
connection.onInitialize((params) => {
  loadLocale(params.locale || process.env.LANG);
  applySettings(params.initializationOptions);
  return {
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Full,
      documentSymbolProvider: true,
      definitionProvider: true,
      referencesProvider: true,
      documentHighlightProvider: true,
      renameProvider: { prepareProvider: true },
      hoverProvider: true,
    },
    serverInfo: { name: 'netscaler-language-server', version: require('./package.json').version },
  };
});

connection.onDidChangeConfiguration((change) => {
  applySettings(change.settings);
  cache.clear();
  documents.all().forEach(validate);
});

documents.onDidChangeContent((e) => validate(e.document));
documents.onDidClose((e) => { cache.delete(e.document.uri); connection.sendDiagnostics({ uri: e.document.uri, diagnostics: [] }); });

const withName = (params, fn) => {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;
  const res = get(doc);
  const name = nameAt(res, params.position.line, params.position.character);
  return name ? fn(doc, res, name) : null;
};

connection.onDocumentSymbol((p) => { const doc = documents.get(p.textDocument.uri); return doc ? symbols(doc) : null; });
connection.onDefinition((p) => withName(p, (doc, res, name) =>
  (res.defs.get(name) || []).map((d) => ({ uri: doc.uri, range: range({ line: d.line, ...d.tok }) }))));
connection.onReferences((p) => withName(p, (doc, res, name) =>
  (res.refs.get(name) || []).filter((r) => p.context.includeDeclaration || !r.def).map((r) => ({ uri: doc.uri, range: range(r) }))));
connection.onDocumentHighlight((p) => withName(p, (doc, res, name) =>
  (res.refs.get(name) || []).map((r) => ({ range: range(r), kind: r.def ? DocumentHighlightKind.Write : DocumentHighlightKind.Read }))));
connection.onPrepareRename((p) => withName(p, (doc, res, name) => {
  const r = res.refs.get(name).find((x) => x.line === p.position.line && p.position.character >= x.start && p.position.character <= x.end);
  return { range: range(r), placeholder: name };
}));
connection.onRenameRequest((p) => {
  if (!/^[A-Za-z0-9_][A-Za-z0-9_#.:@=-]*$/.test(p.newName)) {
    throw new ResponseError(-32602, t('Allowed: letters, digits and _ # . : @ = - (no spaces), starting with a letter, digit or _.'));
  }
  return withName(p, (doc, res, name) => ({
    changes: { [doc.uri]: (res.refs.get(name) || []).map((r) => ({ range: range(r), newText: p.newName })) },
  }));
});
connection.onHover((p) => { const doc = documents.get(p.textDocument.uri); return doc ? hover(doc, p.position) : null; });

documents.listen(connection);
connection.listen();
