"""
Accepttest for Ekren 2♦-træneren (docs/specs/SPEC-ekren-2ru.md).

    python3 tools/tjek_ekren_2ru.py            # tjekker puljen mod regelfilen
    python3 tools/tjek_ekren_2ru.py --huller   # skriver desuden hullerne i reglerne (200.000 hænder pr. situation)

Tjekker: regelfilens opbygning (4 situationer, 16 meldinger), klassiske eksempler, at ingen svag hånd med firefarvet støtte melder
2♥/2♠, at 4♥/4♠ kun er 13–15 hp, at puljen er bygget af regelfilen (13 kort, rigtigt hp, hånden kan stå i situationen, svaret er det,
reglerne giver), at hver melding er med i puljen (112 + 100 ekstra = 212 hænder), og at konventionen står i data/konventioner.json.
"""
import json
import os
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import ekren_2ru as M  # noqa: E402

fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
K = M.K
SITUATIONER = {
    'ekren_aabning': ['2♦', 'Pas'],
    'svarer_efter_ekren_2ru': ['4♠', '4♥', '2NT', '3♠', '3♥', '2♠', '2♥'],
    'aabner_efter_ekren_2hj': ['2♠', 'Pas'],
    'aabner_efter_ekren_2nt': ['3♣', '3NT', '3♥', '3♠', '3♦'],
}
skal(K.titel == 'Ekren 2♦', f'Titlen blev {K.titel!r}')
skal(K.raekkefoelge == list(SITUATIONER), f'Situationerne blev {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
for sid, bud in SITUATIONER.items():
    meld = list(dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler']))
    skal(meld == bud, f'{sid}: meldingerne skulle være {bud}, er {meld}')
    skal(K.rolle(sid) == ('Svarer' if sid.startswith('svarer') else 'Åbner'), f'{sid}: forkert rolle {K.rolle(sid)}')

# --- Klassiske eksempler (spar, hjerter, ruder, klør) ---------------------------------------------------------------
EKS = [
    ('ekren_aabning', H('KJ64', 'QT52', '73', '842'), '2♦', '4-4 og 6 hp'),
    ('ekren_aabning', H('AQ64', 'KJ52', '73', '842'), '2♦', '4-4 og 10 hp'),
    ('ekren_aabning', H('QJ964', 'KT8752', '7', '2'), '2♦', '5-6 og 6 hp'),
    ('ekren_aabning', H('QJ64', 'T852', '73', '842'), 'Pas', '4-4 og 3 hp'),
    ('ekren_aabning', H('AJ64', 'KQ5', '732', '842'), 'Pas', '4-3 og 10 hp'),
    ('svarer_efter_ekren_2ru', H('A52', 'K93', 'QT64', '842'), '2♥', '3-3: billigste'),
    ('svarer_efter_ekren_2ru', H('A52', 'K9', 'QT864', '842'), '2♠', '3-2: spar længst'),
    ('svarer_efter_ekren_2ru', H('52', 'Q9763', 'T864', '84'), '3♥', '2 hp og 5-korts støtte'),
    ('svarer_efter_ekren_2ru', H('KJ52', '93', 'QT64', '842'), '3♠', '6 hp og 4-korts støtte'),
    ('svarer_efter_ekren_2ru', H('A2', 'KQ93', 'AQ64', '842'), '4♥', '15 hp og fit'),
    ('svarer_efter_ekren_2ru', H('KQ932', 'A2', 'AQ64', '84'), '4♠', '15 hp og spar-fit'),
    ('svarer_efter_ekren_2ru', H('A2', 'KQ93', 'AQ64', 'K42'), '2NT', '18 hp med fit: relæ'),
    ('svarer_efter_ekren_2ru', H('A52', 'K93', 'AQ64', '842'), '2NT', '13 hp uden fit'),
    ('svarer_efter_ekren_2ru', H('A52', 'K93', 'KJ64', '842'), '2NT', '11 hp'),
    ('aabner_efter_ekren_2hj', H('KJ964', 'QT52', '73', '84'), '2♠', '5-4: ret til spar'),
    ('aabner_efter_ekren_2hj', H('KJ64', 'QT52', '73', '842'), 'Pas', '4-4: pas'),
    ('aabner_efter_ekren_2hj', H('KJ64', 'QT952', '73', '84'), 'Pas', '4-5: pas'),
    ('aabner_efter_ekren_2nt', H('KJ64', 'QT52', '73', '842'), '3♣', 'minimum 4-4'),
    ('aabner_efter_ekren_2nt', H('KJ964', 'QT52', '73', '84'), '3♣', 'minimum 5-4'),
    ('aabner_efter_ekren_2nt', H('AQ64', 'KJ52', '73', '842'), '3♦', 'maksimum 4-4'),
    ('aabner_efter_ekren_2nt', H('AQ64', 'KJ952', '73', '84'), '3♥', 'maksimum, 5 hjerter'),
    ('aabner_efter_ekren_2nt', H('AQ964', 'KJ52', '73', '84'), '3♠', 'maksimum, 5 spar'),
    ('aabner_efter_ekren_2nt', H('AQ964', 'KJ852', '7', '84'), '3NT', 'maksimum, 5-5'),
]
for sid, h, forventet, hvorfor in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden ({hvorfor}) har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden ({hvorfor}) skal kunne stå i {sid}')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid} {hvorfor}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for: 11+ hp og hænder uden begge major åbner ikke og er ikke et spørgsmål
for h in [H('AQ64', 'KQ52', '73', '842'), H('AQJ964', '52', '73', '842'), H('AQ6', 'KJ5', '9732', '842')]:
    skal(K.svar('ekren_aabning', R.Haand(h))[0] == 'UDEN FOR', f'{h} skal være uden for åbningen')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'ekren-2ru.json')
skal(os.path.exists(sti), 'pools/ekren-2ru.json findes ikke – kør python3 build_pools.py ekren-2ru')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len(b) for b in SITUATIONER.values())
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
        skal(regel is not None and svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        sit = pulje['situations'][sid]
        skal(h['correct'] in sit['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(sit['calls']) >= 7, f'{sid}: mindre end syv meldeknapper')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        skal(sit['bonus']['correct'] in sit['bonus']['options'], f'{sid}: bonusspørgsmålets svar er ikke blandt valgmulighederne')
        if sid == 'svarer_efter_ekren_2ru':
            fit = max(len(hånd['S']), len(hånd['H']))
            if h['correct'] in ('2♥', '2♠'):
                skal(fit <= 3 and m.hp <= 10, f'{mærke}: 2♥/2♠ med {fit}-korts major og {m.hp} hp')
            if h['correct'] in ('4♥', '4♠'):
                skal(13 <= m.hp <= 15 and fit >= 4, f'{mærke}: udgang med {m.hp} hp')
        else:
            skal(6 <= m.hp <= 10 and min(len(hånd['S']), len(hånd['H'])) >= 4 or h['correct'] == 'Pas', f'{mærke}: ikke en Ekren-hånd')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, bud in SITUATIONER.items():
        skal(set_meld.get(sid, set()) == set(bud), f'{sid}: puljen mangler {sorted(set(bud) - set_meld.get(sid, set()))}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'ekren-2ru']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "ekren-2ru"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')

# --- Hullerne -----------------------------------------------------------------------------------------------------
if '--huller' in sys.argv:
    print('Huller i reglerne og døde regler:')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        regler = K.situationer[sid]['regler']
        dod = [regler[i]['melding'] for i in range(len(regler)) if i not in r['dækning']]
        print(f"  {sid}: {r['hul_i_alt']} af {r['n']} hænder ({100 * r['hul_i_alt'] / max(1, r['n']):.1f} %)"
              + (f"; hyppigst {sorted(r['huller'].items(), key=lambda x: -x[1])[:5]}" if r['huller'] else '')
              + (f"; døde regler: {', '.join(dod)}" if dod else ''))
        skal(r['hul_i_alt'] == 0 and not dod, f'{sid}: huller eller døde regler')

if fejl:
    print('FEJL:')
    for f in fejl[:40]:
        print(' -', f)
    sys.exit(1)
print('Ekren 2♦: i orden')
