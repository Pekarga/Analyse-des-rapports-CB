"""Prudence sur les documents scannés : distinguer ce que le CB a écrit de ce que l'OCR a mal lu.

- un montant aberrant (« 1 » pour un total de 216 662 902) est une erreur de lecture : il n'est pas reproché au CB ;
- un montant qui ne diffère que d'un chiffre peut l'être aussi, comme les totaux qu'il fausse : l'écart est gardé,
  mais ne compte pas comme majeur ;
- une ligne de sommaire faite de mots inconnus du document est illisible : elle n'est pas citée comme un écart.
"""
from __future__ import annotations

import difflib
import re
from collections import Counter

from .texte import lire_nombre, normaliser

NOTE_LECTURE = " [Montant probablement mal lu sur le scan : non retenu, à vérifier sur l'original.]"
NOTE_CHIFFRE = " [Un seul chiffre diffère : erreur de lecture possible, à vérifier sur l'original.]"

NOTE_REPERCUSSION = " [Même écart qu'un montant peut-être mal lu du même tableau : à vérifier sur l'original.]"


def _valeur(texte: str) -> float | None:
    return lire_nombre((texte or "").replace("%", "").replace("FCFA", "").strip())


def lecture_aberrante(constate: str, attendu: str) -> bool:
    """Ordres de grandeur sans rapport (facteur 1 000 et plus) entre un montant lu et le montant recalculé."""
    if "%" in f"{constate}{attendu}":  # montant placé dans la colonne des taux : ce peut être l'erreur du CB
        return False
    a, b = _valeur(constate), _valeur(attendu)
    if a is None or b is None:
        return False
    petit, grand = sorted((abs(a), abs(b)))
    return grand >= 100_000 and grand >= 1000 * petit


def un_chiffre_pres(constate: str, attendu: str) -> bool:
    """Un seul chiffre remplacé, ajouté ou perdu (montants d'au moins cinq chiffres)."""
    if "%" in f"{constate}{attendu}" or _valeur(constate) is None or _valeur(attendu) is None:
        return False
    court, long_ = sorted((re.sub(r"\D", "", constate), re.sub(r"\D", "", attendu)), key=len)
    if len(court) < 5 or len(long_) - len(court) > 1:
        return False
    if len(court) == len(long_):
        return sum(x != y for x, y in zip(court, long_)) == 1
    return any(long_[:i] + long_[i + 1:] == court for i in range(len(long_)))


def confusion_5_9(constate: str, attendu: str) -> bool:
    """Le seul chiffre qui diffère est un 5 d'un côté et un 9 de l'autre : confusion habituelle de l'OCR."""
    a, b = re.sub(r"\D", "", constate or ""), re.sub(r"\D", "", attendu or "")
    return (un_chiffre_pres(constate, attendu) and len(a) == len(b)
            and [{x, y} for x, y in zip(a, b) if x != y] == [{"5", "9"}])


def codes_proches(a: str, b: str) -> bool:
    """Deux codes d'activité qui ne diffèrent que d'un chiffre (remplacé, ajouté ou perdu) ou de deux au plus."""
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() >= 0.85 and a[-3:] == b[-3:]


def nuancer(constats: list) -> None:
    """Requalifie les constats chiffrés d'un document scanné qui peuvent venir de la lecture optique."""
    def ecart(c) -> float | None:
        a, b = _valeur(c.constate), _valeur(c.attendu)
        return None if a is None or b is None or "%" in f"{c.constate}{c.attendu}" else round(abs(a - b))

    # Un chiffre mal lu dans une ligne se répercute, du même montant, sur les totaux du tableau
    montants = Counter((c.tableau, ecart(c)) for c in constats if c.nature == "fiabilite" and ecart(c))
    confus = {(c.tableau, ecart(c)) for c in constats if confusion_5_9(c.constate, c.attendu)}
    # Le calcul de la ligne et celui de la colonne désignent la même confusion 5/9 : c'est la lecture qui est en cause
    mal_lus = {k for k in confus if montants[k] >= 2}
    douteux = {(c.tableau, ecart(c)) for c in constats if un_chiffre_pres(c.constate, c.attendu)}
    for c in constats:
        if c.nature not in ("fiabilite", "coherence"):
            continue
        if lecture_aberrante(c.constate, c.attendu) or (c.nature == "fiabilite" and (c.tableau, ecart(c)) in mal_lus):
            c.nature, c.gravite = "lecture", "Information"
            c.message += NOTE_LECTURE
        elif c.gravite == "Majeure" and un_chiffre_pres(c.constate, c.attendu):
            c.gravite = "Mineure"
            c.message += NOTE_CHIFFRE
        elif c.gravite == "Majeure" and ecart(c) and (c.tableau, ecart(c)) in douteux:
            c.gravite = "Mineure"
            c.message += NOTE_REPERCUSSION


def _mots(texte: str) -> list[str]:
    return re.findall(r"[a-z]{4,}", normaliser(texte))


def vocabulaire(*textes: str) -> set[str]:
    return {m for t in textes for m in _mots(t)}


def illisible(texte: str, connus: set[str]) -> bool:
    """Vrai si moins de la moitié des mots (4 lettres et plus) figurent ailleurs dans le document ou le canevas."""
    mots = _mots(texte)
    return not mots or sum(m in connus for m in mots) * 2 < len(mots)
