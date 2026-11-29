// Schnelltest ohne VS Code: node test/analyze.test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { analyze } = require('../lib/analyze');

const lines = fs.readFileSync(path.join(__dirname, 'sample-ns.conf'), 'utf8').split('\n');
const r = analyze(lines);
const by = (code) => r.diags.filter((d) => d.code === code).map((d) => d.message);

assert.strictEqual(r.fullConfig, true, 'Kopfzeile #NS… erkannt');
assert.strictEqual(by('duplicate').length, 1, 'doppelt: srv-web01');
assert.deepStrictEqual(by('undefined').length, 3, 'nicht angelegt: act_gibtsnicht, srv-tippfehler, ck_fehlt');
assert.strictEqual(by('unused').length, 7, 'ungenutzt');
assert.strictEqual(by('weak-cipher').length, 1, 'schwacher Cipher');
assert.strictEqual(by('weak-protocol').length, 2, 'SSLv3 + TLS 1.1');
assert.ok(r.refs.get('ps_blocked_paths').some((x) => x.inString), 'Patset-Verweis in Expression');
assert.strictEqual(r.refs.get('sg_web_http').filter((x) => !x.def).length, 7, 'Verwendungen sg_web_http');

// Batchdatei ohne #NS-Kopf: keine Hinweise auf fehlende/ungenutzte Objekte
const batch = analyze(['bind lb vserver vs_x sg_y', 'add server s1 10.0.0.1']);
assert.strictEqual(batch.diags.length, 0, 'Batchdatei ohne Fehlalarme');

console.log(`OK – ${r.diags.length} Hinweise, ${r.defs.size} Objekte`);
