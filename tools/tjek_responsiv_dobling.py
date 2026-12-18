"""
Accepttest for Responsiv dobling-træneren (docs/specs/SPEC-responsiv-lightner.md).

    python3 tools/tjek_responsiv_dobling.py            # tjekker regelfil, eksempler, puljen og 10.000 genererede spil pr. situation
    python3 tools/tjek_responsiv_dobling.py --huller   # skriver desuden hullerne, overlap og døde regler på 200.000 helt tilfældige hænder

Tjekker: regelfilens opbygning (5 situationer, 15 meldinger), at dobling kræver 6+ hp på 2-trinnet og 8+ hp på 3-trinnet (Franks valg
18. december 2026), klassiske eksempler, 10.000 hænder pr. situation (0 huller, 0 overlap, 0 døde regler), at puljen er bygget af
regelfilen, at modstanderne kun åbner og støtter, og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import responsiv_dobling as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
skal(K.titel.startswith('Responsiv dobling'), f'Titlen blev {K.titel!r}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
skal(len(K.raekkefoelge) == 5, f'Der skulle være 5 situationer, der er {len(K.raekkefoelge)}')
FORLOEB = {
    'r_1kl_1sp_2kl': ['1♣', '1♠', '2♣', '?'],
    'r_1ru_x_2ru': ['1♦', 'Dobl', '2♦', '?'],
    'r_1hj_x_2hj': ['1♥', 'Dobl', '2♥', '?'],
    'r_1ru_x_3ru': ['1♦', 'Dobl', '3♦', '?'],
    'r_1hj_1sp_2hj': ['1♥', '1♠', '2♥', '?'],
}
MELDINGER = {
    'r_1kl_1sp_2kl': ['Dobl', '2♦', '2♥', 'Pas'],
    'r_1ru_x_2ru': ['Dobl', '2♥', '2♠', 'Pas'],
    'r_1hj_x_2hj': ['Dobl', '2♠', 'Pas'],
    'r_1ru_x_3ru': ['Dobl', 'Pas'],
    'r_1hj_1sp_2hj': ['Dobl', 'Pas'],
}
for sid, f in FORLOEB.items():
    skal(sid in K.situationer, f'{sid} mangler')
    if sid not in K.situationer:
        continue
    skal(K.rolle(sid) == 'Svarer', f'{sid}: rollen skulle være Svarer')
    skal(K.forloeb(sid) == f, f'{sid}: meldeforløbet er {K.forloeb(sid)}')
    meld = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(meld == MELDINGER[sid], f'{sid}: meldingerne er {meld}')

# Franks valg 18. december 2026: dobling med 6+ hp på 2-trinnet og 8+ hp på 3-trinnet (hvor makker skal op på 3-trinnet)
for sid in ('r_1kl_1sp_2kl', 'r_1ru_x_2ru'):
    skal(K.situationer[sid]['regler'][0]['betingelse'].startswith('hp >= 6 '), f'{sid}: dobling skulle kræve 6+ hp')
for sid in ('r_1hj_x_2hj', 'r_1ru_x_3ru', 'r_1hj_1sp_2hj'):
    skal(K.situationer[sid]['regler'][0]['betingelse'].startswith('hp >= 8 '), f'{sid}: dobling skulle kræve 8+ hp')

# --- Eksempler (hp og meldinger udregnet af reglerne; tallene her er hånd regnet) ----------------------------------
EKS = [
    ('r_1kl_1sp_2kl', H('65', 'KJ64', 'Q982', '752'), 'Dobl', 6),          # 6 hp, 4-4 i hjerter og ruder
    ('r_1kl_1sp_2kl', H('85', 'K64', 'QJ982', '752'), '2♦', 6),          # 6 hp, fem ruder
    ('r_1kl_1sp_2kl', H('85', 'QJ972', 'K64', '752'), '2♥', 6),          # 6 hp, fem hjerter
    ('r_1kl_1sp_2kl', H('85', 'J64', 'J9872', '963'), 'Pas', 2),         # 2 hp
    ('r_1ru_x_2ru', H('KJ64', 'QT87', '85', '762'), 'Dobl', 6),         # 6 hp, begge majorer
    ('r_1ru_x_2ru', H('KT874', 'J6', 'Q85', 'T62'), '2♠', 6),          # 6 hp, fem spar
    ('r_1ru_x_2ru', H('985', 'T74', 'Q6', 'KT982'), 'Pas', 5),          # 5 hp
    ('r_1hj_x_2hj', H('852', '92', 'AJ64', 'KQT7'), 'Dobl', 10),       # 10 hp, begge minorer
    ('r_1hj_x_2hj', H('852', '92', 'KJ64', 'AT87'), 'Dobl', 8),         # 8 hp
    ('r_1hj_x_2hj', H('852', '92', 'J964', 'QT87'), 'Pas', 3),          # 3 hp
    ('r_1hj_x_2hj', H('QJT87', '92', 'K85', '862'), '2♠', 6),           # 6 hp, fem spar
    ('r_1ru_x_3ru', H('KQ64', 'JT82', '53', 'T87'), 'Dobl', 6),        # 6 hp: under 8, så Pas (rettes nedenfor)
    ('r_1ru_x_3ru', H('AQ64', 'KJ82', '53', 'T87'), 'Dobl', 10),       # 10 hp, begge majorer
    ('r_1hj_1sp_2hj', H('7', 'T83', 'KJ64', 'AQ652'), 'Dobl', 10),
    ('r_1hj_1sp_2hj', H('7', 'T83', 'J954', 'Q9652'), 'Pas', 3),
]
for sid, h, forventet, hp in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    if sid == 'r_1ru_x_3ru' and mål.hp < 8:
        forventet = 'Pas'
    skal(K.naar_frem(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- 10.000 genererede spil pr. situation ------------------------------------------------------------------------
random.seed(7)
for sid in K.raekkefoelge:
    s = K.situationer[sid]
    base = M.sampler_for(sid)
    n = uf = hul = overlap = 0
    daek = {}
    while n < 10000:
        res = base()
        if not res:
            continue
        hand, hp, _ = res
        h = R.Haand(hand)
        if not K.naar_frem(sid, h):
            continue
        n += 1
        if K.uden_for(sid, h):
            uf += 1
            continue
        pas = K.passer(sid, h)
        if not pas:
            hul += 1
            continue
        if len(pas) > 1:
            overlap += 1
        i = s['regler'].index(pas[0])
        daek[i] = daek.get(i, 0) + 1
    skal(hul == 0, f'{sid}: {hul} huller af {n} hænder')
    skal(overlap == 0, f'{sid}: {overlap} hænder passer til mere end én regel')
    dod = [r['melding'] for i, r in enumerate(s['regler']) if i not in daek]
    skal(not dod, f'{sid}: døde regler {dod}')
    skal(all(b in ('1♣', '1♦', '1♥', '2♣', '2♦', '2♥', '3♦') for rl, b in M.auction(sid) if rl == 'Modstander'), f'{sid}: modstanderne åbner og støtter')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'responsiv-dobling.json')
skal(os.path.exists(sti), 'pools/responsiv-dobling.json findes ikke – kør python3 build_pools.py responsiv-dobling')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(kald == 15, f'Der skulle være 15 meldinger i alt, der er {kald}')
    skal(len(pulje['hands']) == kald * 7 + 100, f'Puljen har {len(pulje["hands"])} hænder, ikke {kald * 7 + 100}')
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
        skal(M.kald(svar) == h['correct'] or svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(pulje['situations'][sid]['calls']) >= 6, f'{sid}: mindre end seks meldeknapper')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'responsiv-dobling']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "responsiv-dobling"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Svarer'], 'Posten skal have rollen Svarer')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--huller' in sys.argv:
    print('Huller, overlap og døde regler (200.000 helt tilfældige hænder pr. situation):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Responsiv dobling: i orden')
