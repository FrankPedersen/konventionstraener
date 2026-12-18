"""
Accepttest for Kokish-træneren (docs/specs/SPEC-kokish-traener.md).

    python3 tools/tjek_kokish.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_kokish.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (3 situationer: åbner efter 2♣ – 2♦, svarer efter 2♥, åbner efter 2♥ – 2♠), meldeforløbene, styrkegrænserne uden overlap
(2NT direkte 22–24 hp og jævn; 2♥ med jævn 25+ eller ujævn med 5+ hjerter; efter relæet 2NT jævn 25+, 3♥ 6+ hjerter, 3♣/3♦/3♠ 5 hjerter og 4+ i farven),
klassiske eksempler, 10.000 hænder pr. situation trukket af trænerens egen stikprøve og 200.000 helt tilfældige hænder pr. situation (0 huller,
0 overlap, 0 døde regler), at modstanderne altid passer og rollerne i meldeforløbet er rigtige, at puljen er bygget af regelfilen, og at
konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import kokish as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SIDS = ['aabner_efter_2ru', 'svarer_relae', 'aabner_efter_relae']
skal(K.titel.startswith('Kokish'), f'Titlen blev {K.titel!r}')
skal(set(K.raekkefoelge) == set(SIDS) and len(K.raekkefoelge) == 3, f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
FORLOEB = {'aabner_efter_2ru': '2♣ - Pas - 2♦ - Pas - ?', 'svarer_relae': '2♣ - Pas - 2♦ - Pas - 2♥ - Pas - ?', 'aabner_efter_relae': '2♣ - Pas - 2♦ - Pas - 2♥ - Pas - 2♠ - Pas - ?'}
MELDINGER = {'aabner_efter_2ru': ['2NT', '2♥', '2♥'], 'svarer_relae': ['2♠'], 'aabner_efter_relae': ['2NT', '3♥', '3♣', '3♦', '3♠']}
for sid in SIDS:
    skal(K.situationer[sid]['forloeb'] == FORLOEB[sid], f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == ('Svarer' if sid == 'svarer_relae' else 'Åbner'), f'{sid}: forkert rolle')
    kald = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(kald == MELDINGER[sid], f'{sid}: meldingerne er {kald}, ikke {MELDINGER[sid]}')
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('aabner_efter_2ru', H('AKQ', 'AK2', 'KJ3', 'KJ52'), '2NT'),          # 24 hp, jævn
    ('aabner_efter_2ru', H('AKQ', 'AKJ', 'AQ3', 'KJ52'), '2♥'),          # 26 hp, jævn: relæ
    ('aabner_efter_2ru', H('AK', 'AKQJ52', 'AK3', 'K2'), '2♥'),          # 6 hjerter, ujævn: relæ
    ('aabner_efter_2ru', H('AK', 'AKJ52', 'AKQ3', 'K2'), '2♥'),          # 5 hjerter, ujævn, 25 hp
    ('svarer_relae', H('J742', 'Q84', 'T73', '852'), '2♠'),
    ('svarer_relae', H('87542', '8', 'JT73', '852'), '2♠'),
    ('aabner_efter_relae', H('AKQ', 'AKJ', 'AQ3', 'KJ52'), '2NT'),
    ('aabner_efter_relae', H('AK', 'AKQJ52', 'AK3', 'K2'), '3♥'),
    ('aabner_efter_relae', H('AK', 'AKJ52', 'AKQ3', 'K2'), '3♦'),
    ('aabner_efter_relae', H('K', 'AKJ52', 'AQ3', 'AKJ4'), '3♣'),
    ('aabner_efter_relae', H('AKJ3', 'AKJ52', 'AQ', 'K2'), '3♠'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål) and not K.uden_for(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for afgrænsningen: under 22 hp, 28+ hp, ujævn uden 5 hjerter, 6 hjerter med 4-korts sidefarve, to 4-korts sidefarver
UDEN = [('aabner_efter_2ru', H('AKQ', 'AK2', 'QJ3', 'J852')), ('aabner_efter_2ru', H('AKQJ52', 'A', 'AKQ3', 'K2')),
        ('aabner_efter_2ru', H('AKQJ2', 'A', 'AKQJ', 'K52')), ('aabner_efter_relae', H('A', 'AKQJ52', 'AKQ3', 'K2')),
        ('aabner_efter_relae', H('AKQ4', 'AKQJ5', 'AKJ3', '')), ('svarer_relae', H('AQ2', 'KJ5', 'QJ3', 'AJ52'))]
for sid, h in UDEN:
    mål = R.Haand(h)
    skal(not K.naar_frem(sid, mål) or K.uden_for(sid, mål), f'{sid}: hånden (hp {mål.hp}) skulle være uden for')

# --- 10.000 genererede hænder pr. situation: 0 huller, 0 overlap, 0 døde regler; modstanderne passer -------------------
random.seed(7)
for sid in K.raekkefoelge:
    s = K.situationer[sid]
    base = M.sampler_for(sid)
    n = hul = overlap = 0
    daek = {}
    while n < 10000:
        hand, hp, _ = base()
        h = R.Haand(hand)
        skal(K.naar_frem(sid, h) and not K.uden_for(sid, h), f'{sid}: stikprøven gav en hånd uden for situationen')
        n += 1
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
    auk = M.auction(sid)
    skal(all(b == 'Pas' for rl, b in auk if rl == 'Modstander'), f'{sid}: modstanderne skal altid passe')
    skal(all(rl in ('Modstander', 'Dig', 'Makker') for rl, _ in auk), f'{sid}: ukendt rolle i meldeforløbet')
    skal(auk[-1][0] == 'Modstander', f'{sid}: sidste melding før ? er modstanderens')
    aab_rl = [rl for rl, b in auk if b == '2♣'][0]
    skal(aab_rl == ('Dig' if K.rolle(sid) == 'Åbner' else 'Makker'), f'{sid}: 2♣ står hos {aab_rl}')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne')
    skal(len(M.SITUATIONS[sid]['calls']) >= 4, f'{sid}: mindre end fire meldeknapper')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Styrkegrænserne: ingen hånd i stikprøven bryder dem -----------------------------------------------------------
for sid in K.raekkefoelge:
    base = M.sampler_for(sid)
    for _ in range(3000):
        hand, hp, sp = base()
        h = R.Haand(hand)
        melding = K.svar(sid, h)[0]
        if sid == 'aabner_efter_2ru':
            skal(22 <= hp <= 27 and melding == ('2NT' if h.jaevn and hp <= 24 else '2♥'), f'{sid}: {melding} med {hp} hp')
        elif sid == 'svarer_relae':
            skal(hp <= 7 and melding == '2♠', f'{sid}: {melding} med {hp} hp')
        else:
            hj = len(hand['H'])
            skal(22 <= hp <= 27 and melding == ('2NT' if h.jaevn else '3♥' if hj >= 6 else {'S': '3♠', 'D': '3♦', 'C': '3♣'}[max('SDC', key=lambda f: len(hand[f]))]), f'{sid}: {melding} med {hp} hp')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'kokish.json')
skal(os.path.exists(sti), 'pools/kokish.json findes ikke – kør python3 build_pools.py kokish')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(len(pulje['hands']) == kald * 7 + 100, f'Puljen har {len(pulje["hands"])} hænder, ikke {kald * 7 + 100} (7 pr. melding og 100 ekstra)')
    set_meld = {}
    for i, h in enumerate(pulje['hands']):
        sid = h['situation']
        hånd = {s: h['hand'][s] for s in R.SUITS}
        kort = [(s, r) for s in R.SUITS for r in hånd[s]]
        mærke = f'hånd {i} ({sid})'
        skal(len(kort) == 13 and len(set(kort)) == 13, f'{mærke}: ikke 13 forskellige kort')
        m = R.Haand(hånd)
        skal(m.hp == h['hp'], f'{mærke}: hp {h["hp"]} skulle være {m.hp}')
        skal(K.naar_frem(sid, m) and not K.uden_for(sid, m), f'{mærke}: hånden kan ikke stå i situationen')
        svar, regel = K.svar(sid, m)
        skal(regel is not None, f'{mærke}: {svar}')
        skal(svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'kokish']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "kokish"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Svarer og Åbner')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--hurtig' not in sys.argv:
    print('Huller og overlap (200.000 helt tilfældige hænder pr. situation; kun hænder, der kan stå i situationen og ikke er uden for):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, heraf {r['uden_for']} uden for, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')
        skal(r['n'] - r['uden_for'] >= 100, f'{sid}: for få tilfældige hænder inden for situationen ({r["n"] - r["uden_for"]})')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Kokish: i orden')
