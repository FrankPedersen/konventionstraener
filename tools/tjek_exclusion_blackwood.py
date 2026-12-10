"""
Accepttest for Exclusion Blackwood-træneren (docs/specs/SPEC-exclusion-blackwood.md).

    python3 tools/tjek_exclusion_blackwood.py            # tjekker puljen mod regelfilen
    python3 tools/tjek_exclusion_blackwood.py --huller   # skriver desuden hullerne i reglerne (200.000 hænder pr. situation)

Tjekker: målene noeglekort_ekskl og har_dame, regelfilens trinrækker (0314) i alle 6 svarsituationer, klassiske eksempler,
at puljen er bygget af regelfilen (310 hænder) og at konventionen står i data/konventioner.json.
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


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- De nye mål ----------------------------------------------------------------------------------------------------
m = R.Haand(H('A53', 'KQ94', 'A762', '82'))
for tekst, ventet in [('noeglekort_ekskl(hjerter, kloer) == 3', True), ('noeglekort_ekskl(hjerter, ruder) == 2', True),
                      ('noeglekort_ekskl(hjerter, spar) == 2', True), ('noeglekort_ekskl(spar, ruder) == 1', True),
                      ('har_dame(hjerter)', True), ('ikke har_dame(spar)', True)]:
    try:
        skal(R.betingelse(tekst)(m) == ventet, f'{tekst} skulle være {ventet}')
    except R.RegelFejl as e:
        fejl.append(str(e))
for darlig in ('noeglekort_ekskl(hjerter)', 'har_dame(bridge)'):
    try:
        R.betingelse(darlig)
        fejl.append(f'Betingelsen skulle give en fejl: {darlig}')
    except R.RegelFejl:
        pass

# --- Regelfilen ----------------------------------------------------------------------------------------------------
from dealer import exclusion_blackwood as M  # noqa: E402
K = M.K
skal(len(K.situationer) == 8, f'Regelfilen har {len(K.situationer)} situationer, ikke 8')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
SPOERGER = {'excl_1hj': ['4♠', '5♣', '5♦'], 'excl_1sp': ['5♣', '5♦', '5♥']}
for sid, bud in SPOERGER.items():
    skal([r['melding'] for r in K.situationer[sid]['regler']] == bud, f'{sid}: spørgemeldingerne skulle være {bud}')
    skal(K.rolle(sid) == 'Åbner', f'{sid}: rollen skulle være Åbner')

# 0314-trinnene over spørgemeldingen
TRIN = {
    'svar_1hj_4sp': ['4NT', '5♣', '5♦', '5♥'],
    'svar_1hj_5kl': ['5♦', '5♥', '5♠', '5NT'],
    'svar_1hj_5ru': ['5♥', '5♠', '5NT', '6♣'],
    'svar_1sp_5kl': ['5♦', '5♥', '5♠', '5NT'],
    'svar_1sp_5ru': ['5♥', '5♠', '5NT', '6♣'],
    'svar_1sp_5hj': ['5♠', '5NT', '6♣', '6♦'],
}
for sid, bud in TRIN.items():
    skal(sid in K.situationer, f'{sid} mangler')
    if sid not in K.situationer:
        continue
    s = K.situationer[sid]
    skal([r['melding'] for r in s['regler']] == bud, f'{sid}: trinnene skulle være {bud}')
    skal(s['forudsaetning'] == 'hp >= 10 og hp <= 12 og trumf >= 4', f'{sid}: forkert forudsætning {s["forudsaetning"]!r}')
    skal(K.rolle(sid) == 'Svarer', f'{sid}: rollen skulle være Svarer')
    tekster = [r['betingelse'] for r in s['regler']]
    skal(tekster[0].endswith('== 0 eller noeglekort_ekskl(trumf, alfa) == 3'), f'{sid}: 1. trin skal være 0 eller 3')
    skal(tekster[1].endswith('== 1 eller noeglekort_ekskl(trumf, alfa) == 4'), f'{sid}: 2. trin skal være 1 eller 4')
    skal('ikke har_dame(trumf)' in tekster[2] and tekster[3].endswith('og har_dame(trumf)'), f'{sid}: 3./4. trin er dame-trinnene')

# --- Klassiske eksempler -------------------------------------------------------------------------------------------
EKS = [
    ('excl_1hj', H('', 'AK9854', 'AQJ6', 'K83'), '4♠'),     # renonce spar, 2 nøglekort uden for spar, kontrol i ♦ og ♣
    ('excl_1hj', H('AQ6', 'AKJ54', 'KQ865', ''), '5♣'),
    ('excl_1hj', H('AQ96', 'AK854', '', 'KQJ5'), '5♦'),
    ('excl_1sp', H('AKJ854', '', 'AQ6', 'K854'), '5♥'),
    ('excl_1hj', H('', 'AK985', 'AQJ6', 'AJ83'), '4♠'),     # 3 nøglekort
    ('excl_1hj', H('', 'QJ985', 'AQJ6', 'KQJ8'), 'UDEN FOR'),  # kun 1 nøglekort
    ('excl_1hj', H('', 'AK985', 'QJ64', 'AKQ8'), 'UDEN FOR'),  # ingen kontrol i ruder
    ('excl_1hj', H('K3', 'AK985', 'AQJ6', 'K8'), 'UDEN FOR'),  # ingen renonce
    ('svar_1hj_5kl', H('K53', 'Q9854', 'KQJ', '82'), '5♦'),    # 0
    ('svar_1hj_5kl', H('A53', 'KJ94', 'Q762', '82'), '5♠'),    # 2 uden dame
    ('svar_1hj_5kl', H('A53', 'KQ94', 'J762', '82'), '5NT'),   # 2 med dame
    ('svar_1hj_5kl', H('853', 'J984', 'AQT2', 'AJ'), '5♥'),    # 1 (klør es tæller ikke)
    ('svar_1sp_5hj', H('KQ94', 'A3', 'J7652', 'J8'), '5NT'),   # trumfkonge er 1 nøglekort, hjerter es tæller ikke
]
for sid, h, ventet in EKS:
    skal(sum(len(v) for v in h.values()) == 13, f'{sid}: prøvehånden {ventet} har ikke 13 kort')
    if sid not in K.situationer:
        continue
    mål = R.Haand(h)
    got = K.svar(sid, mål)[0]
    skal(got == ventet, f'{sid}: forventede {ventet}, fik {got} (hp {mål.hp})')

# --- Puljen --------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'exclusion-blackwood.json')
skal(os.path.exists(sti), 'pools/exclusion-blackwood.json findes ikke – kør python3 build_pools.py exclusion-blackwood')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(kald == 30, f'Der skulle være 30 meldinger i alt, der er {kald}')
    skal(len(pulje['hands']) == 310, f'Puljen har {len(pulje["hands"])} hænder, ikke 310')
    set_meld = {}
    for i, h in enumerate(pulje['hands']):
        sid = h['situation']
        hånd = {s: h['hand'][s] for s in R.SUITS}
        kort = [(s, r) for s in R.SUITS for r in hånd[s]]
        mærke = f'hånd {i} ({sid})'
        skal(len(kort) == 13 and len(set(kort)) == 13, f'{mærke}: ikke 13 forskellige kort')
        mål = R.Haand(hånd)
        skal(mål.hp == h['hp'], f'{mærke}: forkert hp')
        skal(K.naar_frem(sid, mål), f'{mærke}: hånden kan ikke stå i situationen')
        svar, regel = K.svar(sid, mål)
        skal(regel is not None and svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(pulje['situations'][sid]['calls']) >= 7, f'{sid}: mindre end syv meldeknapper')
        skal(f'{mål.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {mål.hp} hp')
        b = pulje['situations'][sid]['bonus']
        skal(b['correct'] in b['options'], f'{sid}: bonusspørgsmålets rigtige svar mangler')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen --------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'exclusion-blackwood']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "exclusion-blackwood"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')

if '--huller' in sys.argv:
    print('Huller i reglerne og døde regler:')
    for sid in K.raekkefoelge:
        s2 = K.situationer[sid]
        r = R.huljaeger(K, sid, antal=200000)
        dod = [s2['regler'][i]['melding'] for i in range(len(s2['regler'])) if i not in r['dækning']]
        print(f"  {sid}: {r['hul_i_alt']} af {r['n']} hænder" + (f"; døde regler: {', '.join(dod)}" if dod else ''))
        skal(r['hul_i_alt'] == 0, f'{sid}: {r["hul_i_alt"]} huller')
        skal(not dod, f'{sid}: døde regler {dod}')

if fejl:
    print('FEJL:')
    for f in fejl[:40]:
        print(' -', f)
    sys.exit(1)
print('Exclusion Blackwood: i orden')
