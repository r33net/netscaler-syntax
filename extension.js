// © 2026 r33net.de – NetScaler Syntax (MIT)
'use strict';

const vscode = require('vscode');
const { analyze, tokenAt, nameAt } = require('./lib/analyze');
const { commands } = require('./lib/parser');

const LANG = 'netscaler';
const CLI_REF = 'https://developer-docs.netscaler.com/us/en/adc-command-reference-int/current-release';
// Deep link into the CLI reference, e.g. …/lb-vserver.html#add-lb-vserver
const refUrl = (verb, key) => {
  const page = key.replace(/\s+/g, '-');
  return `${CLI_REF}/${page}.html#${verb}-${page}`;
};
const cache = new Map(); // uri -> {version, result}

function config() {
  const c = vscode.workspace.getConfiguration('netscaler');
  return {
    undefinedObjects: c.get('diagnostics.undefinedObjects', 'auto'),
    unusedObjects: c.get('diagnostics.unusedObjects', 'auto'),
    weakCrypto: c.get('diagnostics.weakCrypto', true),
    t: vscode.l10n.t,
  };
}

function get(doc) {
  const key = doc.uri.toString();
  const hit = cache.get(key);
  if (hit && hit.version === doc.version) return hit.result;
  const lines = [];
  for (let i = 0; i < doc.lineCount; i++) lines.push(doc.lineAt(i).text);
  const result = analyze(lines, config());
  cache.set(key, { version: doc.version, result });
  return result;
}

const range = (r) => new vscode.Range(r.line, r.start, r.line, r.end);

// ---------------------------------------------------------------- Outline
const KIND = (key) => {
  const K = vscode.SymbolKind;
  if (/vserver$/.test(key)) return K.Class;
  if (/^(servicegroup|service|gslb service|gslb servicegroup)$/.test(key)) return K.Module;
  if (key === 'server') return K.Constant;
  if (/monitor$/.test(key)) return K.Event;
  if (/policy$|policylabel$/.test(key)) return K.Function;
  if (/action$/.test(key)) return K.Method;
  if (/certkey$|cipher$|profile$/.test(key)) return K.Struct;
  if (/^policy (patset|dataset|stringmap)$/.test(key)) return K.Array;
  if (/^ns ip6?$|^route6?$|^vlan$/.test(key)) return K.Number;
  return K.Variable;
};
const ORDER = ['cs vserver', 'lb vserver', 'gslb vserver', 'vpn vserver', 'authentication vserver', 'servicegroup', 'service', 'server', 'lb monitor'];

function symbols(doc) {
  const res = get(doc);
  const groups = new Map();
  for (const c of res.cmds) {
    if (c.verb !== 'add' || !c.name || !c.key) continue;
    if (!groups.has(c.key)) groups.set(c.key, []);
    const lineRange = doc.lineAt(c.line).range;
    const detail = c.positionals.slice(1).map((t) => t.text).join(' ');
    groups.get(c.key).push(new vscode.DocumentSymbol(c.name.text, detail, KIND(c.key), lineRange, range({ line: c.line, ...c.name })));
  }
  const keys = [...groups.keys()].sort((a, b) => {
    const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.localeCompare(b);
  });
  return keys.map((k) => {
    const children = groups.get(k);
    const full = new vscode.Range(children[0].range.start, children[children.length - 1].range.end);
    const parent = new vscode.DocumentSymbol(k, `${children.length}`, KIND(k), full, children[0].selectionRange);
    parent.children = children;
    return parent;
  });
}

// ---------------------------------------------------------------- Hover
function hover(doc, pos) {
  const res = get(doc);
  const name = nameAt(res, pos.line, pos.character);
  const md = new vscode.MarkdownString();
  if (name) {
    const defs = res.defs.get(name) || [];
    const refs = (res.refs.get(name) || []).filter((r) => !r.def);
    for (const d of defs) {
      md.appendMarkdown(`**${d.key}** \`${name}\` · ${vscode.l10n.t('line {0}', d.line + 1)}\n\n`);
      md.appendCodeblock(doc.lineAt(d.line).text.trim(), LANG);
    }
    md.appendMarkdown(refs.length === 1 ? vscode.l10n.t('1 reference – `Shift+F12` shows all') : vscode.l10n.t('{0} references – `Shift+F12` shows all', refs.length));
    return new vscode.Hover(md);
  }
  const at = tokenAt(res, pos.line, pos.character);
  if (!at) return null;
  const info = commands.cmds[at.cmd.key];
  if (!info) return null;
  const idx = at.cmd.head.indexOf(at.tok);
  if (idx > 0) {
    md.appendMarkdown(`**${at.cmd.verb} ${at.cmd.key}**\n\n${info.d}\n\n[${vscode.l10n.t('CLI reference: {0}', `${at.cmd.verb} ${at.cmd.key}`)}](${refUrl(at.cmd.verb, at.cmd.key)})`);
    return new vscode.Hover(md);
  }
  const p = at.cmd.params.find((x) => x.nameTok === at.tok);
  if (p) {
    const d = info.p[p.name];
    if (!d) return null;
    md.appendMarkdown(`**${at.tok.text}** · ${at.cmd.key}\n\n${d}\n\n[${vscode.l10n.t('CLI reference: {0}', `${at.cmd.verb} ${at.cmd.key}`)}](${refUrl(at.cmd.verb, at.cmd.key)})`);
    return new vscode.Hover(md);
  }
  return null;
}

