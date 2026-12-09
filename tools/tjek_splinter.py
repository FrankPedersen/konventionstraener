"""
Accepttest for Splinter-træneren (docs/specs/SPEC-splinter-traener.md).

    python3 tools/tjek_splinter.py            # tjekker puljen mod regelfilen
    python3 tools/tjek_splinter.py --huller   # skriver desuden hullerne i reglerne (200.000 hænder pr. situation)

Tjekker: det nye mål spild(farve), regelfilens opbygning (8 situationer, 3 splintere pr. åbning, cuebid kun under udgang), klassiske
eksempler, at puljen er bygget af regelfilen (13 kort, rigtigt hp, hånden kan stå i situationen, svaret er det, reglerne giver), at hver
melding er med i puljen (261 + 100 ekstra = 268 hænder: 7 pr. melding og 100 ekstra), og at konventionen står i data/konventioner.json.
"""
import json
import os
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402

fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


def hand(s, h, d, c):
    return {'S': s, 'H': h, 'D': d, 'C': c}


# --- Det nye mål: spild(farve) = konge, dame eller knægt uden es --------------------------------------------------
for kort, spild in [([13, 5, 2], True), ([12], True), ([11, 4], True), ([14, 13, 2], False), ([14], False), ([9, 5, 2], False), ([], False)]:
    skal(R.Haand(hand(kort, [14, 10, 4, 3, 2], [9, 6, 5, 4], [8, 7, 3])).spild('S') == spild, f'spild({kort}) skulle være {spild}')
for dårlig in ("spild()", "spild(bridge)"):
    try:
        R.betingelse(dårlig)
        fejl.append(f'Betingelsen skulle give en fejl: {dårlig}')
    except R.RegelFejl:
        pass
skal(R.betingelse('spild(spar) og kontrol(ruder) > 0', {})(R.Haand(hand([13, 2], [9, 8, 5, 4, 3], [14, 6, 5], [7, 6, 4]))), 'spild og kontrol kan kombineres')

# --- Regelfilen ---------------------------------------------------------------------------------------------------
from dealer import splinter as M  # noqa: E402
K = M.K
skal(K.titel == 'Splinter-meldinger (korthedsspring med majorstøtte)', f'Titlen blev {K.titel!r}')
skal(len(K.situationer) == 8, f'Regelfilen har {len(K.situationer)} situationer, ikke 8')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
SPLINTER = {'splinter_over_1hj': ['3♠', '4♣', '4♦'], 'splinter_over_1sp': ['4♣', '4♦', '4♥']}
for sid, bud in SPLINTER.items():
    skal([r['melding'] for r in K.situationer[sid]['regler']] == bud, f'{sid}: splinterne skulle være {bud}')
    skal(K.rolle(sid) == 'Svarer', f'{sid}: rollen skulle være Svarer')
    skal(K.situationer[sid]['forudsaetning'] == 'hp >= 11', f'{sid}: forudsætningen skulle være hp >= 11')
    for r in K.situationer[sid]['regler']:
        skal('(14+ støttepoint)' in r['viser'] and '11–14 hp' in r['viser'], f'{sid} {r["melding"]}: viser skal nævne både hp og støttepoint')
