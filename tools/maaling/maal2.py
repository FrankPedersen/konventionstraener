"""Måling: finder grundsystemernes første svar det rigtige niveau? (nøgleord: dobbeltdummy, uforstyrret)"""
import sys, random, re, json, math, collections
import os
ROD = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROD)
from dealer import regelmotor as R
from dealer.core import SUITS
from endplay.types import Deal, Denom, Player
from endplay.dds import calc_all_tables

BASE = os.path.join(ROD, 'dealer', 'regler', 'grundsystem-%s.yaml')
SYS = {'2/1': '2-over-1', 'Dansk Bridge Standard': 'dansk-bridge-standard', 'Nordisk Standard': 'nordisk-standard', 'Center-system': 'center-system'}
K = {n: R.laes(BASE % f, roller={}, ejer_kaede=True) for n, f in SYS.items()}
SYM = {'S': 'S', 'H': 'H', 'D': 'D', 'C': 'C'}
RK = {14: 'A', 13: 'K', 12: 'Q', 11: 'J', 10: 'T'}

def pbn(h):
    return '.'.join(''.join(RK.get(r, str(r)) for r in h[s]) for s in SUITS)

def rand_deal(rng):
    cards = [(s, r) for s in SUITS for r in range(2, 15)]
    rng.shuffle(cards)
    hs = []
    for i in range(4):
        h = {s: [] for s in SUITS}
        for s, r in cards[i*13:(i+1)*13]:
            h[s].append(r)
        for s in SUITS: h[s].sort(reverse=True)
        hs.append(h)
    return hs  # N, E, S, W

def std_opening(h):
    H = R.Haand(h)
    if not 12 <= H.hp <= 21: return None
    if H.jaevn and 15 <= H.hp <= 17: return None
    if H.jaevn and 20 <= H.hp <= 21: return None
    L = H.L
    if max(L['H'], L['S']) < 5: return None
    if L['S'] >= L['H']: return '1♠' if L['S'] >= 5 else None
    return '1♥'

def center_opening(h):
    H = R.Haand(h)
    m, r = K['Center-system'].svar('aabning', H)
    return m if m in ('1♠', '1♥') else None

def score(level, strain, tricks):  # ikke i zone, ingen modspil
    if tricks < level + 6: return -50 * (level + 6 - tricks)
    per = 20 if strain in 'CD' else 30
    base = per * level + (10 if strain == 'N' else 0)
    over = (tricks - level - 6) * per
    sc = base + over
    sc += 300 if base >= 100 else 50
    if level == 6: sc += 500
    if level == 7: sc += 1000
    return sc

def truth(table, ns):
    """Bedste uforstyrrede kontrakt for N/S: (niveauklasse, (niveau, farve))."""
    best = (-10**9, None)
    for d, sym in ((Denom.clubs, 'C'), (Denom.diamonds, 'D'), (Denom.hearts, 'H'), (Denom.spades, 'S'), (Denom.nt, 'N')):
        t = max(table[d, Player.north], table[d, Player.south])
        for lv in range(1, 8):
            s = score(lv, sym, t)
            if s > best[0]: best = (s, (lv, sym))
    lv, sym = best[1]
    need = 3 if sym == 'N' else 4 if sym in 'HS' else 5
    if lv >= 6: k = 'slem'
    elif lv >= need: k = 'udgang'
    else: k = 'del'
    return k, best[1]

def ranges(viser):
    """(lo, hi, krav): ud af kolonnen 'viser'. krav = udgangskrav."""
    krav = 'udgangskrav' in viser
    m = re.search(r'(\d+)[–-](\d+) hp', viser)
    if m: return int(m.group(1)), int(m.group(2)), krav, False
    m = re.search(r'(\d+)\+ hp', viser)
    if m: return int(m.group(1)), int(m.group(1)) + 5, krav, True
    return 0, 5, krav, False

def level_from_range(o, lo, hi, krav):
    mid = (lo + hi) / 2
    if o + lo >= 33: return 'slem'
    if krav or o + lo >= 25: return 'udgang'
    if o + mid >= 25: return 'udgang'
    return 'del'

def level_hp(o, r):
    t = o + r
    return 'slem' if t >= 33 else 'udgang' if t >= 25 else 'del'

IMPT=[(20,0),(50,1),(90,2),(130,3),(170,4),(220,5),(270,6),(320,7),(370,8),(430,9),(500,10),(600,11),(750,12),(900,13),(1100,14),(1300,15),(1500,16),(1750,17),(2000,18),(2250,19),(2500,20),(3000,21),(3500,22),(4000,23)]
def imp(d):
    d=abs(d)
    for lim,v in IMPT:
        if d<lim: return v
    return 24

def short(H):
    return sum({0:5,1:3,2:1}.get(H.L[s],0) for s in SUITS)

