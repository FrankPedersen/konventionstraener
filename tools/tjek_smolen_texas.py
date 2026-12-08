"""
Accepttest for Smolen & Texas Transfer-træneren (docs/specs/SPEC-smolen-texas-traener.md).

    python3 tools/tjek_smolen_texas.py            # tjekker puljen mod regelfilen
    python3 tools/tjek_smolen_texas.py --huller   # skriver desuden hullerne i reglerne (200.000 hænder pr. situation)

Tjekker: Franks to accepttests (Smolen 3♥ og Texas 4♦), betingelsessproget (små sandhedstest), at regelfilen kan læses og kun har de kendte løse ender,
at puljen er bygget af regelfilen (hver hånd har 13 kort, rigtigt hp, kan stå i situationen og har det svar, reglerne
giver), at hver regel er med i puljen, og at konventionen står i data/konventioner.json.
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


# --- Betingelsessproget -----------------------------------------------------------------------------------------
H1 = R.Haand(hand([14, 13, 5, 3, 2], [12, 4, 3], [7, 6], [8, 4, 2]))        # 5-3-2-3, 4+3+2 = 9 hp... ikke jævn: 5332 er jævn
SANDT = [
    ("hp >= 9 og hp <= 9", H1), ("jævn", H1), ("spar >= 5 og hjerter == 3", H1), ("ikke (kloer længere end spar)", H1),
    ("spar længere end hjerter", H1), ("toppe(spar) >= 2", H1), ("stop(spar) og stop(hjerter)", H1),
    ("enten (hp >= 20) eller (spar >= 5)", H1), ("hp >= 20 eller (spar >= 5 og ikke (hjerter >= 4))", H1),
]
FALSK = [("hp >= 10", H1), ("ikke jævn", H1), ("stop(ruder)", H1), ("toppe(hjerter) >= 2", H1),
         ("hp >= 20 eller spar >= 6", H1), ("hjerter længere end spar", H1)]
for t, h in SANDT:
    skal(R.betingelse(t)(h), f'Betingelsen skulle være sand: {t}')
for t, h in FALSK:
    skal(not R.betingelse(t)(h), f'Betingelsen skulle være falsk: {t}')
for dårlig in ("hp >=", "bridge >= 3", "hp >= 8 og (spar >= 4", "spar længere hjerter"):
    try:
        R.betingelse(dårlig)
        fejl.append(f'Betingelsen skulle give en fejl: {dårlig}')
    except R.RegelFejl:
        pass

# --- Regelfilen ---------------------------------------------------------------------------------------------------
from dealer import smolen_texas as M  # noqa: E402
K = M.K
skal(K.titel == 'Smolen & Texas Transfer', f'Titlen blev {K.titel!r}')
skal(len(K.situationer) == 7, f'Regelfilen har {len(K.situationer)} situationer, ikke 7')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
skal([K.rolle(s) for s in K.raekkefoelge] == ['Svarer', 'Åbner', 'Åbner', 'Åbner', 'Svarer', 'Åbner', 'Åbner'],
     'Rollerne i situationerne blev forkerte')

# --- Franks accepttests -------------------------------------------------------------------------------------------
# 1NT – 2♣ – 2♦ – 3♥ viser 5♠ + 4♥ (10+ hp); åbner melder 4♠ med 3 spar og 3NT med 2 spar.
SMOLEN = hand([14, 13, 9, 7, 4], [13, 8, 5, 3], [12, 2], [8, 3])            # 5♠ 4♥, 12 hp
skal(R.Haand(SMOLEN).hp == 12, 'Prøvehånden til Smolen skulle have 12 hp')
skal(K.svar('svarer_over_1nt_smolen_texas', SMOLEN)[0] == '2♣', 'Smolen-hånden skal melde Stayman 2♣ først')
skal(K.naar_frem('svarer_smolen_efter_2ru', SMOLEN), 'Smolen-hånden skal kunne stå efter 2♣ – 2♦')
skal(K.svar('svarer_smolen_efter_2ru', SMOLEN)[0] == '3♥', '5♠ + 4♥ og 12 hp skal melde 3♥ efter 2♣ – 2♦')
for sid, (m, t) in {'svarer_smolen_efter_2ru': ('3♥', 'hp >= 10 og spar >= 5 og hjerter == 4')}.items():
    skal(any(r['melding'] == m and r['betingelse'] == t for r in K.situationer[sid]['regler']), '3♥ skal kræve 10+ hp, 5+ spar og præcis 4 hjerter')
AABNER_3SPAR = hand([14, 8, 4], [13, 7, 3], [13, 12, 7, 2], [14, 6, 5])       # 4-3-3-... jævn, 16 hp, 3 spar
AABNER_2SPAR = hand([14, 8], [13, 7, 3], [13, 12, 4, 2], [14, 6, 5, 3])       # jævn, 16 hp, 2 spar
for aabner, forventet in ((AABNER_3SPAR, '4♠'), (AABNER_2SPAR, '3NT')):
    mål = R.Haand(aabner)
    skal(sum(len(v) for v in aabner.values()) == 13, f'Åbner-prøvehånden ({forventet}) har ikke 13 kort')
    skal(15 <= mål.hp <= 17 and mål.jaevn, f'Åbner-prøvehånden ({forventet}) skal være jævn med 15–17 hp, er {mål.hp}')
    skal(K.naar_frem('aabner_efter_smolen_3hj', aabner), f'Åbner-prøvehånden ({forventet}) skal kunne stå efter 3♥')
    skal(K.svar('aabner_efter_smolen_3hj', aabner)[0] == forventet,
         f'Åbner med {len(aabner["S"])} spar skal melde {forventet} efter Smolen 3♥, giver {K.svar("aabner_efter_smolen_3hj", aabner)[0]}')
# 1NT – 4♦ viser 6+ hjerter (10–14 hp) og besvares med 4♥.
TEXAS = hand([13, 7], [14, 12, 9, 6, 5, 3], [8, 4], [11, 6, 2])             # 6♥, 10 hp
skal(R.Haand(TEXAS).hp == 10, 'Prøvehånden til Texas skulle have 10 hp')
skal(K.svar('svarer_over_1nt_smolen_texas', TEXAS)[0] == '4♦', '6 hjerter og 10 hp skal melde 4♦ over 1NT')
for lav, hoej in ((10, 14),):
    for h in (TEXAS,):
        skal(lav <= R.Haand(h).hp <= hoej, 'Texas-hånden ligger uden for 10–14 hp')
skal(K.svar('svarer_over_1nt_smolen_texas', hand([14, 13], [14, 12, 9, 6, 5, 3], [14, 4], [11, 6, 2]))[0] == '2♦',
     'Med 6 hjerter og 15+ hp skal svarer melde Jacoby 2♦, ikke Texas')
aabner = hand([14, 8, 3], [13, 12, 4], [13, 7, 4, 2], [14, 6, 5])             # jævn, 16 hp
skal(K.svar('aabner_efter_texas_4ru', aabner)[0] == '4♥' and K.svar('aabner_efter_texas_4hj', aabner)[0] == '4♠',
     'Åbner skal besvare 4♦ med 4♥ og 4♥ med 4♠')

# --- Hullet, som blev lukket, og de døde regler ---------------------------------------------------------------------
FEMFARVE = hand([14, 13, 9, 7, 4], [8, 5, 3], [12, 6, 2], [13, 3])            # 5-3-3-2, 12 hp: ingen af Franks regler
skal(R.Haand(FEMFARVE).hp == 12 and K.svar('svarer_over_1nt_smolen_texas', FEMFARVE)[0] == '2♥',
     '5 spar, højst 3 hjerter og 10+ hp skal melde Jacoby 2♥ (den tilføjede regel)')

SEKS_FIRE = hand([14, 13, 9, 7, 5, 4], [13, 8, 5, 3], [12, 2], [8])         # 6♠ 4♥, 12 hp
skal(R.Haand(SEKS_FIRE).hp == 12 and K.svar('svarer_over_1nt_smolen_texas', SEKS_FIRE)[0] == '2♣',
     '6-4 i major med 10+ hp skal melde Stayman 2♣ (ikke Texas 4♥)')
skal(K.svar('svarer_smolen_efter_2ru', SEKS_FIRE)[0] == '3♥', '6♠ + 4♥ skal efter 2♣ – 2♦ melde Smolen 3♥')
skal(not any(r['melding'] in ('Pas', '2NT') for sid in ('svarer_over_1nt_smolen_texas', 'svarer_smolen_efter_2ru')
             for r in K.situationer[sid]['regler']), 'Reglerne Pas og 2NT skal være slettet')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'smolen-texas.json')
skal(os.path.exists(sti), 'pools/smolen-texas.json findes ikke – kør python3 build_pools.py smolen-texas')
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
        skal(pulje['situations'][sid]['bonus']['correct'] in pulje['situations'][sid]['bonus']['options'],
             f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
        if sid == 'svarer_smolen_efter_2ru' and svar == '3♥':
            skal(len(hånd['S']) >= 5 and len(hånd['H']) == 4 and m.hp >= 10, f'{mærke}: 3♥ skal vise 5+ spar, 4 hjerter og 10+ hp')
        if sid == 'svarer_smolen_efter_2ru' and svar == '3♠':
            skal(len(hånd['H']) >= 5 and len(hånd['S']) == 4 and m.hp >= 10, f'{mærke}: 3♠ skal vise 5+ hjerter, 4 spar og 10+ hp')
        if sid == 'svarer_over_1nt_smolen_texas' and svar == '4♦':
            skal(len(hånd['H']) >= 6 and 10 <= m.hp <= 14, f'{mærke}: 4♦ skal vise 6+ hjerter og 10–14 hp')
        if sid == 'aabner_efter_smolen_3hj':
            skal((svar == '4♠') == (len(hånd['S']) == 3), f'{mærke}: 4♠ med 3 spar, 3NT med 2')
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler'] if (sid, r['melding']) not in M.DOEDE} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen ---------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'smolen-texas']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "smolen-texas"')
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
    for f in fejl[:40]:
        print(' -', f)
    sys.exit(1)
print('Smolen & Texas: i orden')
