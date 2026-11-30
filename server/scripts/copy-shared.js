// Copies the shared parser/analysis code and data from the repository root into the package
// (npm cannot include files from outside the package folder). Runs automatically before npm pack/publish.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const dest = path.join(__dirname, '..');
for (const dir of ['lib', 'data', 'l10n']) {
  fs.rmSync(path.join(dest, dir), { recursive: true, force: true });
  fs.cpSync(path.join(root, dir), path.join(dest, dir), { recursive: true });
}
for (const f of ['LICENSE', 'NOTICE']) fs.copyFileSync(path.join(root, f), path.join(dest, f));
console.log('copied lib/, data/, l10n/, LICENSE, NOTICE');
