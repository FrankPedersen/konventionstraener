"""Bygger data/forloeb-2-over-1.json: færdigregnede hele meldeforløb til "Meld hele forløbet" (docs/specs/SPEC-meld-hele-forloebet.md).

    python3 tools/bygge_forloeb.py          # kræver endplay (dobbeltdummy); tager et par minutter

Forløbene meldes af analysemotoren (tools/maaling/analysemotor.py) efter dealer/regler/grundsystem-2-over-1.yaml, så de har
de samme regler som træneren. Kør igen, når regelfilen eller puljen pools/grundsystem-2-over-1.json ændres
(tools/forloeb.test.mjs fejler ellers). Ret aldrig i data-filen direkte.
"""
import hashlib
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path[:0] = [os.path.join(HER, 'maaling'), ROD]
import analysemotor as A  # noqa: E402
from analysemotor import M, R, Deal, calc_all_tables  # noqa: E402

SYSTEM = '2/1'
UD = os.path.join(ROD, 'data', 'forloeb-2-over-1.json')
PULJE = os.path.join(ROD, 'pools', 'grundsystem-2-over-1.json')
SEED = 20270102
ANTAL = 200          # spil pr. rolle
LOFT = 5             # højst så mange spil med samme forløb pr. rolle
FORDELINGER = 20     # tilfældige fordelinger af Øst–Vests kort til dommen over kontrakten
MARGIN = 50          # så mange point i gennemsnit skal en anden kontrakt give mere, før den nævnes
PLADS = 'NESW'
AABNING = {  # åbningen har ingen regel i regelfilen; analysemotor/maal2.std_opening
    '1♥': ('12–21 hp og mindst 5 hjerter (jævne 15–17 og 20–21 hp åbner i sans)', '12–21 HCP and at least 5 hearts (balanced 15–17 and 20–21 HCP open in notrump)'),
    '1♠': ('12–21 hp og mindst 5 spar (jævne 15–17 og 20–21 hp åbner i sans)', '12–21 HCP and at least 5 spades (balanced 15–17 and 20–21 HCP open in notrump)'),
}


def udenfor_for_modparten(h):
    """Øst og Vest passer altid, så hænder, der ville have meldt, sorteres fra (rådgiverens grænse)."""
    H = R.Haand(h)
    return H.hp >= 12 or (H.hp >= 11 and max(H.L.values()) >= 5)


def graense(k, sid, h):
    """Det andet svar, hvis ét hp mere eller mindre skifter meldingen: [[+1 eller -1, melding], ...]."""
    melding = k.svar(sid, R.Haand(h))[0]
    ud = []
    for d in (-1, 1):
        H = R.Haand(h)
        H.hp += d
        H.sp += d
        m = k.svar(sid, H)[0]
        if m != melding and m not in ('HUL', 'UDEN FOR'):
            ud.append([d, m])
    return ud


def kontrakt(seq):
    """(niveau, farve, spilfører 0–3) for forløbet, set med åbneren som plads 0."""
    sidste = max(i for i, b in enumerate(seq) if b != 'Pas')
    niveau, farve = A.parse(seq[sidste])
    spilfoerer = next(i % 4 for i, b in enumerate(seq) if b != 'Pas' and i % 2 == sidste % 2 and A.parse(b)[1] == farve)
    return niveau, farve, spilfoerer


def fordelinger(ns, rng):
    """Tilfældige Øst–Vest-hænder til de samme Nord–Syd-hænder; kun dem, hvor Øst og Vest stadig ville passe."""
    brugt = {(s, r) for i in (0, 2) for s in A.SUITS for r in ns[i][s]}
    rest = [(s, r) for s in A.SUITS for r in range(2, 15) if (s, r) not in brugt]
    ud = []
    while len(ud) < FORDELINGER:
        rng.shuffle(rest)
        haender = [{s: sorted((r for t, r in del_ if t == s), reverse=True) for s in A.SUITS} for del_ in (rest[:13], rest[13:])]
        if not any(udenfor_for_modparten(h) for h in haender):
            ud.append([ns[0], haender[0], ns[2], haender[1]])
    return ud


def kan_meldes(lv, s, p, aabner, op):
    """Kan kontrakten nås efter åbningen op fra plads aabner? Åbningens farve spilles altid af åbneren."""
    op_lv, op_s = A.parse(op)
    trin, start = (lv - 1) * 5 + 'CDHSN'.index(s), (op_lv - 1) * 5 + 'CDHSN'.index(op_s)
    return trin >= start and (p == aabner or (trin > start and s != op_s))


def dom(hs, niveau, farve, spilfoerer, tabeller, faktisk, aabner, op):
    """Systemets kontrakt og den bedste Nord–Syd-kontrakt, der kan meldes, i gennemsnit over fordelingerne (ingen i zonen)."""
    def snit(lv, s, p):
        return sum(M.score(lv, s, t[(s, p)]) for t in tabeller) / len(tabeller)

    def hjem(lv, s, p):
        return sum(t[(s, p)] >= lv + 6 for t in tabeller)

    vores = snit(niveau, farve, spilfoerer)
    bedst = max(((snit(lv, s, p), -lv, s, p, lv) for s in 'CDHSN' for p in (0, 2) for lv in range(1, 8) if kan_meldes(lv, s, p, aabner, op)), key=lambda x: x[:2])
    ud = {'stik': faktisk[(farve, spilfoerer)], 'hjem': hjem(niveau, farve, spilfoerer)}
    score, _, s, p, lv = bedst
    if score - vores >= MARGIN and (lv, s) != (niveau, farve):
        ud['bedre'] = {'bud': A_bud(lv, s), 'melder': PLADS[p], 'hjem': hjem(lv, s, p)}
    return ud


