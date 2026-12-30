"""
Laver hånd-puljerne til konventionstræneren: pools/<konvention>.json.

    python build_pools.py              # alle konventioner
    python build_pools.py multiforsvar # kun én

En ny konvention får sit eget modul i dealer/ med en export_pool(path) og
tilføjes i CONVENTIONS herunder og i data/konventioner.json.

Træningen er på dansk og engelsk (knappen på forsiden, assets/lang.js): al tekst, der vises i
træneren, skrives som tx('dansk', 'English') fra dealer/core.py, og nye poster i data/*.json får
et "en"-felt med de engelske tekster.
"""
import os
import sys

from types import SimpleNamespace

from dealer import (ass, bekkasin, cuebids, dont, fjerde_farve, kontrolsvar, lebensohl, multiforsvar,
                    omvendt_bergen, rkc1430, stayman, tofarvet, transfer, xysans,
                    ff_bergen, ff_trial, ff_fast, ff_2over1, ff_genmeld, ff_minor,
                    ff_transfer, ff_gerber, ff_2kl, ff_ogust, ff_rkc,
                    ff_michaels, ff_genaabning, ff_doblinger, ff_kravpas, ff_lebensohl, ff_flannery, ff_revers,
                    landy, kamp_stoette, kamp_konk, markering, truscott, crowhurst, multi_2ru, muiderberg, brozel, okuneff, gazzilli, smolen, texas, trelde, splinter, exclusion_blackwood, jacoby_2nt, josephine_5nt,
                    ekren_2ru, rubensohl, namyats, leaping_michaels, marionet_stayman, marionet_stayman_dk, fishbein, voigt, benjamin,
                    cappelletti, revers, omvendt_drury, bergen, kokish, feature_ask, grundsystem_2_over_1, grundsystem_acol, grundsystem_sayc, grundsystem_dansk_bridge_standard, grundsystem_nordisk_standard, grundsystem_polsk_klor, grundsystem_center_system, grundsystem_praecisionskloer, serious_3nt, xyz, responsiv_dobling, ostot, usp, minor_swiss, gaaende_minor, spaer_relae, svag_springstoette, svagt_springskift, steens_2nt, koebenhavn, garbage_stayman, kelsey, pointsvar_2kl, maksimaldobling, strafpas, udspilsdirigerende_dobling, straf_eller_oplysende, stenberg_2nt, svar_2nt, dopi_ropi, stayman_invit, minorwood, mixed_raise, esser_eller_invit, walsh, bart, blackwood, transfer_walsh, overfoeringer_2nt)

