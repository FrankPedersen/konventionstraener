"""
Accepttest for Grundsystem-træneren Præcisionsklør (docs/specs/SPEC-grundsystem-praecisionskloer.md).

    python3 tools/tjek_grundsystem_praecisionskloer.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_grundsystem_praecisionskloer.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (1 situation: åbningsvalget som 1. hånd), styrkegrænserne (1♣ 16+ hp; 2NT jævn 22–24; 1NT jævn 13–15; 1♥/1♠ 11–15 hp og 5+ kort; 2♦ 0–1 ruder i de fire
fordelinger; 2♣ 6+ klør eller 5 klør med 4-korts major og 2+ ruder; svag to 6–10 hp og 6+ kort; Pas højst 10 hp), klassiske eksempler, 10.000 genererede hænder og 200.000 tilfældige hænder
(0 huller, 0 overlap, 0 døde regler), at puljen er bygget af regelfilen, og at konventionen står i data/konventioner.json og har et kort.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import grundsystem_praecisionskloer as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SIDS = ['aabning', 'svar_1kl', 'svar_1hj', 'svar_1sp']
skal(K.titel.startswith('Grundsystem'), f'Titlen blev {K.titel!r}')
skal(set(SIDS) <= set(K.raekkefoelge) and len(K.raekkefoelge) == 36, f'{len(K.raekkefoelge)} situationer (36 ventet)')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
FORV = {'aabning': ['1♣', '2NT', '1NT', '1♠', '1♥', '2♦', '2♣', '1♦', '2♠', '2♥', 'Pas'],
        'svar_1kl': ['1♦', '2♠', '2♥', '1NT', '2NT', '3NT', '1♠', '1♥', '2♦', '2♣'],
        'svar_1hj': ['2♠', '2NT', '3♠', '4♣', '4♦', '3♥', '3NT', '1♠', '2♦', '2♣', '2♥', '1NT', 'Pas'],
        'svar_1sp': ['2NT', '4♥', '4♣', '4♦', '3♠', '3NT', '2♥', '2♦', '2♣', '2♠', '1NT', 'Pas']}
for sid in SIDS:
    skal(K.situationer[sid]['forloeb'] == {'aabning': '?', 'svar_1kl': '1♣ - Pas - ?', 'svar_1hj': '1♥ - Pas - ?', 'svar_1sp': '1♠ - Pas - ?'}[sid], f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == ('Åbner' if sid == 'aabning' else 'Svarer'), f'{sid}: forkert rolle')
    kald = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(kald == FORV[sid], f'{sid}: meldingerne er {kald}, ikke {FORV[sid]}')
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')

for sid in K.raekkefoelge:
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')
    skal(K.rolle(sid) == ('Åbner' if sid == 'aabning' or sid.startswith('aa') else 'Svarer'), f'{sid}: forkert rolle')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('aabning', H('K4', 'AQ2', 'AKJ3', 'QT97'), '1♣'),     # 18 hp
    ('aabning', H('AK4', 'KJ2', 'AQJ3', 'K96'), '1♣'),     # 21 hp jævn: 1♣, ikke 2NT
    ('aabning', H('AKQ', 'KJ2', 'KJ73', 'AQ6'), '2NT'),    # 23 hp jævn
    ('aabning', H('AQ4', 'J92', 'KJ73', 'KT6'), '1NT'),    # 14 hp jævn
    ('aabning', H('KQ972', 'AJ2', 'K7', 'T96'), '1NT'),   # 13 hp jævn med 5 spar
    ('aabning', H('KQJ72', 'A842', 'K7', '63'), '1♠'),     # 5 spar, 14 hp
    ('aabning', H('K8', 'KQJ72', 'A743', 'Q6'), '1♥'),     # 5 hjerter, 15 hp
    ('aabning', H('KQ84', 'AJ72', '6', 'K973'), '2♦'),     # 4-4-1-4
    ('aabning', H('KQ84', 'AJ72', '', 'K9732'), '2♦'),     # 4-4-0-5
    ('aabning', H('KQ84', 'AJ7', '6', 'K9732'), '2♦'),     # 4-3-1-5 går i 2♦, ikke 2♣
    ('aabning', H('KQ6', 'AJ7', '8', 'K97432'), '2♣'),    # 6 klør
    ('aabning', H('K984', 'A', 'T63', 'KQ972'), '2♣'),    # 5 klør + 4 spar
    ('aabning', H('K84', 'Q92', 'KJ73', 'QJ6'), '1♦'),     # 12 hp jævn: 1♦
    ('aabning', H('K8', 'Q9', 'AQJ73', 'KT62'), '1♦'),     # 5 ruder
    ('aabning', H('KJ9872', '62', 'Q73', '96'), '2♠'),     # 6 spar, 6 hp
    ('aabning', H('K84', 'Q92', 'J73', 'QJ62'), 'Pas'),    # 6 hp
]
EKS += [
    ('svar_1kl', H('J84', 'T92', 'Q73', 'J962'), '1♦'),     # 4 hp
    ('svar_1kl', H('K84', 'T9', 'Q73', 'J9632'), '1♦'),     # 6 hp, 5 klør: kun 4–7 hp: 1♦
    ('svar_1kl', H('KJ9872', '62', 'Q73', '96'), '2♠'),     # 6 hp, 6 spar
    ('svar_1kl', H('62', 'KJ9872', 'Q73', '96'), '2♥'),     # 6 hp, 6 hjerter
    ('svar_1kl', H('K84', 'Q92', 'KJ73', 'J62'), '1NT'),    # 10 hp jævn
    ('svar_1kl', H('K84', 'AQ2', 'QJ73', 'J62'), '2NT'),    # 12 hp jævn
    ('svar_1kl', H('AK4', 'AQ2', 'KJ73', 'Q62'), '2NT'),    # 17 hp jævn
    ('svar_1kl', H('AK4', 'Q92', 'KJ73', 'J62'), '3NT'),    # 14 hp jævn
    ('svar_1kl', H('KQ984', 'Q92', 'K7', 'J62'), '1♠'),    # 5 spar, 11 hp (5332: 5-farve)
    ('svar_1kl', H('K84', 'AQ982', 'J73', 'K6'), '1♥'),     # 5 hjerter
    ('svar_1kl', H('K84', 'Q9', 'AQJ73', 'K62'), '2♦'),     # 5 ruder
    ('svar_1kl', H('K84', 'Q9', 'K73', 'AQJ62'), '2♣'),    # 5 klør
]
EKS = [e for e in EKS if e[2]]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    if sum(len(v) for v in h.values()) != 13:
        skal(False, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
        continue
    if not K.naar_frem(sid, mål) or K.uden_for(sid, mål):
        skal(False, f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
        continue
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

EKS_FORT = [
    ('aa_1kl_1ru', H('AQ4', 'KJ2', 'KJ73', 'KT6'), '1NT'),          # jævn 17 hp
    ('aa_1kl_1ru', H('AKJ54', 'K92', 'KQ3', '92'), '1♠'),           # 16 hp, 5 spar
    ('aa_1kl_1ru', H('AKJ54', 'AK2', 'AQJ5', '2'), '2♠'),           # 22 hp, 5 spar
    ('aa_1kl_1ru', H('A4', 'K92', 'AKJ73', 'Q62'), '1NT'),          # 17 hp 5-3-3-2 med ruder: jævn
    ('aa_1kl_1ru', H('A4', 'K92', 'AKJ732', 'Q6'), '2♦'),           # 17 hp, 6 ruder
    ('sv2_1kl_1ru_1sp', H('K52', 'Q74', 'Q863', '974'), '3♠'),      # 7 hp og 3 spar
    ('sv2_1kl_1ru_1nt', H('J9742', '63', 'Q84', '952'), '2♥'),      # overføring til spar
]
for sid, h, forventet in EKS_FORT:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål) and not K.uden_for(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    if K.naar_frem(sid, mål) and not K.uden_for(sid, mål):
        skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- Svar på 1♥ og 1♠ (docs/specs/SPEC-praecision-svar-1m.md) ------------------------------------------------------------
EKS += [
    ('svar_1hj', H('J84', 'T92', 'Q73', 'J962'), 'Pas'),         # 4 hp
    ('svar_1hj', H('KJ9872', '62', 'Q73', '96'), '2♠'),          # 6 hp, 6 spar, 2 hjerter
    ('svar_1hj', H('K84', 'Q92', 'KJ73', 'J62'), '2♥'),          # 10 hp, 3 hjerter
    ('svar_1hj', H('K84', 'QJ92', 'KJ7', 'T62'), '3♥'),          # 10 hp, 4 hjerter: 3♥ og ikke 2♥
    ('svar_1hj', H('K84', 'T9', 'KJ73', 'QJ62'), '1NT'),         # 10 hp, 2 hjerter
    ('svar_1hj', H('KJ4', 'AQ92', 'KJ7', 'Q62'), '2NT'),         # 16 hp, 4 hjerter, ingen korthed: Jacoby
    ('svar_1hj', H('4', 'AQ92', 'KJ75', 'QJ62'), '3♠'),          # splinter i spar
    ('svar_1hj', H('A84', 'AQ92', '5', 'KJ762'), '4♦'),          # splinter i ruder
    ('svar_1hj', H('A84', 'AQ92', 'KJ762', '5'), '4♣'),          # splinter i klør
    ('svar_1hj', H('A4', '92', 'KQ763', 'AKJ2'), '2♦'),          # 17 hp, 5 ruder
    ('svar_1hj', H('A4', '92', 'KJ73', 'AKJ62'), '2♣'),          # 5 klør, 14 hp
    ('svar_1hj', H('AQ84', 'T9', 'KJ73', 'QJ6'), '1♠'),          # 13 hp, 4 spar, 2 hjerter
    ('svar_1sp', H('9842', 'T92', 'J73', '962'), 'Pas'),
    ('svar_1sp', H('K84', 'Q92', 'KJ73', 'J62'), '2♠'),          # 3 spar, 10 hp
    ('svar_1sp', H('QJ84', 'K92', 'KJ7', 'T62'), '3♠'),          # 4 spar, 10 hp
    ('svar_1sp', H('AQ84', 'KJ92', 'KJ7', '62'), '2NT'),         # 14 hp, 4 spar, ingen korthed
    ('svar_1sp', H('AJ4', 'KJ92', 'KJ7', 'Q62'), '3NT'),         # 3 spar, 4-3-3-3, 15 hp
    ('svar_1sp', H('A4', 'KJ762', 'Q73', 'KJ6'), '2♥'),          # 5 hjerter, 2 spar, 14 hp
    ('svar_1sp', H('AQ84', 'KJ92', '5', 'KJ76'), '4♦'),          # splinter
    ('svar_1sp', H('AQ84', '5', 'KJ92', 'KJ76'), '4♥'),          # splinter i hjerter
    ('svar_1sp', H('AQ84', 'KJ76', 'KJ92', '5'), '4♣'),          # splinter i klør
    ('svar_1sp', H('K84', 'T9', 'KJ73', 'QJ62'), '2♠'),
    ('svar_1sp', H('K4', 'T9', 'KJ73', 'QJ962'), '1NT'),         # 2 spar, 10 hp
]
# Uden for afgrænsningen: 5-5 i majorerne, 5 major med 6 klør, 6 spar med 5 hjerter (6–10 hp), 6 spar under 6 hp, 7 ruder under 11 hp
UDEN = [('svar_1kl', H('KQ84', 'AJ72', 'K973', '6')), ('svar_1kl', H('KQ84', 'AJ72', '6', 'K973')), ('svar_1kl', H('K4', '82', 'QJ98532', '64')), ('svar_1kl', H('QJ8752', 'K98752', '2', '')),
        ('svar_1kl', H('KQ872', 'AJ872', '6', 'K9')), ('svar_1kl', H('K4', '8', 'QJ853', 'AK642')), ('aabning', H('KQJ72', 'AQ872', 'K7', '6')), ('aabning', H('KQJ72', 'A', 'K', 'Q96432')),
        ('aabning', H('KQJ872', 'K8765', '23', '')), ('aabning', H('J98752', '82', 'K7', '643')),
        ('aabning', H('K4', '82', 'QJ98532', '64')),
        ('svar_1hj', H('84', 'K92', 'AQJ7', 'KQ62')),       # 3 hjerter, 11–12 hp: uden for
        ('svar_1hj', H('KQ4', 'Q92', 'KJ73', 'T62')),  # 3 hjerter, 11 hp
        ('svar_1hj', H('QJ84', 'K92', 'KJ7', 'T62')),       # 4 spar og 3 hjerter, 8–12 hp
        ('svar_1hj', H('84', 'KJ3', 'AQJ9', 'KQ62')),
        ('svar_1sp', H('K84', 'Q92', 'KJ73', 'QJ6')),       # 3 spar, 12 hp: uden for
        ('svar_1sp', H('A4', 'KQJ6', 'KJ73', 'Q62')),       # 2 spar, 4-4 i hjerter og ruder, 15 hp: uden for (uafgjort)
        ('svar_1sp', H('J4', 'KQJ6', 'AQ7', '8762'))]
for sid, h in UDEN:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Uden-hånden i {sid} har ikke 13 kort')
    skal(not K.naar_frem(sid, mål) or K.uden_for(sid, mål), f'{sid}: hånden (hp {mål.hp}) skulle være uden for')

# --- Genererede hænder pr. situation (10.000 i de 4 første og åbners 2. melding, 500 i resten): 0 huller, 0 overlap, 0 døde regler; modstanderne passer -------------------
random.seed(7)
for sid in K.raekkefoelge:
    s = K.situationer[sid]
    base = M.sampler_for(sid)
    n = hul = overlap = 0
    daek = {}
    mange = 10000 if sid in SIDS or sid == 'aa_1kl_1ru' else 500
    while n < mange:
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
    # sjældne meldinger kan mangle i 500 trukne hænder: så trækkes der målrettet efter reglen
    dod = [r['melding'] for i, r in enumerate(s['regler']) if i not in daek and K.svar(sid, R.Haand(M.regel_sampler(sid, r['melding'])()[0]))[1] is not r]
    skal(not dod, f'{sid}: døde regler {dod}')
    auk = M.auction(sid)
    skal(all(b == 'Pas' for rl, b in auk if rl == 'Modstander'), f'{sid}: modstanderne skal altid passe')
    skal(all(rl in ('Modstander', 'Dig', 'Makker') for rl, _ in auk), f'{sid}: ukendt rolle i meldeforløbet')
    if sid == 'aabning':
        skal(auk == [], f'{sid}: åbningen har intet meldeforløb før ?')
    elif sid in SIDS:
        skal(auk == [['Makker', {'svar_1kl': '1♣', 'svar_1hj': '1♥', 'svar_1sp': '1♠'}[sid]], ['Modstander', 'Pas']], f'{sid}: forkert meldeforløb før ?')
    else:
        skal(auk[-1][0] == 'Modstander', f'{sid}: sidste melding før ? er modstanderens')
        aab_rl = [rl for rl, b in auk if b == '1♣'][0]
        skal(aab_rl == ('Dig' if K.rolle(sid) == 'Åbner' else 'Makker'), f'{sid}: 1♣ står hos {aab_rl}')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne')
    skal(len(M.SITUATIONS[sid]['calls']) >= 4, f'{sid}: mindre end fire meldeknapper')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Styrkegrænserne: ingen hånd i stikprøven bryder dem -----------------------------------------------------------
base = M.sampler_for('aabning')
for _ in range(5000):
    hand, hp, sp = base()
    h = R.Haand(hand)
    melding = K.svar('aabning', h)[0]
    lens = {s: len(hand[s]) for s in 'SHDC'}
    if melding == 'Pas':
        skal(hp <= 10 and lens['S'] <= 5 and lens['H'] <= 5 or hp <= 5, f'Pas med {hp} hp')
    elif melding == '1NT':
        skal(13 <= hp <= 15 and h.jaevn, f'1NT med {hp} hp')
    elif melding == '2NT':
        skal(22 <= hp <= 24 and h.jaevn, f'2NT med {hp} hp')
    elif melding == '1♣':
        skal(hp >= 16 and not (h.jaevn and 22 <= hp <= 24), f'1♣ med {hp} hp')
    elif melding == '2♦':
        skal(11 <= hp <= 15 and lens['D'] <= 1 and lens['S'] <= 4 and lens['H'] <= 4 and lens['C'] <= 5, f'2♦ med {hp} hp')
    elif melding == '2♣':
        skal(11 <= hp <= 15 and lens['S'] <= 4 and lens['H'] <= 4 and (lens['C'] >= 6 or (lens['C'] == 5 and max(lens['S'], lens['H']) == 4 and lens['D'] >= 2)), f'2♣ med {hp} hp')
    elif melding == '1♦':
        skal(11 <= hp <= 15 and lens['D'] >= 2 and max(lens['S'], lens['H']) <= 4, f'1♦ med {hp} hp')
    elif melding in ('2♠', '2♥'):
        skal(6 <= hp <= 10 and lens['S' if melding == '2♠' else 'H'] >= 6, f'{melding} med {hp} hp')
    else:
        skal(11 <= hp <= 15 and lens['S' if melding == '1♠' else 'H'] >= 5, f'{melding} med {hp} hp')

base = M.sampler_for('svar_1kl')
for _ in range(5000):
    hand, hp, sp = base()
    h = R.Haand(hand)
    melding = K.svar('svar_1kl', h)[0]
    lens = {s: len(hand[s]) for s in 'SHDC'}
    fem = max(lens.values()) >= 5
    if melding == '1♦':
        skal(hp <= 7 and not (hp >= 4 and max(lens['S'], lens['H']) >= 6), f'1♦ med {hp} hp')
    elif melding in ('2♠', '2♥'):
        skal(4 <= hp <= 7 and lens['S' if melding == '2♠' else 'H'] >= 6, f'{melding} med {hp} hp')
    elif melding in ('1NT', '2NT', '3NT'):
        skal(h.jaevn and not fem, f'{melding} uden jævn hånd uden 5-farve')
        ok = {'1NT': 8 <= hp <= 10, '2NT': 11 <= hp <= 13 or hp >= 16, '3NT': 14 <= hp <= 15}[melding]
        skal(ok, f'{melding} med {hp} hp')
    elif melding in ('1♠', '1♥'):
        skal(hp >= 8 and lens['S' if melding == '1♠' else 'H'] >= 5, f'{melding} med {hp} hp')
    else:
        skal(hp >= 8 and max(lens['S'], lens['H']) <= 4 and lens['D' if melding == '2♦' else 'C'] >= 5, f'{melding} med {hp} hp')


# Svar på 1♥ og 1♠: grænserne i SPEC-praecision-svar-1m.md
for sid, M_, A_ in (('svar_1hj', 'H', 'S'), ('svar_1sp', 'S', 'H')):
    base = M.sampler_for(sid)
    for _ in range(5000):
        hand, hp, sp = base()
        h = R.Haand(hand)
        melding = K.svar(sid, h)[0]
        lens = {x: len(hand[x]) for x in 'SHDC'}
        t = lens[M_]
        trumf = '♥' if M_ == 'H' else '♠'
        if melding == 'Pas':
            skal(hp <= 7 and t <= 4, f'{sid}: Pas med {hp} hp')
        elif melding == f'2{trumf}' and trumf == melding[1]:
            skal(8 <= hp <= 10 and t >= 3 and not (t >= 4 and hp >= 10), f'{sid}: 2{trumf} med {hp} hp og {t} trumf')
        elif melding == f'3{trumf}':
            skal(10 <= hp <= 12 and t >= 4, f'{sid}: 3{trumf} med {hp} hp og {t} trumf')
        elif melding == '3NT':
            skal(13 <= hp <= 15 and t == 3 and h.jaevn and max(lens.values()) <= 4, f'{sid}: 3NT med {hp} hp')
        elif melding == '2NT':
            skal(hp >= 13 and t >= 4 and min(lens.values()) >= 2, f'{sid}: 2NT med {hp} hp')
        elif melding == '1NT':
            skal(8 <= hp <= 12 and t <= 2 and lens['S' if M_ == 'H' else 'H'] <= 3 or (sid == 'svar_1sp' and 8 <= hp <= 12 and t <= 2), f'{sid}: 1NT med {hp} hp')
        elif melding == '1♠':
            skal(hp >= 8 and lens['S'] >= 4, f'{sid}: 1♠ med {hp} hp')
        elif melding in ('2♣', '2♦', '2♥') and not (sid == 'svar_1hj' and melding == '2♥') and not (sid == 'svar_1sp' and melding == '2♠'):
            skal(hp >= 12 and t <= 3, f'{sid}: {melding} (to over en) med {hp} hp')
        elif melding == '2♠' and sid == 'svar_1hj':
            skal(hp <= 9 and lens['S'] >= 6 and t <= 2, f'{sid}: 2♠ med {hp} hp')
        elif melding in ('3♠', '4♣', '4♦', '4♥'):
            skal(hp >= 13 and t >= 4, f'{sid}: splinter {melding} med {hp} hp')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'grundsystem-praecisionskloer.json')
skal(os.path.exists(sti), 'pools/grundsystem-praecisionskloer.json findes ikke – kør python3 build_pools.py grundsystem-praecisionskloer')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) * M.per_call(sid) for sid, s in K.situationer.items())
    skal(len(pulje['hands']) == kald + 100, f'Puljen har {len(pulje["hands"])} hænder, ikke {kald + 100} (7, 4 eller 2 pr. melding og 100 ekstra)')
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
post = [k for k in liste if k['id'] == 'grundsystem-praecisionskloer']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "grundsystem-praecisionskloer"')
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
print('Grundsystem Præcisionsklør: i orden')
