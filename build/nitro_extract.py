#!/usr/bin/env python3
"""Reads the official NetScaler NITRO Go SDK (github.com/netscaler/adc-nitro-go,
Apache 2.0, (c) Citrix Systems) and builds the command and parameter list from it.

Usage:  python3 build/nitro_extract.py /path/to/adc-nitro-go
Output: build/nitro.json (groups, objects, descriptions per command and parameter)
"""
import json, re, sys
from pathlib import Path

src = Path(sys.argv[1]) / "resource" / "config"
NOPREFIX = {"basic", "network", "utility"}   # commands without group: add server, add vlan …

def clean(txt):
    lines = [l.strip().lstrip("*").strip() for l in txt.splitlines()]
    t = " ".join(l for l in lines if l)
    return re.sub(r"\s+", " ", t).strip()

STRUCT = re.compile(r"/\*\*(.*?)\*/\s*type\s+(\w+)\s+struct\s*\{(.*?)\n\}", re.S)
FIELD = re.compile(r"/\*\*(.*?)\*/\s*\w+\s+[\w\[\]\.]+\s+`json:\"(\w+)", re.S)

cmds = {}
for pkgdir in sorted(p for p in src.iterdir() if p.is_dir()):
    pkg = pkgdir.name
    for f in sorted(pkgdir.glob("*.go")):
        stem = f.stem
        base = stem.split("_")[0]
        if pkg not in NOPREFIX and base.startswith(pkg) and base != pkg:
            group, obj = pkg, base[len(pkg):]
        elif pkg not in NOPREFIX and base == pkg:
            group, obj = pkg, ""          # z. B. "cluster" allein – selten
        else:
            group, obj = "", base
        key = (group + " " + obj).strip()
        text = f.read_text(errors="ignore")
        m = STRUCT.search(text)
        if not m:
            continue
        entry = cmds.setdefault(key, {"group": group, "object": obj, "desc": "", "params": {}})
        if "_binding" not in stem and stem == base:
            entry["desc"] = clean(m.group(1))
        for fd, name in FIELD.findall(m.group(3)):
            if name in ("count", "__count") or name in entry["params"]:
                continue
            d = clean(fd)
            if d:
                entry["params"][name] = d

out = Path(__file__).resolve().parent / "nitro.json"
out.write_text(json.dumps(cmds, ensure_ascii=False, sort_keys=True, separators=(",", ":")))
groups = sorted({v["group"] for v in cmds.values() if v["group"]})
objs = sorted({v["object"] for v in cmds.values() if v["object"]})
print(f"{len(cmds)} commands, {len(groups)} groups, {len(objs)} objects, "
      f"{sum(len(v['params']) for v in cmds.values())} Parameter, {out.stat().st_size//1024} KB")
