"""
Analysemotor, trin 1 (hulfinder): melder hele uforstyrrede forløb efter grundsystemernes regelfiler og finder de meldesekvenser,
som ingen regelfil dækker endnu (docs: SPEC-analysemotor.md i projektmappen grundsystemer/).

    python3 tools/maaling/analysemotor.py [antal_giv] [seed] [ud-mappe]     # standard: 8000 giv, seed 20261218, ud-mappe = denne mappe

Motoren bruger dealer/regelmotor.py uændret: situationen findes ved at slå meldesekvensen op i regelfilernes `forloeb`
(fx "1♥ - Pas - 1♠ - Pas - ?"), og meldingen vælges af `Konvention.svar` ud fra spillerens egen hånd. Huljægeren
(tools/tjek_grundsystem_*.py) kontrollerer stadig hver situation for sig. Intet i regelfilerne eller på sitet ændres.

Afgrænsning (Franks svar 19. dec 2026):
 - Kun forløb, der begynder med 1♥ eller 1♠ (alt andet tælles som UDEN FOR OMFANG). Øst/Vest passer altid.
 - Åbningen: Center-system bruger sin egen regelfil; 2/1 og Nordisk Standard bruger den fælles 5-korts major-regel fra maal2.std_opening
   (erklæret antagelse, ingen af dem har en åbningsregelfil). Dansk Bridge Standard åbner 1♥ på 4+ kort og 1♠ på 5+ (DBS_AABNING).
 - Streng tilstand: der gættes aldrig på Pas. Et forløb er fuldført, når en regel melder Pas efter makkers bud, eller når
   sidste bud er et udgangs- eller slembud uden en situation efter sig (3NT, 4♥, 4♠, 5♣, 5♦, 6- og 7-bud).
 - Præcisionsklør er med (svar på 1♥/1♠, SPEC-praecision-svar-1m.md) med sin egen åbningsregel (aabning-situationen): kun giv, hvor åbner åbner 1♥/1♠
   (11–15 hp; jævn 13–15 åbner 1NT), er i omfang. Systemet står i alle tabeller, men IKKE i den fælles snitflade, fordi dets åbner har 11–15 hp mod 12+ hos
   de andre (andre åbningshænder) og kun få forløb fuldføres, før åbners genmelding er skrevet. Splinteren 4♥ efter 1♠ er ikke et udgangsbud her.
 - Polsk klør er ikke med (den har ikke svar på 1♥/1♠).
"""
import collections
import hashlib
import json
import math
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HER)
import maal2 as M  # noqa: E402  (giv, DDS-opslag, score, IMP-tabel og regelfilerne som i den tidligere måling)
from maal2 import R, SUITS, Deal, Denom, Player, calc_all_tables  # noqa: E402

SYSTEMER = ['2/1', 'Dansk Bridge Standard', 'Nordisk Standard', 'Center-system']   # den fælles snitflade
PRAECISION = 'Præcisionsklør'
ALLE = SYSTEMER + [PRAECISION]   # alle tabeller undtagen snitfladen
M.K[PRAECISION] = R.laes(os.path.join(M.ROD, 'dealer', 'regler', 'grundsystem-praecisionskloer.yaml'), roller={}, ejer_kaede=True)
SEED = 20261218
STRAINS = {'♣': 'C', '♦': 'D', '♥': 'H', '♠': 'S', 'NT': 'N'}
DENOM = {'C': Denom.clubs, 'D': Denom.diamonds, 'H': Denom.hearts, 'S': Denom.spades, 'N': Denom.nt}
FORLOEB = {n: {k.situationer[s]['forloeb']: s for s in k.raekkefoelge} for n, k in M.K.items()}

FULDFOERT, UFULDSTAENDIG, HUL, UDEN_FOR, OMFANG = 'FULDFØRT', 'UFULDSTÆNDIG', 'HUL', 'UDEN FOR', 'UDEN FOR OMFANG'


def parse(bud):
    """'4♥' -> (4, 'H'); '3NT' -> (3, 'N')."""
    return int(bud[0]), STRAINS['NT' if bud.endswith('NT') else bud[1]]