RANG = {'♣': 0, '♦': 1, '♥': 2, '♠': 3}
for sid in K.raekkefoelge:
    if sid in SPLINTER:
        continue
    s = K.situationer[sid]
    fl = K.forloeb(sid)
    major, spring = fl[0][1], fl[2]
    skal(K.rolle(sid) == 'Åbner', f'{sid}: rollen skulle være Åbner')
    skal(s['forudsaetning'] == 'hp >= 11 og hp <= 19 og trumf >= 5', f'{sid}: forkert forudsætning {s["forudsaetning"]!r}')
    meld = [r['melding'] for r in s['regler']]
    udgang = '4' + major
    skal(meld[:2] == [udgang, udgang], f'{sid}: de to første regler skulle være afmelding i {udgang} (minimum og spild)')
    skal(meld[-1] == '4NT', f'{sid}: den sidste regel skulle være 4NT')
    skal(meld.count(udgang) == 2, f'{sid}: kun to afmeldinger i {udgang}, ikke en tredje (ingen fallback)')
    cues = meld[2:-1]
    for c in cues:
        # et cuebid ligger over splinteren og under udgang, og er hverken trumffarven eller den sprungne farve
        skal((4, RANG[c[1]]) > (int(spring[0]), RANG[spring[1]]) and RANG[c[1]] < RANG[major], f'{sid}: {c} er ikke et cuebid under udgang')
        skal(c[1] not in (major, spring[1]), f'{sid}: {c} er trumf eller den sprungne farve')
    skal(cues == sorted(cues, key=lambda c: RANG[c[1]]), f'{sid}: cuebuddene skal stå billigste først')
    for r in s['regler']:
        if r['melding'] in cues:
            f = r['betingelse']
            skal(f.startswith('hp >= 14 og kontrol(') and f.endswith(') > 0'), f'{sid} {r["melding"]}: betingelsen {f!r}')
    skal(s['regler'][1]['betingelse'] == 'hp <= 16 og spild(alfa)', f'{sid}: spildreglen er {s["regler"][1]["betingelse"]!r}')
    skal(s['regler'][0]['betingelse'] == 'hp <= 13', f'{sid}: minimumsreglen er {s["regler"][0]["betingelse"]!r}')
    skal(s['regler'][-1]['betingelse'] == 'hp >= 14', f'{sid}: 4NT skal være hp >= 14')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
# Hænderne skrives som fire tekster (spar, hjerter, ruder, klør): E K D B T 9 … 2
VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# Svarer over 1♥/1♠: 4+ trumf, 11–14 hp, renonce eller singleton
EKS_SVARER = [
    ('splinter_over_1hj', H('5', 'KJ94', 'AQ76', 'K632'), '3♠'),         # singleton spar, 13 hp
    ('splinter_over_1hj', H('KJ52', 'A854', 'KQ62', '3'), '4♣'),         # singleton klør, 13 hp
    ('splinter_over_1hj', H('K52', 'AQ854', '4', 'Q762'), '4♦'),         # singleton ruder, 11 hp
    ('splinter_over_1hj', H('5', 'AK9543', 'AQ7632', ''), '3♠'),          # renonce klør og singleton spar: spar først
    ('splinter_over_1sp', H('AJ85', '3', 'K762', 'QJ62'), '4♥'),         # singleton hjerter, 11 hp
    ('splinter_over_1sp', H('AJ854', 'K63', '7', 'QJ64'), '4♦'),         # singleton ruder, 11 hp
]
for sid, h, forventet in EKS_SVARER:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden {forventet} skal kunne stå i {sid}')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for: 15+ hp (2NT), for få trumf, ingen korthed, under 11 hp (Bergen)
for h in [H('5', 'AQ84', 'AK6', 'KJ632'), H('5', '985', 'AJ6', 'KT6324'), H('95', 'AK84', 'Q762', 'K43'), H('5', '9854', '765', '84322')]:
    skal(sum(len(v) for v in h.values()) == 13, f'Uden-for-hånden {h} har ikke 13 kort')
    skal(K.svar('splinter_over_1hj', R.Haand(h))[0] == 'UDEN FOR', f'{h} skal være uden for splinter_over_1hj')
