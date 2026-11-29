# NetScaler Syntax (ns.conf)

Syntax-Highlighting und Sprachunterstützung für NetScaler-/Citrix-ADC-Konfigurationen (`ns.conf`, CLI-Batchdateien) – für **VS Code** (und VSCodium, Cursor, Windsurf …) sowie **Notepad++**.

Ausführliche Beschreibung mit Beispielen: [r33net.de – NetScaler-Syntax hervorheben in Notepad++ und VS Code](https://www.r33net.de/netscaler-syntax-hervorheben-im-notepad/)

*English summary below.*

## VS Code: Funktionen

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

Automatisch erkannt werden `ns.conf`, `ns.conf.*`, `*.nsconf` und Dateien, die mit `#NS14.1 …` beginnen. Sonst unten rechts in der Statusleiste die Sprache auf **NetScaler** stellen.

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

## Entwicklung

| Pfad | Inhalt |
|---|---|
| `extension.js` | VS-Code-Anbindung: Gliederung, Definition, Verwendungen, Umbenennen, Hover, Hinweise |
| `lib/parser.js`, `lib/analyze.js` | Zerlegen der Konfiguration und Analyse – ohne VS-Code-Abhängigkeit, mit node testbar |
| `syntaxes/`, `data/commands.json`, `notepad++/` | **generiert** von `build/build.py` – nicht von Hand ändern |
| `build/keywords.json` | handgepflegt: Verben, Konstanten, Expression-Namespaces, camelCase-Schreibweisen für Notepad++ |
| `build/nitro.json` | alle Befehle/Parameter, gelesen aus dem NITRO SDK mit `build/nitro_extract.py` |
| `test/` | Beispielkonfiguration mit absichtlichen Fehlern und Test |

```bash
python3 build/build.py      # Grammatik, Notepad++-Dateien und Hilfetexte neu erzeugen
node test/analyze.test.js   # Test
npx @vscode/vsce package    # .vsix bauen
```

In VS Code den Ordner öffnen und `F5` drücken, um die Erweiterung im Extension Development Host auszuprobieren.

**NITRO-Daten aktualisieren** (z. B. nach neuer Firmware):

```bash
git clone --depth 1 https://github.com/netscaler/adc-nitro-go /tmp/nitro
python3 build/nitro_extract.py /tmp/nitro
python3 build/build.py
```

**Neue Version veröffentlichen:** Version in `package.json` und `CHANGELOG.md` anpassen und committen. Dann auf GitHub unter *Releases → Draft a new release* den Tag `v<version>` (z. B. `v2.0.2`) neu anlegen und *Publish release* klicken – den Text kann man leer lassen, er kommt dann aus dem CHANGELOG.

Die GitHub Action `release.yml` baut die `.vsix`, hängt `.vsix` und Notepad++-Dateien ans Release und veröffentlicht per Trusted Publishing (ohne Token) auf Open VSX und im Visual Studio Marketplace. Die beiden Marktplätze sind über Repository-Variablen schaltbar (*Settings → Secrets and variables → Actions → Variables*): `PUBLISH_OPENVSX=true`, `PUBLISH_MARKETPLACE=true` – erst setzen, wenn dort der Trusted Publisher für `release.yml` eingetragen ist.

## English

Syntax highlighting and language support for NetScaler / Citrix ADC configurations (`ns.conf`, CLI batch files) in VS Code and Notepad++: highlighting incl. policy expressions inside strings, document outline, go to definition, find references, rename, hover help for every command and parameter (from the official NITRO SDK), and diagnostics for undefined/unused/duplicate objects and weak ciphers/protocols. Install from Open VSX or the Releases page. Issues welcome.

## Lizenz

MIT © 2015–2026 Rene, [r33net.de](https://www.r33net.de). Die Befehls- und Parameterbeschreibungen in `data/commands.json` stammen aus dem [NetScaler NITRO Go SDK](https://github.com/netscaler/adc-nitro-go) (Apache 2.0, © Citrix Systems) – siehe `NOTICE`.
