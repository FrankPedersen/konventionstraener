"""
Accepttest for Cappelletti-træneren (docs/specs/SPEC-cappelletti.md).

    python3 tools/tjek_cappelletti.py            # tjekker puljen mod regelfilen
    python3 tools/tjek_cappelletti.py --huller   # skriver desuden hullerne i reglerne (200.000 hænder pr. situation)

Tjekker: regelfilens opbygning (11 situationer, 50 meldinger), prøvehænder for de ti rettelser, at puljen er bygget af regelfilen
(13 kort, rigtigt hp, hånden kan stå i situationen, svaret er det, reglerne giver), at hver melding er med i puljen
(350 + 100 ekstra = 450 hænder), og at konventionen står i data/konventioner.json.
"""
import json
import os
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import cappelletti as M  # noqa: E402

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
    'capp_indmeld_1nt': ['Dobl', '2♦', '2♥', '2♠', '2NT', '2♣', 'Pas'],
    'capp_efter_2kl': ['Pas', '2NT', '2♦'],
    'capp_indmeld_efter_2ru_relae': ['2♠', '2♥', 'Pas', '3♣'],
    'capp_indmeld_efter_2kl_2nt': ['3♠', '3♥', '3♦', '3♣'],
    'capp_efter_2ru': ['4♠', '4♥', '3NT', '3♠', '3♥', '2NT', 'Pas', '2♠', '2♥'],
    'capp_indmeld_efter_2ru_2nt': ['3♣', '3♦', '3♥', '3♠'],
    'capp_efter_2hj': ['4♥', '3NT', '3♥', '2NT', 'Pas'],
    'capp_indmeld_efter_2hj_2nt': ['3♦', '3♣'],
    'capp_efter_2sp': ['4♠', '3NT', '3♠', '2NT', 'Pas'],
    'capp_indmeld_efter_2sp_2nt': ['3♦', '3♣'],
    'capp_efter_2nt': ['3NT', '5♦', '5♣', '3♦', '3♣'],
}
ROLLER = {sid: 'Indmelder' if 'indmeld' in sid else 'Svarer' for sid in SITUATIONER}
skal(K.titel == 'Cappelletti / Hamilton', f'Titlen blev {K.titel!r}')
skal(K.raekkefoelge == list(SITUATIONER), f'Situationerne blev {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
for sid, bud in SITUATIONER.items():
    if sid not in K.situationer:
        continue
    meld = list(dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler']))
    skal(sorted(meld) == sorted(bud), f'{sid}: meldingerne skulle være {bud}, er {meld}')
    skal(K.rolle(sid) == ROLLER[sid], f'{sid}: forkert rolle {K.rolle(sid)}')
skal(sum(len(b) for b in SITUATIONER.values()) == 50, 'Der skal være 50 meldinger')

# --- Prøvehænder (spar, hjerter, ruder, klør) ----------------------------------------------------------------------
EKS = [
    ('capp_indmeld_1nt', H('AQ64', 'KQ52', 'A73', '82'), 'Dobl', '15 hp'),
    ('capp_indmeld_1nt', H('KQJ964', 'K9752', '7', '2'), '2♦', 'rettelse 6: 6-5 i major'),
    ('capp_indmeld_1nt', H('KQJ964', 'K975', '73', '2'), '2♦', 'rettelse 6: 6-4 i major'),
    ('capp_indmeld_1nt', H('2', 'KQJ964', '7', 'KJ752'), '2♥', 'rettelse 6: 6-5 hjerter og klør'),
    ('capp_indmeld_1nt', H('KQJ964', 'A7', 'K732', '2'), '2♣', '6-4 med major og minor'),
    ('capp_indmeld_1nt', H('K2', 'A7', 'KQ9732', '742'), '2♣', 'enfarvet ruder'),
    ('capp_indmeld_1nt', H('KJ964', 'Q752', 'A32', '2'), '2♦', '5-4 i major'),
    ('capp_indmeld_1nt', H('KJ964', 'A2', 'Q752', '32'), '2♠', '5-4 spar og ruder'),
    ('capp_indmeld_1nt', H('2', '75', 'KQ964', 'AJ752'), '2NT', 'rettelse 10: 5-5 og 10 hp'),
    ('capp_indmeld_1nt', H('2', '754', 'KQ964', 'AJ75'), 'Pas', 'rettelse 10: 5-4 i minor'),
    ('capp_indmeld_1nt', H('2', '75', 'KQ964', '98752'), 'UDEN FOR', 'rettelse 10: 5 hp er uden for'),
    ('capp_efter_2kl', H('A32', 'K32', 'Q', 'K98642'), '2NT', 'rettelse 4: 12 hp og 6 klør'),
    ('capp_efter_2kl', H('432', '32', '842', 'KJ986'), '2♦', 'relæ med 5 klør'),
    ('capp_efter_2kl', H('432', '32', '82', 'KJ9864'), 'Pas', 'rettelse 4: svag med 6 klør'),
    ('capp_efter_2ru', H('KQ4', 'A52', 'AQ64', '842'), '2NT', 'rettelse 7: 3-korts støtte'),
    ('capp_efter_2ru', H('KQ42', 'A5', 'AQ64', '842'), '4♠', '15 hp og 4-korts støtte'),
    ('capp_efter_2ru', H('KQ42', 'A52', 'Q964', '84'), '3♠', '11 hp og 4 spar'),
    ('capp_efter_2ru', H('A4', 'K5', 'AQ964', 'K842'), '3NT', 'hold i begge minor'),
    ('capp_efter_2ru', H('', '4', 'QJ9864', '875432'), 'Pas', 'rettelse 9: lang ruder'),
    ('capp_efter_2ru', H('4', '', 'QJ9864', '875432'), 'Pas', 'rettelse 9: lang ruder'),
    ('capp_indmeld_efter_2ru_2nt', H('KJ964', 'Q752', 'A32', '2'), '3♣', 'rettelse 5: minimum'),
    ('capp_indmeld_efter_2ru_2nt', H('AQ964', 'AQ752', '32', '2'), '3♦', 'maksimum 5-5'),
    ('capp_indmeld_efter_2ru_2nt', H('AQ96', 'AQ752', '32', '32'), '3♥', 'maksimum, 5 hjerter'),
    ('capp_indmeld_efter_2ru_2nt', H('AQ964', 'AQ75', '32', '32'), '3♠', 'maksimum, 5 spar'),
    ('capp_efter_2hj', H('AQ932', '2', 'KJ64', '842'), '2NT', 'rettelse 8: svag minorsøgning'),
    ('capp_efter_2hj', H('AQ932', 'K2', 'AQ4', '842'), '2NT', 'rettelse 8: 13 hp uden fit og uden hold'),
    ('capp_efter_2hj', H('A432', 'K2', 'Q964', '842'), 'Pas', '2-2 og svag'),
    ('capp_indmeld_efter_2hj_2nt', H('2', 'KJ964', '732', 'AQ75'), '3♣', 'rettelse 2: hjerter og klør'),
    ('capp_indmeld_efter_2hj_2nt', H('2', 'KJ964', 'AQ75', '732'), '3♦', 'rettelse 2: hjerter og ruder'),
    ('capp_indmeld_efter_2sp_2nt', H('KJ964', '2', '732', 'AQ75'), '3♣', 'spar og klør'),
    ('capp_efter_2nt', H('KQ32', 'A432', 'QJ2', 'Q2'), '3NT', '14 hp med hold'),
    ('capp_efter_2nt', H('A432', 'A432', 'KQ2', 'K2'), '3NT', '16 hp med hold'),
    ('capp_efter_2nt', H('AKQJ', '5432', 'AQ2', '32'), '3♦', 'rettelse 3: 16 hp uden hold og uden 4-korts minor'),
]
for sid, h, forventet, hvorfor in EKS:
    if sid not in K.situationer:
        continue
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden ({hvorfor}) har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden ({hvorfor}) skal kunne stå i {sid}')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid} {hvorfor}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'cappelletti.json')
skal(os.path.exists(sti), 'pools/cappelletti.json findes ikke – kør python3 build_pools.py cappelletti')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    skal(len(pulje['hands']) == 450, f'Puljen har {len(pulje["hands"])} hænder, ikke 450')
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
        skal(regel is not None and M.kald(svar) == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        sit = pulje['situations'][sid]
        skal(h['correct'] in sit['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(sit['calls']) >= 6, f'{sid}: mindre end seks meldeknapper')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        skal(sit['bonus']['correct'] in sit['bonus']['options'], f'{sid}: bonusspørgsmålets svar er ikke blandt valgmulighederne')
        if sid.startswith('capp_efter'):
            skal(m.hp <= 19, f'{mærke}: svarer har {m.hp} hp, selv om åbner har 15–17')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, bud in SITUATIONER.items():
        vil = {M.kald(b) for b in bud}
        skal(set_meld.get(sid, set()) == vil, f'{sid}: puljen mangler {sorted(vil - set_meld.get(sid, set()))}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'cappelletti']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "cappelletti"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Indmelder', 'Svarer'], 'Posten skal have rollerne Indmelder og Svarer')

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
        skal(r['n'] > 0 and r['hul_i_alt'] == 0 and not dod, f'{sid}: huller eller døde regler')

if fejl:
    print('FEJL:')
    for f in fejl[:40]:
        print(' -', f)
    sys.exit(1)
print('Cappelletti: i orden')
