#!/usr/bin/env python3
"""Erzeugt aus keywords.json:
  - notepad++/NetScaler.xml          (UDL 2.1, helles Theme)
  - notepad++/NetScaler-dunkel.xml   (UDL 2.1, dunkles Theme)
  - syntaxes/netscaler.tmLanguage.json
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent   # Repo-Wurzel
BUILD = Path(__file__).resolve().parent
KW = json.loads((BUILD / "keywords.json").read_text())
VERSION = json.loads((ROOT / "package.json").read_text())["version"]


def uniq(seq):
    seen, out = set(), []
    for s in seq:
        if s not in seen:
            seen.add(s)
            out.append(s)
    return out


# Bereiche und Objekte: offizielle Liste aus dem NITRO SDK (tools/nitro_extract.py → nitro.json)
# plus die Schreibweisen aus keywords.json (camelCase wie in der ns.conf, wichtig für Notepad++)
NITRO = json.loads((BUILD / "nitro.json").read_text())
nitro_groups = sorted({v["group"] for v in NITRO.values() if v["group"]})
nitro_objects = sorted({v["object"] for v in NITRO.values() if v["object"]})

verbs = uniq(KW["verbs"])
groups = uniq(KW["groups"] + nitro_groups)
objects = [o for o in uniq(KW["objects"] + nitro_objects) if o not in groups]
# für die case-insensitive VS-Code-Grammatik reicht je Wort eine Schreibweise
groups_ci = uniq([g.lower() for g in groups])
objects_ci = [o for o in uniq([o.lower() for o in objects]) if o not in groups_ci]
constants = uniq(KW["constants"])
namespaces = uniq(KW["exprNamespaces"])
exprops = uniq(KW["exprOperators"])

# ---------------------------------------------------------------- Notepad++
THEMES = {
    "hell": {
        "DEFAULT": ("000000", 0), "COMMENTS": ("008000", 2), "LINE COMMENTS": ("008000", 2),
        "NUMBERS": ("098658", 0),
        "KEYWORDS1": ("1E58A8", 1),  # Verben (add, set, bind …) – r33net-Blau
        "KEYWORDS2": ("8000FF", 1),  # Bereiche (lb, cs, ssl …)
        "KEYWORDS3": ("008080", 0),  # Objekte (vserver, serviceGroup …)
        "KEYWORDS4": ("A0522D", 0),  # Parameter (-persistenceType …)
        "KEYWORDS5": ("D2691E", 1),  # Konstanten (ENABLED, HTTP …)
        "KEYWORDS6": ("0070C0", 1),  # Expression-Namespaces (HTTP.REQ …)
        "KEYWORDS7": ("795E26", 0),  # Methoden (.CONTAINS …)
        "KEYWORDS8": ("AF00DB", 1),  # ALT AND OR NOT
        "OPERATORS": ("000080", 0),
        "DELIMITERS1": ("A31515", 0),  # "Strings"
    },
    "dunkel": {
        "DEFAULT": ("D4D4D4", 0), "COMMENTS": ("6A9955", 2), "LINE COMMENTS": ("6A9955", 2),
        "NUMBERS": ("B5CEA8", 0),
        "KEYWORDS1": ("C586C0", 1),
        "KEYWORDS2": ("569CD6", 1),
        "KEYWORDS3": ("4EC9B0", 0),
        "KEYWORDS4": ("9CDCFE", 0),
        "KEYWORDS5": ("4FC1FF", 1),
        "KEYWORDS6": ("4EC9B0", 1),
        "KEYWORDS7": ("DCDCAA", 0),
        "KEYWORDS8": ("C586C0", 1),
        "OPERATORS": ("D4D4D4", 0),
        "DELIMITERS1": ("CE9178", 0),
    },
}

# Was innerhalb von "…" zusätzlich eingefärbt wird (Bitmaske der UDL)
NEST_K6, NEST_K7, NEST_K8, NEST_OP1 = 0x8000, 0x10000, 0x20000, 0x40000
STRING_NESTING = NEST_K6 | NEST_K7 | NEST_K8 | NEST_OP1


def esc(s):
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;").replace(">", "&gt;")


def udl(theme_name):
    t = THEMES[theme_name]
    name = "NetScaler" if theme_name == "hell" else "NetScaler (dunkel)"
    dark = ' darkModeTheme="yes"' if theme_name == "dunkel" else ""
    kw = {
        1: verbs, 2: groups, 3: objects,
        4: ["-"],                                  # Prefix: alles, was mit - beginnt
        5: constants,
        6: [n + "." for n in namespaces],          # Prefix: HTTP.REQ.HEADER …
        7: ["."],                                  # Prefix: .CONTAINS(…) …
        8: exprops,
    }
    prefix = {4: "yes", 6: "yes", 7: "yes"}
    lines = []
    a = lines.append
    a('<?xml version="1.0" encoding="UTF-8" ?>')
    a(f'<!-- NetScaler / Citrix ADC Syntax fuer Notepad++ - Version {VERSION} - https://www.r33net.de/netscaler-syntax-hervorheben-im-notepad/ -->')
    a('<NotepadPlus>')
    a(f'    <UserLang name="{name}" ext="nsconf" udlVersion="2.1"{dark}>')
    a('        <Settings>')
    a('            <Global caseIgnored="no" allowFoldOfComments="no" foldCompact="no" forcePureLC="0" decimalSeparator="0" />')
    a('            <Prefix ' + " ".join(f'Keywords{i}="{prefix.get(i, "no")}"' for i in range(1, 9)) + ' />')
    a('        </Settings>')
    a('        <KeywordLists>')
    a('            <Keywords name="Comments">00# 01 02 03 04</Keywords>')
    for n in ["Numbers, prefix1", "Numbers, prefix2", "Numbers, extras1", "Numbers, extras2",
              "Numbers, suffix1", "Numbers, suffix2", "Numbers, range"]:
        a(f'            <Keywords name="{n}"></Keywords>')
    a('            <Keywords name="Operators1">( ) , ! = &amp; | &lt; &gt;</Keywords>')
    a('            <Keywords name="Operators2"></Keywords>')
    for n in ["Folders in code1, open", "Folders in code1, middle", "Folders in code1, close",
              "Folders in code2, open", "Folders in code2, middle", "Folders in code2, close",
              "Folders in comment, open", "Folders in comment, middle", "Folders in comment, close"]:
        a(f'            <Keywords name="{n}"></Keywords>')
    for i in range(1, 9):
        a(f'            <Keywords name="Keywords{i}">{esc(" ".join(kw[i]))}</Keywords>')
    delims = ['00&quot;', '01\\', '02&quot;'] + [f"{i:02d}" for i in range(3, 24)]
    a(f'            <Keywords name="Delimiters">{" ".join(delims)}</Keywords>')
    a('        </KeywordLists>')
    a('        <Styles>')
    style_names = (["DEFAULT", "COMMENTS", "LINE COMMENTS", "NUMBERS"]
                   + [f"KEYWORDS{i}" for i in range(1, 9)]
                   + ["OPERATORS", "FOLDER IN CODE1", "FOLDER IN CODE2", "FOLDER IN COMMENT"]
                   + [f"DELIMITERS{i}" for i in range(1, 9)])
    bg = "FFFFFF" if theme_name == "hell" else "1E1E1E"
    for s in style_names:
        fg, fs = t.get(s, t["DEFAULT"])
        nest = STRING_NESTING if s == "DELIMITERS1" else 0
        a(f'            <WordsStyle name="{s}" fgColor="{fg}" bgColor="{bg}" colorStyle="1" fontName="" fontStyle="{fs}" nesting="{nest}" />')
    a('        </Styles>')
    a('    </UserLang>')
    a('</NotepadPlus>')
    return "\n".join(lines) + "\n"


npp = ROOT / "notepad++"
npp.mkdir(exist_ok=True)
(npp / "NetScaler.xml").write_text(udl("hell"), encoding="utf-8")
(npp / "NetScaler-dunkel.xml").write_text(udl("dunkel"), encoding="utf-8")

# ---------------------------------------------------------------- VS Code
def alt(words):
    # längste zuerst, damit HTTP-ECV vor HTTP greift
    return "|".join(re.escape(w).replace("\\-", "-") for w in sorted(words, key=len, reverse=True))

W = r"(?<![\w.-])"   # Wortanfang (kein Buchstabe, Punkt, Bindestrich davor)
E = r"(?![\w-])"     # Wortende

grammar = {
    "$schema": "https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json",
    "name": "NetScaler",
    "scopeName": "source.netscaler",
    "fileTypes": ["nsconf"],
    "patterns": [
        {"include": "#comment"},
        {"include": "#feature-line"},
        {"include": "#command"},
        {"include": "#line-content"},
    ],
    "repository": {
        "comment": {
            "match": r"^\s*(#).*$",
            "name": "comment.line.number-sign.netscaler",
            "captures": {"1": {"name": "punctuation.definition.comment.netscaler"}},
        },
        "feature-line": {
            "comment": "enable/disable ns feature|mode LB CS SSL …: Namen als Konstanten",
            "match": r"^\s*(?i:(enable|disable))\s+(?i:(ns))\s+(?i:(feature|mode))\b(.*)$",
            "captures": {
                "1": {"name": "keyword.control.verb.netscaler"},
                "2": {"name": "storage.type.group.netscaler"},
                "3": {"name": "entity.name.type.object.netscaler"},
                "4": {"patterns": [
                    {"include": "#parameter"},
                    {"match": r"[A-Za-z][A-Za-z0-9_]*", "name": "constant.language.feature.netscaler"},
                ]},
            },
        },
        "command": {
            "comment": "Befehlskopf: Verb [Bereich] [Objekt], z. B. 'add lb vserver' oder 'bind serviceGroup'",
            "match": (r"^\s*(?i:(" + alt(verbs) + r"))\b"
                      r"(?:\s+(?i:(" + alt(groups_ci) + r"))(?=\s|$))?"
                      r"(?:\s+(?i:(" + alt(objects_ci + groups_ci) + r"))(?=\s|$))?"),
            "captures": {
                "1": {"name": "keyword.control.verb.netscaler"},
                "2": {"name": "storage.type.group.netscaler"},
                "3": {"name": "entity.name.type.object.netscaler"},
            },
        },
        "line-content": {
            "patterns": [
                {"include": "#string"},
                {"include": "#parameter"},
                {"include": "#ipv4"},
                {"include": "#ipv6"},
                {"include": "#constant"},
                {"include": "#number"},
            ]
        },
        "parameter": {
            "match": W + r"(-)[A-Za-z][A-Za-z0-9_]*",
            # zweiter Scope als Rückfall für Farbschemata ohne variable.parameter (z. B. "Dark (Visual Studio)")
            "name": "entity.other.attribute-name.netscaler variable.parameter.netscaler",
        },
        "constant": {
            "match": W + "(?:" + alt(constants) + r")(?![\w.-])",   # nicht in TLS1.2-… o. ä.
            "name": "constant.language.netscaler",
        },
        "ipv4": {
            "match": r"(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?:/\d{1,2})?(?![\w.])",
            "name": "constant.numeric.ipv4.netscaler",
        },
        "ipv6": {
            "match": r"(?<![\w:.])(?:[0-9A-Fa-f]{1,4}:){1,7}(?::|[0-9A-Fa-f]{1,4}|(?::[0-9A-Fa-f]{1,4}){1,6})(?:/\d{1,3})?(?![\w:])|(?<![\w:])::(?:[0-9A-Fa-f]{1,4}(?::[0-9A-Fa-f]{1,4}){0,6})?(?:/\d{1,3})?(?![\w:])",
            "name": "constant.numeric.ipv6.netscaler",
        },
        "number": {
            "match": r"(?<![\w.-])-?\d+(?![\w.])",
            "name": "constant.numeric.netscaler",
        },
        "string": {
            "begin": '"',
            "end": '"',
            "name": "string.quoted.double.netscaler",
            "beginCaptures": {"0": {"name": "punctuation.definition.string.begin.netscaler"}},
            "endCaptures": {"0": {"name": "punctuation.definition.string.end.netscaler"}},
            "patterns": [
                {"include": "#expr-inner-string"},
                {"match": r"\\.", "name": "constant.character.escape.netscaler"},
                {"include": "#expression"},
            ],
        },
        "expr-inner-string": {
            "comment": "Escapte Strings in Expressions: \\\"Host\\\"",
            "begin": r'\\"',
            "end": r'\\"',
            "name": "string.quoted.double.inner.netscaler",
            "patterns": [{"match": r"\\\\.", "name": "constant.character.escape.netscaler"}],
        },
        "expression": {
            "patterns": [
                {"match": W + "(" + alt(namespaces) + r")(?=\.)", "name": "support.class.namespace.netscaler"},
                {"match": r"(?<=\.)([A-Za-z_][A-Za-z0-9_]*)", "name": "support.function.method.netscaler"},
                {"match": W + "(" + alt(exprops) + ")" + E, "name": "keyword.operator.word.netscaler"},
                {"match": r"&&|\|\||==|!=|<=|>=|!|<|>", "name": "keyword.operator.netscaler"},
                {"match": r"\b(?:true|false)\b", "name": "constant.language.boolean.netscaler"},
                {"include": "#ipv4"},
                {"match": r"(?<![\w.])\d+(?![\w.])", "name": "constant.numeric.netscaler"},
                {"match": r"\bq/[^/]*/|\bq\{[^}]*\}", "name": "string.quoted.other.q.netscaler"},
            ]
        },
    },
}

vs = ROOT / "syntaxes"
vs.mkdir(parents=True, exist_ok=True)
(vs / "netscaler.tmLanguage.json").write_text(json.dumps(grammar, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

# ---------------------------------------------------------------- Daten für Hover/Analyse
def short(t, n=600):
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0] + " …"

data = {
    "source": "NetScaler NITRO Go SDK (github.com/netscaler/adc-nitro-go), Apache License 2.0, (c) Citrix Systems",
    "groups": nitro_groups,
    "cmds": {k: {"d": short(v["desc"], 300), "p": {pn: short(pd) for pn, pd in v["params"].items()}}
             for k, v in NITRO.items()},
}
(ROOT / "data").mkdir(exist_ok=True)
(ROOT / "data" / "commands.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

print(f"Version {VERSION}: {len(verbs)} Verben, {len(groups)} Bereiche, {len(objects)} Objekte, "
      f"{len(constants)} Konstanten, {len(namespaces)} Namespaces")
