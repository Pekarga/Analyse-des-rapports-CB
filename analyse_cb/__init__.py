"""Analyse automatisée des rapports des Contrôleurs Budgétaires (CB) auprès des EPN.

Usage rapide :
    from analyse_cb import analyser, remplir_modele
    res = analyser("rapport.docx")
    remplir_modele(res, "analyse.xlsx")
"""
__version__ = "3.15.2"  # avant les imports : les modules de restitution l'utilisent

from .analyse import InfosRapport, ResultatAnalyse, analyser, charger_parametres  # noqa: E402
from .excel import remplir_modele, tableau_de_bord  # noqa: E402

__all__ = ["analyser", "remplir_modele", "tableau_de_bord", "InfosRapport", "ResultatAnalyse", "charger_parametres"]
