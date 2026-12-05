"""Sidens HTML uden topbjælken og den lokale række, så tjek, der sammenligner med et ældre tag, ikke ser dem
(../SPEC-navigation-og-layout.md, del 2b). Både den gamle bjælke (assets/topbar.js) og den fælles fjernes."""
import re

MOENSTRE = [
    r'<link rel="stylesheet" href="(?:\.\./)?assets/topbjaelke\.css">\n',
    r'<header id="topbjaelke"[^>]*></header>\n<script src="(?:\.\./)?assets/(?:topbar|topbjaelke)\.js"></script>\n',
    r'<div id="lokalraekke"[^>]*></div>\n<script src="(?:\.\./)?assets/lokalraekke\.js"></script>\n',
]


def uden_bjaelke(tekst):
    tekst = tekst.replace('\r\n', '\n')
    for m in MOENSTRE:
        tekst = re.sub(m, '', tekst)
    return tekst.replace('#topbjaelke, #lokalraekke, #sidefod{', '#topbjaelke, #sidefod{')
