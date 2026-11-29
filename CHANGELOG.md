# Changelog

## 2.0.2 – 2026-11-29
- Dateierkennung: alle Dateien, deren Name auf `ns.conf` endet (z. B. `sample-ns.conf`, `kunde_ns.conf`), auch `ns.conf.*`-Backups – vorher griff bei solchen Namen die eingebaute Sprache „Properties“
- Konstanten wie `TLS1` werden nicht mehr mitten in Cipher-Namen (`TLS1.2-ECDHE-…`) eingefärbt
- Parameter (`-persistenceType` …) auch in Farbschemata eingefärbt, die `variable.parameter` nicht kennen
- README: Hinweis zu anderen NetScaler-Erweiterungen und zur manuellen Sprachwahl

## 2.0.1 – 2026-11-29
- Eigenes Repository: https://github.com/r33net/netscaler-syntax (Fehler und Wünsche bitte als Issue)
- Veröffentlichung auf Open VSX automatisch per GitHub Action

## 2.0.0 – 2026-11-29
- Neu: Gliederung, Gehe zu Definition, alle Verwendungen, Markieren, Umbenennen (F2)
- Neu: Hilfe beim Überfahren für Befehle, Parameter und Objektnamen
- Neu: Hinweise auf nicht angelegte, ungenutzte und doppelte Objekte sowie schwache Cipher/Protokolle (abschaltbar)
- Befehle und Objekte jetzt vollständig aus dem offiziellen NetScaler NITRO SDK (636 Befehle) statt handgepflegter Liste

## 1.0.0 – 2026-11-29
- Erste Version: Syntax-Highlighting für ns.conf und CLI-Batchdateien (Verben, Bereiche, Objekte, Parameter, Konstanten, IPv4/IPv6, Strings)
- NetScaler-Expressions in Strings werden eingefärbt (HTTP.REQ…, Methoden, ALT/AND/OR/NOT, &&, ||)
- Snippets: `ns-lb`, `ns-ssl`, `ns-redirect`, `ns-rewrite`, `ns-cs`

## Vorgeschichte (nur Notepad++)

- **29.02.2016:** Keyword2 um `http` und `tcp` ergänzt
- **22.12.2015:** erste Version für Notepad++, Grundlage waren die Keywords von Kenny Baldwin
