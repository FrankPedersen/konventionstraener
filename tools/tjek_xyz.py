"""
Accepttest for XYZ-træneren (docs/specs/SPEC-xyz-traener.md).

    python3 tools/tjek_xyz.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_xyz.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (otte situationer: svarers melding, åbners svar på 2♣, svarers beskrivelse efter 2♣ – 2♦ og åbners beskrivelse
efter 2♦, for 1♦ – 1♥ – 1♠ og 1♣ – 1♥ – 1♠), meldeforløbene, styrkegrænserne uden overlap (svag højst 9 hp, invitation 10–11 hp og 2♣, udgangskrav
12+ hp og 2♦), klassiske eksempler, 10.000 hænder pr. situation trukket af trænerens egen stikprøve og 200.000 helt tilfældige hænder pr. situation (0 huller,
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
from dealer import xyz as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SIDS = [f'{p}_{x}' for x in ('ru', 'kl') for p in ('svarer', 'aabner_relae', 'svarer_invit', 'aabner_gf')]
skal(K.titel.startswith('XYZ'), f'Titlen blev {K.titel!r}')
skal(set(K.raekkefoelge) == set(SIDS) and len(K.raekkefoelge) == 8, f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
BASIS = {'ru': '1♦ - Pas - 1♥ - Pas - 1♠ - Pas', 'kl': '1♣ - Pas - 1♥ - Pas - 1♠ - Pas'}
for x in ('ru', 'kl'):
    FL = {f'svarer_{x}': f'{BASIS[x]} - ?', f'aabner_relae_{x}': f'{BASIS[x]} - 2♣ - Pas - ?',
          f'svarer_invit_{x}': f'{BASIS[x]} - 2♣ - Pas - 2♦ - Pas - ?', f'aabner_gf_{x}': f'{BASIS[x]} - 2♦ - Pas - ?'}
    MELD = {f'svarer_{x}': ['2♦', '2♣'] + (['2♣'] if x == 'ru' else []) + ['2♥', 'Pas', '3♣'],
            f'aabner_relae_{x}': ['2♦'],
            f'svarer_invit_{x}': ['2♥', '3♣'] + (['3♦', '2NT'] if x == 'ru' else ['2NT']),
            f'aabner_gf_{x}': ['2♥', '2NT'] + (['3♦', '3♣'] if x == 'ru' else ['3♣'])}
    for sid, fl in FL.items():
        skal(K.situationer[sid]['forloeb'] == fl, f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
        skal(K.rolle(sid) == ('Åbner' if sid.startswith('aabner') else 'Svarer'), f'{sid}: forkert rolle')
        kald = [r['melding'] for r in K.situationer[sid]['regler']]
        skal(kald == MELD[sid], f'{sid}: meldingerne er {kald}, ikke {MELD[sid]}')
        skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('svarer_ru', H('Q72', 'AJ854', 'KQ3', '82'), '2♦'),        # 12 hp
    ('svarer_ru', H('K72', 'KJ84', 'Q83', 'J72'), '2♣'),        # 10 hp, invit
    ('svarer_ru', H('72', 'KJ84', 'Q864', 'J72'), '2♣'),        # 7 hp, 4-4 i hjerter og ruder: relæ, passer 2♦
    ('svarer_ru', H('72', 'AJ9643', 'J83', '92'), '2♥'),        # 6 hjerter, svag
    ('svarer_ru', H('J72', 'KQ84', 'J83', '982'), 'Pas'),       # 4 hjerter, 3 spar, svag
    ('svarer_ru', H('72', 'Q984', '3', 'KJ9864'), '3♣'),       # svag med 6 klør
    ('svarer_kl', H('72', 'AJ964', 'J83', '982'), '2♥'),        # 5 hjerter, svag
    ('aabner_relae_ru', H('KJ72', 'A3', 'KQ863', '84'), '2♦'),
    ('svarer_invit_ru', H('72', 'AJ854', 'KQ3', 'J82'), '2♥'),   # 5 hjerter, 10 hp: 2♣ – 2♦ – 2♥
    ('svarer_invit_ru', H('K72', 'KJ84', 'Q83', 'J72'), '2NT'),
    ('svarer_invit_ru', H('72', 'KJ84', 'KJ83', 'Q72'), '3♦'),   # 4 ruder
    ('svarer_invit_ru', H('7', 'J984', 'A3', 'KQ9863'), '3♣'),
    ('aabner_gf_ru', H('AJ72', 'Q84', 'KQ83', '82'), '2♥'),     # 3 hjerter
    ('aabner_gf_ru', H('AJ72', 'Q4', 'Q983', 'K62'), '2NT'),    # 4-2-4-3 jævn
    ('aabner_gf_ru', H('AJ72', '4', 'KQ863', 'K62'), '3♦'),     # 5 ruder, singleton hjerter
    ('aabner_gf_ru', H('AJ72', '4', 'KQ83', 'K762'), '3♣'),     # 4-1-4-4
    ('aabner_gf_kl', H('AJ72', '4', 'K83', 'KQ862'), '3♣'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål) and not K.uden_for(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for afgrænsningen: 4 spar hos svarer, 18+ hp, jævn åbner med 15+ hp, svag med 5 hjerter og 3 spar, svag uden klar melding
UDEN = [('svarer_ru', H('Q872', 'AJ854', 'KQ3', '8')), ('svarer_ru', H('72', 'AKJ84', 'AKQ', 'AK2')),
        ('aabner_gf_ru', H('AJ72', 'KQ4', 'KQ83', 'K2')), ('aabner_relae_ru', H('AKQ2', 'K4', 'KQ83', 'K72')),
        ('svarer_ru', H('J72', 'Q9864', 'J83', '92')), ('svarer_ru', H('J2', 'Q984', 'J83', '9872')),
        ('svarer_kl', H('72', 'Q984', 'J8643', 'J2'))]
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
    skal(auk[0][0] == ('Dig' if K.rolle(sid) == 'Åbner' else 'Makker'), f'{sid}: åbningen står hos {auk[0][0]}')
    skal([b for _, b in auk[:6]] == [x.strip() for x in BASIS[sid[-2:]].split(' - ')], f'{sid}: meldeforløbet begynder ikke med de tre ettrins-meldinger')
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
        if sid.startswith('svarer_invit'):
            skal(10 <= hp <= 11, f'{sid}: {melding} med {hp} hp')
        elif sid.startswith('svarer_'):
            skal(6 <= hp <= 17 and (melding == '2♦') == (hp >= 12) and (hp in (10, 11)) == (melding == '2♣' and hp >= 10), f'{sid}: {melding} med {hp} hp')
            skal(hp >= 10 or melding != '2♦', f'{sid}: 2♦ med {hp} hp')
        else:
            skal(12 <= hp <= 17 and len(hand['S']) == 4 and len(hand['H']) <= 3, f'{sid}: {melding} med {hp} hp og {len(hand["S"])} spar')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'xyz.json')
skal(os.path.exists(sti), 'pools/xyz.json findes ikke – kør python3 build_pools.py xyz')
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
post = [k for k in liste if k['id'] == 'xyz']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "xyz"')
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
        skal(r['n'] - r['uden_for'] >= 100, f'{sid}: for få tilfældige hænder inden for situationen ({r["n"] - r["uden_for"]})')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('XYZ: i orden')