# Åbner: minimum afmelder, spild afmelder, kontrol cuebidder, ellers 4NT
A = 'aabner_efter_splinter_1hj_3sp'
EKS_AABNER = [
    (A, H('93', 'KQ854', 'A76', 'KJ3'), '4♥', 'minimum, 13 hp'),
    (A, H('K32', 'AQ854', 'A7', 'J63'), '4♥', '14 hp og konge x x i spar er spild: afmelding'),
    (A, H('Q3', 'AQ854', 'AJ7', 'K63'), '4♥', '16 hp og dame x i spar er spild: afmelding'),
    (A, H('932', 'AK854', '7', 'AKJ6'), '4♣', '15 hp, ingen spild i spar og es i klør: cuebid 4♣'),
    (A, H('93', 'AK854', 'AK7', 'Q63'), '4♦', '16 hp, ingen kontrol i klør men es i ruder: cuebid 4♦'),
    (A, H('93', 'AKQ54', 'QJ6', 'QJ3'), '4NT', '15 hp, kun damer og knægte i sidefarverne: ingen kontrol, RKCB'),
    (A, H('K32', 'AQ854', 'AK', 'J63'), '4♦', '17 hp: spild i spar afholder ikke fra slemforsøg; ingen kontrol i klør, es i ruder'),
    ('aabner_efter_splinter_1hj_4ru', H('A32', 'AK854', '65', 'AJ7'), '4NT', 'efter 1♥ – 4♦ er der ikke plads til cuebid under 4♥'),
    ('aabner_efter_splinter_1sp_4hj', H('AK854', '653', 'AJ7', 'A7'), '4NT', 'efter 1♠ – 4♥ er der ikke plads til cuebid under 4♠'),
    ('aabner_efter_splinter_1sp_4kl', H('AK854', 'A53', 'Q65', 'KJ'), '4♥', '1♠ – 4♣: 17 hp, ingen kontrol i ruder, es i hjerter: cuebid 4♥'),
]
for sid, h, forventet, hvorfor in EKS_AABNER:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden ({hvorfor}) har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden ({hvorfor}) skal kunne stå i {sid}')
    skal(K.svar(sid, mål)[0] == forventet, f'{hvorfor}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'splinter.json')
skal(os.path.exists(sti), 'pools/splinter.json findes ikke – kør python3 build_pools.py splinter')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(kald == 24, f'Der skulle være 24 meldinger i alt, der er {kald}')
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
        if sid.startswith('splinter'):
            skal(f'({h["sp"]} støttepoint)' in h['why'], f'{mærke}: forklaringen nævner ikke {h["sp"]} støttepoint')
            skal(h['sp'] >= 14 and 11 <= m.hp <= 14, f'{mærke}: splinter skal have 11–14 hp og mindst 14 støttepoint, har {m.hp} hp og {h["sp"]} sp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
        if not sid.startswith('splinter'):
            skal(11 <= m.hp <= 19 and len(hånd['H' if '1hj' in sid else 'S']) >= 5, f'{mærke}: åbner skal have 11–19 hp og 5+ trumf')
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen ---------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'splinter']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "splinter"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')

# --- Hullerne (kun til information) -----------------------------------------------------------------------------
if '--huller' in sys.argv:
    print('Huller i reglerne (hænder, der kan stå i situationen, men ingen regel passer til), og døde regler:')
    for sid in K.raekkefoelge:
        s2 = K.situationer[sid]
        r = R.huljaeger(K, sid, antal=200000)
        top = sorted(r['huller'].items(), key=lambda x: -x[1])[:5]
        dod = {(sid, s2['regler'][i]['melding']) for i in range(len(s2['regler'])) if i not in r['dækning']}
        skal(dod == {d for d in M.DOEDE if d[0] == sid}, f'{sid}: døde regler {sorted(dod)} er ikke som M.DOEDE')
        print(f"  {sid}: {r['hul_i_alt']} af {r['n']} hænder ({100 * r['hul_i_alt'] / max(1, r['n']):.1f} %)"
              + (' – hyppigst ' + ', '.join(f'{k} ({v})' for k, v in top) if top else '')
              + (f"; døde regler: {', '.join(m for _, m in sorted(dod))}" if dod else ''))
        skal(r['hul_i_alt'] == 0, f'{sid}: {r["hul_i_alt"]} huller')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Splinter: i orden')
