"""Hjælper til tools/sitets_konventioner.test.mjs: regelmotorens svar på tilfældige hænder i hver situation i
regelfilerne bag data/sitets-konventioner.json, som JSON på stdout. Kør: python3 tools/sitets_konventioner_svar.py [antal]"""
import json
import os
import random
import sys

ROD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402

if len(sys.argv) > 1 and sys.argv[1] == 'led':
    # Slemmålene: hver betingelse oversat til Mine konventioner og regelmotorens svar for tilfældige hænder
    sys.path.insert(0, os.path.join(ROD, 'tools'))
    import build_sitets_konventioner as B  # noqa: E402
    random.seed(11)
    tekster = []
    for f in ('spar', 'hjerter', 'ruder', 'kloer'):
        for op in ('==', '>=', '<=', '!=', '>', '<'):
            for n in range(0, 4):
                tekster += [f'kontrol({f}) {op} {n}', f'trekontrol({f}) {op} {n}', f'trumftoppe({f}) {op} {n}']
            for n in range(0, 6):
                tekster += [f'noeglekort({f}) {op} {n}']
                tekster += [f'noeglekort_ekskl({f}, {e}) {op} {n}' for e in ('spar', 'hjerter', 'ruder', 'kloer') if e != f]
        tekster += [f'spild({f})', f'har_dame({f})', f'ikke spild({f})']
    haender = [R.traek_haand()[0] if i % 2 else R.traek_rigtig_haand()[0] for i in range(400)]
    ud = [{'tekst': t, 'hvis': B.oversaet(t), 'svar': [bool(R.betingelse(t)(R.Haand(h))) for h in haender]} for t in tekster]
    json.dump({'haender': haender, 'led': ud}, sys.stdout, ensure_ascii=False)
    sys.exit(0)

antal = int(sys.argv[1]) if len(sys.argv) > 1 else 2000
random.seed(7)
with open(os.path.join(ROD, 'data', 'sitets-konventioner.json'), encoding='utf-8') as f:
    data = json.load(f)
ud = {}
for k in data['konventioner']:
    if 'regelfil' not in k.get('kilde', {}):
        continue
    kv = R.laes(os.path.join(ROD, 'dealer', 'regler', f"{k['kilde']['regelfil']}.yaml"))
    for sid in kv.raekkefoelge:
        liste = []
        for _ in range(antal):
            # halvdelen helt tilfældige, halvdelen med en lang farve, så reglerne bliver ramt
            hand, _hp, _sp = R.traek_rigtig_haand() if random.random() < 0.5 else R.traek_haand()
            svar, _ = kv.svar(sid, hand)
            liste.append({'hand': hand, 'svar': {'Dobl': 'X', 'Redobl': 'XX'}.get(svar, svar)})
        ud[f"{k['id']}/{sid}"] = liste
json.dump(ud, sys.stdout, ensure_ascii=False)
