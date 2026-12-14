# Changelog

## Unreleased
- Sponsor button: `.github/FUNDING.yml` (Buy Me a Coffee) and `sponsor` in `package.json`, which VS Code shows as “Sponsor” on the extension page

## 2.2.1 – 2026-12-14
- New icon in the r33net style (also in the README)
- Slack workflow: `pull_request` instead of `pull_request_target`, which GitHub blocks in public repositories

## 2.2.0 – 2026-11-30
- New: **language server** `netscaler-language-server` (npm) with outline, go to definition, references, highlight, rename, hover help and diagnostics for Neovim, Vim, Helix, Emacs and other LSP clients – same analysis as the VS Code extension, English and German
- New: **Vim/Neovim plugin** in this repository – syntax highlighting (incl. policy expressions), file detection and comment string; install with lazy.nvim, vim-plug or `vim.pack`

## 2.1.1 – 2026-11-29
- README: links to the new blog post URL (English and German), demo GIF only
- First release published automatically to Open VSX as well

## 2.1.0 – 2026-11-29
- English and German: diagnostics, hover texts, settings and description follow the VS Code display language
- README in English with a German section below, keyboard shortcuts, snippets and diagnostics as tables; CONTRIBUTING and code comments in English
- Snippet names and descriptions in English
- Hover: "CLI reference" now links directly to the command in the NetScaler CLI reference (e.g. `lb-vserver.html#add-lb-vserver`), also on parameters
- Notepad++: dark theme file renamed to `NetScaler-dark.xml` (language "NetScaler (dark)")

## 2.0.2 – 2026-11-29
- File detection: every file whose name ends with `ns.conf` (e.g. `sample-ns.conf`, `customer_ns.conf`), plus `ns.conf.*` backups – before, the built-in "Properties" language was used for such names
- Constants such as `TLS1` are no longer highlighted inside cipher names (`TLS1.2-ECDHE-…`)
- Parameters (`-persistenceType` …) are also highlighted in themes that do not style `variable.parameter`
- README: note on other NetScaler extensions and on choosing the language manually

## 2.0.1 – 2026-11-29
- Own repository: https://github.com/r33net/netscaler-syntax (please report bugs and ideas as issues)
- Automatic publishing via GitHub Action

## 2.0.0 – 2026-11-29
- New: outline, go to definition, find all references, highlight occurrences, rename (F2)
- New: hover help for commands, parameters and object names
- New: diagnostics for undefined, unused and duplicate objects and for weak ciphers/protocols (can be switched off)
- Commands and objects now complete from the official NetScaler NITRO SDK (636 commands) instead of a hand-maintained list

## 1.0.0 – 2026-11-29
- First version: syntax highlighting for ns.conf and CLI batch files (verbs, groups, objects, parameters, constants, IPv4/IPv6, strings)
- NetScaler expressions inside strings are highlighted (HTTP.REQ…, methods, ALT/AND/OR/NOT, &&, ||)
- Snippets: `ns-lb`, `ns-ssl`, `ns-redirect`, `ns-rewrite`, `ns-cs`

## History (Notepad++ only)

- **2016-02-29:** keywords `http` and `tcp` added
- **2015-12-22:** first version for Notepad++, based on the keywords by Kenny Baldwin
