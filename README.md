# NetScaler Syntax (ns.conf)

Syntax-Highlighting und Sprachunterstützung für NetScaler-/Citrix-ADC-Konfigurationen (`ns.conf`, CLI-Batchdateien) – für **VS Code** (und VSCodium, Cursor, Windsurf …) sowie **Notepad++**.

Ausführliche Beschreibung mit Beispielen: [r33net.de – NetScaler-Syntax hervorheben in Notepad++ und VS Code](https://www.r33net.de/netscaler-syntax-hervorheben-im-notepad/)

*English summary below.*

![VS Code mit NetScaler-Konfiguration: Verwendungen, Gliederung, Gehe zu Definition und Hinweise](docs/demo.gif)

## VS Code: Funktionen

![Syntax-Highlighting im Theme Dark+](docs/highlighting.png)


- **Syntax-Highlighting** für Befehle, Bereiche und Objekte (vollständige Liste aus dem offiziellen NITRO SDK), Parameter, Konstanten, IPv4/IPv6 – und **Expressions in Strings** (`HTTP.REQ.HEADER(\"Host\").CONTAINS(…)`, `&&`, `||`, `ALT`)
- **Gliederung** (`Strg+Shift+O`): alle VServer, Service Groups, Server, Monitore, Policies, Actions, Zertifikate … nach Typ gruppiert
- **Gehe zu Definition** (`F12` / `Strg+Klick`): vom Namen in einer `bind`-Zeile zur `add`-Zeile – auch aus Expressions heraus (Patsets, Callouts …)
- **Alle Verwendungen** (`Shift+F12`) und Markieren aller Vorkommen
- **Umbenennen** (`F2`): einen Namen überall in der Datei ändern
- **Hilfe beim Überfahren**: Beschreibung zu Befehl und Parameter (aus dem NITRO SDK, englisch), bei Objektnamen die `add`-Zeile und die Zahl der Verwendungen
- **Hinweise** (Ansicht „Probleme“):
  - Bindung an ein Objekt, das nicht angelegt ist (Tippfehler im Namen)
  - Objekte, die nirgends verwendet werden (ausgegraut): Server, Service Groups, Monitore, Policies, Actions, Zertifikate, Profile, LB-VServer ohne IP …
  - doppelt angelegte Objekte
  - schwache Cipher (RC4, DES/3DES, MD5, EXPORT, NULL) und aktiviertes SSLv3/TLS 1.0/TLS 1.1
- **Snippets**: `ns-lb`, `ns-ssl`, `ns-redirect`, `ns-rewrite`, `ns-cs`

Automatisch erkannt werden alle Dateien, deren Name auf `ns.conf` endet (`ns.conf`, `sample-ns.conf` …), Backups wie `ns.conf.0` sowie `*.nsconf`. Für andere Dateien unten rechts in der Statusleiste auf die Sprache klicken und **NetScaler** wählen – oder dauerhaft für einen Ordner, in dem nur NetScaler-Konfigurationen liegen (Arbeitsbereich-Einstellungen, `.vscode/settings.json`):

```json
"files.associations": { "*.conf": "netscaler", "*.txt": "netscaler" }
```

> **Hinweis:** Bitte nicht gleichzeitig mit einer anderen NetScaler-Erweiterung nutzen, die ebenfalls die Sprache `netscaler` anmeldet (z. B. „ns.conf“). VS Code nimmt dann die Farbregeln einer der beiden Erweiterungen – Gliederung, Hinweise usw. funktionieren zwar, die Farben stammen aber womöglich nicht von dieser Erweiterung.

### Einstellungen

| Einstellung | Standard | |
|---|---|---|
| `netscaler.diagnostics.undefinedObjects` | `auto` | Warnung bei Bindung an nicht angelegte Objekte. `auto` = nur in vollständigen Konfigurationen (erste Zeile `#NS…`), damit Batchdateien nicht voller Fehlalarme sind |
| `netscaler.diagnostics.unusedObjects` | `auto` | Ungenutzte Objekte ausgrauen (`auto` wie oben) |
| `netscaler.diagnostics.weakCrypto` | `true` | Schwache Cipher und Protokolle melden |

## Installation

- **VS Code:** in den Erweiterungen nach „NetScaler Syntax“ suchen oder [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=r33net.netscaler-syntax) · `code --install-extension r33net.netscaler-syntax`
- **VSCodium, Cursor, Windsurf:** in den Erweiterungen suchen oder [Open VSX](https://open-vsx.org/extension/r33net/netscaler-syntax)
- **Manuell:** `.vsix` aus den [Releases](https://github.com/r33net/netscaler-syntax/releases) laden → Erweiterungen → `…` → *Install from VSIX…*
- **Notepad++:** `NetScaler.xml` (helles Theme) oder `NetScaler-dunkel.xml` (dunkles Theme) aus [`notepad++/`](notepad++/) bzw. den Releases laden → *Sprachen → Benutzerdefinierte Sprache → Eigene Sprache definieren … → Importieren …* → Notepad++ neu starten

## Fehler und Wünsche

Fehlt ein Befehl, wird etwas falsch eingefärbt oder gibt es einen Fehlalarm? Bitte ein [Issue](https://github.com/r33net/netscaler-syntax/issues) anlegen – am besten mit der betroffenen Konfigurationszeile (ohne interne Namen/IPs).

## English

Syntax highlighting and language support for NetScaler / Citrix ADC configurations (`ns.conf`, CLI batch files) in VS Code and Notepad++: highlighting incl. policy expressions inside strings, document outline, go to definition, find references, rename, hover help for every command and parameter (from the official NITRO SDK), and diagnostics for undefined/unused/duplicate objects and weak ciphers/protocols. Install from the Visual Studio Marketplace, Open VSX or the Releases page. Issues welcome.

## Mitarbeit

Wie die Erweiterung aufgebaut ist, gebaut, getestet und veröffentlicht wird: siehe [CONTRIBUTING.md](CONTRIBUTING.md).

## Lizenz

MIT © 2015–2026 Rene, [r33net.de](https://www.r33net.de). Die Befehls- und Parameterbeschreibungen in `data/commands.json` stammen aus dem [NetScaler NITRO Go SDK](https://github.com/netscaler/adc-nitro-go) (Apache 2.0, © Citrix Systems) – siehe `NOTICE`.
