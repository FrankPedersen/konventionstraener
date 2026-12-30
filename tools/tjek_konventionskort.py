"""Tjekker konventionskortene i data/kort/ mod skabelonen.

Kør fra repoets rod:  python3 tools/tjek_konventionskort.py
Kræver pakken jsonschema (pip install jsonschema).
"""
import json
import pathlib
import re
import sys

from jsonschema import Draft202012Validator

ROD = pathlib.Path(__file__).resolve().parent.parent / "data" / "kort"
skema = json.loads((ROD / "konvention.schema.json").read_text(encoding="utf-8"))
validator = Draft202012Validator(skema)
index = json.loads((ROD / "index.json").read_text(encoding="utf-8"))

fejl = []
filer = sorted(p for p in ROD.glob("*.json") if p.name not in ("index.json", "konvention.schema.json"))
ids = {}

for p in filer:
    k = json.loads(p.read_text(encoding="utf-8"))
    for e in validator.iter_errors(k):
        sti = "/".join(str(x) for x in e.absolute_path) or "(rod)"
        fejl.append(f"{p.name}: {sti}: {e.message}")
    if k.get("id") != p.stem:
        fejl.append(f"{p.name}: id '{k.get('id')}' skal være det samme som filnavnet")
    if k.get("id") in ids:
        fejl.append(f"{p.name}: id '{k['id']}' findes også i {ids[k['id']]}")
    ids[k.get("id")] = p.name
    if p.name not in index:
        fejl.append(f"{p.name}: mangler i index.json")
    modspil = k.get("type") == "modspil"
    tilladt = {"gron", "bla", "gul", "brun", "rosa", "gra"} if not modspil else {"kald", "afvis", "antal", "farvevalg", "udspil", "gra"}
    raekker = list(k.get("meldinger", [])) + [r for f in k.get("fortsaettelser", []) for r in f["meldinger"]] + list(k.get("indmelding", []))
    for r in raekker:
        if "noegle" in r and r["noegle"] not in tilladt:
            fejl.append(f"{p.name}: farvenøglen '{r['noegle']}' hører ikke til typen {k.get('type')}")
    for i, ex in enumerate(k.get("eksempler", []), 1):
        for navn in ("haand", "bordet"):
            if navn not in ex:
                continue
            antal = sum(len(ex[navn].get(f, [])) for f in "SHDC")
            # Modspilshænder kan være midt i spillet og have færre end 13 kort.
            if antal != 13 and not (modspil and 0 < antal <= 13):
                fejl.append(f"{p.name}: eksempel {i} har {antal} kort i {navn}, ikke 13")
        if modspil and ex.get("svar"):
            f, v = ex["svar"][0], int(ex["svar"][1:])
            if v not in ex["haand"].get(f, []):
                fejl.append(f"{p.name}: eksempel {i}: svaret {ex['svar']} er ikke på hånden")

# Henvisninger: "#id" eller "#id|tekst" er et link til kortet; andet er tekst uden link (docs/konventionskort-skabelon.md).
# Fri tekst, der begynder med et korts navn, skal være et link, så læseren ikke ender uden vej til kortet.
_kort = [json.loads(p.read_text(encoding="utf-8")) for p in filer]
_kortnavn = {re.sub(r"^Grundsystem: |\s*\(.*?\)", "", k["navn"]).strip().lower(): k["id"] for k in _kort}
for k in _kort:
    for felt in ("relaterede", "forveksles"):
        for r in k.get(felt) or []:
            if r.startswith("#"):
                maal = r[1:].split("|")[0]
                if maal not in ids:
                    fejl.append(f"{k['id']}.json: {felt}: '{r}' peger på et kort, der ikke findes")
                elif maal == k["id"]:
                    fejl.append(f"{k['id']}.json: {felt}: '{r}' peger på kortet selv")
                continue
            ens = [i for n, i in _kortnavn.items() if i != k["id"] and re.match(re.escape(n) + r"(?![\w-])", r.lower().replace("xy sans", "xy-sans"))]
            if ens:
                fejl.append(f"{k['id']}.json: {felt}: '{r}' har et kort; skriv '#{ens[0]}' eller '#{ens[0]}|{r}'")


def _tekster(o, sti=""):
    if isinstance(o, dict):
        for n, v in o.items():
            yield from _tekster(v, f"{sti}/{n}")
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from _tekster(v, f"{sti}/{i}")
    elif isinstance(o, str):
        yield sti, o


# Regelfilernes kode må ikke stå på et kort, og dobling skrives X i tabeller og "dobling" i tekst.
KODE = re.compile(r"[<>=]=|\bkloer\b|\bhtp? *[<>]")
for k in _kort:
    for sti, tekst in _tekster(k):
        if KODE.search(tekst):
            fejl.append(f"{k['id']}.json: {sti}: regelkode i teksten: {tekst[:80]}")
        if "Frank" in tekst:
            fejl.append(f"{k['id']}.json: {sti}: Franks navn hører til i specen, ikke på kortet: {tekst[:80]}")
        if re.search(r"\bDobl\b", tekst) or (sti.endswith(("/bud", "/svar")) and tekst == "Dobling"):
            fejl.append(f"{k['id']}.json: {sti}: dobling skrives X i tabeller og 'dobling' i tekst")

# Systemteksterne nævner heller ikke, hvem der har valgt hvad (samme regel som på kortene).
for p in sorted((ROD.parent.parent / "viden").glob("*.html")):
    if re.search(r"Franks\s", p.read_text(encoding="utf-8")):
        fejl.append(f"viden/{p.name}: Franks valg hører til i specen, ikke på siden")

for navn in index:
    if not (ROD / navn).exists():
        fejl.append(f"index.json: {navn} findes ikke")

# Træn-emnet "Doblinger" (data/konventioner.json) og kortets gruppe "Doblinger" (navn med "dobling") skal være de samme kort.
_konv = json.loads((ROD.parent / "konventioner.json").read_text(encoding="utf-8"))
_emne = {k["id"] for k in _konv if k.get("emne") == "doblinger"}
_gruppe = {k["id"] for p in filer for k in [json.loads(p.read_text(encoding="utf-8"))]
           if "dobling" in k.get("navn", "").lower()}
if _emne != _gruppe:
    fejl.append(f"Træn-emnet Doblinger og kortets gruppe Doblinger er forskellige: kun i emnet {sorted(_emne - _gruppe)}, kun i gruppen {sorted(_gruppe - _emne)}")

if fejl:
    print("\n".join(fejl))
    sys.exit(1)
print(f"{len(filer)} konventionskort er i orden.")
