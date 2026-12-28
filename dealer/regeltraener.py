"""
Fælles bygger til trænere, der kun består af en regelfil (dealer/regler/<id>.yaml): regelmotoren finder de rigtige svar.
Modulet for hver konvention angiver regelfil, hvem der melder først, og bonusspørgsmålet.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import haand_streng, kald, rang

PER_CALL = 7
HER = os.path.dirname(os.path.abspath(__file__))


def spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


class Traener:
    def __init__(self, cid, foerste, bonus, roller=None, max_hp=20):
        """foerste: 'Makker' eller 'Modstander' (den første melding i forløbet). bonus: funktion (sid) -> spørgsmål."""
        self.K = R.laes(os.path.join(HER, 'regler', f'{cid}.yaml'))
        self.foerste, self.max_hp = foerste, max_hp
        self.SITUATIONS, self.CLASSIFIERS, self.SAMPLERS, self.PER = {}, {}, {}, {}
        for sid in self.K.raekkefoelge:
            self.SITUATIONS[sid] = {"rolle": (roller or {}).get(sid) or self.K.rolle(sid), "auction": self.auction(sid), "calls": self.calls(sid), "bonus": bonus(sid)}
            if 'XX' in self.SITUATIONS[sid]["calls"]:
                self.SITUATIONS[sid]["allowXX"] = True
            self.CLASSIFIERS[sid] = self._classify(sid)
            self.SAMPLERS[sid] = {m: self._sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in self.K.situationer[sid]['regler'])}
            self.PER[sid] = PER_CALL

    def auction(self, sid):
        forud = self.K.forloeb(sid)[:-1]
        if len(forud) % 4 == 0:  # fire meldinger før: du har selv meldt først (åbners 2. melding)
            roller = ['Dig', 'Modstander', 'Makker', 'Modstander']
        elif len(forud) > 2 and self.foerste == 'Makker':  # seks meldinger før: makker først, dit svar, makkers næste
            roller = ['Makker', 'Modstander', 'Dig', 'Modstander']
        else:
            roller = ['Makker', 'Modstander'] if self.foerste == 'Makker' else ['Modstander', 'Makker']
        return [[roller[i % len(roller)], kald(t)] for i, t in enumerate(forud)]

    def calls(self, sid):
        """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud, så der er mindst syv."""
        c = {kald(r['melding']) for r in self.K.situationer[sid]['regler']} | {'Pas'}
        laveste = max((rang(x) for _, x in self.auction(sid)), default=0) + 1
        for b in ['1♥', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♣', '3♦', '3♥', '3♠', '3NT', '4♣']:
            if len(c) >= 7:
                break
            if rang(b) >= laveste:
                c.add(b)
        return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (0, 1) if x in ('X', 'XX') else (1, rang(x)))

    def forklaring(self, regel, hand, hp):
        f, c = haand_streng(hand), kald(regel['melding'])
        return tx(f"{hp} hp og fordelingen {f}: {c}. Meldingen viser: {regel['viser']}.",
                  f"{hp} HCP and the shape {f}: {c}. The call shows: {regel['viser_en']}.")

    def _classify(self, sid):
        def classify(hand, hp):
            h = R.Haand(hand)
            if not self.K.naar_frem(sid, h):
                return None
            melding, regel = self.K.svar(sid, h)
            if regel is None:
                return None
            return kald(melding), self.forklaring(regel, hand, hp)
        return classify

    def _sampler(self, sid, melding):
        """Trækker en hånd, hvor den første regel, der passer, giver meldingen."""
        def sampler():
            for _ in range(60000):
                form = R.traek_form()
                if max(form) > 7:
                    continue
                hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
                h = R.Haand(hand)
                if h.hp > self.max_hp or not self.K.naar_frem(sid, h):
                    continue
                m, regel = self.K.svar(sid, h)
                if regel is not None and m == melding:
                    return hand, h.hp, h.sp
            return None
        # build_pool slår meldingen op med det navn, træneren viser
        return sampler

    def export_pool(self, path):
        samplers = {sid: {kald(m): f for m, f in d.items()} for sid, d in self.SAMPLERS.items()}
        return build_pool(path, self.SITUATIONS, self.CLASSIFIERS, samplers, self.PER)
