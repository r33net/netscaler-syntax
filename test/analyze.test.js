// Quick test without VS Code: node test/analyze.test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { analyze } = require('../lib/analyze');

const lines = fs.readFileSync(path.join(__dirname, 'sample-ns.conf'), 'utf8').split('\n');
const r = analyze(lines);
const by = (code) => r.diags.filter((d) => d.code === code).map((d) => d.message);

assert.strictEqual(r.fullConfig, true, '#NS header detected');
assert.strictEqual(by('duplicate').length, 1, 'duplicate: srv-web01');
assert.deepStrictEqual(by('undefined').length, 3, 'undefined: act_gibtsnicht, srv-tippfehler, ck_fehlt');
assert.strictEqual(by('unused').length, 7, 'unused');
assert.strictEqual(by('weak-cipher').length, 1, 'weak cipher');
assert.strictEqual(by('weak-protocol').length, 2, 'SSLv3 + TLS 1.1');
assert.ok(r.refs.get('ps_blocked_paths').some((x) => x.inString), 'patset reference inside expression');
assert.strictEqual(r.refs.get('sg_web_http').filter((x) => !x.def).length, 7, 'references of sg_web_http');

// Batch file without #NS header: no undefined/unused diagnostics
const batch = analyze(['bind lb vserver vs_x sg_y', 'add server s1 10.0.0.1']);
assert.strictEqual(batch.diags.length, 0, 'batch file without false positives');

console.log(`OK – ${r.diags.length} diagnostics, ${r.defs.size} objects`);
