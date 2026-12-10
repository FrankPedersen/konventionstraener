"""
Accepttest for Rubensohl-træneren (docs/specs/SPEC-rubensohl.md).

    python3 tools/tjek_rubensohl.py            # tjekker puljen mod regelfilen
    python3 tools/tjek_rubensohl.py --huller   # skriver desuden hullerne i reglerne (200.000 hænder pr. situation)

Tjekker: regelfilens opbygning (18 situationer, 55 meldinger), klassiske eksempler, at ingen melding er utilstrækkelig, at
puljen er bygget af regelfilen (13 kort, rigtigt hp, hånden kan stå i situationen, svaret er det, reglerne giver), at hver
melding er med i puljen (385 + 100 ekstra = 485 hænder), at forbeholdet om parrets aftale står ved minoropgaverne, og at
konventionen står i data/konventioner.json.
"""
import json
import os
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import rubensohl as M  # noqa: E402

fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
K = M.K
SITUATIONER = {}
for k, svar, maj, stay in (('sp', ['3♦', '3♠', '3♥', '3NT', '3♣', '2NT', 'Dobl', 'Pas'], ['4♥', '3♥'], ['4♥', '3NT', '4♣', '4♦']),
                           ('hj', ['3♥', '3♠', '3♦', '3NT', '3♣', '2NT', 'Dobl', '2♠', 'Pas'], ['4♠', '3♠'],
                            ['4♠', '3NT', '4♣', '4♦'])):
    ask = '3♠' if k == 'sp' else '3♥'
    M_ = maj[0]
    SITUATIONER.update({
        f'svar_{k}': svar,
        f'aab_{k}_2nt': ['3NT', '3♣'], f'aab_{k}_3kl': ['3NT', '3♦'], f'aab_{k}_maj': maj,
        f'aab_{k}_stay': stay, f'aab_{k}_3sp': [M_, '3NT'],
        f'sv2_{k}_2nt': [ask, 'Pas'], f'sv2_{k}_3kl': [ask, 'Pas'], f'sv2_{k}_maj': ['3NT', M_, 'Pas'],
    })
