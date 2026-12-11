"""
Accepttest for Jacoby 2NT-træneren (docs/specs/SPEC-jacoby-2nt-traener.md).

    python3 tools/tjek_jacoby_2nt.py            # tjekker regelfil, klassiske eksempler, puljen og 10.000 genererede spil
    python3 tools/tjek_jacoby_2nt.py --huller   # skriver desuden hullerne, overlap og døde regler (200.000 hænder pr. situation)

Tjekker: regelfilens opbygning (4 situationer, 2NT over 1♥/1♠ og åbners otte meldinger), klassiske eksempler, 10.000 tilfældige spil
(0 huller, 0 overlap og 0 døde regler i alle fire situationer, modstanderne passer altid i meldeforløbet), at puljen er bygget af regelfilen
(13 kort, rigtigt hp, hånden kan stå i situationen, svaret er det, reglerne giver), og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import jacoby_2nt as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
skal(K.titel == 'Jacoby 2NT (udgangskrævende majorstøtte)', f'Titlen blev {K.titel!r}')
skal(K.raekkefoelge == ['svarer_over_1hj', 'svarer_over_1sp', 'aabner_efter_2nt_1hj', 'aabner_efter_2nt_1sp'], f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
for sid in ('svarer_over_1hj', 'svarer_over_1sp'):
    skal(K.rolle(sid) == 'Svarer', f'{sid}: rollen skulle være Svarer')
    skal([r['melding'] for r in K.situationer[sid]['regler']] == ['2NT'], f'{sid}: kun 2NT')
    skal(K.situationer[sid]['forudsaetning'] == 'hp >= 13', f'{sid}: forudsætningen skulle være hp >= 13')
for sid, major, andet in (('aabner_efter_2nt_1hj', '♥', '♠'), ('aabner_efter_2nt_1sp', '♠', '♥')):
    skal(K.rolle(sid) == 'Åbner', f'{sid}: rollen skulle være Åbner')
    meld = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(meld == ['4♦', '4♣', '3♣', '3♦', '3' + andet, '3' + major, '3NT', '4' + major], f'{sid}: meldingerne er {meld}')
    skal(K.forloeb(sid) == ['1' + major, 'Pas', '2NT', 'Pas', '?'], f'{sid}: meldeforløbet er {K.forloeb(sid)}')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS_SVARER = [
    ('svarer_over_1hj', H('K32', 'AQ54', 'KJ6', '543'), '2NT'),          # 13 hp, ingen kortfarve
    ('svarer_over_1hj', H('A2', 'KJ943', 'AK6', 'QJ3'), '2NT'),          # 18 hp, ingen kortfarve
    ('svarer_over_1hj', H('A', 'KQ94', 'AQ763', 'K32'), '2NT'),          # 18 hp med singleton: 15+ hp, så 2NT
    ('svarer_over_1sp', H('KJ94', 'K32', 'AQ4', 'J32'), '2NT'),          # 14 hp
]
for sid, h, forventet in EKS_SVARER:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden {forventet} skal kunne stå i {sid}')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for Jacoby: under 13 hp, for få trumf, 13–14 hp med singleton (splinter)
for h in [H('K32', 'AQ54', 'K76', '432'), H('K32', 'AQ5', 'AK76', 'KJ3'), H('Q', 'AK94', 'K7632', 'J32'), H('AKQ', 'K82', 'AQ2', 'J432')]:
    skal(sum(len(v) for v in h.values()) == 13, f'Uden-for-hånden {h} har ikke 13 kort')
    skal(K.svar('svarer_over_1hj', R.Haand(h))[0] == 'UDEN FOR', f'{h} skal være uden for svarer_over_1hj')
EKS_AABNER = [
    ('aabner_efter_2nt_1hj', H('KJ3', 'AQ854', 'K76', '32'), '4♥', '13 hp, minimum uden kortfarve'),
    ('aabner_efter_2nt_1hj', H('KJ', 'AQ854', 'K76', 'Q32'), '3NT', '15 hp, ingen kortfarve'),
    ('aabner_efter_2nt_1hj', H('KJ3', 'AQ854', 'A76', 'K3'), '3♥', '17 hp, ingen kortfarve'),
    ('aabner_efter_2nt_1hj', H('AJ3', 'AKJ54', 'A76', 'Q3'), '3♥', '19 hp, ingen kortfarve'),
    ('aabner_efter_2nt_1hj', H('Q3', 'AQ854', 'K97', 'K32'), '3NT', '14 hp, doubleton spar er ingen kortfarve'),
    ('aabner_efter_2nt_1hj', H('3', 'AQ854', 'K976', 'K32'), '3♠', '12 hp, singleton spar'),
    ('aabner_efter_2nt_1hj', H('KJ3', 'AQ854', 'K976', '3'), '3♣', '13 hp, singleton klør'),
    ('aabner_efter_2nt_1hj', H('KJ3', 'AQ854', '7', 'K976'), '3♦', '13 hp, singleton ruder'),
    ('aabner_efter_2nt_1hj', H('3', 'AQ854', 'AKJ76', 'K3'), '4♦', 'god ruder 5-farve slår singleton spar'),
    ('aabner_efter_2nt_1hj', H('3', 'AQ854', 'K7', 'AKJ76'), '4♣', 'god klør 5-farve slår singleton spar'),
    ('aabner_efter_2nt_1sp', H('AQ854', 'KJ3', 'K76', '32'), '4♠', '13 hp, minimum'),
    ('aabner_efter_2nt_1sp', H('AQ854', '3', 'K976', 'K32'), '3♥', '12 hp, singleton hjerter'),
    ('aabner_efter_2nt_1sp', H('AKJ54', 'AJ3', 'A76', 'Q3'), '3♠', '19 hp, ingen kortfarve'),
    ('aabner_efter_2nt_1sp', H('AQ854', 'KJ3', 'K76', 'Q3'), '3NT', '15 hp'),
    ('aabner_efter_2nt_1sp', H('AKJ54', 'K32', 'A76', 'Q3'), '3♠', '17 hp'),
]
for sid, h, forventet, hvorfor in EKS_AABNER:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden ({hvorfor}) har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden ({hvorfor}) skal kunne stå i {sid}')
    skal(K.svar(sid, mål)[0] == forventet, f'{hvorfor}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- 10.000 genererede spil: 0 huller, 0 overlap, 0 døde regler; modstanderne passer -------------------------------
# Svarer: 40.000 træk giver over 10.000 hænder, der kan stå i situationen; åbner: 200.000 træk
for sid in K.raekkefoelge:
    r = R.huljaeger(K, sid, antal=200000 if sid.startswith('aabner') else 40000, seed=7)
    skal(r['hul_i_alt'] == 0, f'{sid}: {r["hul_i_alt"]} huller af {r["n"]} hænder')
    skal(r['overlap'] == 0, f'{sid}: {r["overlap"]} hænder passer til mere end én regel')
    dod = [s2['melding'] for i, s2 in enumerate(K.situationer[sid]['regler']) if i not in r['dækning']]
    skal(not dod, f'{sid}: døde regler {dod}')
    skal(r['n'] >= 10000, f'{sid}: kun {r["n"]} hænder kunne stå i situationen')
    # Modstanderne passer: hvert andet bud i meldeforløbet er Pas fra Modstander
    for i, (rolle, bud) in enumerate(M.auction(sid)):
        if rolle == 'Modstander':
            skal(bud == 'Pas', f'{sid}: Modstander melder {bud}, ikke Pas')
    skal(all(b == 'Pas' for rl, b in M.auction(sid) if rl == 'Modstander'), f'{sid}: modstanderne skal altid passe')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'jacoby-2nt.json')
skal(os.path.exists(sti), 'pools/jacoby-2nt.json findes ikke – kør python3 build_pools.py jacoby-2nt')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(kald == 18, f'Der skulle være 18 meldinger i alt, der er {kald}')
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
        skal(K.naar_frem(sid, m), f'{mærke}: hånden kan ikke stå i situationen')
        svar, regel = K.svar(sid, m)
        skal(regel is not None, f'{mærke}: {svar}')
        skal(svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(pulje['situations'][sid]['calls']) >= 7, f'{sid}: mindre end syv meldeknapper')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
        if sid.startswith('aabner'):
            skal(12 <= m.hp <= 19 and len(hånd['H' if '1hj' in sid else 'S']) >= 5, f'{mærke}: åbner skal have 12–19 hp og 5+ trumf')
        else:
            skal(m.hp >= 13 and len(hånd['H' if '1hj' in sid else 'S']) >= 4, f'{mærke}: svarer skal have 13+ hp og 4+ trumf')
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'jacoby-2nt']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "jacoby-2nt"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--huller' in sys.argv:
    print('Huller, overlap og døde regler (200.000 hænder pr. situation):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        dod = [s2['melding'] for i, s2 in enumerate(K.situationer[sid]['regler']) if i not in r['dækning']]
        print(f"  {sid}: {r['n']} hænder, {r['hul_i_alt']} huller, {r['overlap']} overlap, døde regler: {dod or 'ingen'}")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0 and not dod, f'{sid}: huller, overlap eller døde regler')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Jacoby 2NT: i orden')
