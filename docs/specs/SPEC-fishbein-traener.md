# SPEC: Fishbein-træner (forsvar mod spær på 3-trinnet)

Opgave 3 i Franks opgaveliste 15. december 2026. Frank bad om "den lille udgave".

## Kilder og rettelser
Wikipedia (Fishbein convention) og Bridge for Pleasure (Defence to Pre-empts):
- Næste farve over spærreåbningen er oplysning; dobling er straf; over 3♠ er oplysningsmeldingen 4♣.
- Makker svarer som på en oplysningsdobling og må passe med lang farve i oplysningsfarven.
- 3NT har sin sædvanlige naturlige betydning.
- AI-forslagets 3♠-situation (dobling som oplysning) findes ikke i kilderne og er droppet.
- Kilderne giver ingen hp-tal eller svarerregler. Træningsskøn (kun i regelfilen, ikke på kortet): 12+ hp til oplysning/straf, 16+ hp til 3NT, svarer vælger billigste/længste af de to andre farver.

## Bygget
- `dealer/regler/fishbein.yaml`, `dealer/fishbein.py`, `pools/fishbein.json`, `data/kort/fishbein.json`, `tools/tjek_fishbein.py`.
- 8 situationer: indmelder over 3♣/3♦/3♥/3♠ (3NT, oplysning, dobling, pas) og makkers svar efter oplysningen; 296 hænder (196 + 100 ekstra).
- Test: `python3 tools/tjek_fishbein.py [--huller]`.
