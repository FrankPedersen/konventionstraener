"""
Accepttest for Grundsystem-træneren 2 over 1 (docs/specs/SPEC-grundsystem-nordisk-standard.md).

    python3 tools/tjek_grundsystem_nordisk_standard.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_grundsystem_nordisk_standard.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (2 situationer: svarer over 1♥ og 1♠), meldeforløbene, styrkegrænserne (2M 6–9, 1NT 6–10, ny farve på 2-trinnet 11+,
3M 10–12 med 4+ trumf, 4M 13–15, 2NT 11–12, 3NT 13–15), klassiske eksempler, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation (0 huller, 0 overlap, 0 døde regler),
at modstanderne altid passer, at puljen er bygget af regelfilen, og at konventionen står i data/konventioner.json og har et kort.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import grundsystem_nordisk_standard as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SIDS = ['svarer_1hj', 'svarer_1sp', 'aabner_1hj', 'aabner_1sp', 'aabner_1hj_1sp', 'aabner_1hj_2hj', 'aabner_1sp_2sp', 'svarer2_1hj_1sp_1nt', 'svarer2_1hj_1sp_2hj', 'svarer2_1hj_1sp_2sp', 'svarer2_1hj_1sp_2kl',
        'aabner_1hj_21kl', 'aabner_1hj_21ru', 'aabner_1sp_21kl', 'aabner_1sp_21ru', 'aabner_1sp_21hj', 'aabner_1hj_3hj', 'aabner_1sp_3sp']
skal(K.titel.startswith('Grundsystem'), f'Titlen blev {K.titel!r}')
NYE = {}   # svarers 2. melding efter 1NT, 3M og åbners svar på invit (22. dec 2026)
for o, t in (('1♠', 'sp'), ('1♥', 'hj')):
    for r, nv in (('2♠', '2sp'), ('2♥', '2hj'), ('2♦', '2ru'), ('2♣', '2kl')):
        sid = f'svarer2_1{t}_1nt_{nv}'
        if sid in K.situationer:
            NYE[sid] = (f'{o} - Pas - 1NT - Pas - {r} - Pas - ?', ['Pas'])
NYE['svarer2_1sp_1nt_3sp'] = ('1♠ - Pas - 1NT - Pas - 3♠ - Pas - ?', ['3NT', '4♠', 'Pas'])
NYE['svarer2_1hj_1nt_3hj'] = ('1♥ - Pas - 1NT - Pas - 3♥ - Pas - ?', ['3NT', '4♥', 'Pas'])
NYE['svarer2_1sp_2sp_3sp'] = ('1♠ - Pas - 2♠ - Pas - 3♠ - Pas - ?', ['4♠', 'Pas'])
NYE['svarer2_1hj_2hj_3hj'] = ('1♥ - Pas - 2♥ - Pas - 3♥ - Pas - ?', ['4♥', 'Pas'])
NYE['aabner_1hj_1sp_inv'] = ('1♥ - Pas - 1♠ - Pas - 2♠ - Pas - 3♠ - Pas - ?', ['4♠', 'Pas'])
NYE['aabner_1hj_1sp_2hj_inv'] = ('1♥ - Pas - 1♠ - Pas - 2♥ - Pas - 3♥ - Pas - ?', ['4♥', 'Pas'])
NYE['svarer2_1hj_1sp_2ru'] = ('1♥ - Pas - 1♠ - Pas - 2♦ - Pas - ?', ['4♠', '3♠', '2♠', '3NT', '3♦', '3♣', '2♥', 'Pas'])
# svarers 2. melding efter to over en (22. dec 2026): 28 forløb; meldingerne følger regelfilen, og forløbet tjekkes mod id'et
import re as _re
ZT = {'kl': '♣', 'ru': '♦', 'hj': '♥', 'sp': '♠', 'nt': 'NT'}
for _sid in K.situationer:
    _m = _re.match(r'svarer2_1(hj|sp)_2(kl|ru|hj)_(\d)(kl|ru|hj|sp|nt)$', _sid)
    if _m:
        NYE[_sid] = (f"1{ZT[_m[1]]} - Pas - 2{ZT[_m[2]]} - Pas - {_m[3]}{ZT[_m[4]]} - Pas - ?", list(dict.fromkeys(r['melding'] for r in K.situationer[_sid]['regler'])))
for _sid, _m in (('svarer2_1sp_1nt_2hj', '2♠'), ('svarer2_1sp_1nt_2ru', '2♠'), ('svarer2_1sp_1nt_2kl', '2♠'), ('svarer2_1hj_1nt_2ru', '2♥'), ('svarer2_1hj_1nt_2kl', '2♥')):
    NYE[_sid] = (NYE[_sid][0], [_m, 'Pas'])
NYE['svarer2_1hj_1nt_2sp'] = (NYE['svarer2_1hj_1nt_2sp'][0], ['4♥', '3♥', '3NT', '3♦', '3♣', '2NT'])
for _sid in K.situationer:   # åbners svar på invit og fjerde farve (22. dec 2026); meldingerne følger regelfilen
    if _sid.startswith(('aabner3_', 'aabnerp_', 'svarerj_')):
        NYE[_sid] = (K.situationer[_sid]['forloeb'], list(dict.fromkeys(r['melding'] for r in K.situationer[_sid]['regler'])))
SIDS += list(NYE)
skal(set(K.raekkefoelge) == set(SIDS) and len(K.raekkefoelge) == len(SIDS), f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
FORV = {'svarer_1hj': ['Pas', '2♥', '3♥', '4♥', '1♠', '2♦', '2♣', '1NT', '2NT', '3NT'],
        'svarer_1sp': ['Pas', '2♠', '3♠', '4♠', '2♥', '2♦', '2♣', '1NT', '2NT', '3NT'],
        'aabner_1hj': ['2NT', '4♥', '3♥', '2♥', '3♠', '2♠', '3♦', '3♣', 'Pas', '2♦', '2♣'],
        'aabner_1sp': ['2NT', '4♠', '3♠', '2♠', '3♥', '2♥', '3♦', '3♣', 'Pas', '2♦', '2♣'],
        'aabner_1hj_1sp': ['4♠', '3♠', '2♠', '2NT', '4♥', '3♥', '2♥', '3♦', '3♣', '1NT', '2♦', '2♣'],
        'aabner_1hj_2hj': ['4♥', '3♥', 'Pas'], 'aabner_1sp_2sp': ['4♠', '3♠', 'Pas'],
        'svarer2_1hj_1sp_1nt': ['4♠', '3♠', '2♠', '3NT', '2NT', '2♥', 'Pas'], 'svarer2_1hj_1sp_2hj': ['4♠', '3♠', '2♠', '4♥', '3NT', '3♥', '2NT', 'Pas'],
        'svarer2_1hj_1sp_2sp': ['4♠', '3♠', 'Pas'], 'svarer2_1hj_1sp_2kl': ['4♠', '3♠', '2♠', '3NT', '3♣', '2♦', '2♥', 'Pas'],
        'aabner_1hj_21kl': ['4♥', '3♥', '2♥', '2NT', '3NT', '3♣', '3♠', '2♠', '3♦', '2♦'], 'aabner_1hj_21ru': ['4♥', '3♥', '2♥', '2NT', '3NT', '3♦', '3♠', '2♠', '3♣'],
        'aabner_1sp_21kl': ['4♠', '3♠', '2♠', '2NT', '3NT', '3♣', '3♥', '2♥', '3♦', '2♦'], 'aabner_1sp_21ru': ['4♠', '3♠', '2♠', '2NT', '3NT', '3♦', '3♥', '2♥', '3♣'],
        'aabner_1sp_21hj': ['4♠', '3♠', '2♠', '4♥', '3♥', '2NT', '3NT', '3♦', '3♣'], 'aabner_1hj_3hj': ['4♥', 'Pas'], 'aabner_1sp_3sp': ['4♠', 'Pas']}
FORLOEB = {'svarer_1hj': '1♥ - Pas - ?', 'svarer_1sp': '1♠ - Pas - ?', 'aabner_1hj': '1♥ - Pas - 1NT - Pas - ?', 'aabner_1sp': '1♠ - Pas - 1NT - Pas - ?',
           'aabner_1hj_1sp': '1♥ - Pas - 1♠ - Pas - ?', 'aabner_1hj_2hj': '1♥ - Pas - 2♥ - Pas - ?', 'aabner_1sp_2sp': '1♠ - Pas - 2♠ - Pas - ?',
           'svarer2_1hj_1sp_1nt': '1♥ - Pas - 1♠ - Pas - 1NT - Pas - ?', 'svarer2_1hj_1sp_2hj': '1♥ - Pas - 1♠ - Pas - 2♥ - Pas - ?',
           'svarer2_1hj_1sp_2sp': '1♥ - Pas - 1♠ - Pas - 2♠ - Pas - ?', 'svarer2_1hj_1sp_2kl': '1♥ - Pas - 1♠ - Pas - 2♣ - Pas - ?',
           'aabner_1hj_21kl': '1♥ - Pas - 2♣ - Pas - ?', 'aabner_1hj_21ru': '1♥ - Pas - 2♦ - Pas - ?', 'aabner_1sp_21kl': '1♠ - Pas - 2♣ - Pas - ?',
           'aabner_1sp_21ru': '1♠ - Pas - 2♦ - Pas - ?', 'aabner_1sp_21hj': '1♠ - Pas - 2♥ - Pas - ?', 'aabner_1hj_3hj': '1♥ - Pas - 3♥ - Pas - ?', 'aabner_1sp_3sp': '1♠ - Pas - 3♠ - Pas - ?'}
FORLOEB.update({k: v[0] for k, v in NYE.items()})
FORV.update({k: v[1] for k, v in NYE.items()})
for sid in ('svarer2_1hj_1sp_1nt', 'svarer2_1hj_1sp_2hj', 'svarer2_1hj_1sp_2sp'):
    FORV[sid] += ['3♦', '3♣']
FORV['svarer2_1hj_1sp_1nt'] += ['3♥', '4♥']
for sid in ('svarer2_1hj_1sp_2kl', 'svarer2_1hj_1sp_2ru'):
    FORV[sid] += ['3♥', '4♥']
for sid in SIDS:
    skal(K.situationer[sid]['forloeb'] == FORLOEB[sid], f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == ('Åbner' if sid.startswith('aabner') else 'Svarer'), f'{sid}: forkert rolle')
    kald = list(dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler']))
    skal(sorted(kald) == sorted(FORV[sid]), f'{sid}: meldingerne er {kald}, ikke {FORV[sid]}')
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('svarer_1hj', H('84', 'K752', 'J93', 'T643'), 'Pas'),          # 4 hp
    ('svarer_1hj', H('Q84', 'K752', 'KJ3', 'T63'), '2♥'),           # 9 hp, 4 hjerter
    ('svarer_1hj', H('Q84', 'KJ52', 'KQ3', 'T63'), '3♥'),           # 11 hp, 4 hjerter
    ('svarer_1hj', H('QJ84', 'K2', 'Q953', 'T63'), '1♠'),           # 4 spar
    ('svarer_1hj', H('K4', 'J2', 'AQJ53', 'T743'), '2♦'),           # 11 hp, 5 ruder
    ('svarer_1hj', H('K4', 'J2', 'A43', 'QJ9753'), '2♣'),           # 11 hp, 6 klør
    ('svarer_1hj', H('K4', '82', 'QJ53', 'Q9843'), '1NT'),          # 8 hp, 2 trumf
    ('svarer_1sp', H('K4', 'AJ952', 'K753', '93'), '2♥'),           # 11 hp, 5 hjerter
    ('svarer_1sp', H('K52', 'J2', 'QJ3', 'T9743'), '2♠'),           # 7 hp, 3 spar
    ('svarer_1sp', H('KJ52', 'J2', 'KQ3', 'T974'), '3♠'),           # 10 hp, 4 spar
    ('svarer_1sp', H('K4', 'A2', 'KJ3', 'T97432'), '2♣'),           # 11 hp, 6 klør
    ('svarer_1hj', H('K4', 'T2', 'QJ53', 'Q9843'), '1NT'),          # 10 hp: 1NT er 6–10
    ('svarer_1sp', H('Q4', 'A2', 'K753', 'J9843'), '1NT'),          # 10 hp
    ('svarer_1hj', H('KJ4', 'T2', 'AQ53', 'J964'), '2NT'),          # 11–12 hp, 4-farver i minorerne, ingen major
    ('svarer_1hj', H('AJ4', 'T2', 'AKQ3', 'J964'), '3NT'),          # 15 hp
    ('svarer_1hj', H('AQ4', 'KJ52', 'KQ3', 'T63'), '4♥'),           # 15 hp, 4 hjerter
    ('svarer_1sp', H('T4', 'KQ2', 'AQ53', 'J964'), '2NT'),          # 12 hp, 2 spar
    ('svarer_1sp', H('T4', 'KQ2', 'AQJ3', 'K964'), '3NT'),          # 15 hp
    # svarers hænder, der før var uden for (22. dec 2026)
    ('svarer_1hj', H('Q4', 'KJ2', 'K843', 'Q943'), '3♥'),            # 11 hp, 3 hjerter og doubleton
    ('svarer_1hj', H('A84', 'KJ2', 'QJ3', 'J964'), '2NT'),          # 12 hp, 3 hjerter, 4-3-3-3
    ('svarer_1hj', H('K84', 'KJ2', 'QT3', 'J964'), '2♥'),           # 10 hp, 3 hjerter, 4-3-3-3
    ('svarer_1hj', H('QJ84', 'K52', 'Q53', 'T63'), '2♥'),           # 8 hp, 3 hjerter og 4 spar: støtte først
    ('svarer_1hj', H('84', 'KJ972', 'A3', 'T643'), '3♥'),           # 8 hp, 5 hjerter, 10 htp
    ('svarer_1hj', H('8', 'KJ9752', 'A63', 'T63'), '3♥'),           # 8 hp, 6 hjerter og singleton, 10 htp
    ('svarer_1hj', H('AQ84', 'KJ52', 'AKJ', '63'), '1♠'),           # 18 hp: ny farve først
    ('svarer_1hj', H('A4', 'K52', 'AKJ3', 'KJ63'), '2♣'),           # 19 hp: længste minor (4-4: klør)
    ('svarer_1sp', H('K4', 'KQ52', 'QJ3', 'J964'), '2♥'),           # 12 hp, 4 hjerter
    ('svarer_1sp', H('KQ4', 'A2', 'AKJ53', '963'), '2♦'),           # 17 hp, 5 ruder
    ('svarer2_1hj_1sp_1nt', H('AJ843', 'Q73', 'K2', '954'), '3♥'),  # 10 hp, 3 hjerter, 5 spar
    ('svarer2_1hj_1sp_1nt', H('AKQ84', '73', 'A2', 'KQ43'), '3♣'),  # 18 hp
    ('svarer2_1hj_1sp_2sp', H('AKQ84', '73', 'A2', 'KQ43'), '3♣'),  # 18 hp efter støtte
    ('svarer2_1hj_1sp_2kl', H('AKQ84', '73', 'AQ2', 'K43'), '2♦'),  # 18 hp: fjerde farve
    ('aabner_1hj', H('AQ4', 'AKJ53', 'KQ3', '65'), '2NT'),          # jævn 19 hp
    ('aabner_1hj', H('K84', 'AJ953', 'Q3', 'K65'), 'Pas'),          # jævn 13 hp: 1NT er afvisende, så åbner passer
    ('aabner_1hj', H('84', 'AKQJ53', 'A3', 'K65'), '3♥'),           # 17 hp, 6 hjerter
    ('aabner_1hj', H('AK84', 'AJ953', 'Q3', 'K6'), '2♠'),           # reverse, 17 hp
    ('aabner_1hj', H('AKJ4', 'AKJ53', '3', 'K65'), '3♠'),           # 19 hp, 5-4: spring i ny farve
    ('aabner_1hj', H('84', 'AJ953', 'KJ72', 'K6'), '2♦'),           # 12 hp, 4 ruder
    ('aabner_1hj', H('KJ84', 'AJ953', 'Q3', 'K6'), '2♣'),           # 5-4-2-2, 14 hp: en to-korts klør
    ('aabner_1hj', H('A4', 'AKJ53', 'AKJ3', '65'), '3♦'),           # 20 hp, 5-4
    ('aabner_1sp', H('AKJ53', 'QJ84', 'Q3', 'K6'), '2♥'),           # 5-4-2-2, 16 hp
    ('aabner_1sp', H('AKJ53', 'AQ84', 'K3', 'K6'), '3♥'),           # 20 hp, 5-4
    ('aabner_1sp', H('AKJ53', '3', 'KQ84', 'K64'), '2♦'),           # 16 hp, 4 ruder
    ('aabner_1sp', H('AQJ532', 'K4', 'K63', '65'), '2♠'),           # 13 hp, 6-2
    ('aabner_1sp', H('AKQJ53', '4', 'K63', 'K65'), '3♠'),           # 16 hp, 6 spar
    ('aabner_1sp', H('AJ953', 'K4', 'Q32', 'Q65'), 'Pas'),          # jævn 12 hp
    ('aabner_1hj_1sp', H('AQ84', 'KJ953', 'Q3', '65'), '2♠'),       # 4 spar, 12 hp
    ('aabner_1hj_1sp', H('Q84', 'AJ953', 'K3', 'Q65'), '2♠'),       # 3 spar og 5 hjerter, 12 hp: støtte til 2-trinnet
    ('aabner_1hj_1sp', H('KJ84', 'AKJ53', 'Q3', 'K6'), '4♠'),       # 4 spar, 17 hp, 19 htp
    ('aabner_1hj_1sp', H('KJ84', 'AKJ53', 'AK', '65'), '4♠'),       # 4 spar, 19 hp
    ('aabner_1hj_1sp', H('84', 'AJ953', 'KQ3', 'Q65'), '1NT'),      # jævn 12 hp uden spar-støtte
    ('aabner_1hj_1sp', H('K4', 'AQJ53', 'KQ3', 'K65'), '2NT'),      # jævn 18 hp
    ('aabner_1hj_1sp', H('3', 'AKJ953', 'Q3', 'QJ65'), '2♥'),       # 6 hjerter, 13 hp
    ('aabner_1hj_1sp', H('A4', 'AKJ53', 'AKJ3', '65'), '3♦'),       # 20 hp
    ('aabner_1hj_1sp', H('Q4', 'AJ953', 'KJ72', 'K6'), '2♦'),       # 14 hp, 4 ruder
    ('aabner_1hj_2hj', H('K84', 'AQJ53', '93', 'K82'), 'Pas'),      # 13 hp, 14 htp
    ('aabner_1hj_2hj', H('K4', 'AQJ53', 'Q3', 'K865'), '3♥'),       # 15 hp, 17 htp
    ('aabner_1hj_2hj', H('A4', 'AKJ53', 'Q3', 'K865'), '3♥'),       # 17 hp
    ('aabner_1hj_2hj', H('A4', 'AKQJ3', 'AK32', '65'), '4♥'),        # 21 hp
    ('aabner_1sp_2sp', H('AQJ53', 'K4', 'Q3', 'K865'), '3♠'),      # 15 hp, 17 htp
    ('aabner_1sp_2sp', H('AKJ53', 'K4', 'Q3', 'K865'), '3♠'),       # 16 hp
    ('svarer2_1hj_1sp_1nt', H('KJ843', '2', 'Q73', 'Q954'), 'Pas'),   # 8 hp, 1 hjerte
    ('svarer2_1hj_1sp_1nt', H('KJ84', '92', 'Q73', 'Q954'), '2♥'),    # 8 hp, 2 hjerter: præference
    ('svarer2_1hj_1sp_1nt', H('AJ842', '2', 'K73', 'QJ54'), '2NT'),   # 11 hp
    ('svarer2_1hj_1sp_1nt', H('AQ842', '2', 'K73', 'KJ54'), '3NT'),   # 13 hp
    ('svarer2_1hj_1sp_1nt', H('QJ9842', '2', 'J73', 'Q54'), '2♠'),    # 6 spar, 6 hp
    ('svarer2_1hj_1sp_1nt', H('AKJ842', '2', 'Q73', 'J54'), '3♠'),    # 6 spar, 11 hp
    ('svarer2_1hj_1sp_1nt', H('AKQJ84', '2', 'K73', 'J54'), '4♠'),    # 6 spar, 14 hp
    ('svarer2_1hj_1sp_2hj', H('KJ84', '92', 'Q73', 'Q954'), 'Pas'),   # 8 hp
    ('svarer2_1hj_1sp_2hj', H('AJ84', 'K2', 'Q73', 'J954'), '3♥'),    # 11 hp, 2 hjerter
    ('svarer2_1hj_1sp_2hj', H('AQ84', 'K2', 'K73', 'J954'), '4♥'),    # 13 hp, 2 hjerter
    ('svarer2_1hj_1sp_2hj', H('AJ842', '2', 'K73', 'QJ54'), '2NT'),   # 11 hp, 1 hjerte
    ('svarer2_1hj_1sp_2hj', H('AQ842', '2', 'K73', 'KJ54'), '3NT'),   # 13 hp, 1 hjerte
    ('svarer2_1hj_1sp_2sp', H('KJ84', '92', 'Q73', 'Q954'), 'Pas'),
    ('svarer2_1hj_1sp_2sp', H('AJ84', 'K2', 'Q73', 'J954'), '3♠'),
    ('svarer2_1hj_1sp_2sp', H('AQ84', 'K2', 'K73', 'J954'), '4♠'),
    ('svarer2_1hj_1sp_2kl', H('AJ842', '2', 'K732', 'QJ5'), '3♣'),     # 11 hp, 3 klør
    ('svarer2_1hj_1sp_2kl', H('AJ842', '23', 'K743', 'QJ'), '2♦'),    # 11 hp, fjerde farve
    ('svarer2_1hj_1sp_2kl', H('AQ84', '2', 'KJ973', 'K54'), '2♦'),    # 13 hp, 5 ruder
    ('svarer2_1hj_1sp_2kl', H('AQ842', '2', 'K73', 'KJ54'), '3NT'),
    ('svarer2_1hj_1sp_2kl', H('KJ84', '2', 'Q973', 'Q954'), 'Pas'),
    ('svarer2_1hj_1sp_2kl', H('KJ84', '92', 'Q73', 'Q954'), '2♥'),
    ('aabner_1hj_21kl', H('K84', 'AJ953', 'Q3', 'K65'), '2NT'),       # jævn 13 hp
    ('aabner_1hj_21kl', H('84', 'AKQJ53', 'A3', 'K65'), '3♥'),        # 6 hjerter, 17 hp
    ('aabner_1hj_21kl', H('8', 'AJ953', 'K432', 'KQ5'), '3♣'),        # 12 hp, 3 klør: støtte
    ('aabner_1hj_21kl', H('AK84', 'AJ953', 'Q3', 'K6'), '2♠'),        # reverse, 17 hp
    ('aabner_1hj_21kl', H('84', 'AJ953', 'KJ72', 'K6'), '2♦'),        # 12 hp, 4 ruder
    ('aabner_1hj_21ru', H('84', 'AJ953', 'KJ72', 'K6'), '3♦'),        # 12 hp, 4 ruder: støtte
    ('aabner_1hj_21ru', H('84', 'AJ953', 'Q3', 'KQ72'), '3♣'),        # 12 hp, 4 klør
    ('aabner_1sp_21kl', H('AKJ53', 'QJ84', 'Q3', 'K6'), '2♥'),        # 16 hp, 4 hjerter
    ('aabner_1sp_21hj', H('AJ953', 'Q84', 'K3', 'KJ6'), '3♥'),        # 3 hjerter, 12 hp
    ('aabner_1sp_21hj', H('AKJ53', 'QJ4', 'KQ32', '6'), '4♥'),        # 3 hjerter, 16 hp
    ('aabner_1sp_21hj', H('AJ953', 'K4', 'K32', 'Q65'), '2NT'),       # jævn 12 hp, 2 hjerter
    ('svarer2_1sp_1nt_2hj', H('K4', 'Q2', 'J973', 'Q9854'), '2♠'),     # præference på doubleton
    ('svarer2_1sp_1nt_2hj', H('4', 'K82', 'J973', 'Q9854'), 'Pas'),    # 1 spar
    ('svarer2_1hj_1nt_2sp', H('K84', 'Q2', 'J973', 'Q984'), '3♥'),     # 8 hp, reverse er krav
    ('svarer2_1hj_1nt_2sp', H('K84', 'Q2', 'K973', 'Q984'), '4♥'),     # 10 hp
    ('svarer2_1sp_1nt_3sp', H('4', 'Q82', 'KJ73', 'QJ854'), '3NT'),    # 9 hp, 2 spar
    ('svarer2_1sp_1nt_3sp', H('K4', 'Q2', 'J973', 'Q9854'), '4♠'),     # 8 hp, 9 htp
    ('svarer2_1sp_1nt_3sp', H('K4', 'Q32', 'J73', 'Q9854'), 'Pas'),    # 8 hp uden kortfarvepoint ud over sparen
    ('svarer2_1sp_2sp_3sp', H('J84', 'K2', 'QJ73', 'Q985'), '4♠'),     # 9 hp, 3 spar
    ('svarer2_1sp_2sp_3sp', H('J84', 'K32', 'J73', 'Q985'), 'Pas'),    # 7 hp, 7 htp
    ('svarer2_1sp_2sp_3sp', H('K432', '7', 'Q98732', '85'), '4♠'),     # 5 hp, 8 htp
    ('aabner_1hj_1sp_inv', H('KJ84', 'AJ953', 'AQ', '65'), '4♠'),      # 14 hp, 4 spar
    ('aabner_1hj_1sp_inv', H('KJ4', 'AJ953', 'K43', '65'), 'Pas'),     # 12 hp, 13 htp
    ('aabner_1hj_3hj', H('K4', 'AQJ53', 'Q3', 'K865'), '4♥'),         # 15 hp
    ('aabner_1hj_3hj', H('K84', 'AJ953', 'Q32', 'Q6'), 'Pas'),        # 12 hp, 13 htp
    ('aabner_1sp_3sp', H('AQJ53', 'K4', 'Q3', 'K865'), '4♠'),         # 15 hp
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    if sum(len(v) for v in h.values()) != 13:
        skal(False, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
        continue
    if not K.naar_frem(sid, mål) or K.uden_for(sid, mål):
        skal(False, f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
        continue
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for afgrænsningen: 10+ hp med 3 trumf, 16+ hp, 4 hjerter og 11+ hp uden 5-farve over 1♠, 5-5 i de lavere farver
UDEN = [('svarer2_1hj_1sp_1nt', H('AJ84', '2', 'Q73', 'KJ954')),
        ('aabner_1hj', H('AQJ84', 'AKJ953', '3', 'K')), ('aabner_1hj', H('K84', 'AJ953', 'KQ3', 'Q6')), ('aabner_1sp', H('AK4', 'K3', 'KJ3', 'AJ965')), ('aabner_1hj_2hj', H('AK', 'AKJ53', 'Q32', 'K65')),
        ('svarer_1hj', H('AKJ', 'KQJ432', 'A2', '32'))]
# 16+ hp med 6 trumf og 3-2-2 i siderne har ingen farve at melde
for sid, h in UDEN:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Uden-hånden i {sid} har ikke 13 kort')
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
    # sjældne regler, som stikprøven ikke rammer, tæller kun som døde, hvis regel_sampler heller ikke kan finde en hånd
    dod = [r['melding'] for i, r in enumerate(s['regler']) if i not in daek and M.regel_sampler(sid, r['melding'])() is None]
    skal(not dod, f'{sid}: døde regler {dod}')
    auk = M.auction(sid)
    skal(all(b == 'Pas' for rl, b in auk if rl == 'Modstander'), f'{sid}: modstanderne skal altid passe')
    skal(all(rl in ('Modstander', 'Dig', 'Makker') for rl, _ in auk), f'{sid}: ukendt rolle i meldeforløbet')
    skal(auk[-1][0] == 'Modstander', f'{sid}: sidste melding før ? er modstanderens')
    aab_rl = [rl for rl, b in auk if b in ('1♠', '1♥')][0]
    skal(aab_rl == ('Dig' if sid.startswith('aabner') else 'Makker'), f'{sid}: 1-åbningen står hos {aab_rl}')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne')
    skal(len(M.SITUATIONS[sid]['calls']) >= 4, f'{sid}: mindre end fire meldeknapper')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Styrkegrænserne: ingen hånd i stikprøven bryder dem -----------------------------------------------------------
for sid in [x for x in K.raekkefoelge if x.startswith('svarer_')]:
    m = sid.split('_')[1]
    sym = '♥' if m == '1hj' else '♠'
    trumf = 'H' if m == '1hj' else 'S'
    base = M.sampler_for(sid)
    for _ in range(3000):
        hand, hp, sp = base()
        h = R.Haand(hand)
        melding = K.svar(sid, h)[0]
        n = len(hand[trumf])
        sider = [len(v) for f, v in hand.items() if f != trumf]
        htp = hp + sum(3 - x for x in sider if x < 3)
        flad = min(sider) >= 3
        if melding == 'Pas':
            skal(hp <= 5 and (n <= 2 or htp <= 5), f'{sid}: Pas med {hp} hp og {n} trumf')
        elif melding == '2' + sym:
            skal((n == 3 and ((hp <= 9 and htp >= 6) or (hp == 10 and flad))) or (n >= 4 and hp <= 9 and 6 <= htp <= 9), f'{sid}: {melding} med {hp} hp, {htp} htp og {n} trumf')
        elif melding == '3' + sym:
            skal((n >= 4 and hp <= 12 and 10 <= htp <= 12) or (n == 3 and 10 <= hp <= 12 and not flad), f'{sid}: {melding} med {hp} hp, {htp} htp og {n} trumf')
        elif melding == '4' + sym:
            skal(n >= 4 and (13 <= hp <= 15 or htp >= 13), f'{sid}: {melding} med {hp} hp, {htp} htp og {n} trumf')
        elif melding == '1NT':
            skal(6 <= hp <= 10 and n <= 2, f'{sid}: 1NT med {hp} hp og {n} trumf')
        elif melding in ('2NT', '3NT'):
            sans = len(hand['S' if sym == '♥' else 'H']) <= 3 and len(hand['D']) <= 4 and len(hand['C']) <= 4
            skal((melding == '2NT' and 11 <= hp <= 12 and sans and (n <= 2 or (n == 3 and flad))) or (melding == '3NT' and 13 <= hp <= 15 and sans and n <= 2), f'{sid}: {melding} med {hp} hp og {n} trumf')
        elif melding == '1♠':
            skal(hp >= 6 and len(hand['S']) >= 4, f'{sid}: 1♠ med {hp} hp')
        else:
            mindst = {'2♣': 3, '2♦': 3, '2♥': 4}[melding]
            skal(hp >= 11 and len(hand[{'2♣': 'C', '2♦': 'D', '2♥': 'H'}[melding]]) >= mindst, f'{sid}: {melding} med {hp} hp')

# --- Åbners grænser: ingen hånd i stikprøven bryder dem ------------------------------------------------------------
for sid in [x for x in K.raekkefoelge if x.startswith('aabner') and not x.startswith(('aabner3_', 'aabnerp_'))]:
    base = M.sampler_for(sid)
    for _ in range(3000):
        hand, hp, sp = base()
        h = R.Haand(hand)
        melding = K.svar(sid, h)[0]
        if melding == '2NT':
            skal(h.jaevn and ((hp <= 14) if '_21' in sid else (18 <= hp <= 19)), f'{sid}: 2NT med {hp} hp')
        tr = 'H' if '_1hj' in sid else 'S'
        htp = hp + sum(3 - len(v) for f, v in hand.items() if f != tr and len(v) < 3)
        if sid.endswith('_inv'):
            continue
        if sid.endswith(('3hj', '3sp')):
            skal((htp >= 14) == (melding[0] == '4'), f'{sid}: {melding} med {htp} htp')
            continue
        if melding == 'Pas' and not sid.endswith(('2hj', '2sp')):
            skal(h.jaevn and hp <= 14, f'{sid}: Pas med {hp} hp efter 1NT')
        if sid.endswith(('2hj', '2sp')):
            skal({'Pas': htp <= 16, '3♥': 17 <= htp <= 19, '3♠': 17 <= htp <= 19, '4♥': htp >= 20, '4♠': htp >= 20}[melding], f'{sid}: {melding} med {htp} htp')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'grundsystem-nordisk-standard.json')
skal(os.path.exists(sti), 'pools/grundsystem-nordisk-standard.json findes ikke – kør python3 build_pools.py grundsystem-nordisk-standard')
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
post = [k for k in liste if k['id'] == 'grundsystem-nordisk-standard']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "grundsystem-nordisk-standard"')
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
        print(f"    andel uden for: {r['andel_uden_for']:.0%}")
        f = R.huljaeger_fuld(K, sid)
        print(f"    alle fordelinger og hp: {f['par']} par, heraf {f['uden_for']} uden for, {len(f['huller'])} huller, {len(f['overlap'])} overlap")
        skal(not f['huller'] and not f['overlap'], f"{sid}: huller {f['huller'][:3]} eller overlap {f['overlap'][:3]} i fordeling × hp")

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Grundsystem Nordisk Standard: i orden')
