// End-to-end test of the language server over stdio: node test/server.test.js
// (needs `npm install` in server/ first)
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const rpc = require('../server/node_modules/vscode-jsonrpc/node');

async function main() {
  const proc = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'bin', 'netscaler-language-server')], { stdio: ['pipe', 'pipe', 'inherit'] });
  const conn = rpc.createMessageConnection(new rpc.StreamMessageReader(proc.stdout), new rpc.StreamMessageWriter(proc.stdin));
  const diags = new Promise((resolve) => conn.onNotification('textDocument/publishDiagnostics', resolve));
  conn.listen();

  const text = fs.readFileSync(path.join(__dirname, 'sample-ns.conf'), 'utf8');
  const lines = text.split('\n');
  const uri = 'file:///tmp/ns.conf';
  const doc = { textDocument: { uri } };
  const at = (line, word, off = 1) => ({ ...doc, position: { line, character: lines[line].indexOf(word) + off } });

  const init = await conn.sendRequest('initialize', { processId: process.pid, rootUri: null, capabilities: {}, locale: 'de' });
  assert.ok(init.capabilities.renameProvider && init.capabilities.hoverProvider, 'capabilities');
  conn.sendNotification('initialized', {});
  conn.sendNotification('textDocument/didOpen', { textDocument: { uri, languageId: 'netscaler', version: 1, text } });

  const d = await diags;
  assert.strictEqual(d.diagnostics.length, 14, 'diagnostics');
  assert.ok(d.diagnostics.some((x) => /nicht angelegt/.test(x.message)), 'German messages with locale de');

  const syms = await conn.sendRequest('textDocument/documentSymbol', doc);
  assert.strictEqual(syms[0].name, 'cs vserver', 'outline order');
  assert.ok(syms.find((s) => s.name === 'servicegroup').children.length === 2, 'service groups in outline');

  const bindLine = lines.findIndex((l) => l === 'bind lb vserver vs_app sg_web_http');
  const def = await conn.sendRequest('textDocument/definition', at(bindLine, 'sg_web_http'));
  assert.strictEqual(def[0].range.start.line, lines.findIndex((l) => l.startsWith('add serviceGroup sg_web_http')), 'definition');

  const refs = await conn.sendRequest('textDocument/references', { ...at(bindLine, 'sg_web_http'), context: { includeDeclaration: false } });
  assert.strictEqual(refs.length, 7, 'references');

  const ren = await conn.sendRequest('textDocument/rename', { ...at(bindLine, 'sg_web_http'), newName: 'sg_neu' });
  assert.strictEqual(ren.changes[uri].length, 8, 'rename edits');

  const hov = await conn.sendRequest('textDocument/hover', at(16, '-persistenceType', 3));
  assert.ok(/CLI-Referenz: add lb vserver/.test(hov.contents.value) && /lb-vserver\.html#add-lb-vserver/.test(hov.contents.value), 'parameter hover with link');

  await conn.sendRequest('shutdown');
  conn.sendNotification('exit');
  console.log(`OK – LSP: ${d.diagnostics.length} diagnostics, ${syms.length} outline groups, ${refs.length} references`);
}
main().catch((e) => { console.error(e); process.exit(1); });
