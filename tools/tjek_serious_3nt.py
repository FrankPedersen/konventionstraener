"""
Accepttest for Serious 3NT-træneren (docs/specs/SPEC-serious-3nt-traener.md).

    python3 tools/tjek_serious_3nt.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_serious_3nt.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (2 situationer: åbner efter 1♠ – 2♣ – 2♠ – 3♠ og svarer efter Serious 3NT), meldeforløbene, styrkegrænserne uden overlap
(3NT 15+ hp; 4♣/4♦/4♥/4♠ højst 14 hp efter billigste kontrol; svarer 4♣/4♦/4♥ efter billigste kontrol og 4♠ uden), klassiske eksempler,
at Pas aldrig er det rigtige svar, 10.000 hænder pr. situation trukket af trænerens egen stikprøve og 200.000 helt tilfældige hænder pr. situation
(0 huller, 0 overlap, 0 døde regler), at modstanderne altid passer og rollerne er rigtige, at puljen er bygget af regelfilen, og at konventionen
står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import serious_3nt as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SIDS = ['aabner_efter_3sp', 'svarer_efter_3nt']
skal(K.titel.startswith('Serious 3NT'), f'Titlen blev {K.titel!r}')
skal(set(K.raekkefoelge) == set(SIDS) and len(K.raekkefoelge) == 2, f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
FORLOEB = {'aabner_efter_3sp': '1♠ - Pas - 2♣ - Pas - 2♠ - Pas - 3♠ - Pas - ?', 'svarer_efter_3nt': '1♠ - Pas - 2♣ - Pas - 2♠ - Pas - 3♠ - Pas - 3NT - Pas - ?'}
MELDINGER = {'aabner_efter_3sp': ['3NT', '4♣', '4♦', '4♥', '4♠'], 'svarer_efter_3nt': ['4♣', '4♦', '4♥', '4♠']}
for sid in SIDS:
    skal(K.situationer[sid]['forloeb'] == FORLOEB[sid], f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == ('Svarer' if sid == 'svarer_efter_3nt' else 'Åbner'), f'{sid}: forkert rolle')
    kald = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(kald == MELDINGER[sid], f'{sid}: meldingerne er {kald}, ikke {MELDINGER[sid]}')
    skal('Pas' not in kald, f'{sid}: Pas må aldrig være en rigtig melding')
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('aabner_efter_3sp', H('AKJ542', 'K3', 'A43', 'K7'), '3NT'),         # 18 hp
    ('aabner_efter_3sp', H('KQ8532', 'Q4', 'K43', 'A7'), '4♣'),          # 14 hp, es i klør
    ('aabner_efter_3sp', H('AQ8532', 'J4', 'KQ3', '72'), '4♦'),          # 12 hp, konge i ruder, ingen kontrol i klør
    ('aabner_efter_3sp', H('AQ8532', 'AJ', 'Q43', '72'), '4♥'),          # 13 hp, es i hjerter, ingen kontrol i klør og ruder
    ('aabner_efter_3sp', H('KQJ532', 'QJ', 'Q43', 'J7'), '4♠'),          # 12 hp, ingen kontrol i klør, ruder og hjerter
    ('svarer_efter_3nt', H('K84', 'Q43', 'KJ3', 'AJ52'), '4♣'),
    ('svarer_efter_3nt', H('KQ4', 'QJ3', 'KJ3', 'J852'), '4♦'),
    ('svarer_efter_3nt', H('Q84', 'AQ3', 'J43', 'QJ85'), '4♥'),
    ('svarer_efter_3nt', H('KQ4', 'QJ3', 'QJ3', 'QJ98'), '4♠'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål) and not K.uden_for(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for afgrænsningen: 11 hp eller 19+ hp som åbner, 4 spar som åbner, svarer uden 4 klør eller med under 12 hp
UDEN = [('aabner_efter_3sp', H('KQJ532', 'Q4', 'Q43', 'J72')), ('aabner_efter_3sp', H('AKQJ52', 'A4', 'AK3', 'K2')),
        ('aabner_efter_3sp', H('AQ53', 'K4', 'KJ43', 'AQ2')), ('svarer_efter_3nt', H('K84', 'QJ43', 'KJ3', 'Q85')),
        ('svarer_efter_3nt', H('K84', 'Q43', 'J63', 'Q852'))]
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
    aab_rl = [rl for rl, b in auk if b == '1♠'][0]
    skal(aab_rl == ('Dig' if K.rolle(sid) == 'Åbner' else 'Makker'), f'{sid}: 1♠ står hos {aab_rl}')
    skal(not any(r['melding'] == 'Pas' for r in s['regler']), f'{sid}: Pas må ikke være et rigtigt svar')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne')
    skal(len(M.SITUATIONS[sid]['calls']) >= 4, f'{sid}: mindre end fire meldeknapper')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Styrkegrænserne: ingen hånd i stikprøven bryder dem -----------------------------------------------------------
FARVE = {'♣': 'C', '♦': 'D', '♥': 'H'}
for sid in K.raekkefoelge:
    base = M.sampler_for(sid)
    for _ in range(3000):
        hand, hp, sp = base()
        h = R.Haand(hand)
        melding = K.svar(sid, h)[0]
        billigste = next((b for b in ('♣', '♦', '♥') if h.kontrol(FARVE[b]) > 0), None)
        if sid == 'aabner_efter_3sp':
            forventet = '3NT' if hp >= 15 else ('4' + billigste if billigste else '4♠')
            skal(12 <= hp <= 18 and melding == forventet, f'{sid}: {melding} med {hp} hp, forventede {forventet}')
        else:
            forventet = '4' + billigste if billigste else '4♠'
            skal(12 <= hp <= 17 and melding == forventet, f'{sid}: {melding} med {hp} hp, forventede {forventet}')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'serious-3nt.json')
skal(os.path.exists(sti), 'pools/serious-3nt.json findes ikke – kør python3 build_pools.py serious-3nt')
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
post = [k for k in liste if k['id'] == 'serious-3nt']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "serious-3nt"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')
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
print('Serious 3NT: i orden')