skal(K.titel == 'Rubensohl', f'Titlen blev {K.titel!r}')
skal(set(K.raekkefoelge) == set(SITUATIONER), f'Situationerne blev {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
for sid, bud in SITUATIONER.items():
    if sid not in K.situationer:
        continue
    meld = set(r['melding'] for r in K.situationer[sid]['regler'])
    skal(meld == set(bud), f'{sid}: meldingerne skulle være {bud}, er {sorted(meld)}')
    sidste = max(M.rang(t) for t in K.forloeb(sid)[:-1])
    for m in meld - {'Pas', 'Dobl'}:
        skal(M.rang(m) > sidste, f'{sid}: {m} er utilstrækkelig')

# --- Klassiske eksempler (spar, hjerter, ruder, klør) ---------------------------------------------------------------
EKS = [
    ('svar_sp', H('842', 'KJ964', '73', '842'), '3♦', 'svag med 5 hjerter: via 3♦, ikke 2♥'),
    ('svar_sp', H('84', 'KQ964', 'A73', '842'), '3♦', '9 hp og 5 hjerter'),
    ('svar_sp', H('84', 'KQ64', 'A732', '842'), 'Dobl', '9 hp og 4 hjerter'),
    ('svar_sp', H('84', 'KQ64', 'AK32', '842'), '3♥', '12 hp, 4 hjerter, intet hold'),
    ('svar_sp', H('K4', 'KQ64', 'A732', '842'), '3♠', '12 hp, 4 hjerter og hold'),
    ('svar_sp', H('K4', 'KQ6', 'A7432', '842'), '3NT', '12 hp og hold, højst 3 hjerter'),
    ('svar_sp', H('84', 'KQ6', 'AKJ32', '842'), '3♣', '13 hp, 5 ruder uden hold'),
    ('svar_sp', H('84', 'KQ6', '842', 'AKJ32'), '2NT', '13 hp, 5 klør uden hold'),
    ('svar_sp', H('84', 'KQ6', 'AKJ3', '8742'), 'Dobl', '13 hp uden hold, fit og 5-farve'),
    ('svar_sp', H('84', 'Q6', '73', 'KJ98752'), '2NT', 'svag med 7 klør'),
    ('svar_sp', H('84', 'Q6', 'KJ9875', '732'), '3♣', 'svag med 6 ruder'),
    ('svar_sp', H('84', 'Q86', 'KJ987', '732'), 'Pas', 'svag med kun 5 ruder'),
    ('svar_sp', H('84', 'Q86', 'AKJ87', '732'), '3♣', 'invit med 5 ruder'),
    ('svar_hj', H('KJ964', '842', '73', '842'), '2♠', 'svag med 5 spar'),
    ('svar_hj', H('AQJ64', '84', 'K73', '842'), '3♥', '10 hp og 5 spar'),
    ('svar_hj', H('KQJ64', '84', '973', '842'), '2♠', '6 hp og 5 spar'),
    ('svar_hj', H('KQ64', '84', 'AK32', '842'), '3♦', '12 hp, 4 spar, intet hold'),
    ('svar_hj', H('KQ64', 'K4', 'A732', '842'), '3♠', '12 hp, 4 spar og hold'),
    ('aab_sp_maj', H('AQ4', 'KQ64', 'KQ32', '84'), '3♥', '16 hp og 4 hjerter: ingen spring'),
    ('aab_sp_maj', H('AK4', 'KQ64', 'KQ32', '84'), '4♥', '17 hp og 4 hjerter'),
    ('aab_sp_2nt', H('AK4', 'KQ6', 'KQ32', '842'), '3NT', '17 hp, 3 klør og sparhold'),
    ('aab_sp_2nt', H('AQ4', 'KQ6', 'KQ32', '842'), '3♣', '16 hp'),
    ('aab_sp_stay', H('842', 'KQ64', 'AKQ', 'J94'), '4♥', '4 hjerter'),
    ('aab_sp_stay', H('842', 'KQ6', 'AKQ4', 'J94'), '4♦', 'intet hold, færre end 4 klør'),
    ('sv2_sp_maj', H('K4', 'KQ964', 'A73', '842'), '3NT', '12 hp, 5 hjerter og hold'),
    ('sv2_sp_maj', H('84', 'KQ964', 'AK3', '842'), '4♥', '12 hp, intet hold'),
    ('sv2_sp_maj', H('84', 'KQ964', 'A73', '842'), 'Pas', 'invit'),
    ('sv2_sp_3kl', H('84', 'KQ6', 'AKJ32', '842'), '3♠', 'udgangskrav spørger om hold'),
]
for sid, h, forventet, hvorfor in EKS:
    if sid not in K.situationer:
        continue
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden ({hvorfor}) har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden ({hvorfor}) skal kunne stå i {sid}')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid} {hvorfor}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'rubensohl.json')
skal(os.path.exists(sti), 'pools/rubensohl.json findes ikke – kør python3 build_pools.py rubensohl')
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
        skal(regel is not None and M.kald(svar) == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        sit = pulje['situations'][sid]
        skal(h['correct'] in sit['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(sit['calls']) >= 5, f'{sid}: færre end fem meldeknapper')
        skal(h['correct'] != 'X' or sit.get('allowX'), f'{sid}: dobling skal være tilladt')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        minor = sid.endswith(('_2nt', '_3kl')) or sid.startswith('svar_') and h['correct'] in ('2NT', '3♣')
        skal(('parrets aftale' in h['why']) == minor, f'{mærke}: forbeholdet om parrets aftale skal stå ved minoropgaver og kun dér')
        skal(sit['bonus']['correct'] in sit['bonus']['options'], f'{sid}: bonusspørgsmålets svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, bud in SITUATIONER.items():
        vil = {M.kald(b) for b in bud}
        skal(set_meld.get(sid, set()) == vil, f'{sid}: puljen mangler {sorted(vil - set_meld.get(sid, set()))}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'rubensohl']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "rubensohl"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Svarer', 'Åbner'], 'Posten skal have rollerne Svarer og Åbner')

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
    print(f'FEJL ({len(fejl)}):')
    for f in fejl[:40]:
        print(' -', f)
    sys.exit(1)
print('Rubensohl: i orden')
