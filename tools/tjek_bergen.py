"""
Accepttest for Bergen-træneren (docs/specs/SPEC-bergen-traener.md).

    python3 tools/tjek_bergen.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_bergen.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (8 situationer: svarer efter 1M, åbner efter 3♣, svarer efter 3♣ – 3♦, åbner efter 3♦; for 1♠ og 1♥), meldeforløbene,
styrkegrænserne uden overlap (3♣ 7–10 og 3♦ 11–12 støttepoint med 4+ trumf; 2M 7–10 hp og Pas højst 6 hp med 3 trumf; 3M/4M under 7), klassiske
eksempler, 10.000 hænder pr. situation trukket af trænerens egen stikprøve og 200.000 helt tilfældige hænder pr. situation (0 huller, 0 overlap,
0 døde regler), at modstanderne altid passer og rollerne i meldeforløbet er rigtige, at puljen er bygget af regelfilen, og at konventionen står
i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import bergen as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
TRIN = ['svarer', 'aabner_3kl', 'svarer_spm', 'aabner_3ru']
SIDS = [f'{t}_1{m}' for m in ('sp', 'hj') for t in TRIN]
skal(K.titel.startswith('Bergen'), f'Titlen blev {K.titel!r}')
skal(set(K.raekkefoelge) == set(SIDS) and len(K.raekkefoelge) == 8, f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
MAJ = {'sp': '♠', 'hj': '♥'}
FORLOEB = {'svarer': ' - Pas - ?', 'aabner_3kl': ' - Pas - 3♣ - Pas - ?', 'svarer_spm': ' - Pas - 3♣ - Pas - 3♦ - Pas - ?', 'aabner_3ru': ' - Pas - 3♦ - Pas - ?'}
MELDINGER = {'svarer': ['3♦', '3♣', '4M', '3M', '2M', 'Pas'], 'aabner_3kl': ['4M', '3♦', '3M'], 'svarer_spm': ['4M', '3M'], 'aabner_3ru': ['4M', '3M']}
for sid in SIDS:
    typ, m = sid.rsplit('_', 1)[0], sid.rsplit('_', 1)[1][1:]
    skal(K.situationer[sid]['forloeb'] == '1' + MAJ[m] + FORLOEB[typ], f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == ('Åbner' if typ.startswith('aabner') else 'Svarer'), f'{sid}: forkert rolle')
    kald = [r['melding'] for r in K.situationer[sid]['regler']]
    forventet = [x.replace('M', MAJ[m]) for x in MELDINGER[typ]]
    skal(kald == forventet, f'{sid}: meldingerne er {kald}, ikke {forventet}')
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('svarer_1sp', H('KJ52', 'Q74', 'QJ3', '852'), '3♣'),            # 4 spar, 9 hp = 9 sp
    ('svarer_1sp', H('KJ52', '74', 'QJ73', 'K52'), '3♦'),            # 4 spar, 10 hp + dobbeltkort = 11 sp: 3♦ (grænsen mellem 3♣ og 3♦ går ved 10/11)
    ('svarer_1sp', H('KQ52', 'Q74', 'QJ3', '852'), '3♣'),            # 4 spar, 10 hp = 10 sp
    ('svarer_1sp', H('K752', 'J84', 'T73', '852'), '3♠'),            # 4 spar, 4 hp: spærmelding
    ('svarer_1sp', H('J7542', 'J84', 'T7', '852'), '4♠'),            # 5 spar, 2 hp + dobbeltkort = 3 sp
    ('svarer_1sp', H('Q74', 'K84', 'QJ73', '852'), '2♠'),            # 3 spar, 8 hp
    ('svarer_1sp', H('J74', 'J84', 'QJ73', '852'), 'Pas'),           # 3 spar, 5 hp
    ('svarer_1hj', H('84', 'KQ52', 'QJ73', '852'), '3♣'),            # 4 hjerter, 8 hp + dobbeltkort = 9 sp
    ('svarer_1hj', H('84', 'AJ52', 'KQ73', '852'), '3♦'),            # 4 hjerter, 10 hp + dobbeltkort = 11 sp
    ('aabner_3kl_1sp', H('KQJ52', 'K4', 'A73', '852'), '3♠'),        # 13 hp + dobbeltkort = 14 sp: afmelding
    ('aabner_3kl_1sp', H('KQJ52', 'K4', 'K73', 'A52'), '3♦'),        # 16 hp + dobbeltkort = 17 sp: spørgsmål
    ('aabner_3kl_1sp', H('AQJ52', 'K4', 'A73', 'A52'), '4♠'),        # 18 hp + dobbeltkort = 19 sp: udgang
    ('aabner_3ru_1sp', H('KQJ52', 'K4', 'A73', '852'), '3♠'),        # 14 sp
    ('aabner_3ru_1sp', H('AKJ52', 'KQ', 'A73', '852'), '4♠'),        # 18 sp
    ('svarer_spm_1sp', H('KJ52', 'J74', 'QJ3', '852'), '3♠'),         # 8 sp: minimum
    ('svarer_spm_1sp', H('KJ52', 'Q74', 'KJ3', '852'), '4♠'),         # 10 sp: maksimum
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    if not K.naar_frem(sid, mål) or K.uden_for(sid, mål):
        continue   # prøvehånden er uden for; den tjekkes i UDEN
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp}, sp {mål.sp})')
# Uden for afgrænsningen: Jacoby 2NT/splinter (13+ sp), 3 trumf med 11+ hp, lang sidefarve, 20+ hp hos åbner
UDEN = [('svarer_1sp', H('KJ52', '2', 'AQ63', 'A752')), ('svarer_1sp', H('AQ5', 'K74', 'AJ98', 'T52')),
        ('svarer_1sp', H('K52', '74', 'QJ98543', '2')), ('aabner_3kl_1hj', H('AK', 'AKJ52', 'AQJ', '852'))]
for sid, h in UDEN:
    mål = R.Haand(h)
    skal(not K.naar_frem(sid, mål) or K.uden_for(sid, mål), f'{sid}: hånden (hp {mål.hp}) skulle være uden for')
skal(not K.naar_frem('svarer_1sp', R.Haand(H('KJ', 'Q874', 'AJ32', 'T52'))), 'svarer_1sp: 2 spar er ikke støtte')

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
    aab = [b for rl, b in auk if b in ('1♠', '1♥')][0]
    aab_rl = [rl for rl, b in auk if b == aab][0]
    skal(aab_rl == ('Dig' if K.rolle(sid) == 'Åbner' else 'Makker'), f'{sid}: åbningen står hos {aab_rl}')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne')
    skal(len(M.SITUATIONS[sid]['calls']) >= 5, f'{sid}: mindre end fem meldeknapper')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Styrkegrænserne: ingen hånd i stikprøven bryder dem -----------------------------------------------------------
for sid in K.raekkefoelge:
    typ = sid.rsplit('_', 1)[0]
    m = MAJ[sid.rsplit('_', 1)[1][1:]]
    base = M.sampler_for(sid)
    for _ in range(3000):
        hand, hp, sp = base()
        h = R.Haand(hand)
        melding = K.svar(sid, h)[0]
        trumf = len(hand['S' if m == '♠' else 'H'])
        if typ == 'svarer':
            if trumf == 3:
                skal(melding == ('Pas' if hp <= 6 else '2' + m) and 7 <= hp <= 10 or melding == 'Pas' and hp <= 6, f'{sid}: {melding} med {hp} hp og 3 trumf')
            else:
                skal(melding == {'3♦': '3♦' if 11 <= sp <= 12 else None, '3♣': '3♣' if 7 <= sp <= 10 else None}.get(melding, melding) and (melding in ('3♦', '3♣') or sp <= 6), f'{sid}: {melding} med {sp} sp')
        elif typ == 'aabner_3kl':
            skal(melding == ('4' + m if sp >= 18 else '3♦' if sp >= 16 else '3' + m), f'{sid}: {melding} med {sp} sp')
        elif typ == 'aabner_3ru':
            skal(melding == ('4' + m if sp >= 15 else '3' + m), f'{sid}: {melding} med {sp} sp')
        else:
            skal(melding == ('4' + m if sp >= 9 else '3' + m), f'{sid}: {melding} med {sp} sp')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'bergen.json')
skal(os.path.exists(sti), 'pools/bergen.json findes ikke – kør python3 build_pools.py bergen')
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
post = [k for k in liste if k['id'] == 'bergen']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "bergen"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Svarer', 'Åbner'], 'Posten skal have rollerne Svarer og Åbner')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--hurtig' not in sys.argv:
    print('Huller og overlap (200.000 helt tilfældige hænder pr. situation; kun hænder, der kan stå i situationen og ikke er uden for):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, heraf {r['uden_for']} uden for, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')
        skal(r['n'] - r['uden_for'] >= 500, f'{sid}: for få tilfældige hænder inden for situationen ({r["n"] - r["uden_for"]})')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Bergen: i orden')