def A_bud(lv, s):
    return f"{lv}{'NT' if s == 'N' else {'C': '♣', 'D': '♦', 'H': '♥', 'S': '♠'}[s]}"


def luk(seq, forkl):
    """Forløbet vises til og med tre passer; de tilføjede passer er ikke valg (ingen forklaring)."""
    mangler = 3 - (len(seq) - 1 - max(i for i, b in enumerate(seq) if b != 'Pas'))
    return seq + ['Pas'] * mangler, forkl + [None] * mangler


def regel_hash():
    """Fingeraftryk af regelfilen; testen fejler, når den er ændret siden datafilen blev bygget."""
    with open(os.path.join(M.ROD, 'dealer', 'regler', 'grundsystem-2-over-1.yaml'), 'rb') as f:
        return hashlib.sha256(f.read().replace(b'\r', b'')).hexdigest()


def byg():
    k = M.K[SYSTEM]
    pulje = json.load(open(PULJE, encoding='utf-8'))
    typer = {(h['situation'], h['correct']) for h in pulje['hands']}
    rng = random.Random(SEED)
    spil, antal, set_ = [], {'aabner': 0, 'svarer': 0}, {}
    while min(antal.values()) < ANTAL:
        hs = M.rand_deal(rng)          # N, Ø, S, V
        op = A.aabning(SYSTEM, hs[0])
        if not op or udenfor_for_modparten(hs[1]) or udenfor_for_modparten(hs[3]):
            continue
        post = A.meld(SYSTEM, hs, 0, op)
        if post['status'] != A.FULDFOERT:
            continue
        seq = post['seq']              # plads 0 (åbneren), 1, 2 (svareren), 3
        roller = [r for r, start in (('aabner', 4), ('svarer', 2)) if len(seq[start::4]) >= 2 and antal[r] < ANTAL
                  and set_.get((r, tuple(seq)), 0) < LOFT]
        if not roller:
            continue
        rolle = min(roller, key=lambda r: antal[r])
        antal[rolle] += 1
        set_[(rolle, tuple(seq))] = set_.get((rolle, tuple(seq)), 0) + 1
        # Brugeren sidder altid Syd: som åbner drejes bordet en halv omgang
        if rolle == 'aabner':
            hs = [hs[2], hs[3], hs[0], hs[1]]
        giver = 2 if rolle == 'aabner' else 0
        forkl = []
        for i, bud in enumerate(seq):
            if i % 2:
                forkl.append(None)
            elif i == 0:
                forkl.append({'v': AABNING[op][0], 'en': AABNING[op][1]})
            else:
                sid = A.FORLOEB[SYSTEM][' - '.join(seq[:i]) + ' - ?']
                haand = hs[(giver + i) % 4]
                melding, regel = k.svar(sid, R.Haand(haand))
                assert melding == bud, (sid, melding, bud)
                f = {'s': sid, 'v': regel['viser'], 'en': regel['viser_en']}
                g = graense(k, sid, haand)
                if g:
                    f['g'] = g
                if (sid, bud) not in typer:
                    f['ny'] = 1        # typen findes ikke i træneren og kan ikke gemmes i Dine fejl
                forkl.append(f)
        niveau, farve, sp = kontrakt(seq)
        seq, forkl = luk(seq, forkl)
        spil.append({'rolle': rolle, 'haender': [M.pbn(h) for h in hs], 'meld': seq, 'forkl': forkl,
                     'slut': {'bud': A_bud(niveau, farve), 'melder': PLADS[(giver + sp) % 4]}, '_hs': hs, '_k': (niveau, farve, (giver + sp) % 4), '_aab': (giver, op)})

    # dobbeltdummy for det rigtige giv og de tilfældige fordelinger (spilføreren er Nord eller Syd)
    for n, s in enumerate(spil):
        hs, (niveau, farve, sp) = s.pop('_hs'), s.pop('_k')
        aabner, op = s.pop('_aab')
        alle = [hs] + fordelinger(hs, random.Random(SEED * 1000 + n))
        tabs = []
        deals = [Deal('N:' + ' '.join(M.pbn(x) for x in h)) for h in alle]
        for i in range(0, len(deals), 10):
            tabs += calc_all_tables(deals[i:i + 10])
        tal = [A.dds_tal(t) for t in tabs]
        s['slut'].update(dom(hs, niveau, farve, sp, tal[1:], tal[0], aabner, op))
        s['id'] = n + 1
    return {'system': SYSTEM, 'regler': regel_hash(), 'fordelinger': FORDELINGER, 'spil': spil}


if __name__ == '__main__':
    data = byg()
    with open(UD, 'w', encoding='utf-8', newline='\n') as f:
        f.write('{"system":%s,"regler":"%s","fordelinger":%d,"spil":[\n' % (json.dumps(data['system']), data['regler'], data['fordelinger']))
        f.write(',\n'.join(json.dumps(s, ensure_ascii=False, separators=(',', ':')) for s in data['spil']))
        f.write('\n]}\n')
    ny = sum(1 for s in data['spil'] for x in s['forkl'] if x and x.get('ny'))
    print(len(data['spil']), 'spil;', len({tuple(s['meld']) for s in data['spil']}), 'forskellige forløb;', ny, 'meldinger uden type i træneren')
