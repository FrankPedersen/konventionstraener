"""
Accepttest for Leaping Michaels-træneren (docs/specs/SPEC-leaping-michaels-traener.md).

    python3 tools/tjek_leaping_michaels.py            # tjekker regelfil, klassiske eksempler, puljen og 10.000 genererede spil pr. situation
    python3 tools/tjek_leaping_michaels.py --huller   # skriver desuden hullerne, overlap og døde regler på 200.000 helt tilfældige hænder

Tjekker: regelfilens opbygning (12 situationer, 24 meldinger: indmelderens 4♣/4♦ over 2♥, 2♠, 3♥ og 3♠ og makkers udgang), at 4♣/4♦ viser
minoren og den anden major (ikke modstandernes farve), klassiske eksempler, 10.000 hænder pr. situation (0 huller, 0 overlap, 0 døde regler),
at puljen er bygget af regelfilen (13 kort, rigtigt hp, hånden kan stå i situationen, svaret er det, reglerne giver; 168 + 100 ekstra = 268
hænder), at modstanderne kun åbner og passer, og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import leaping_michaels as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
skal(K.titel == 'Leaping Michaels (4♣ / 4♦ mod spær i major)', f'Titlen blev {K.titel!r}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
skal(len(K.raekkefoelge) == 12, f'Der skulle være 12 situationer, der er {len(K.raekkefoelge)}')
for lvl in (2, 3):
    for m, (s, an) in (('hj', ('♥', 'spar')), ('sp', ('♠', 'hjerter'))):
        sid = f'lm_{lvl}{m}'
        skal([r['melding'] for r in K.situationer[sid]['regler']] == ['4♣', '4♦'], f'{sid}: meldingerne skulle være 4♣ og 4♦')
        skal(K.rolle(sid) == 'Indmelder', f'{sid}: rollen skulle være Indmelder')
        skal(K.forloeb(sid) == [f'{lvl}{s}', '?'], f'{sid}: meldeforløbet er {K.forloeb(sid)}')
        for r in K.situationer[sid]['regler']:
            skal(an in r['betingelse'], f'{sid}: {r["melding"]} skal kræve 5+ i den anden major ({an})')
            skal(f'{"hjerter" if an == "spar" else "spar"} >=' not in r['betingelse'], f'{sid}: reglen må ikke kræve modstandernes farve')
        for mi, sym in (('kl', '♣'), ('ru', '♦')):
            sv = f'lm_svar_{lvl}{m}_4{mi}'
            skal(K.rolle(sv) == 'Svarer', f'{sv}: rollen skulle være Svarer')
            skal(K.forloeb(sv) == [f'{lvl}{s}', f'4{sym}', 'Pas', '?'], f'{sv}: meldeforløbet er {K.forloeb(sv)}')
            skal(sorted(r['melding'] for r in K.situationer[sv]['regler']) == sorted([f'4{"♠" if an == "spar" else "♥"}', f'5{sym}']), f'{sv}: meldingerne er forkerte')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('lm_2hj', H('AQJ73', '4', 'K2', 'KQ973'), '4♣'),          # 5 spar + 5 klør, 16 hp
    ('lm_2hj', H('KQJ95', '3', 'AQ874', 'K4'), '4♦'),
    ('lm_2sp', H('3', 'AQJ73', 'K2', 'KQ973'), '4♣'),
    ('lm_3sp', H('4', 'AKQ75', 'KQ874', '32'), '4♦'),
    ('lm_svar_2hj_4kl', H('K72', '85', 'Q963', 'J742'), '4♠'),     # 3 spar
    ('lm_svar_2hj_4kl', H('72', '85', 'Q96', 'KJ7432'), '5♣'),     # 2 spar og 6 klør
    ('lm_svar_2hj_4kl', H('72', '85', 'KQJ963', 'J74'), '5♣'),     # 2 spar og 3 klør
    ('lm_svar_2hj_4ru', H('72', '85', 'KQ963', 'J743'), '5♦'),    # 2 spar og 5 ruder
    ('lm_svar_2sp_4kl', H('852', 'K72', 'Q963', 'J74'), '4♥'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- 10.000 genererede spil pr. situation ------------------------------------------------------------------------
random.seed(7)
for sid in K.raekkefoelge:
    s = K.situationer[sid]
    base = M.sampler_for(sid)
    n = uf = hul = overlap = 0
    daek = {}
    while n < 10000:
        res = base()
        if not res:
            continue
        hand, hp, _ = res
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
    skal(all(b in ('2♥', '2♠', '3♥', '3♠', 'Pas') for rl, b in M.auction(sid) if rl == 'Modstander'), f'{sid}: modstanderne åbner og passer')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'leaping-michaels.json')
skal(os.path.exists(sti), 'pools/leaping-michaels.json findes ikke – kør python3 build_pools.py leaping-michaels')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(kald == 24, f'Der skulle være 24 meldinger i alt, der er {kald}')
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
        skal(regel is not None, f'{mærke}: {svar}')
        skal(M.kald(svar) == h['correct'] or svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(pulje['situations'][sid]['calls']) >= 6, f'{sid}: mindre end seks meldeknapper')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
        if K.rolle(sid) == 'Indmelder':
            skal(m.hp >= 14, f'{mærke}: indmelder skal have udgangsstyrke')
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'leaping-michaels']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "leaping-michaels"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Indmelder', 'Svarer'], 'Posten skal have rollerne Indmelder og Svarer')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--huller' in sys.argv:
    print('Huller, overlap og døde regler (200.000 helt tilfældige hænder pr. situation):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Leaping Michaels: i orden')