def er_udgang_eller_slem(bud):
    """Afsluttende bud (Franks regel 19. dec): 3NT, 4♥, 4♠, 5♣, 5♦ samt 5♥/5♠ og alle slembud (6- og 7-bud).
    4NT og 5NT regnes ikke som afsluttende (kan være Blackwood eller mængdemelding), og 4♣/4♦ er ikke udgang."""
    lvl, st = parse(bud)
    if lvl >= 6:
        return True
    return (st == 'N' and lvl == 3) or (st in 'HS' and lvl in (4, 5)) or (st in 'CD' and lvl == 5)


# DBS: 1♥ lover kun 4 kort (Erlandsson); 1♠ lover 5. Jævne 15–17 og 20+ hp åbner i sans.
_DBS_OM = "hp >= 12 og hp <= 21 og ikke (jævn og hp >= 15 og hp <= 17) og ikke (jævn og hp >= 20)"
DBS_AABNING = {'♥': R.betingelse(f"{_DBS_OM} og hjerter >= 4 og ((hjerter længere end spar og ((hjerter >= 5 og ikke (ruder længere end hjerter) og ikke (kloer længere end hjerter)) "
                                 f"eller (hjerter == 4 og ruder <= 3 og kloer <= 3))) eller (hjerter == 4 og spar == 4 og ruder <= 3 og kloer <= 3))"),
               '♠': R.betingelse(f"{_DBS_OM} og spar >= 5 og ikke (hjerter længere end spar) og ikke (ruder længere end spar) og ikke (kloer længere end spar)")}


def aabning(navn, hand):
    """Åbningsmelding ('1♥'/'1♠'), eller None, hvis hånden ikke åbner 1♥/1♠ efter systemets regler."""
    if navn == PRAECISION:
        m, _ = M.K[PRAECISION].svar('aabning', R.Haand(hand))
        return m if m in ('1♥', '1♠') else None
    if navn == 'Dansk Bridge Standard':
        h = R.Haand(hand)
        return '1♠' if DBS_AABNING['♠'](h) else '1♥' if DBS_AABNING['♥'](h) else None
    return M.center_opening(hand) if navn == 'Center-system' else M.std_opening(hand)


def meld(navn, hands, opener_i, op):
    """Melder forløbet. hands: N, Ø, S, V. Returnerer en post med status, sekvens og evt. slutkontrakt."""
    K = M.K[navn]
    resp_i = 2 - opener_i
    ejer = {0: opener_i, 1: resp_i}  # 0 = åbner, 1 = svarer; tur skifter mellem dem
    haand = {opener_i: R.Haand(hands[opener_i]), resp_i: R.Haand(hands[resp_i])}
    seq = [op, 'Pas']          # åbning og Vests/Østs pas
    nu = resp_i                # svarer har turen
    nu_er_opener = False
    bud_af = [(op, opener_i)]  # (bud, hvem) for ægte bud
    while True:
        nøgle = ' - '.join(seq + ['?'])
        sid = FORLOEB[navn].get(nøgle)
        sidste = bud_af[-1][0]
        if sid is None:
            splinter = navn in (PRAECISION, '2/1') and len(bud_af) == 2 and bud_af[0][0] == '1♠' and sidste == '4♥'   # 4♥ efter 1♠ er splinter, ikke udgang
            if er_udgang_eller_slem(sidste) and not splinter:
                return dict(status=FULDFOERT, seq=seq, bud_af=bud_af, slut='terminal')
            return dict(status=UFULDSTAENDIG, seq=nøgle, hvem=nu, haand=haand[nu])
        m, regel = K.svar(sid, haand[nu])
        if regel is None:
            return dict(status=HUL if m == 'HUL' else UDEN_FOR, seq=nøgle, sid=sid, hvem=nu, haand=haand[nu])
        if m == 'Pas':
            # makkers bud er sidste ægte bud, modstanderne passer: forløbet er slut
            return dict(status=FULDFOERT, seq=seq + ['Pas'], bud_af=bud_af, slut='pas')
        seq += [m, 'Pas']
        bud_af.append((m, nu))
        nu = opener_i if nu == resp_i else resp_i
        if len(seq) > 40:
            return dict(status=UFULDSTAENDIG, seq='løkke: ' + ' - '.join(seq), hvem=nu, haand=haand[nu])