def completion(oh, rh, M, lo, hi, krav, forcing, resp, thr_game=26):
    """Returnerer (a,b,loft) som niveauklasser; fit = major med 8+ kort fælles."""
    fit = oh.L[M] + rh.L[M]
    fitk = fit >= 8
    raise_ = resp in ('2M','3M')
    # a: kun vist spænd. Kendt fit (støtte vist): åbners fordelingspoint + svarers spændets midte + 1 for 9. trumf kan ikke kendes -> uden
    mid = (lo + hi) / 2
    if raise_ and fitk:
        ta = oh.hp + short(oh) + mid; g = thr_game
    else:
        ta = oh.hp + mid; g = 25
    a = 'slem' if (oh.hp + lo >= 33) else 'udgang' if (krav or ta >= g or oh.hp + lo >= 25) else 'del'
    # b: som a, men krav-svar og alle fit afklares med svarers rigtige hænder (fit fundet i det videre forløb)
    if fitk and (raise_ or forcing):
        tb = oh.hp + rh.hp + short(oh) + short(rh) + (1 if fit >= 9 else 0); g = thr_game
    else:
        tb = None
    if tb is None:
        b = a
    else:
        b = 'slem' if tb >= 33 else 'udgang' if tb >= g else 'del'
    # loft: begge hænder præcist, fordelingspoint ved fit
    if fitk: t = oh.hp + rh.hp + short(oh) + short(rh) + (1 if fit >= 9 else 0); g = thr_game
    else: t = oh.hp + rh.hp; g = 25
    c = 'slem' if t >= 33 else 'udgang' if t >= g else 'del'
    return a, b, c, fitk

def contract_for(level_class, fitk, M):
    if level_class == 'slem': return (6, M if fitk else 'N')
    if level_class == 'udgang': return ((4, M) if fitk else (3, 'N'))
    return (2, M) if fitk else (1, 'N')

def tricks(table, strain):
    d = {'C':Denom.clubs,'D':Denom.diamonds,'H':Denom.hearts,'S':Denom.spades,'N':Denom.nt}[strain]
    return max(table[d, Player.north], table[d, Player.south])

def best_score(table):
    best = -10**9
    for sym in 'CDHSN':
        t = tricks(table, sym)
        for lv in range(1, 8):
            best = max(best, score(lv, sym, t))
    return best

def run(n, seed):
    rng = random.Random(seed)
    res = collections.defaultdict(list)
    deals, meta = [], []
    for _ in range(n):
        hs = rand_deal(rng)
        deals.append(hs)
    ds = [Deal('N:' + ' '.join(pbn(x) for x in h)) for h in deals]
    tables = []
    for i in range(0, len(ds), 10):
        tables += calc_all_tables(ds[i:i+10])
    out = []
    for di, (hs, tb) in enumerate(zip(deals, tables)):
        tk, tc = truth(tb, True)
        for name, K_ in K.items():
            for op_i, rs_i in ((0, 2), (2, 0)):
                op = center_opening(hs[op_i]) if name == 'Center-system' else std_opening(hs[op_i])
                if not op: continue
                sid = 'svarer_1hj' if op == '1♥' else 'svarer_1sp'
                rh = R.Haand(hs[rs_i]); oh = R.Haand(hs[op_i])
                m, rule = K_.svar(sid, rh)
                rec = dict(deal=di, opener=op_i, sys=name, truth=tk, contract=tc, op=op, ohp=oh.hp, rhp=rh.hp, resp=m)
                if rule is None:
                    rec['cov'] = False; out.append(rec); break
                lo, hi, krav, open_ = ranges(rule['viser'])
                if m == 'Pas': lo, hi, krav = 0, 5, False
                forcing = krav or 'rundekrav' in rule['viser'] or 'forcerende' in rule['viser'].lower()
                M = 'H' if op == '1♥' else 'S'
                resp = ('2M' if m == '2' + op[1] else '3M' if m == '3' + op[1] else '4M' if m == '4' + op[1] else m)
                a, b, c, fitk = completion(oh, rh, M, lo, hi, krav, forcing, resp)
                best = best_score(tb)
                loss = {}
                for key, lc in (('a', a), ('b', b), ('c', c)):
                    lvl, st = contract_for(lc, fitk, M)
                    sc = score(lvl, st, tricks(tb, st))
                    loss[key] = imp(best - sc)
                rec.update(cov=True, lo=lo, hi=hi, forcing=forcing, krav=krav, a=a, b=b, hpmodel=c, fit=fitk,
                           imp_a=loss['a'], imp_b=loss['b'], imp_c=loss['c'], viser=rule['viser'], uf=False)
                out.append(rec)
                break
    return out

if __name__ == '__main__':
    n = int(sys.argv[1]); seed = int(sys.argv[2])
    out = run(n, seed)
    json.dump(out, open(sys.argv[3], 'w'), ensure_ascii=False)
    print(len(out))
