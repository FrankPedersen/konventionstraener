"""
Accepttest for Lightner-træneren (docs/specs/SPEC-lightner-dobling-traener.md).

    python3 tools/tjek_lightner_dobling.py

Tjekker puljen pools/lightner-dobling.json: 62 giv- og 62 læs-hænder, 6 i en major doblet af Øst, Syd med 6+ trumf og 15+ hp, Nord med 5–6 i den meldte sidefarve
og mindst 28 hp sammen med Syd, Øst med renonce i sidefarven, Vest (dig) med 1–5 kort i den, rigtige svar = alle Vests kort i sidefarven (giv) eller det første valg (læs),
at bordet ikke vises, at teksten nævner meldeforløbet, at hver hånd har 13 forskellige kort, og at konventionen og kortet findes.
"""
import json
import os
import sys

ROD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


HP = {14: 4, 13: 3, 12: 2, 11: 1}
SYM = {'S': '♠', 'H': '♥', 'D': '♦', 'C': '♣'}
hp = lambda h: sum(HP.get(r, 0) for s in 'SHDC' for r in h[s])
antal = lambda h, s: len(h[s])

pulje = json.load(open(os.path.join(ROD, 'pools', 'lightner-dobling.json'), encoding='utf-8'))
skal(list(pulje['situations']) == ['lightner_udspil'], 'puljen skal have situationen lightner_udspil')
skal('en' in pulje['situations']['lightner_udspil'], 'situationen skal have en engelsk udgave')
modes = {'giv': 0, 'laes': 0}
for i, h in enumerate(pulje['hands']):
    m = f'hånd {i} ({h["mode"]})'
    modes[h['mode']] = modes.get(h['mode'], 0) + 1
    T, X = h['trumf'], h['skjult']['farve']
    skal(T in 'SH' and X in 'SHDC' and X != T, f'{m}: trumf {T}, sidefarve {X}')
    skal(h['kontrakt'] == f'6{SYM[T]}', f'{m}: kontrakten er {h["kontrakt"]}')
    skal(h['du'] == 'Vest' and h['bordet'] is None and h['stik'] == [] and h['historik'] == [], f'{m}: Vest skal spille ud uden bord')
    N, E, S, W = h['skjult']['bordet'], h['skjult']['oest'], h['skjult']['syd'], h['haand']
    alle = [(f, r) for hand in (N, E, S, W) for f in 'SHDC' for r in hand[f]]
    skal(len(alle) == 52 and len(set(alle)) == 52, f'{m}: de fire hænder er ikke 52 forskellige kort')
    skal(all(sum(len(x[f]) for f in 'SHDC') == 13 for x in (N, E, S, W)), f'{m}: en hånd har ikke 13 kort')
    skal(antal(S, T) >= 6 and hp(S) >= 15, f'{m}: Syd har {antal(S, T)} trumf og {hp(S)} hp')
    skal(5 <= antal(N, X) <= 6 and antal(N, T) >= 2 and hp(N) >= 12 and hp(N) + hp(S) >= 28, f'{m}: Nord {antal(N, X)} i sidefarven, {hp(N)} hp, sammen {hp(N) + hp(S)}')
    skal(antal(E, X) == 0, f'{m}: Øst skal have renonce i sidefarven')
    skal(1 <= antal(W, X) <= 5, f'{m}: Vest har {antal(W, X)} i sidefarven')
    forloeb = f"Syd 1{SYM[T]}, Nord 2{SYM[X]}, Syd 3{SYM[T]}, Nord 6{SYM[T]}, Øst dobler"
    skal(forloeb in h['tekst'], f'{m}: teksten nævner ikke meldeforløbet')
    skal(forloeb.replace('Syd', 'South').replace('Nord', 'North').replace('Øst dobler', 'East doubles') in h['en']['tekst'], f'{m}: den engelske tekst nævner ikke meldeforløbet')
    if h['mode'] == 'giv':
        skal(sorted(h['valg']) == sorted(f'{f}{r}' for f in 'SHDC' for r in W[f]), f'{m}: valgene er ikke Vests 13 kort')
        skal(sorted(h['rigtige']) == sorted(f'{X}{r}' for r in W[X]), f'{m}: de rigtige svar er ikke alle Vests kort i sidefarven')
    else:
        skal(h['valg'][0] == h['rigtige'][0] and len(h['valg']) == 4, f'{m}: det første valg skal være det rigtige, og der skal være fire')
        skal('Lightner' in h['hvorfor'], f'{m}: forklaringen nævner ikke Lightner')
skal(modes['giv'] == 62 and modes['laes'] == 62, f'puljen har {modes}')

liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'lightner-dobling']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "lightner-dobling"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0] and post[0].get('side') == 'markering.html', 'posten skal være klar, have et en-felt og side markering.html')
    skal(post[0].get('emne') == 'doblinger', 'emnet skal være doblinger')
kort = json.load(open(os.path.join(ROD, 'data', 'kort', 'lightner-dobling.json'), encoding='utf-8'))
skal(kort['type'] == 'modspil' and kort['traener']['url'] == 'markering.html?k=lightner-dobling', 'kortet skal være et modspilskort med trænerens adresse')
for i, e in enumerate(kort['eksempler'], 1):
    match = [h for h in pulje['hands'] if h['mode'] == 'giv' and h['haand'] == e['haand']]
    skal(match and e['svar'] in match[0]['rigtige'], f'kortets eksempel {i} står ikke i puljen eller har et forkert svar')

if fejl:
    print('FEJL:')
    for f in fejl[:40]:
        print(' -', f)
    sys.exit(1)
print(f'Lightner-dobling: i orden ({len(pulje["hands"])} hænder)')