def slutkontrakt(post):
    """(niveau, farve, spiller) af et fuldført forløb. Spiller = den første på sitet, der meldte farven."""
    bud = post['bud_af']
    lvl, st = parse(bud[-1][0])
    første = next(h for b, h in bud if parse(b)[1] == st)
    # makkerparret er {åbner, svarer}: første melder af farven blandt dem (bud_af indeholder kun N/S-bud)
    return lvl, st, første


def dds_tal(tb):
    """Tabellens stik for (farve, spiller N/S) som {(farve, 0|2): stik}."""
    return {(s, p): int(tb[DENOM[s], Player.north if p == 0 else Player.south]) for s in 'CDHSN' for p in (0, 2)}


def giv(n, seed):
    rng = random.Random(seed)
    return [M.rand_deal(rng) for _ in range(n)]


def kontrolsum(deals):
    h = hashlib.sha256()
    for hs in deals:
        h.update(('|'.join(M.pbn(x) for x in hs) + '\n').encode())
    return h.hexdigest()[:16]


def dds_alle(deals, cache):
    """DDS-tabeller for alle giv (batches à 10; cache-fil, så en ny kørsel er hurtig)."""
    if cache and os.path.exists(cache):
        data = json.load(open(cache))
        if data['sum'] == kontrolsum(deals) and len(data['tabeller']) == len(deals):
            return [{(k.split(',')[0], int(k.split(',')[1])): v for k, v in t.items()} for t in data['tabeller']]
    ds = [Deal('N:' + ' '.join(M.pbn(x) for x in h)) for h in deals]
    tabs = []
    for i in range(0, len(ds), 10):
        tabs += calc_all_tables(ds[i:i + 10])
    ud = [dds_tal(t) for t in tabs]
    if cache:
        json.dump({'sum': kontrolsum(deals), 'tabeller': [{f'{s},{p}': v for (s, p), v in t.items()} for t in ud]}, open(cache, 'w'))
    return ud


def score_for(lvl, st, spiller, t):
    return M.score(lvl, st, t[(st, spiller)])


def bedste_score(t):
    return max(M.score(lv, s, max(t[(s, 0)], t[(s, 2)])) for s in 'CDHSN' for lv in range(1, 8))


def niveau_klasse(lvl, st):
    need = 3 if st == 'N' else 4 if st in 'HS' else 5
    return 'slem' if lvl >= 6 else 'udgang' if lvl >= need else 'del'


def bedste_niveau(t):
    bedste = (-10 ** 9, None)
    for s in 'CDHSN':
        tt = max(t[(s, 0)], t[(s, 2)])
        for lv in range(1, 8):
            sc = M.score(lv, s, tt)
            if sc > bedste[0]:
                bedste = (sc, (lv, s))
    return niveau_klasse(*bedste[1])


def evaluer(post, t):
    lvl, st, sp = slutkontrakt(post)
    stik = t[(st, sp)]
    best = bedste_score(t)
    sc = M.score(lvl, st, stik)
    # strain-træf: kontrakten går hjem, og ingen anden farve giver flere stik til samme spiller
    træf = stik >= lvl + 6 and all(t[(s, sp)] <= stik for s in 'CDHS' if s != st)
    return dict(kontrakt=f'{lvl}{"NT" if st == "N" else st}', spiller=sp, niveau=niveau_klasse(lvl, st), facit=bedste_niveau(t),
                imp=M.imp(best - sc), traef=bool(træf), hjem=stik >= lvl + 6)


def profil(h):
    return '-'.join(str(h.L[s]) for s in SUITS)


def kør(n=8000, seed=SEED, ud=HER):
    deals = giv(n, seed)
    tabeller = dds_alle(deals, os.path.join('/tmp', f'dds_cache_{n}_{seed}.json'))
    res = {s: [] for s in ALLE}
    for di, (hs, t) in enumerate(zip(deals, tabeller)):
        for navn in ALLE:
            op = None
            for oi in (0, 2):
                op = aabning(navn, hs[oi])
                if op:
                    break
            if not op:
                res[navn].append(dict(deal=di, status=OMFANG))
                continue
            post = meld(navn, hs, oi, op)
            rec = dict(deal=di, opener=oi, op=op, status=post['status'])
            if post['status'] == FULDFOERT:
                rec.update(evaluer(post, t), seq=' - '.join(post['seq']), slut=post['slut'])
            else:
                rec.update(seq=post['seq'], hvem=post['hvem'], hp=post['haand'].hp, form=profil(post['haand']),
                           trumf=post['haand'].L['H' if op == '1♥' else 'S'])
            res[navn].append(rec)
    return deals, res


