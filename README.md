<img src="docs/logo.png" width="96" height="96" alt="NetScaler Syntax Logo">

# NetScaler Syntax (ns.conf)

Syntax highlighting and language support for NetScaler / Citrix ADC configurations (`ns.conf`, CLI batch files) – for **VS Code** (and VSCodium, Cursor, Windsurf …), **Neovim/Vim** and other editors via a **language server**, and **Notepad++**.

**English** · [Deutsch ↓](#deutsch) · Blog post: [English](https://www.r33net.de/en/netscaler-vs-code-syntax-highlighting/) / [Deutsch](https://www.r33net.de/netscaler-vs-code-syntax-highlighting/)

![VS Code with a NetScaler configuration: references, outline, go to definition and diagnostics](docs/demo.gif)

> [!CAUTION]
> **Do not install together with another NetScaler extension** that also registers the language `netscaler` (e.g. "ns.conf"). VS Code then uses the colors of only one of them – uninstall the other extension.

## Features

- **Syntax highlighting** for commands, groups and objects (complete list from the official NITRO SDK), parameters, constants, IPv4/IPv6 – and **policy expressions inside strings** (`HTTP.REQ.HEADER(\"Host\").CONTAINS(…)`, `&&`, `||`, `ALT`)
- **Outline** of all vservers, service groups, servers, monitors, policies, actions, certificates … grouped by type
- **Go to definition**, **find all references** and **rename** for every object name – also from inside expressions (patsets, callouts …)
- **Hover help** for every command and parameter (from the NITRO SDK); on object names the `add` line and the number of references
- **Diagnostics** for typos, leftovers and weak crypto (see below)
- **Snippets** for common setups
- Messages, hover texts and settings follow the VS Code display language (English, German)

## Keyboard shortcuts

| Function | Windows / Linux | macOS | What it does |
|---|---|---|---|
| Outline | <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>O</kbd> | <kbd>⌘</kbd>+<kbd>⇧</kbd>+<kbd>O</kbd> | List all objects of the file, type to filter, <kbd>Enter</kbd> jumps there |
| Go to definition | <kbd>F12</kbd> or <kbd>Ctrl</kbd>+click | <kbd>F12</kbd> or <kbd>⌘</kbd>+click | From a name in a `bind` line to its `add` line |
| Find all references | <kbd>Shift</kbd>+<kbd>F12</kbd> | <kbd>⇧</kbd>+<kbd>F12</kbd> | Where is this policy / service group / certificate used? |
| Rename | <kbd>F2</kbd> | <kbd>F2</kbd> | Change a name everywhere in the file |
| Hover help | mouse over a word | mouse over a word | Description of command / parameter, or definition of an object |
| Problems view | <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd> | <kbd>⌘</kbd>+<kbd>⇧</kbd>+<kbd>M</kbd> | All diagnostics of the file |
| Comment line | <kbd>Ctrl</kbd>+<kbd>/</kbd> | <kbd>⌘</kbd>+<kbd>/</kbd> | Adds or removes `#` |
| Snippet | type `ns-…` + <kbd>Tab</kbd> | type `ns-…` + <kbd>Tab</kbd> | <kbd>Tab</kbd> jumps to the next field |

## Snippets

| Prefix | Creates |
|---|---|
| `ns-lb` | server, service group with monitor and LB vserver |
| `ns-ssl` | certificate, SSL vserver with SSL profile and certificate binding |
| `ns-redirect` | responder redirect from HTTP to HTTPS |
| `ns-rewrite` | rewrite policy inserting a header (e.g. HSTS) |
| `ns-cs` | content switching by host name |

## Diagnostics

| Diagnostic | Example |
|---|---|
| Object not defined | `bind serviceGroup sg_web srv-tpyo 80` – typo in the server name |
| Object never used (shown faded) | servers, service groups, monitors, policies, actions, certificates, profiles, LB vservers without IP … |
| Object defined more than once | `add server srv-web01 …` twice |
| Weak cipher | RC4, DES/3DES, MD5, EXPORT, NULL |
| Weak protocol enabled | `-ssl3 ENABLED`, `-tls1 ENABLED`, `-tls11 ENABLED` |

Undefined and unused objects are only reported in **complete configurations** (first line `#NS…`), so batch files for an existing configuration are not full of false positives. This can be changed in the settings.

## Settings

| Setting | Default | |
|---|---|---|
| `netscaler.diagnostics.undefinedObjects` | `auto` | Warn when binding to undefined objects (`auto` = only in complete configurations, `always`, `never`) |
| `netscaler.diagnostics.unusedObjects` | `auto` | Show unused objects as faded (`auto`, `always`, `never`) |
| `netscaler.diagnostics.weakCrypto` | `true` | Report weak ciphers and protocols |

## Files

Detected automatically: all files whose name ends with `ns.conf` (`ns.conf`, `sample-ns.conf` …), backups such as `ns.conf.0`, and `*.nsconf`. For other files click the language in the status bar and choose **NetScaler** – or set it for a folder that contains only NetScaler configurations (`.vscode/settings.json`):

```json
"files.associations": { "*.conf": "netscaler", "*.txt": "netscaler" }
```

## Installation

- **VS Code:** search for "NetScaler Syntax" in the Extensions view or use the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=r33net.netscaler-syntax) · `code --install-extension r33net.netscaler-syntax`
- **VSCodium, Cursor, Windsurf:** search in the Extensions view or use [Open VSX](https://open-vsx.org/extension/r33net/netscaler-syntax)
- **Offline:** download the `.vsix` from [Releases](https://github.com/r33net/netscaler-syntax/releases) → Extensions → `…` → *Install from VSIX…*
- **Notepad++:** download `NetScaler.xml` (light theme) or `NetScaler-dark.xml` (dark theme) from [`notepad++/`](notepad++/) or the Releases → *Language → User Defined Language → Define your language… → Import…* → restart Notepad++

## Neovim, Vim, Helix and other editors

![Neovim with a NetScaler configuration: diagnostics, hover help, go to definition, rename and outline](docs/neovim-demo.gif)

Two parts, usable independently:

- **Syntax highlighting for Vim and Neovim**: this repository is a Vim plugin (`syntax/`, `ftdetect/`, `ftplugin/`). Same file detection as in VS Code, `#` as comment string.
- **Language server** [`netscaler-language-server`](https://www.npmjs.com/package/netscaler-language-server): outline, go to definition, references, rename, hover help and diagnostics – for every LSP client. Needs Node.js ≥ 18:

```bash
npm install -g netscaler-language-server
```

**Neovim (0.11+)**

```lua
-- syntax highlighting: with lazy.nvim …
{ "r33net/netscaler-syntax" },
-- … or with the built-in package manager (Neovim 0.12+)
vim.pack.add({ "https://github.com/r33net/netscaler-syntax" })

-- language server
vim.lsp.config("netscaler", {
  cmd = { "netscaler-language-server", "--stdio" },
  filetypes = { "netscaler" },
  root_markers = { ".git" },
  init_options = { locale = "en" },   -- or "de"
})
vim.lsp.enable("netscaler")
```

Shortcuts are those of your Neovim setup – in Neovim 0.11+ by default: <kbd>Ctrl</kbd>+<kbd>]</kbd> go to definition, `grr` references, `grn` rename, <kbd>K</kbd> hover, `gO` outline, `]d` / `[d` next/previous diagnostic.

**Vim** (with [vim-plug](https://github.com/junegunn/vim-plug) and [vim-lsp](https://github.com/prabirshrestha/vim-lsp))

```vim
Plug 'r33net/netscaler-syntax'
au User lsp_setup call lsp#register_server({'name': 'netscaler', 'cmd': ['netscaler-language-server', '--stdio'], 'allowlist': ['netscaler']})
```

**Helix** (`languages.toml` – language server only, no highlighting)

```toml
[language-server.netscaler]
command = "netscaler-language-server"
args = ["--stdio"]

[[language]]
name = "netscaler"
scope = "source.netscaler"
file-types = [{ glob = "*ns.conf" }, "nsconf"]
comment-token = "#"
language-servers = ["netscaler"]
```

**Emacs** (eglot)

```elisp
(define-derived-mode netscaler-mode prog-mode "NetScaler" (setq-local comment-start "# "))
(add-to-list 'auto-mode-alist '("ns\\.conf\\'" . netscaler-mode))
(with-eval-after-load 'eglot
  (add-to-list 'eglot-server-programs '(netscaler-mode "netscaler-language-server" "--stdio")))
```

## Bugs and ideas

A command is missing, something is highlighted wrongly or there is a false positive? Please open an [issue](https://github.com/r33net/netscaler-syntax/issues) – ideally with the affected configuration line (without internal names or IP addresses). How to build, test and release: [CONTRIBUTING.md](CONTRIBUTING.md).

---

<a id="deutsch"></a>

# Deutsch

Syntax-Highlighting und Sprachunterstützung für NetScaler-/Citrix-ADC-Konfigurationen (`ns.conf`, CLI-Batchdateien) – für **VS Code** (und VSCodium, Cursor, Windsurf …), **Neovim/Vim** und andere Editoren per **Language Server** sowie **Notepad++**. Ausführliche Beschreibung mit Beispielen im Blog: [r33net.de – NetScaler in VS Code: Syntax-Highlighting, Gliederung und Fehlerprüfung](https://www.r33net.de/netscaler-vs-code-syntax-highlighting/)

> [!CAUTION]
> **Nicht zusammen mit einer anderen NetScaler-Erweiterung installieren**, die ebenfalls die Sprache `netscaler` anmeldet (z. B. „ns.conf“). VS Code nimmt dann nur die Farben einer der beiden – die andere Erweiterung bitte deinstallieren.

## Funktionen

- **Syntax-Highlighting** für Befehle, Bereiche und Objekte (vollständige Liste aus dem offiziellen NITRO SDK), Parameter, Konstanten, IPv4/IPv6 – und **Expressions in Strings** (`HTTP.REQ.HEADER(\"Host\").CONTAINS(…)`, `&&`, `||`, `ALT`)
- **Gliederung** aller VServer, Service Groups, Server, Monitore, Policies, Actions, Zertifikate … nach Typ
- **Gehe zu Definition**, **alle Verwendungen** und **Umbenennen** für jeden Objektnamen – auch aus Expressions heraus (Patsets, Callouts …)
- **Hilfe beim Überfahren** zu jedem Befehl und Parameter (aus dem NITRO SDK, englisch); bei Objektnamen die `add`-Zeile und die Zahl der Verwendungen
- **Hinweise** auf Tippfehler, Altlasten und schwache Kryptografie (siehe unten)
- **Snippets** für häufige Aufgaben
- Meldungen, Hover-Texte und Einstellungen richten sich nach der Anzeigesprache von VS Code (Deutsch, Englisch)

## Tastenkürzel

| Funktion | Windows / Linux | macOS | Was passiert |
|---|---|---|---|
| Gliederung | <kbd>Strg</kbd>+<kbd>Shift</kbd>+<kbd>O</kbd> | <kbd>⌘</kbd>+<kbd>⇧</kbd>+<kbd>O</kbd> | Alle Objekte der Datei, tippen filtert, <kbd>Enter</kbd> springt hin |
| Gehe zu Definition | <kbd>F12</kbd> oder <kbd>Strg</kbd>+Klick | <kbd>F12</kbd> oder <kbd>⌘</kbd>+Klick | Vom Namen in einer `bind`-Zeile zur `add`-Zeile |
| Alle Verwendungen | <kbd>Shift</kbd>+<kbd>F12</kbd> | <kbd>⇧</kbd>+<kbd>F12</kbd> | Wo wird diese Policy / Service Group / dieses Zertifikat verwendet? |
| Umbenennen | <kbd>F2</kbd> | <kbd>F2</kbd> | Einen Namen überall in der Datei ändern |
| Hilfe | Maus über ein Wort | Maus über ein Wort | Beschreibung von Befehl / Parameter oder Definition eines Objekts |
| Probleme | <kbd>Strg</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd> | <kbd>⌘</kbd>+<kbd>⇧</kbd>+<kbd>M</kbd> | Alle Hinweise der Datei |
| Zeile auskommentieren | <kbd>Strg</kbd>+<kbd>#</kbd> (deutsche Tastatur) | <kbd>⌘</kbd>+<kbd>/</kbd> | Setzt oder entfernt `#` |
| Snippet | `ns-…` tippen + <kbd>Tab</kbd> | `ns-…` tippen + <kbd>Tab</kbd> | <kbd>Tab</kbd> springt zum nächsten Feld |

## Snippets

| Kürzel | Erzeugt |
|---|---|
| `ns-lb` | Server, Service Group mit Monitor und LB-VServer |
| `ns-ssl` | Zertifikat, SSL-VServer mit SSL-Profil und Zertifikatsbindung |
| `ns-redirect` | Responder-Weiterleitung von HTTP auf HTTPS |
| `ns-rewrite` | Rewrite-Policy, die einen Header setzt (z. B. HSTS) |
| `ns-cs` | Content Switching nach Hostname |

## Hinweise

| Hinweis | Beispiel |
|---|---|
| Objekt nicht angelegt | `bind serviceGroup sg_web srv-tpyo 80` – Tippfehler im Servernamen |
| Objekt nirgends verwendet (ausgegraut) | Server, Service Groups, Monitore, Policies, Actions, Zertifikate, Profile, LB-VServer ohne IP … |
| Objekt doppelt angelegt | zweimal `add server srv-web01 …` |
| Schwacher Cipher | RC4, DES/3DES, MD5, EXPORT, NULL |
| Schwaches Protokoll aktiv | `-ssl3 ENABLED`, `-tls1 ENABLED`, `-tls11 ENABLED` |

Nicht angelegte und ungenutzte Objekte werden nur in **vollständigen Konfigurationen** gemeldet (erste Zeile `#NS…`), damit Batchdateien für eine bestehende Konfiguration nicht voller Fehlalarme sind. Das lässt sich in den Einstellungen ändern.

## Einstellungen

| Einstellung | Standard | |
|---|---|---|
| `netscaler.diagnostics.undefinedObjects` | `auto` | Warnung bei Bindung an nicht angelegte Objekte (`auto` = nur in vollständigen Konfigurationen, `always`, `never`) |
| `netscaler.diagnostics.unusedObjects` | `auto` | Ungenutzte Objekte ausgrauen (`auto`, `always`, `never`) |
| `netscaler.diagnostics.weakCrypto` | `true` | Schwache Cipher und Protokolle melden |

## Dateien

Automatisch erkannt werden alle Dateien, deren Name auf `ns.conf` endet (`ns.conf`, `sample-ns.conf` …), Backups wie `ns.conf.0` sowie `*.nsconf`. Für andere Dateien unten rechts in der Statusleiste auf die Sprache klicken und **NetScaler** wählen – oder dauerhaft für einen Ordner, in dem nur NetScaler-Konfigurationen liegen (`.vscode/settings.json`):

```json
"files.associations": { "*.conf": "netscaler", "*.txt": "netscaler" }
```

## Installation

- **VS Code:** in den Erweiterungen nach „NetScaler Syntax“ suchen oder [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=r33net.netscaler-syntax) · `code --install-extension r33net.netscaler-syntax`
- **VSCodium, Cursor, Windsurf:** in den Erweiterungen suchen oder [Open VSX](https://open-vsx.org/extension/r33net/netscaler-syntax)
- **Ohne Internet:** `.vsix` aus den [Releases](https://github.com/r33net/netscaler-syntax/releases) laden → Erweiterungen → `…` → *Install from VSIX…*
- **Notepad++:** `NetScaler.xml` (helles Theme) oder `NetScaler-dark.xml` (dunkles Theme) aus [`notepad++/`](notepad++/) bzw. den Releases laden → *Sprachen → Benutzerdefinierte Sprache → Eigene Sprache definieren … → Importieren …* → Notepad++ neu starten

## Neovim, Vim, Helix und andere Editoren

![Neovim mit NetScaler-Konfiguration: Hinweise, Hilfe, Gehe zu Definition, Umbenennen und Gliederung](docs/neovim-demo.gif)

Zwei Teile, unabhängig voneinander nutzbar:

- **Syntax-Highlighting für Vim und Neovim**: Dieses Repository ist zugleich ein Vim-Plugin (`syntax/`, `ftdetect/`, `ftplugin/`). Gleiche Dateierkennung wie in VS Code, `#` als Kommentarzeichen.
- **Language Server** [`netscaler-language-server`](https://www.npmjs.com/package/netscaler-language-server): Gliederung, Gehe zu Definition, Verwendungen, Umbenennen, Hilfe beim Überfahren und Hinweise – für jeden LSP-fähigen Editor. Braucht Node.js ≥ 18:

```bash
npm install -g netscaler-language-server
```

Einrichtung für Neovim, Vim, Helix und Emacs: siehe [oben im englischen Teil](#neovim-vim-helix-and-other-editors) – die Konfiguration ist dieselbe. Für deutsche Meldungen in Neovim `init_options = { locale = "de" }` setzen (oder `LANG=de_DE…`).

## Fehler und Wünsche

Fehlt ein Befehl, wird etwas falsch eingefärbt oder gibt es einen Fehlalarm? Bitte ein [Issue](https://github.com/r33net/netscaler-syntax/issues) anlegen – gern auf Deutsch, am besten mit der betroffenen Konfigurationszeile (ohne interne Namen/IPs).

---

## License / Lizenz

MIT © 2015–2026 Rene, [r33net.de](https://www.r33net.de). The command and parameter descriptions in `data/commands.json` are taken from the [NetScaler NITRO Go SDK](https://github.com/netscaler/adc-nitro-go) (Apache 2.0, © Citrix Systems) – see `NOTICE`.