// ---------------------------------------------------------------- Activation
function activate(context) {
  const sel = { language: LANG };
  const diagnostics = vscode.languages.createDiagnosticCollection(LANG);
  context.subscriptions.push(diagnostics);

  const SEV = { error: vscode.DiagnosticSeverity.Error, warning: vscode.DiagnosticSeverity.Warning,
    info: vscode.DiagnosticSeverity.Information, hint: vscode.DiagnosticSeverity.Hint };
  const refresh = (doc) => {
    if (doc.languageId !== LANG) return;
    const res = get(doc);
    diagnostics.set(doc.uri, res.diags.map((d) => {
      const x = new vscode.Diagnostic(range(d), d.message, SEV[d.severity]);
      x.source = 'NetScaler';
      x.code = d.code;
      if (d.tags) x.tags = [vscode.DiagnosticTag.Unnecessary];
      return x;
    }));
  };
  const timers = new Map();
  const later = (doc) => {
    clearTimeout(timers.get(doc.uri.toString()));
    timers.set(doc.uri.toString(), setTimeout(() => refresh(doc), 300));
  };

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(refresh),
    vscode.workspace.onDidChangeTextDocument((e) => later(e.document)),
    vscode.workspace.onDidCloseTextDocument((d) => { diagnostics.delete(d.uri); cache.delete(d.uri.toString()); }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (!e.affectsConfiguration('netscaler')) return;
      cache.clear();
      vscode.workspace.textDocuments.forEach(refresh);
    }),

    vscode.languages.registerDocumentSymbolProvider(sel, { provideDocumentSymbols: symbols }, { label: 'NetScaler' }),

    vscode.languages.registerDefinitionProvider(sel, {
      provideDefinition(doc, pos) {
        const res = get(doc);
        const name = nameAt(res, pos.line, pos.character);
        if (!name) return null;
        return (res.defs.get(name) || []).map((d) => new vscode.Location(doc.uri, range({ line: d.line, ...d.tok })));
      },
    }),

    vscode.languages.registerReferenceProvider(sel, {
      provideReferences(doc, pos, ctx) {
        const res = get(doc);
        const name = nameAt(res, pos.line, pos.character);
        if (!name) return null;
        return (res.refs.get(name) || []).filter((r) => ctx.includeDeclaration || !r.def)
          .map((r) => new vscode.Location(doc.uri, range(r)));
      },
    }),

    vscode.languages.registerDocumentHighlightProvider(sel, {
      provideDocumentHighlights(doc, pos) {
        const res = get(doc);
        const name = nameAt(res, pos.line, pos.character);
        if (!name) return null;
        return (res.refs.get(name) || []).map((r) => new vscode.DocumentHighlight(range(r),
          r.def ? vscode.DocumentHighlightKind.Write : vscode.DocumentHighlightKind.Read));
      },
    }),

    vscode.languages.registerRenameProvider(sel, {
      prepareRename(doc, pos) {
        const res = get(doc);
        const name = nameAt(res, pos.line, pos.character);
        if (!name) throw new Error(vscode.l10n.t('This is not the name of an object defined in this file.'));
        const r = res.refs.get(name).find((x) => x.line === pos.line && pos.character >= x.start && pos.character <= x.end);
        return { range: range(r), placeholder: name };
      },
      provideRenameEdits(doc, pos, newName) {
        if (!/^[A-Za-z0-9_][A-Za-z0-9_#.:@=-]*$/.test(newName)) {
          throw new Error(vscode.l10n.t('Allowed: letters, digits and _ # . : @ = - (no spaces), starting with a letter, digit or _.'));
        }
        const res = get(doc);
        const name = nameAt(res, pos.line, pos.character);
        if (!name) return null;
        const edit = new vscode.WorkspaceEdit();
        for (const r of res.refs.get(name) || []) edit.replace(doc.uri, range(r), newName);
        return edit;
      },
    }),

    vscode.languages.registerHoverProvider(sel, { provideHover: hover }),
  );

  vscode.workspace.textDocuments.forEach(refresh);
}

function deactivate() {}

module.exports = { activate, deactivate };