def ci(xs):
    n = len(xs)
    if n < 2:
        return float('nan'), float('nan')
    m = sum(xs) / n
    sd = math.sqrt(sum((x - m) ** 2 for x in xs) / (n - 1))
    return m, 1.96 * sd / math.sqrt(n)


def andel(k, n):
    return f'{100 * k / n:.1f} %' if n else '–'


def tabeller(res):
    ud = []
    ud.append('## Fuldførelse pr. system\n')
    ud.append('| System | Giv i omfang (åbner 1♥/1♠) | Fuldført | UFULDSTÆNDIG | HUL | UDEN FOR | Uden for omfang |')
    ud.append('|---|---|---|---|---|---|---|')
    for s in ALLE:
        c = collections.Counter(r['status'] for r in res[s])
        i_omf = sum(v for k, v in c.items() if k != OMFANG)
        ud.append(f'| {s} | {i_omf} | {c[FULDFOERT]} ({andel(c[FULDFOERT], i_omf)}) | {c[UFULDSTAENDIG]} ({andel(c[UFULDSTAENDIG], i_omf)}) | '
                  f'{c[HUL]} | {c[UDEN_FOR]} ({andel(c[UDEN_FOR], i_omf)}) | {c[OMFANG]} |')
    ud.append('')
    def nøgletal(rs):
        n = len(rs)
        if not n:
            return '| 0 | – | – | – | – |'
        ramt = sum(r['niveau'] == r['facit'] for r in rs)
        tr = sum(r['traef'] for r in rs)
        hj = sum(r['hjem'] for r in rs)
        m, h = ci([r['imp'] for r in rs])
        return f'| {n} | {andel(ramt, n)} | {andel(tr, n)} | {andel(hj, n)} | {m:.2f} ± {h:.2f} |'
    ud.append('## Nøgletal på fuldførte forløb (eget udsnit)\n')
    ud.append('| System | Fuldførte | Ramt niveau | Strain-træf | Kontrakt går hjem | IMP-tab pr. giv (95 % CI) |')
    ud.append('|---|---|---|---|---|---|')
    for s in ALLE:
        ud.append(f'| {s} ' + nøgletal([r for r in res[s] if r['status'] == FULDFOERT]))
    ud.append('')
    # fælles snitflade: samme giv, åbner og åbning, og alle fuldfører
    by = collections.defaultdict(dict)
    for s in SYSTEMER:
        for r in res[s]:
            by[r['deal']][s] = r
    fælles = [d for d, m in by.items() if all(m[s]['status'] == FULDFOERT for s in SYSTEMER)
              and len({(m[s]['opener'], m[s]['op']) for s in SYSTEMER}) == 1]
    ud.append(f'## Fælles fuldført snitflade ({len(fælles)} giv)\n')
    ud.append('| System | Fuldførte | Ramt niveau | Strain-træf | Kontrakt går hjem | IMP-tab pr. giv (95 % CI) |')
    ud.append('|---|---|---|---|---|---|')
    for s in SYSTEMER:
        ud.append(f'| {s} ' + nøgletal([by[d][s] for d in fælles]))
    ud.append('')
    ud.append(f'Præcisionsklør er **ikke** med i den fælles snitflade (åbner har 11–15 hp mod 12+ hos de andre, og forløbene stopper ved åbners genmelding); dens tal ovenfor er derfor ikke sammenlignelige med de andres.\n')
    ud.append('Snitfladen er et skævt udsnit: systemerne fuldfører i forskellige hænder (se profilen af de forløb, der ikke fuldføres, i hulrapporten).\n')
    return '\n'.join(ud), fælles


