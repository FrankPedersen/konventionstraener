"""
Accepttest for Gazzilli-træneren (docs/specs/SPEC-gazzilli-traener.md).

    python3 tools/tjek_gazzilli.py            # tjekker puljen mod regelfilen
    python3 tools/tjek_gazzilli.py --huller   # skriver desuden hullerne i reglerne (200.000 hænder pr. situation)

Tjekker: betingelsessproget (små sandhedstest), at regelfilen kan læses og kun har de kendte løse ender,
at puljen er bygget af regelfilen (hver hånd har 13 kort, rigtigt hp, kan stå i situationen og har det svar, reglerne
giver), at hver regel er med i puljen, og at konventionen står i data/konventioner.json.
"""
import json
import os
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402

fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


def hand(s, h, d, c):
    return {'S': s, 'H': h, 'D': d, 'C': c}


# --- Betingelsessproget -----------------------------------------------------------------------------------------
H1 = R.Haand(hand([14, 13, 5, 3, 2], [12, 4, 3], [7, 6], [8, 4, 2]))        # 5-3-2-3, 4+3+2 = 9 hp... ikke jævn: 5332 er jævn
SANDT = [
    ("hp >= 9 og hp <= 9", H1), ("jævn", H1), ("spar >= 5 og hjerter == 3", H1), ("ikke (kloer længere end spar)", H1),
    ("spar længere end hjerter", H1), ("toppe(spar) >= 2", H1), ("stop(spar) og stop(hjerter)", H1),
    ("enten (hp >= 20) eller (spar >= 5)", H1), ("hp >= 20 eller (spar >= 5 og ikke (hjerter >= 4))", H1),
]
FALSK = [("hp >= 10", H1), ("ikke jævn", H1), ("stop(ruder)", H1), ("toppe(hjerter) >= 2", H1),
         ("hp >= 20 eller spar >= 6", H1), ("hjerter længere end spar", H1)]
for t, h in SANDT:
    skal(R.betingelse(t)(h), f'Betingelsen skulle være sand: {t}')
for t, h in FALSK:
    skal(not R.betingelse(t)(h), f'Betingelsen skulle være falsk: {t}')
for dårlig in ("hp >=", "bridge >= 3", "hp >= 8 og (spar >= 4", "spar længere hjerter"):
    try:
        R.betingelse(dårlig)
        fejl.append(f'Betingelsen skulle give en fejl: {dårlig}')
    except R.RegelFejl:
        pass

# --- Regelfilen ---------------------------------------------------------------------------------------------------
from dealer import gazzilli as M  # noqa: E402
K = M.K
skal(K.titel == 'Gazzilli (Aggarwal-struktur)', f'Titlen blev {K.titel!r}')
skal(len(K.situationer) == 9, f'Regelfilen har {len(K.situationer)} situationer, ikke 9')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
ROLLER = ['Åbner', 'Svarer', 'Åbner'] * 3
skal([K.rolle(s) for s in K.raekkefoelge] == ROLLER, 'Rollerne i situationerne blev forkerte')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'gazzilli.json')
skal(os.path.exists(sti), 'pools/gazzilli.json findes ikke – kør python3 build_pools.py gazzilli')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    set_meld = {}
    for i, h in enumerate(pulje['hands']):
        sid = h['situation']
        hånd = {s: h['hand'][s] for s in R.SUITS}
        kort = [(s, r) for s in R.SUITS for r in hånd[s]]
        mærke = f'hånd {i} ({sid})'
        skal(len(kort) == 13 and len(set(kort)) == 13, f'{mærke}: ikke 13 forskellige kort')
        m = R.Haand(hånd)
        skal(m.hp == h['hp'], f'{mærke}: hp {h["hp"]} skulle være {m.hp}')
        skal(K.naar_frem(sid, m), f'{mærke}: hånden kan ikke stå i situationen')
        svar, regel = K.svar(sid, m)
        skal(regel is not None, f'{mærke}: {svar}')
        skal((sid, svar) not in M.DOEDE, f'{mærke}: svaret {svar} står på listen over døde regler')
        skal(svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(pulje['situations'][sid]['bonus']['correct'] in pulje['situations'][sid]['bonus']['options'],
             f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler'] if (sid, r['melding']) not in M.DOEDE} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen ---------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'gazzilli']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "gazzilli"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')

# --- Hullerne (kun til information) -----------------------------------------------------------------------------
if '--huller' in sys.argv:
    print('Huller i reglerne (hænder, der kan stå i situationen, men ingen regel passer til), og døde regler:')
    for sid in K.raekkefoelge:
        s2 = K.situationer[sid]
        r = R.huljaeger(K, sid, antal=200000)
        top = sorted(r['huller'].items(), key=lambda x: -x[1])[:5]
        dod = {(sid, s2['regler'][i]['melding']) for i in range(len(s2['regler'])) if i not in r['dækning']}
        skal(dod == {d for d in M.DOEDE | M.DOEDE_MEN_MELDINGEN_LEVER if d[0] == sid}, f'{sid}: døde regler {sorted(dod)} er ikke som M.DOEDE')
        print(f"  {sid}: {r['hul_i_alt']} af {r['n']} hænder ({100 * r['hul_i_alt'] / max(1, r['n']):.1f} %)"
              + (' – hyppigst ' + ', '.join(f'{k} ({v})' for k, v in top) if top else '')
              + (f"; døde regler: {', '.join(m for _, m in sorted(dod))}" if dod else ''))
        skal(r['hul_i_alt'] == 0, f'{sid}: {r["hul_i_alt"]} huller')

if fejl:
    print('FEJL:')
    for f in fejl[:40]:
        print(' -', f)
    sys.exit(1)
print('Gazzilli: i orden')
