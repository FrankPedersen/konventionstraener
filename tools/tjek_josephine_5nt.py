"""
Accepttest for Josephine-træneren (docs/specs/SPEC-josephine-5nt-traener.md).

    python3 tools/tjek_josephine_5nt.py            # tjekker regelfil, klassiske eksempler, puljen og 10.000 genererede spil pr. situation
    python3 tools/tjek_josephine_5nt.py --huller   # skriver desuden hullerne, overlap og døde regler på 200.000 helt tilfældige hænder

Tjekker: regelfilens opbygning (4 situationer: spørger og svarer over 1♥ og 1♠), klassiske eksempler, 10.000 hænder pr. situation, trukket af
trænerens egen stikprøve (0 huller, 0 overlap, 0 døde regler; en helt tilfældig hånd har sjældent 3–4 esser og 16–19 hp, så stikprøven trækker
hænder, der opfylder situationens forudsætning), at modstanderne altid passer, at puljen er bygget af regelfilen (13 kort, rigtigt hp, hånden
kan stå i situationen, svaret er det, reglerne giver), og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import josephine_5nt as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
skal(K.titel == 'Josephine / Grand Slam Force (5NT)', f'Titlen blev {K.titel!r}')
skal(K.raekkefoelge == ['spoerger_1hj', 'spoerger_1sp', 'svarer_efter_5nt_1hj', 'svarer_efter_5nt_1sp'], f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
for sid, major in (('spoerger_1hj', '♥'), ('spoerger_1sp', '♠')):
    skal(K.rolle(sid) == 'Åbner', f'{sid}: rollen skulle være Åbner')
    skal([r['melding'] for r in K.situationer[sid]['regler']] == ['5NT', '4NT'], f'{sid}: meldingerne skulle være 5NT og 4NT')
    skal(K.forloeb(sid) == ['1' + major, 'Pas', '3' + major, 'Pas', '?'], f'{sid}: meldeforløbet er {K.forloeb(sid)}')
for sid, major in (('svarer_efter_5nt_1hj', '♥'), ('svarer_efter_5nt_1sp', '♠')):
    skal(K.rolle(sid) == 'Svarer', f'{sid}: rollen skulle være Svarer')
    skal([r['melding'] for r in K.situationer[sid]['regler']] == ['7' + major, '6' + major], f'{sid}: meldingerne skulle være 7{major} og 6{major}')
    skal(K.forloeb(sid) == ['1' + major, 'Pas', '3' + major, 'Pas', '5NT', 'Pas', '?'], f'{sid}: meldeforløbet er {K.forloeb(sid)}')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    # spørger over 1♠ – 3♠
    ('spoerger_1sp', H('A9762', 'A82', 'A83', 'A4'), '5NT'),          # 4 esser, kun trumfesset: 5NT (16 hp)
    ('spoerger_1sp', H('AJ976', 'A62', 'A83', 'A4'), '5NT'),          # 4 esser, 17 hp
    ('spoerger_1sp', H('AKJ76', 'A62', 'A83', '94'), '4NT'),          # 3 esser: RKCB
    ('spoerger_1sp', H('KJ976', 'AK2', 'A83', 'A4'), '4NT'),          # 3 esser og trumfkonge: RKCB
    ('spoerger_1hj', H('A32', 'AJ976', 'A83', 'A4'), '5NT'),
    ('spoerger_1hj', H('A32', 'KQ976', 'A83', 'A4'), '4NT'),          # 3 esser: RKCB
    # svarer efter 5NT
    ('svarer_efter_5nt_1sp', H('KQ73', 'Q82', 'KJ3', 'J73'), '7♠'),    # K og D: 2 honnører
    ('svarer_efter_5nt_1sp', H('K873', 'Q82', 'KJ3', 'QJ3'), '6♠'),    # 1 honnør
    ('svarer_efter_5nt_1sp', H('8732', 'KQ2', 'KJ3', 'QJ3'), '6♠'),    # ingen honnører, 12 hp
    ('svarer_efter_5nt_1hj', H('J82', 'KQ73', 'KJ3', 'J73'), '7♥'),
    ('svarer_efter_5nt_1hj', H('J82', 'AK73', 'Q83', 'J73'), '7♥'),    # E og K
    ('svarer_efter_5nt_1hj', H('A82', 'J873', 'K83', 'Q73'), '6♥'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for træneren: højst 2 esser, og 4 esser med to af de tre øverste trumfhonnører
for h in [H('AKJ76', 'A62', '83', 'K94'), H('AK976', 'A62', 'A83', 'A4')]:
    skal(sum(len(v) for v in h.values()) == 13, f'Uden-for-hånden {h} har ikke 13 kort')
    skal(K.svar('spoerger_1sp', R.Haand(h))[0] == 'UDEN FOR' or not K.naar_frem('spoerger_1sp', R.Haand(h)), f'{h} skal være uden for spoerger_1sp')

# --- 10.000 genererede spil pr. situation: 0 huller, 0 overlap, 0 døde regler; modstanderne passer ------------------
random.seed(7)
for sid in K.raekkefoelge:
    s = K.situationer[sid]
    base = M.sampler_for(sid)
    n = uf = hul = overlap = 0
    daek = {}
    while n < 10000:
        hand, hp, _ = base()
        h = R.Haand(hand)
        skal(K.naar_frem(sid, h), f'{sid}: stikprøven gav en hånd, der ikke kan stå i situationen')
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
    if sid.startswith('svarer'):
        skal(uf == 0, f'{sid}: {uf} hænder uden for')
    for rolle, bud in M.auction(sid):
        if rolle == 'Modstander':
            skal(bud == 'Pas', f'{sid}: Modstander melder {bud}, ikke Pas')
    skal(all(b == 'Pas' for rl, b in M.auction(sid) if rl == 'Modstander'), f'{sid}: modstanderne skal altid passe')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'josephine-5nt.json')
skal(os.path.exists(sti), 'pools/josephine-5nt.json findes ikke – kør python3 build_pools.py josephine-5nt')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(kald == 8, f'Der skulle være 8 meldinger i alt, der er {kald}')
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
        trumf = hånd['H' if '1hj' in sid else 'S']
        if sid.startswith('spoerger'):
            skal(16 <= m.hp <= 19 and len(trumf) >= 5 and m.esser >= 3, f'{mærke}: spørger skal have 16–19 hp, 5+ trumf og 3–4 esser')
        else:
            skal(10 <= m.hp <= 12 and len(trumf) >= 4, f'{mærke}: svarer skal have 10–12 hp og 4+ trumf')
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'josephine-5nt']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "josephine-5nt"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--huller' in sys.argv:
    print('Huller, overlap og døde regler (200.000 helt tilfældige hænder pr. situation; spørgerens forudsætning rammes sjældent):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Josephine 5NT: i orden')