CONVENTIONS = {
    "multiforsvar": multiforsvar,
    "bekkasin": bekkasin,
    "xy-sans": xysans,
    "ff-dont": dont,
    "stayman": stayman,
    "ff-ass": ass,
    "forslag-2kl-kontrolsvar": kontrolsvar,
    "michaels": SimpleNamespace(export_pool=tofarvet.export_michaels),
    "usaedvanlig-2nt": SimpleNamespace(export_pool=tofarvet.export_unusual),
    "lebensohl": lebensohl,
    "omvendt-bergen": omvendt_bergen,
    "transfer": transfer,
    "1430": rkc1430,
    "cuebids": cuebids,
    "fjerde-farve": fjerde_farve,
    "ff-revideret-omvendt-bergen": ff_bergen,
    "ff-trial-bids": ff_trial,
    "ff-fast-arrival": ff_fast,
    "ff-two-over-one": ff_2over1,
    "ff-staerke-genmeldinger": ff_genmeld,
    "ff-omvendt-minor": ff_minor,
    "ff-overfoeringer": ff_transfer,
    "ff-gerber": ff_gerber,
    "ff-2kl": ff_2kl,
    "ff-ogust": ff_ogust,
    "ff-1430": ff_rkc,
    "ff-michaels": ff_michaels,
    "ff-genaabning": ff_genaabning,
    "ff-doblinger": ff_doblinger,
    "ff-kravpas": ff_kravpas,
    "ff-lebensohl": ff_lebensohl,
    "ff-flannery": ff_flannery,
    "ff-revers": ff_revers,
    "kamp-landy": landy,
    "kamp-stoette-def": SimpleNamespace(export_pool=kamp_stoette.exporter("def")),
    "kamp-stoette-off": SimpleNamespace(export_pool=kamp_stoette.exporter("off")),
    "kamp-stoette-minor": SimpleNamespace(export_pool=kamp_stoette.exporter("minor")),
    "kamp-efter-od": SimpleNamespace(export_pool=kamp_stoette.exporter("od")),
    "kamp-gif": SimpleNamespace(export_pool=kamp_konk.exporter("gif")),
    "kamp-2020": SimpleNamespace(export_pool=kamp_konk.exporter("2020")),
    "kamp-doblinger": SimpleNamespace(export_pool=kamp_konk.exporter("dobl")),
    "kamp-1ut-indmeldt": SimpleNamespace(export_pool=kamp_konk.exporter("ut8")),
    "kamp-1ut-forsvar": SimpleNamespace(export_pool=kamp_konk.exporter("ut9")),
    "markeringer": SimpleNamespace(export_pool=markering.exporter("markeringer")),
    "lavinthal": SimpleNamespace(export_pool=markering.exporter("lavinthal")),
    "lightner-dobling": SimpleNamespace(export_pool=markering.exporter("lightner-dobling")),
    "truscott": truscott,
    "crowhurst": crowhurst,
    "multi-2ru": multi_2ru,
    "muiderberg": muiderberg,
    "brozel": brozel,
    "okuneff": okuneff,
    "gazzilli": gazzilli,
    "smolen": smolen,
    "texas": texas,
    "trelde": trelde,
    "splinter": splinter,
    "jacoby-2nt": jacoby_2nt,
    "josephine-5nt": josephine_5nt,
    "exclusion-blackwood": exclusion_blackwood,
    "ekren-2ru": ekren_2ru,
    "rubensohl": rubensohl,
    "namyats": namyats,
    "leaping-michaels": leaping_michaels,
    "fishbein": fishbein,
    "voigt": voigt,
    "marionet-stayman": marionet_stayman,
    "marionet-stayman-dk": marionet_stayman_dk,
    "benjamin": benjamin,
    "cappelletti": cappelletti,
    "revers": revers,
    "omvendt-drury": omvendt_drury,
    "bergen": bergen,
    "kokish": kokish,
    "feature-ask": feature_ask,
    "grundsystem-2-over-1": grundsystem_2_over_1,
    "grundsystem-dansk-bridge-standard": grundsystem_dansk_bridge_standard,
    "grundsystem-nordisk-standard": grundsystem_nordisk_standard,
    "grundsystem-polsk-klor": grundsystem_polsk_klor,
    "grundsystem-acol": grundsystem_acol,
    "grundsystem-sayc": grundsystem_sayc,
    "grundsystem-praecisionskloer": grundsystem_praecisionskloer,
    "grundsystem-center-system": grundsystem_center_system,
    "serious-3nt": serious_3nt,
    "responsiv-dobling": responsiv_dobling,
    "xyz": xyz,
    "ostot": ostot,
    "walsh": walsh,
    "bart": bart,
    "maksimaldobling": maksimaldobling,
    "strafpas": strafpas,
    "udspilsdirigerende-dobling": udspilsdirigerende_dobling,
    "straf-eller-oplysende": straf_eller_oplysende,
    "usp": usp,
    "minor-swiss": minor_swiss,
    "gaaende-minor": gaaende_minor,
    "spaer-relae": spaer_relae,
    "svag-springstoette": svag_springstoette,
    "svagt-springskift": svagt_springskift,
    "steens-2nt": steens_2nt,
    "stenberg-2nt": stenberg_2nt,
    "koebenhavn": koebenhavn,
    "garbage-stayman": garbage_stayman,
    "kelsey": kelsey,
    "pointsvar-2kl": pointsvar_2kl,
    "svar-2nt": svar_2nt,
    "dopi-ropi": dopi_ropi,
    "stayman-invit": stayman_invit,
    "minorwood": minorwood,
    "blackwood": blackwood,
    "transfer-walsh": transfer_walsh,
    "overfoeringer-2nt": overfoeringer_2nt,
    "mixed-raise": mixed_raise,
    "esser-eller-invit": esser_eller_invit,
}

def main(names):
    here = os.path.dirname(os.path.abspath(__file__))
    for name in names or CONVENTIONS:
        path = os.path.join(here, 'pools', f'{name}.json')
        counts = CONVENTIONS[name].export_pool(path)
        print(f"{name}: {sum(counts.values())} hænder {counts}")

if __name__ == '__main__':
    main(sys.argv[1:])
