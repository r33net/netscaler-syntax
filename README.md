# NetScaler Syntax (ns.conf)

Syntax highlighting and language support for NetScaler / Citrix ADC configurations (`ns.conf`, CLI batch files) – for **VS Code** (and VSCodium, Cursor, Windsurf …) and **Notepad++**.

**[Deutsche Version](README.de.md)** · Blog post with examples (German): [r33net.de – NetScaler-Syntax hervorheben in Notepad++ und VS Code](https://www.r33net.de/netscaler-syntax-hervorheben-im-notepad/)

![VS Code with a NetScaler configuration: references, outline, go to definition and diagnostics](docs/demo.gif)

## VS Code features

![Syntax highlighting with the Dark+ theme](docs/highlighting.png)

- **Syntax highlighting** for commands, groups and objects (complete list from the official NITRO SDK), parameters, constants, IPv4/IPv6 – and **policy expressions inside strings** (`HTTP.REQ.HEADER(\"Host\").CONTAINS(…)`, `&&`, `||`, `ALT`)
- **Outline** (`Ctrl+Shift+O`): all vservers, service groups, servers, monitors, policies, actions, certificates … grouped by type
- **Go to definition** (`F12` / `Ctrl+Click`): from a name in a `bind` line to its `add` line – also from inside expressions (patsets, callouts …)
- **Find all references** (`Shift+F12`) and highlighting of all occurrences
- **Rename** (`F2`): change a name everywhere in the file
- **Hover help**: description of every command and parameter (from the NITRO SDK); on object names the `add` line and the number of references
- **Diagnostics** (Problems view):
  - binding to an object that is not defined (typo in the name)
  - objects that are never used (shown faded): servers, service groups, monitors, policies, actions, certificates, profiles, LB vservers without IP …
  - objects defined more than once
  - weak ciphers (RC4, DES/3DES, MD5, EXPORT, NULL) and enabled SSLv3/TLS 1.0/TLS 1.1
- **Snippets**: `ns-lb`, `ns-ssl`, `ns-redirect`, `ns-rewrite`, `ns-cs`
- **Language**: messages, hover texts and settings follow the VS Code display language (English, German)

Detected automatically: all files whose name ends with `ns.conf` (`ns.conf`, `sample-ns.conf` …), backups such as `ns.conf.0`, and `*.nsconf`. For other files click the language in the status bar and choose **NetScaler** – or set it for a folder that contains only NetScaler configurations (workspace settings, `.vscode/settings.json`):

```json
"files.associations": { "*.conf": "netscaler", "*.txt": "netscaler" }
```

> **Note:** Do not use this extension together with another NetScaler extension that registers the language `netscaler` as well (e.g. "ns.conf"). VS Code then uses the grammar of one of them – outline, diagnostics etc. still work, but the colors may not come from this extension.

### Settings

| Setting | Default | |
|---|---|---|
| `netscaler.diagnostics.undefinedObjects` | `auto` | Warn when binding to undefined objects. `auto` = only in complete configurations (first line `#NS…`), so batch files for an existing configuration are not full of false positives |
| `netscaler.diagnostics.unusedObjects` | `auto` | Show unused objects as faded (`auto` as above) |
| `netscaler.diagnostics.weakCrypto` | `true` | Report weak ciphers and protocols |

## Installation

- **VS Code:** search for "NetScaler Syntax" in the Extensions view or use the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=r33net.netscaler-syntax) · `code --install-extension r33net.netscaler-syntax`
- **VSCodium, Cursor, Windsurf:** search in the Extensions view or use [Open VSX](https://open-vsx.org/extension/r33net/netscaler-syntax)
- **Offline:** download the `.vsix` from [Releases](https://github.com/r33net/netscaler-syntax/releases) → Extensions → `…` → *Install from VSIX…*
- **Notepad++:** download `NetScaler.xml` (light theme) or `NetScaler-dark.xml` (dark theme) from [`notepad++/`](notepad++/) or the Releases → *Language → User Defined Language → Define your language… → Import…* → restart Notepad++

## Bugs and ideas

A command is missing, something is highlighted wrongly or there is a false positive? Please open an [issue](https://github.com/r33net/netscaler-syntax/issues) – ideally with the affected configuration line (without internal names or IP addresses).

## Contributing

How the extension is structured, built, tested and released: see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT © 2015–2026 Rene, [r33net.de](https://www.r33net.de). The command and parameter descriptions in `data/commands.json` are taken from the [NetScaler NITRO Go SDK](https://github.com/netscaler/adc-nitro-go) (Apache 2.0, © Citrix Systems) – see `NOTICE`.
