"""Hjælper til tools/sitets_konventioner.test.mjs: regelmotorens svar på tilfældige hænder i hver situation i
regelfilerne bag data/sitets-konventioner.json, som JSON på stdout. Kør: python3 tools/sitets_konventioner_svar.py [antal]"""
import json
import os
import random
import sys

ROD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402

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
