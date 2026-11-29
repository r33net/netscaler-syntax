# Mitarbeit und Entwicklung

Danke fürs Mitmachen! Fehler und Wünsche am liebsten als [Issue](https://github.com/r33net/netscaler-syntax/issues) – mit der betroffenen Konfigurationszeile, aber ohne interne Namen und IP-Adressen. Pull Requests sind willkommen.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `extension.js` | VS-Code-Anbindung: Gliederung, Definition, Verwendungen, Umbenennen, Hover, Hinweise |
| `lib/parser.js`, `lib/analyze.js` | Zerlegen der Konfiguration und Analyse – ohne VS-Code-Abhängigkeit, mit node testbar |
| `syntaxes/`, `data/commands.json`, `notepad++/` | **generiert** von `build/build.py` – nicht von Hand ändern |
| `build/keywords.json` | handgepflegt: Verben, Konstanten, Expression-Namespaces, camelCase-Schreibweisen für Notepad++ |
| `build/nitro.json` | alle Befehle/Parameter, gelesen aus dem NITRO SDK mit `build/nitro_extract.py` |
| `test/` | Beispielkonfiguration mit absichtlichen Fehlern und Test |

## Bauen und testen

```bash
python3 build/build.py      # Grammatik, Notepad++-Dateien und Hilfetexte neu erzeugen
node test/analyze.test.js   # Test
npx @vscode/vsce package    # .vsix bauen
```

In VS Code den Ordner öffnen und `F5` drücken, um die Erweiterung im Extension Development Host auszuprobieren.

## NITRO-Daten aktualisieren

Z. B. nach neuer Firmware:

```bash
git clone --depth 1 https://github.com/netscaler/adc-nitro-go /tmp/nitro
python3 build/nitro_extract.py /tmp/nitro
python3 build/build.py
```

## Neue Version veröffentlichen

Version in `package.json` und `CHANGELOG.md` anpassen und committen. Dann auf GitHub unter *Releases → Draft a new release* den Tag `v<version>` (z. B. `v2.0.2`) neu anlegen und *Publish release* klicken – den Text kann man leer lassen, er kommt dann aus dem CHANGELOG.

Die GitHub Action `release.yml` baut die `.vsix`, hängt `.vsix` und Notepad++-Dateien ans Release und veröffentlicht per Trusted Publishing (ohne Token) auf Open VSX und im Visual Studio Marketplace. Die beiden Marktplätze sind über Repository-Variablen schaltbar (*Settings → Secrets and variables → Actions → Variables*): `PUBLISH_OPENVSX=true`, `PUBLISH_MARKETPLACE=true` – erst setzen, wenn dort der Trusted Publisher für `release.yml` eingetragen ist.
