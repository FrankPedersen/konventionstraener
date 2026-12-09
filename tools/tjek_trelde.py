"""
Accepttest for Trelde-træneren (docs/specs/SPEC-trelde-traener.md).

    python3 tools/tjek_trelde.py            # tjekker puljen mod regelfilen
    python3 tools/tjek_trelde.py --huller   # skriver desuden hullerne i reglerne (200.000 hænder pr. situation)

Tjekker: de nye mål i betingelsessproget (kontrol, trekontrol, noeglekort, trumftoppe og navnene trumf og alfa), regelfilens opbygning
(trinene er de næste bud over spørgemeldingen, 6 for Alfa, 3 for Beta og 5 for Gamma), klassiske eksempler (også svar, der lander i
trumffarven), at puljen er bygget af regelfilen (13 kort, rigtigt hp, hånden kan stå i situationen, svaret er det, reglerne giver),
at hver regel undtagen de døde er med i puljen, og at konventionen står i data/konventioner.json.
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


# --- De nye mål ---------------------------------------------------------------------------------------------------
# kontrol: 1 = es eller renonce, 2 = konge eller singleton, 0 = ingen; trekontrol: dame x x (eller længere) eller doubleton
H1 = R.Haand(hand([14, 5, 3], [13, 9, 4, 2], [12, 7, 6], [10, 8, 4, 3]))   # S: es; H: konge; D: dame x x; C: ingen
MAAL = [('S', 1, 0), ('H', 2, 0), ('D', 0, 1), ('C', 0, 0)]
for s, kontrol, tre in MAAL:
    skal(H1.kontrol(s) == kontrol, f'kontrol({s}) skulle være {kontrol}, er {H1.kontrol(s)}')
    skal(H1.trekontrol(s) == tre, f'trekontrol({s}) skulle være {tre}, er {H1.trekontrol(s)}')
H2 = R.Haand(hand([], [14, 7], [13], [12, 11, 8, 6, 5, 4, 3, 2, 10, 9]))   # S: renonce; H: es x; D: singleton konge; C: 10 kort
skal(H2.kontrol('S') == 1 and H2.kontrol('H') == 1 and H2.kontrol('D') == 2, 'Renonce og es er 1. kontrol, singleton er 2. kontrol')
skal(R.Haand(hand([9, 4], [8, 6, 5], [11, 7, 3, 2], [14, 13, 12, 10])).trekontrol('S') == 1, 'Dobbeltton uden bedre kontrol er 3. omgangs kontrol')
skal(R.Haand(hand([12, 4], [8, 6, 5], [11, 7, 3, 2], [14, 13, 12, 10])).trekontrol('S') == 1, 'Dame x er doubleton, altså 3. omgangs kontrol')
skal(R.Haand(hand([13, 4], [8, 6, 5], [11, 7, 3, 2], [14, 13, 12, 10])).trekontrol('S') == 0, 'Konge x er 2. kontrol, ikke 3.')
skal(R.Haand(hand([11, 4, 3], [8, 6, 5], [12, 7, 3, 2], [14, 13, 12, 10])).trekontrol('S') == 0, 'Knægt x x er ingen kontrol')
# noeglekort: esser + konge i trumf; trumftoppe: E, K, D i trumf
H3 = R.Haand(hand([14, 8, 3], [13, 12, 9, 6], [14, 7], [11, 6, 4, 2]))
skal(H3.esser == 2 and H3.noeglekort('H') == 3 and H3.noeglekort('S') == 2, 'noeglekort tæller konge i trumf som es')
skal(H3.trumftoppe('H') == 2 and H3.trumftoppe('S') == 1 and H3.trumftoppe('C') == 0, 'trumftoppe tæller E, K og D')
b = {'trumf': 'H', 'alfa': 'S'}
for t, svar in [("kontrol(alfa) == 1 og noeglekort(trumf) == 3", True), ("trumftoppe(trumf) == 2 og trumf >= 4", True),
                ("kontrol(alfa) == 2", False), ("trekontrol(alfa) == 0 og alfa == 3", True), ("trumf længere end alfa", True)]:
    skal(R.betingelse(t, b)(H3) == svar, f'Betingelsen {t!r} skulle være {svar}')
for dårlig in ("kontrol(trumf) == 1", "kontrol(bridge) == 1", "noeglekort() >= 1", "trumftoppe(alfa)"):
    try:
        R.betingelse(dårlig)
        fejl.append(f'Betingelsen skulle give en fejl uden navne: {dårlig}')
    except R.RegelFejl:
        pass

# --- Regelfilen ---------------------------------------------------------------------------------------------------
from dealer import trelde as M  # noqa: E402
K = M.K
skal(K.titel == 'Trelde-spørgemeldinger (Alfa, Beta og Gamma)', f'Titlen blev {K.titel!r}')
skal(len(K.situationer) == 11, f'Regelfilen har {len(K.situationer)} situationer, ikke 11')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
skal(all(K.rolle(s) == 'Svarer' for s in K.raekkefoelge), 'Alle situationer skal have rollen Svarer')
DEN = ['♣', '♦', '♥', '♠', 'NT']


def trin_efter(bud, n):
    lvl, i, ud = int(bud[0]), DEN.index(bud[1:]), []
    while len(ud) < n:
        i += 1
        if i == 5:
            i, lvl = 0, lvl + 1
        ud.append(f'{lvl}{DEN[i]}')
    return ud


for sid in K.raekkefoelge:
    s = K.situationer[sid]
    fl = K.forloeb(sid)
    kind = sid.split('_')[0]
    antal = {'alfa': 6, 'beta': 2, 'gamma': 5}[kind]
    meld = sorted((r['melding'] for r in s['regler']), key=lambda m: (int(m[0]), DEN.index(m[1:])))
    skal(meld == trin_efter(fl[-3], antal), f'{sid}: trinene skulle være {trin_efter(fl[-3], antal)}, er {meld}')
    skal(len(s['regler']) == antal, f'{sid}: {len(s["regler"])} regler, ikke {antal}')

# Alfa-tabellen (spec, afsnit 2): kontrol i Alfa-farven og antal esser (trumf K tæller)
TABEL = {1: ('== 0', None), 2: ('== 2', '<= 1'), 3: ('== 2', '>= 2'), 4: ('== 1', '<= 1'), 5: ('== 1', '== 2'), 6: ('== 1', '>= 3')}
for sid in K.raekkefoelge:
    if not sid.startswith('alfa'):
        continue
    regler = sorted(K.situationer[sid]['regler'], key=lambda r: (int(r['melding'][0]), DEN.index(r['melding'][1:])))
    for i, r in enumerate(regler, 1):
        k, e = TABEL[i]
        skal(f'kontrol(alfa) {k}' in r['betingelse'] and (e is None or f'noeglekort(trumf) {e}' in r['betingelse']),
             f'{sid}: trin {i} har betingelsen {r["betingelse"]!r}')

# --- Klassiske eksempler (1♥ – 3♥ – 3♠, Alfa i spar, trumf hjerter) -----------------------------------------------------
A = 'alfa_1hj_3sp'
EKS = [
    # (hånd, forventet svar, hvorfor); svareren efter 1♥ – 3♥ har 10–12 hp og 4+ hjerter
    (hand([12, 7, 3], [9, 8, 5, 4], [13, 10, 6], [14, 11, 3]), '3NT', 'dame x x i spar er ingen kontrol: 1. trin'),
    (hand([13, 7, 3], [9, 8, 5, 4], [14, 10, 6], [12, 11, 3]), '4♣', 'konge i spar og ét es (ruder): 2. trin'),
    (hand([13, 7, 3], [13, 8, 5, 4], [14, 6, 2], [9, 7, 3]), '4♦', 'konge i spar, es i ruder og konge i trumf = 2 esser: 3. trin'),
    (hand([14, 7, 3], [9, 8, 5, 4], [12, 11, 2], [13, 7, 3]), '4♥', 'es i spar og ingen andre esser: 4. trin lander i trumffarven'),
    (hand([14, 7, 3], [13, 8, 5, 4], [12, 10, 2], [11, 7, 3]), '4♠', 'es i spar og konge i trumf = 2 esser: 5. trin lander i Alfa-farven'),
    (hand([], [13, 8, 5, 4, 3], [14, 6, 2], [14, 9, 7, 3, 2]), '4NT', 'renonce i spar, 2 esser og konge i trumf = 3: 6. trin'),
    (hand([13], [9, 8, 5, 4], [14, 6, 2, 7], [12, 11, 7, 3]), '4♣', 'singleton konge i spar og ét es (ruder): 2. trin'),
]
for h, forventet, hvorfor in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden ({hvorfor}) har ikke 13 kort')
    skal(K.naar_frem(A, mål), f'Prøvehånden ({hvorfor}) skal kunne stå i {A}')
    skal(K.svar(A, mål)[0] == forventet, f'{hvorfor}: forventede {forventet}, fik {K.svar(A, mål)[0]}')
# Beta (1♥ – 3♥ – 3♠ – 3NT – 4♠): 4NT ingen kontrol, 5♣ 3. omgangs kontrol. Der er kun to trin: 2. omgangs kontrol er nægtet på Alfa 1. trin.
B_INGEN = hand([9, 7, 3], [9, 8, 5, 4], [14, 13, 4], [13, 11, 3])
B_DAME = hand([12, 7, 3], [9, 8, 5, 4], [14, 13, 4], [11, 7, 3])
B_DOBBELT = hand([9, 7], [9, 8, 5, 4], [14, 13, 4, 3], [12, 11, 3])
for h, forventet in ((B_INGEN, '4NT'), (B_DAME, '5♣'), (B_DOBBELT, '5♣')):
    skal(K.naar_frem('beta_1hj', R.Haand(h)), 'Beta-hånden skal have svaret 3NT på Alfa')
    skal(K.svar('beta_1hj', R.Haand(h))[0] == forventet, f'Beta: forventede {forventet}, fik {K.svar("beta_1hj", R.Haand(h))[0]}')
skal(not K.naar_frem('beta_1hj', R.Haand(EKS[1][0])), 'En hånd med 2. kontrol (4♣) kan ikke nå Beta')
# Gamma (1♥ – 3♥ – 3♠ – 4♦ – 4♥): trin 1 4♠ … 5 5♥ (trumffarven på 5-trinnet er det 5. trin)
G = [(hand([13, 7, 3], [9, 8, 5, 4], [14, 6, 2], [14, 7, 3]), '4♠'),         # ingen top i hjerter
     (hand([13, 7, 3], [14, 8, 5, 4], [14, 6, 2], [9, 7, 3]), '4NT'),        # es i hjerter
     (hand([13, 7, 3], [13, 12, 5, 4], [14, 6, 2], [9, 7, 3]), '5♣')]        # to toppe, 4 hjerter
for h, forventet in G:
    mål = R.Haand(h)
    skal(K.naar_frem('gamma_1hj', mål), 'Gamma-prøven skal kunne stå efter Alfa 3♠ og svaret 4♦ (3. trin)')
    skal(K.svar('gamma_1hj', mål)[0] == forventet, f'Gamma: forventede {forventet}, fik {K.svar("gamma_1hj", mål)[0]}')
ER_5 = hand([13, 7, 3], [14, 13, 12, 5, 4], [8, 6, 2], [9, 7])           # alle tre toppe, 5 hjerter
skal(K.naar_frem('gamma_1hj', R.Haand(ER_5)) and K.svar('gamma_1hj', R.Haand(ER_5))[0] == '5♥', 'E K D i trumf skal give 5. trin (5♥)')
# Svarerens hånd efter støtte: 10–12 hp og 4+ trumfer; efter et spring 6–15 hp og 4+ i farven (Franks svar 9. december 2026)
for sid, s in K.situationer.items():
    skal('trumf >= 4' in s['forudsaetning'], f'{sid}: forudsætningen skal kræve 4+ trumfer')
    skal(('hp >= 6 og hp <= 15' if sid.startswith('alfa_spring') else 'hp >= 10 og hp <= 12') in s['forudsaetning'], f'{sid}: forkert styrke i forudsætningen')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'trelde.json')
skal(os.path.exists(sti), 'pools/trelde.json findes ikke – kør python3 build_pools.py trelde')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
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
        skal((sid, svar) not in M.DOEDE, f'{mærke}: svaret {svar} står på listen over døde regler')
        skal(svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        if sid.startswith('beta'):
            skal(m.kontrol(R.NAVN[K.situationer[sid]['alfa']]) == 0, f'{mærke}: Beta kræver ingen kontrol på Alfa')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler'] if (sid, r['melding']) not in M.DOEDE} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen ---------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'trelde']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "trelde"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')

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
print('Trelde: i orden')
