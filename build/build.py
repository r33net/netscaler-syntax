#!/usr/bin/env python3
"""Generates from build/keywords.json and build/nitro.json:
  - notepad++/NetScaler.xml          (UDL 2.1, light theme)
  - notepad++/NetScaler-dark.xml      (UDL 2.1, dark theme)
  - syntaxes/netscaler.tmLanguage.json
  - data/commands.json               (hover help and command list)
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent   # repository root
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


# Groups and objects: official list from the NITRO SDK (build/nitro_extract.py → nitro.json)
# plus the spellings from keywords.json (camelCase as in ns.conf, needed for Notepad++)
NITRO = json.loads((BUILD / "nitro.json").read_text())
nitro_groups = sorted({v["group"] for v in NITRO.values() if v["group"]})
nitro_objects = sorted({v["object"] for v in NITRO.values() if v["object"]})

verbs = uniq(KW["verbs"])
groups = uniq(KW["groups"] + nitro_groups)
objects = [o for o in uniq(KW["objects"] + nitro_objects) if o not in groups]
# the case-insensitive VS Code grammar needs only one spelling per word
groups_ci = uniq([g.lower() for g in groups])
objects_ci = [o for o in uniq([o.lower() for o in objects]) if o not in groups_ci]
constants = uniq(KW["constants"])
namespaces = uniq(KW["exprNamespaces"])
exprops = uniq(KW["exprOperators"])

# ---------------------------------------------------------------- Notepad++
THEMES = {
    "light": {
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
    "dark": {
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

# What is additionally highlighted inside "…" (UDL bit mask)
NEST_K6, NEST_K7, NEST_K8, NEST_OP1 = 0x8000, 0x10000, 0x20000, 0x40000
STRING_NESTING = NEST_K6 | NEST_K7 | NEST_K8 | NEST_OP1


def esc(s):
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;").replace(">", "&gt;")


def udl(theme_name):
    t = THEMES[theme_name]
    name = "NetScaler" if theme_name == "light" else "NetScaler (dark)"
    dark = ' darkModeTheme="yes"' if theme_name == "dark" else ""
    kw = {
        1: verbs, 2: groups, 3: objects,
        4: ["-"],                                  # prefix: everything starting with -
        5: constants,
        6: [n + "." for n in namespaces],          # prefix: HTTP.REQ.HEADER …
        7: ["."],                                  # prefix: .CONTAINS(…) …
        8: exprops,
    }
    prefix = {4: "yes", 6: "yes", 7: "yes"}
    lines = []
    a = lines.append
    a('<?xml version="1.0" encoding="UTF-8" ?>')
    a(f'<!-- NetScaler / Citrix ADC Syntax for Notepad++ - Version {VERSION} - https://www.r33net.de/netscaler-vs-code-syntax-highlighting/ -->')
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
    bg = "FFFFFF" if theme_name == "light" else "1E1E1E"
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
(npp / "NetScaler.xml").write_text(udl("light"), encoding="utf-8")
(npp / "NetScaler-dark.xml").write_text(udl("dark"), encoding="utf-8")

# ---------------------------------------------------------------- VS Code
def alt(words):
    # longest first, so HTTP-ECV wins over HTTP
    return "|".join(re.escape(w).replace("\\-", "-") for w in sorted(words, key=len, reverse=True))

W = r"(?<![\w.-])"   # word start (no letter, dot or hyphen before)
E = r"(?![\w-])"     # word end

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
            "comment": "enable/disable ns feature|mode LB CS SSL …: names as constants",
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
            "comment": "command head: verb [group] [object], e.g. 'add lb vserver' or 'bind serviceGroup'",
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
            # second scope as fallback for themes without variable.parameter (e.g. "Dark (Visual Studio)")
            "name": "entity.other.attribute-name.netscaler variable.parameter.netscaler",
        },
        "constant": {
            "match": W + "(?:" + alt(constants) + r")(?![\w.-])",   # not inside TLS1.2-… etc.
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
            "comment": "escaped strings inside expressions: \\\"Host\\\"",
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

# ---------------------------------------------------------------- data for hover/analysis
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

# ---------------------------------------------------------------- Vim / Neovim
def valt(words):
    # very-magic alternation, longest first; words contain only letters, digits, _ and -
    return "|".join(sorted(words, key=len, reverse=True))


VIM_SYNTAX = r'''" Vim/Neovim syntax file
" Language:   NetScaler / Citrix ADC configuration (ns.conf, CLI batch files)
" Maintainer: Rene, r33net.de – https://github.com/r33net/netscaler-syntax
" Version:    @VERSION@ (generated by build/build.py – do not edit)
" License:    MIT

if exists("b:current_syntax")
  finish
endif

syn case match

syn match nsComment "^\s*#.*$"

" command head: verb [group] [object]
" (order matters: if two items match at the same position, the one defined last wins)
syn match nsObject "\v\c<(@OBJECTS@)>" contained
" enable/disable ns feature|mode LB CS SSL …: names as constants
syn match nsObjFeature "\v\c<(feature|mode)>" contained nextgroup=nsFeatureNames skipwhite
syn match nsFeatureNames "\v(\a\w*\s*)+" contained
syn match nsGroup "\v\c<(@GROUPS@)>" contained nextgroup=nsObject,nsObjFeature skipwhite
syn match nsVerb "\v\c^\s*\zs(@VERBS@)>" nextgroup=nsGroup,nsObject,nsObjFeature skipwhite

syn match nsParam "\v(^|\s)@<=-\a\w*"
syn match nsNumber "\v(^|[^[:alnum:]_.-])@<=-?\d+([[:alnum:]_.])@!"
syn match nsConstant "\v\C(^|[^[:alnum:]_.-])@<=(@CONSTANTS@)([[:alnum:]_.-])@!"
syn match nsIP "\v<(\d{1,3}\.){3}\d{1,3}(/\d{1,2})?>"
syn match nsIP "\v(^|[^[:alnum:]:.])@<=(\x{1,4}:){1,7}(:|\x{1,4}|(:\x{1,4}){1,6})(/\d{1,3})?([[:alnum:]:])@!"

" strings with NetScaler policy expressions
syn region nsString start=+"+ skip=+\\.+ end=+"+ contains=nsInner,nsExprNs,nsExprMethod,nsExprOp,nsExprWordOp,nsBool,nsIP,nsNumber
syn region nsInner start=+\\"+ end=+\\"+ contained
syn match nsExprNs "\v\C<(@NAMESPACES@)\ze\." contained
syn match nsExprMethod "\v\.\zs\a\w*" contained
syn match nsExprOp "\v\&\&|\|\||\=\=|!\=|\<\=|\>\=|!" contained
syn match nsExprWordOp "\v\C<(@EXPROPS@)>" contained
syn match nsBool "\v<(true|false)>" contained

hi def link nsComment      Comment
hi def link nsVerb         Statement
hi def link nsGroup        Type
hi def link nsObject       Identifier
hi def link nsObjFeature   Identifier
hi def link nsFeatureNames Constant
hi def link nsParam        Special
hi def link nsNumber       Number
hi def link nsIP           Number
hi def link nsConstant     Constant
hi def link nsString       String
hi def link nsInner        String
hi def link nsExprNs       Type
hi def link nsExprMethod   Function
hi def link nsExprOp       Operator
hi def link nsExprWordOp   Keyword
hi def link nsBool         Boolean

let b:current_syntax = "netscaler"
'''

VIM_FTDETECT = r'''" NetScaler / Citrix ADC configuration files
autocmd BufRead,BufNewFile *ns.conf,*ns.conf.*,ns_*.conf,*.nsconf set filetype=netscaler
" other .conf/.txt files: detect by the ns.conf header line (#NS14.1 Build …)
autocmd BufRead *.conf,*.txt if getline(1) =~# '^#NS\d' | set filetype=netscaler | endif
'''

VIM_FTPLUGIN = r'''if exists("b:did_ftplugin")
  finish
endif
let b:did_ftplugin = 1

setlocal commentstring=#\ %s comments=:#
let b:undo_ftplugin = "setlocal commentstring< comments<"
'''

vim_syntax = (VIM_SYNTAX.replace("@VERSION@", VERSION).replace("@VERBS@", valt(verbs))
              .replace("@GROUPS@", valt(groups_ci)).replace("@OBJECTS@", valt(objects_ci + groups_ci))
              .replace("@CONSTANTS@", valt(constants)).replace("@NAMESPACES@", valt(namespaces))
              .replace("@EXPROPS@", valt(exprops)))
vimdir = ROOT   # syntax/, ftdetect/, ftplugin/ in the repo root: installable with any Vim/Neovim plugin manager
for sub, content in (("syntax", vim_syntax), ("ftdetect", VIM_FTDETECT), ("ftplugin", VIM_FTPLUGIN)):
    (vimdir / sub).mkdir(parents=True, exist_ok=True)
    (vimdir / sub / "netscaler.vim").write_text(content, encoding="utf-8")

# keep the language server package version in sync
srv = ROOT / "server" / "package.json"
if srv.exists():
    sp = json.loads(srv.read_text())
    if sp.get("version") != VERSION:
        sp["version"] = VERSION
        srv.write_text(json.dumps(sp, indent=2, ensure_ascii=False) + "\n")
lock = ROOT / "server" / "package-lock.json"
if lock.exists():
    lk = json.loads(lock.read_text())
    root_pkg = lk.get("packages", {}).get("", {})
    if lk.get("version") != VERSION or root_pkg.get("version") != VERSION:
        lk["version"] = VERSION
        if root_pkg:
            root_pkg["version"] = VERSION
        lock.write_text(json.dumps(lk, indent=2, ensure_ascii=False) + "\n")

print(f"Version {VERSION}: {len(verbs)} verbs, {len(groups)} groups, {len(objects)} objects, "
      f"{len(constants)} constants, {len(namespaces)} namespaces")
