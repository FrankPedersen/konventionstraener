"""
Accepttest for Namyats-træneren (docs/specs/SPEC-namyats-traener.md).

    python3 tools/tjek_namyats.py            # tjekker regelfil, klassiske eksempler, puljen og 10.000 genererede spil pr. situation
    python3 tools/tjek_namyats.py --huller   # skriver desuden hullerne, overlap og døde regler på 200.000 helt tilfældige hænder

Tjekker: regelfilens opbygning (8 situationer, 20 meldinger), at svarene ikke er byttet (over 4♣ er 4♥ afslag og 4♦ relæ; over 4♦ er 4♠ afslag og
4♥ relæ), klassiske eksempler, 10.000 hænder pr. situation trukket af trænerens egen stikprøve (0 huller, 0 overlap, 0 døde regler), at
modstanderne altid passer, at puljen er bygget af regelfilen (13 kort, rigtigt hp, hånden kan stå i situationen, svaret er det, reglerne giver;
140 + 100 ekstra = 240 hænder), og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import namyats as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SITUATIONER = {
    'aabning_hj': ['4♣', '4♥'],
    'aabning_sp': ['4♦', '4♠'],
    'svarer_efter_4kl': ['4♦', '4♥'],
    'svarer_efter_4ru': ['4♥', '4♠'],
    'aabner_efter_relae_hj': ['4♠', '5♣', '5♦', '4♥'],
    'aabner_efter_relae_sp': ['5♣', '5♦', '5♥', '4♠'],
    'svarer_efter_dobl_4kl': ['4♦', '4♥'],
    'svarer_efter_dobl_4ru': ['4♥', '4♠'],
}
FORLOEB = {
    'aabning_hj': ['?'], 'aabning_sp': ['?'],
    'svarer_efter_4kl': ['4♣', 'Pas', '?'], 'svarer_efter_4ru': ['4♦', 'Pas', '?'],
    'aabner_efter_relae_hj': ['4♣', 'Pas', '4♦', 'Pas', '?'], 'aabner_efter_relae_sp': ['4♦', 'Pas', '4♥', 'Pas', '?'],
    'svarer_efter_dobl_4kl': ['4♣', 'Dobl', '?'], 'svarer_efter_dobl_4ru': ['4♦', 'Dobl', '?'],
}
skal(K.titel == 'Namyats (4♣ / 4♦)', f'Titlen blev {K.titel!r}')
skal(K.raekkefoelge == list(SITUATIONER), f'Situationerne blev {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
for sid, bud in SITUATIONER.items():
    meld = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(meld == bud, f'{sid}: meldingerne skulle være {bud}, er {meld}')
    skal(K.rolle(sid) == ('Svarer' if sid.startswith('svarer') else 'Åbner'), f'{sid}: forkert rolle {K.rolle(sid)}')
    skal(K.forloeb(sid) == FORLOEB[sid], f'{sid}: meldeforløbet er {K.forloeb(sid)}')
# Svarene er ikke byttet om
for sid, relae, afslag in (('svarer_efter_4kl', '4♦', '4♥'), ('svarer_efter_4ru', '4♥', '4♠'), ('svarer_efter_dobl_4kl', '4♦', '4♥'), ('svarer_efter_dobl_4ru', '4♥', '4♠')):
    regler = {r['melding']: r for r in K.situationer[sid]['regler']}
    skal(regler[relae].get('naeste') or 'dobl' in sid, f'{sid}: {relae} skal være relæet (fører videre)')
    skal(not regler[afslag].get('naeste'), f'{sid}: {afslag} skal være afslaget (ingen fortsættelse)')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('aabning_hj', H('93', 'AKQT865', '4', 'AJ7'), '4♣'),          # den klassiske hånd: for stærk til 4♥
    ('aabning_hj', H('93', 'KQJ9876', '4', '543'), '4♥'),          # 7 hjerter, 6 hp
    ('aabning_sp', H('AKQT865', '93', '4', 'AJ7'), '4♦'),
    ('aabning_sp', H('QJ98765', '93', '4', 'K43'), '4♠'),
    ('svarer_efter_4kl', H('AK32', 'Q4', 'KQ52', 'J73'), '4♦'),     # 15 hp: sleminteresse
    ('svarer_efter_4kl', H('J742', 'Q4', 'K852', 'J73'), '4♥'),     # 6 hp: afslag
    ('svarer_efter_4ru', H('Q4', 'AK32', 'KQ52', 'J73'), '4♥'),
    ('svarer_efter_4ru', H('Q4', 'J742', 'K852', 'J73'), '4♠'),
    ('svarer_efter_dobl_4kl', H('AK32', 'Q4', 'KQ52', 'J73'), '4♦'),
    ('svarer_efter_dobl_4ru', H('Q4', 'J742', 'K852', 'J73'), '4♠'),
    ('aabner_efter_relae_hj', H('A3', 'KQJ9876', '4', 'KQ3'), '4♠'),   # maksimum med spar es
    ('aabner_efter_relae_hj', H('93', 'AKQT865', '4', 'AJ7'), '5♣'),
    ('aabner_efter_relae_hj', H('93', 'AKQT865', 'A', 'J74'), '5♦'),
    ('aabner_efter_relae_hj', H('93', 'KQJ9876', '4', 'AK2'), '5♣'),
    ('aabner_efter_relae_hj', H('93', 'AKQT865', '4', 'KQ2'), '4♥'),  # maksimum uden kontrol
    ('aabner_efter_relae_sp', H('AKQT865', '93', '4', 'AJ7'), '5♣'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- 10.000 genererede spil pr. situation: 0 huller, 0 overlap, 0 døde regler; modstanderne passer --------------------
random.seed(7)
for sid in K.raekkefoelge:
    s = K.situationer[sid]
    base = M.sampler_for(sid)
    n = uf = hul = overlap = 0
    daek = {}
    while n < 10000:
        hand, hp, _ = base()
        h = R.Haand(hand)
        if not K.naar_frem(sid, h):
            continue
        n += 1
        if K.uden_for(sid, h):
            uf += 1
            continue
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
    skal(all(b == ('Dobl' if 'dobl' in sid else 'Pas') for rl, b in M.auction(sid) if rl == 'Modstander'), f'{sid}: modstanderne skal passe (eller doble i dobl-situationerne)')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'namyats.json')
skal(os.path.exists(sti), 'pools/namyats.json findes ikke – kør python3 build_pools.py namyats')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(kald == 20, f'Der skulle være 20 meldinger i alt, der er {kald}')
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
        if sid.startswith('aabn'):
            trumf = hånd['H' if sid.endswith('hj') else 'S']
            skal(len(trumf) >= 7, f'{mærke}: åbner skal have 7+ i trumf')
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'namyats']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "namyats"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--huller' in sys.argv:
    print('Huller, overlap og døde regler (200.000 helt tilfældige hænder pr. situation; åbnerens forudsætning rammes sjældent):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Namyats: i orden')
