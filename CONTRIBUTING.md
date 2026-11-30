# Contributing

Thanks for helping! Bugs and ideas are best reported as an [issue](https://github.com/r33net/netscaler-syntax/issues) – with the affected configuration line, but without internal names and IP addresses. Pull requests are welcome. Issues in German are fine, too.

## Structure

| Path | Content |
|---|---|
| `extension.js` | VS Code integration: outline, definition, references, rename, hover, diagnostics |
| `lib/parser.js`, `lib/analyze.js` | Parsing and analysis of a configuration – no dependency on the VS Code API, testable with plain node |
| `syntaxes/`, `data/commands.json`, `notepad++/` | **generated** by `build/build.py` – do not edit by hand |
| `build/keywords.json` | maintained by hand: verbs, constants, expression namespaces, camelCase spellings for Notepad++ |
| `build/nitro.json` | all commands/parameters, read from the NITRO SDK with `build/nitro_extract.py` |
| `package.nls.json`, `package.nls.de.json` | texts of `package.json` (description, settings) in English and German |
| `server/` | Language server (npm package `netscaler-language-server`): `server.js` uses `lib/`; `lib/`, `data/` and `l10n/` are copied into the package by `server/scripts/copy-shared.js` before `npm pack`/`npm publish` |
| `syntax/`, `ftdetect/`, `ftplugin/` | Vim/Neovim plugin – `syntax/netscaler.vim` is **generated** by `build/build.py` |
| `l10n/bundle.l10n.de.json` | German translation of the runtime messages (diagnostics, hover). The English text in the code is the key – add every new `t('…')` / `vscode.l10n.t('…')` message here |
| `test/` | sample configuration with deliberate mistakes, and the test |

## Build and test

```bash
python3 build/build.py      # regenerate grammar, Notepad++ files and hover data
node test/analyze.test.js   # test the analysis
(cd server && npm install) && node test/server.test.js   # test the language server over stdio
npx @vscode/vsce package    # build the .vsix
```

Open the folder in VS Code and press `F5` to try the extension in the Extension Development Host. To check the German texts, start VS Code with `--locale de`.

## Update NITRO data

E.g. after a new firmware release:

```bash
git clone --depth 1 https://github.com/netscaler/adc-nitro-go /tmp/nitro
python3 build/nitro_extract.py /tmp/nitro
python3 build/build.py
```

## Demo GIFs

- `docs/demo.gif` (VS Code) is recorded by hand.
- `docs/neovim-demo.gif` is generated: `python3 build/demo/record_neovim.py` runs Neovim with `build/demo/init.lua` on `build/demo/ns.conf`, plays the key sequence and writes the GIF. Needs Neovim 0.11+ (`NVIM=/path/to/nvim` if not on PATH), `netscaler-language-server` on PATH, `pip install pyte pillow`, ffmpeg and DejaVu fonts.

## Release a new version

Update the version in `package.json` and add a section to `CHANGELOG.md` (English), run `python3 build/build.py`, commit and push. Then on GitHub go to *Releases → Draft a new release*, create the tag `v<version>` (e.g. `v2.1.1`) and click *Publish release* – the notes can be left empty, they are taken from the CHANGELOG.

The GitHub Action `release.yml` builds the `.vsix`, attaches the `.vsix` and the Notepad++ files to the release and publishes via trusted publishing (no token) to Open VSX and the Visual Studio Marketplace. The same run publishes the language server to npm. All targets are switched on by repository variables (*Settings → Secrets and variables → Actions → Variables*): `PUBLISH_OPENVSX=true`, `PUBLISH_MARKETPLACE=true`, `PUBLISH_NPM=true` – only set them once the trusted publisher for `release.yml` is registered there. The version of `server/package.json` and `server/package-lock.json` is kept in sync with `package.json` by `build/build.py`.