def hul_rapport(res, topn=20):
    ud = ['# Hulrapport: meldesekvenser uden regelfil (trin 1, analysemotor)\n',
          'Hver række er en sekvens, hvor motoren stoppede. **UFULDSTÆNDIG** = ingen situation i regelfilen for sekvensen; '
          '**HUL** = situationen findes, men ingen regel passer hånden; **UDEN FOR** = reglen siger bevidst, at hånden ikke er med. '
          'Profil = hp-spænd (minimum–maksimum, median) og de tre hyppigste fordelinger (spar-hjerter-ruder-klør) for den, der manglede en regel.\n']
    for s in ALLE:
        stop = [r for r in res[s] if r['status'] in (UFULDSTAENDIG, HUL, UDEN_FOR)]
        ud.append(f'## {s}\n')
        i_omf = sum(r['status'] != OMFANG for r in res[s])
        ud.append(f'{len(stop)} af {i_omf} forløb i omfang stoppede.\n')
        grp = collections.defaultdict(list)
        for r in stop:
            grp[(r['status'], r['seq'])].append(r)
        top = sorted(grp.items(), key=lambda kv: -len(kv[1]))[:topn]
        ud.append('| # | Status | Sekvens | Antal | % af i omfang | hp (min–maks, median) | Hyppigste fordelinger | Trumf i åbners farve (min–maks) |')
        ud.append('|---|---|---|---|---|---|---|---|')
        for i, ((status, seq), rs) in enumerate(top, 1):
            hps = sorted(r['hp'] for r in rs)
            fm = collections.Counter(r['form'] for r in rs).most_common(3)
            tr = [r['trumf'] for r in rs]
            ud.append(f'| {i} | {status} | `{seq}` | {len(rs)} | {andel(len(rs), i_omf)} | {hps[0]}–{hps[-1]}, {hps[len(hps) // 2]} | '
                      f'{", ".join(f"{f} ({c})" for f, c in fm)} | {min(tr)}–{max(tr)} |')
        ud.append('')
    return '\n'.join(ud)


def regressionstest(res, deals, n_tjek=300):
    """Uafhængig kontrol af DDS-opslag, spiller og IMP: for de første n_tjek giv, hvor svarer passer (forløb '1M - Pas - Pas'),
    regnes 1M-kontraktens IMP-tab om direkte af endplays tabel med maal2's egne funktioner (M.tricks, M.best_score, M.score, M.imp)
    og sammenlignes med motorens tal. Returnerer (antal tjekket, liste af afvigelser)."""
    fejl, tjekket = [], 0
    for s in ALLE:
        for r in res[s]:
            if r['deal'] >= n_tjek or r['status'] != FULDFOERT or r['seq'].count(' - ') != 2:
                continue
            hs = deals[r['deal']]
            tb = calc_all_tables([Deal('N:' + ' '.join(M.pbn(x) for x in hs))])[0]
            st = 'H' if r['op'] == '1♥' else 'S'
            d = DENOM[st]
            stik = int(tb[d, Player.north if r['opener'] == 0 else Player.south])
            ref = M.imp(M.best_score(tb) - M.score(1, st, stik))
            tjekket += 1
            if r['kontrakt'] != '1' + st or r['spiller'] != r['opener'] or r['imp'] != ref:
                fejl.append((s, r['deal'], r['kontrakt'], r['imp'], ref))
    return tjekket, fejl


if __name__ == '__main__':
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    seed = int(sys.argv[2]) if len(sys.argv) > 2 else SEED
    ud = sys.argv[3] if len(sys.argv) > 3 else HER
    deals, res = kør(n, seed, ud)
    tek, fælles = tabeller(res)
    hul = hul_rapport(res)
    kontrol = f'Giv: {n}, seed {seed}, kontrolsum {kontrolsum(deals)}'
    open(os.path.join(ud, 'hul_rapport.md'), 'w').write(f'{kontrol}\n\n{tek}\n\n{hul}')
    json.dump(res, open(os.path.join('/tmp', 'analysemotor_res.json'), 'w'), ensure_ascii=False)
    print(kontrol); print(tek)
    k, f = regressionstest(res, deals)
    print(f'Regressionstest ({k} forløb 1M - Pas - Pas, IMP og spiller mod endplay og maal2): ' + ('i orden' if not f else f'{len(f)} afvigelser {f[:5]}'))
