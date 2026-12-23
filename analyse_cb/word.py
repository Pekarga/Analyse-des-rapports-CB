"""Fichier d'analyse au format Word (document de restitution).

Le document reprend la structure et les libellés du modèle de fichier d'analyse (grille Excel de la DCB, ou modèle
importé) : identification du rapport, I. délai de transmission, II. analyse de la forme, III. analyse du fond,
IV. difficultés et suggestions, V. appréciation générale et suite à donner.

Il peut s'appuyer sur un modèle Word importé dans les Paramètres (en-tête, logo, pied de page, styles, bloc de
signature) : les champs {{EPN}}, {{CONTROLEUR}}, {{PERIODE}}… y sont remplacés, et la grille d'analyse est insérée à
l'emplacement de {{ANALYSE}} (à la fin du document s'il n'y figure pas).
"""
from __future__ import annotations

import re
from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

from . import __version__
from .analyse import (A_APPRECIER, A_VERIFIER, COHERENT, CONFORME, FIABLE, INCOHERENT, NON_APPLICABLE,
                      NON_CONFORME, NON_FIABLE, NON_RENSEIGNE, SANS_OBJET)
from .texte import normaliser

BLEU_FONCE = "1F4E78"
FOND_STATUT = {CONFORME: "C6EFCE", FIABLE: "C6EFCE", COHERENT: "C6EFCE", "Retenue": "C6EFCE",
               NON_CONFORME: "FFC7CE", NON_FIABLE: "FFC7CE", INCOHERENT: "FFC7CE", NON_RENSEIGNE: "FFC7CE",
               A_VERIFIER: "FFEB9C", A_APPRECIER: "FFEB9C", NON_APPLICABLE: "EDEDED", SANS_OBJET: "EDEDED"}
CHAMPS = (("EPN", "dénomination de l'EPN"), ("CONTROLEUR", "Contrôleur Budgétaire"), ("PERIODE", "période couverte"),
          ("DATE_RECEPTION", "date de réception par la DCB"), ("DATE_LIMITE", "date limite de transmission"),
          ("DELAI", "appréciation du délai"), ("CHARGE_ETUDES", "Chargé d'Études"), ("DATE_ANALYSE", "date de l'analyse"),
          ("RAPPORT", "nom du fichier du rapport"), ("FORME", "taux de conformité de la forme"),
          ("FOND", "taux de fiabilité / cohérence"), ("SUITE_A_DONNER", "suite à donner"),
          ("ANALYSE", "emplacement de la grille d'analyse"))
RE_CHAMP = re.compile(r"\{\{\s*([A-Z_]+)\s*\}\}")
CATEGORIES_DS = (("execution", "Principales contraintes de l'exécution du budget de l'EPN"),
                 ("controle", "Principales contraintes dans le contrôle de l'exécution du budget de l'EPN"),
                 ("gestion", "Contraintes liées à la gestion de l'établissement"))


# ------------------------------------------------------------------ mise en forme
def _ombrer(cellule, couleur: str) -> None:
    tc = cellule._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), couleur)
    tc.append(shd)


def _ecrire(cellule, texte, gras: bool = False, taille: float = 9, centre: bool = False, couleur: str | None = None,
            italique: bool = False, retrait: float = 0) -> None:
    lignes = [l for l in str(texte if texte is not None else "").split("\n")] or [""]
    cellule.text = ""
    p = cellule.paragraphs[0]
    for i, ligne in enumerate(lignes):
        if i:
            p = cellule.add_paragraph()
        p.paragraph_format.space_after = Pt(1)
        if retrait:
            p.paragraph_format.left_indent = Cm(retrait)
        if centre:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(ligne)
        r.font.size = Pt(taille)
        r.bold = gras
        r.italic = italique
        if couleur:
            r.font.color.rgb = RGBColor.from_string(couleur)


COCHEE, VIDE = "\u2611", "\u2610"  # ☑ ☐
CRITERES_DS = {"difficultes": ("Pertinence", "Exhaustivité"),
               "suggestions": ("Pertinence", "Exhaustivité", "Cohérence entre difficultés et suggestions")}


def _symbole(p, cochee: bool, taille: float):
    r = p.add_run(COCHEE if cochee else VIDE)
    r.font.size = Pt(taille)
    r.font.name = "Segoe UI Symbol"
    r._element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:eastAsia"), "Segoe UI Symbol")
    r.bold = cochee
    return r


def _cases(cellule, choix: list[tuple[str, bool]], vertical: bool = False, taille: float = 9,
           note: str = "", centre: bool = True) -> None:
    """Cases à cocher libellées, comme dans la fiche d'analyse (« ☑ Oui ☐ Non », « ☐ Délai respecté »…) :
    la case correspondante est cochée, les autres restent vides ; `note` s'ajoute en petit dessous."""
    cellule.text = ""
    p = cellule.paragraphs[0]
    for i, (libelle, cochee) in enumerate(choix):
        if i and vertical:
            p = cellule.add_paragraph()
        elif i:
            p.add_run("   ")
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if centre else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_after = Pt(0)
        _symbole(p, cochee, taille + 2.5)
        r = p.add_run(" " + libelle)
        r.font.size = Pt(taille)
        r.bold = cochee
    if note:
        q = cellule.add_paragraph()
        q.alignment = WD_ALIGN_PARAGRAPH.CENTER if centre else WD_ALIGN_PARAGRAPH.LEFT
        q.paragraph_format.space_after = Pt(0)
        r = q.add_run(note)
        r.font.size = Pt(7.5)
        r.italic = True


def _oui_non(cellule, valeur: str, oui: str, non: str) -> None:
    """« ☑ Oui ☐ Non » (ou l'inverse) ; « Sans objet » écrit en clair ; autre statut : cases vides."""
    if valeur in (NON_APPLICABLE, SANS_OBJET):
        _ecrire(cellule, "Sans objet", centre=True, italique=True, taille=8.5)
    else:
        _cases(cellule, [("Oui", valeur == oui), ("Non", valeur == non)])
    _ombrer(cellule, FOND_STATUT.get(valeur, "FFFFFF"))


def _bordures(table) -> None:
    try:
        table.style = "Table Grid"
        return
    except (KeyError, ValueError):
        pass
    tblPr = table._tbl.tblPr
    bords = OxmlElement("w:tblBorders")
    for cote in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{cote}")
        e.set(qn("w:val"), "single")
        e.set(qn("w:sz"), "4")
        e.set(qn("w:color"), "999999")
        bords.append(e)
    tblPr.append(bords)


def _grille(t, largeurs: list[float]) -> None:
    """Largeurs de colonnes fixes (respectées par Word comme par LibreOffice)."""
    t.autofit = False
    tblPr = t._tbl.tblPr
    for ancien in tblPr.findall(qn("w:tblLayout")) + tblPr.findall(qn("w:tblW")):
        tblPr.remove(ancien)
    disposition = OxmlElement("w:tblLayout")
    disposition.set(qn("w:type"), "fixed")
    tblPr.append(disposition)
    largeur = OxmlElement("w:tblW")
    largeur.set(qn("w:w"), str(int(sum(Cm(l).twips for l in largeurs))))
    largeur.set(qn("w:type"), "dxa")
    tblPr.append(largeur)
    for colonne, l in zip(t._tbl.tblGrid.findall(qn("w:gridCol")), largeurs):
        colonne.set(qn("w:w"), str(int(Cm(l).twips)))


def _tableau(doc, entetes: list[str], largeurs: list[float], sous_entetes: list[str] | None = None):
    """Tableau à en-tête répété sur chaque page. `sous_entetes` : seconde ligne d'en-tête ; une cellule vide de la
    première ligne prolonge la précédente (fusion horizontale), une cellule vide de la seconde ligne prolonge celle
    du dessus (fusion verticale)."""
    t = doc.add_table(rows=2 if sous_entetes else 1, cols=len(entetes))
    _bordures(t)
    _grille(t, largeurs)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for c, (titre, l) in enumerate(zip(entetes, largeurs)):
        cell = t.rows[0].cells[c]
        cell.width = Cm(l)
        etroite = l < 2.5  # colonnes des cases à cocher : marges réduites pour que l'intitulé tienne sans coupure
        _ecrire(cell, titre, gras=True, taille=7.5 if etroite else 9, centre=True, couleur="FFFFFF")
        _ombrer(cell, BLEU_FONCE)
        if etroite:
            _marges(cell, 0.05)
    if sous_entetes:
        for c, (titre, l) in enumerate(zip(sous_entetes, largeurs)):
            cell = t.rows[1].cells[c]
            cell.width = Cm(l)
            if titre:
                _ecrire(cell, titre, gras=True, taille=9, centre=True, couleur="FFFFFF")
            _ombrer(cell, BLEU_FONCE)
        for c in range(len(entetes)):
            if not sous_entetes[c]:
                fusion = t.cell(0, c).merge(t.cell(1, c))
                _ecrire(fusion, entetes[c], gras=True, taille=9, centre=True, couleur="FFFFFF")
                fusion.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        debut = None
        for c in range(len(entetes) + 1):
            if c < len(entetes) and not entetes[c] and debut is not None:
                continue
            if debut is not None and c - debut > 1:
                texte = entetes[debut]
                fusion = t.cell(0, debut).merge(t.cell(0, c - 1))
                _ecrire(fusion, texte, gras=True, taille=9, centre=True, couleur="FFFFFF")
            debut = c
    for ligne in t.rows:
        trPr = ligne._tr.get_or_add_trPr()
        repete = OxmlElement("w:tblHeader")  # en-tête répété sur chaque page
        repete.set(qn("w:val"), "true")
        trPr.append(repete)
    return t


def _marges(cellule, cm: float) -> None:
    tcPr = cellule._tc.get_or_add_tcPr()
    marges = OxmlElement("w:tcMar")
    for cote in ("left", "right"):
        e = OxmlElement(f"w:{cote}")
        e.set(qn("w:w"), str(int(Cm(cm).twips)))
        e.set(qn("w:type"), "dxa")
        marges.append(e)
    tcPr.append(marges)


def _ligne(t, valeurs: list, largeurs: list[float]):
    cells = t.add_row().cells
    for c, l in zip(cells, largeurs):
        c.width = Cm(l)
    return cells


def _titre_section(doc, texte: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(texte)
    r.bold = True
    r.font.size = Pt(12)
    r.font.color.rgb = RGBColor.from_string(BLEU_FONCE)


def _paragraphes(doc, texte: str, gras: bool = False, taille: float = 10, avant: float = 0) -> None:
    for i, bloc in enumerate(b.strip() for b in str(texte or "").split("\n") if b.strip()):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.space_after = Pt(4)
        if avant and not i:
            p.paragraph_format.space_before = Pt(avant)
        # « Points de satisfaction : », « Insuffisances : » (pas une phrase d'introduction : « Le CB propose … : »)
        intitule = bloc.endswith(":") and len(bloc) < 60 and not bloc.startswith("Le CB")
        if intitule:
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.keep_with_next = True
        elif bloc.startswith("•"):
            p.paragraph_format.left_indent = Cm(0.6)
            p.paragraph_format.first_line_indent = Cm(-0.4)
            p.paragraph_format.space_after = Pt(2)
        r = p.add_run(bloc)
        r.bold = gras or intitule
        r.font.size = Pt(taille)


# Libellés de la grille de la DCB corrigés (comme dans le fichier Excel) : lignes du COGES et du comité de trésorerie
# intitulées « Contrôle de gestion / de trésorerie », numéros des tableaux 1 et 2 inversés.
CORRECTIONS = {"coges": ("controle de gestion", "COGES / Organes de supervision (Conseil de gestion)"),
               "comite_tresorerie": ("controle de tresorerie", "Comité de trésorerie"),
               "T2": ("tableau 1 : budget des trois derniers", "Tableau 2 : Budgets des trois derniers exercices"),
               "T1": ("tableau 2 : variation du budget", "Tableau 1 : Budget de l'année comparé à celui de l'année précédente")}


def _libelle(texte: str) -> str:
    t = re.sub(r"\s+", " ", str(texte or "")).replace("", "").strip()
    return t[:-1].strip() if t.endswith(":") else t


# ------------------------------------------------------------------ champs du modèle
def _valeurs(res) -> dict[str, str]:
    from .excel import suite_a_donner
    return {
        "EPN": res.infos.epn or "", "CONTROLEUR": res.infos.controleur or "(non identifié)",
        "PERIODE": res.periode.libelle,
        "DATE_RECEPTION": res.infos.date_reception.strftime("%d/%m/%Y") if res.infos.date_reception else "(non renseignée)",
        "DATE_LIMITE": res.date_limite.strftime("%d/%m/%Y") if res.date_limite else "",
        "DELAI": res.appreciation_delai, "CHARGE_ETUDES": res.infos.charge_etudes or "",
        "DATE_ANALYSE": f"{date.today():%d/%m/%Y}", "RAPPORT": res.doc.chemin.name,
        "FORME": f"{res.score_forme:.0f} %", "FOND": f"{res.score_fond:.0f} %" if res.score_fond is not None else "—",
        "SUITE_A_DONNER": suite_a_donner(res),
    }


def _paragraphes_document(doc):
    """Paragraphes du corps, des tableaux, des en-têtes et des pieds de page."""
    def dans(conteneur):
        for p in conteneur.paragraphs:
            yield p
        for t in getattr(conteneur, "tables", []):
            for ligne in t.rows:
                for cellule in ligne.cells:
                    yield from dans(cellule)
    yield from dans(doc)
    for s in doc.sections:
        for partie in (s.header, s.footer, s.first_page_header, s.first_page_footer):
            if partie is not None and not partie.is_linked_to_previous:
                yield from dans(partie)


def _remplacer(p, valeurs: dict[str, str]) -> None:
    texte = p.text
    if "{{" not in texte:
        return
    nouveau = RE_CHAMP.sub(lambda m: valeurs.get(m.group(1), m.group(0)), texte)
    if nouveau == texte or not p.runs:
        return
    p.runs[0].text = nouveau
    for r in p.runs[1:]:
        r.text = ""


def champs_du_modele(chemin: Path) -> list[str]:
    doc = Document(chemin)
    return sorted({m.group(1) for p in _paragraphes_document(doc) for m in RE_CHAMP.finditer(p.text)})


# ------------------------------------------------------------------ document de base (sans modèle importé)
def document_initial(titre: str, institution: dict | None = None, logo: Path | None = None) -> Document:
    """Document de départ : en-tête de l'institution (et logo), titre, identification, {{ANALYSE}}, signature.
    C'est aussi le modèle proposé à l'export, à personnaliser dans Word."""
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.left_margin = sec.right_margin = Cm(1.8)
    sec.top_margin, sec.bottom_margin = Cm(1.6), Cm(1.6)
    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10)
    entete = sec.header.paragraphs[0]
    if logo and Path(logo).suffix.lower() in (".png", ".jpg", ".jpeg", ".gif"):
        try:
            entete.add_run().add_picture(str(logo), height=Cm(1.6))
            entete = sec.header.add_paragraph()
        except Exception:  # image illisible : en-tête sans logo
            pass
    for i, ligne in enumerate(x for x in ((institution or {}).get("ligne1"), (institution or {}).get("ligne2")) if x):
        p = entete if i == 0 else sec.header.add_paragraph()
        r = p.add_run(ligne.upper() if i == 0 else ligne)
        r.bold = i == 0
        r.font.size = Pt(9)
    pied = sec.footer.paragraphs[0]
    pied.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = pied.add_run("Analyse du rapport du Contrôleur Budgétaire – {{EPN}} – {{PERIODE}}")
    r.font.size = Pt(8)
    r.font.color.rgb = RGBColor(0x6B, 0x77, 0x8A)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(10)
    r = p.add_run(titre)
    r.bold = True
    r.font.size = Pt(14)
    r.font.color.rgb = RGBColor.from_string(BLEU_FONCE)
    doc.add_paragraph("{{ANALYSE}}")
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.space_before = Pt(24)
    r = p.add_run("Le Chargé d'Études")
    r.bold = True
    p = doc.add_paragraph("{{CHARGE_ETUDES}}")
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    return doc


# ------------------------------------------------------------------ grille d'analyse
def _ordre_forme(res, plan) -> list:
    """Lignes de la partie II dans l'ordre du modèle ; les rubriques sans ligne dans le modèle (ajoutées dans le
    canevas, par exemple) suivent la dernière ligne de leur partie."""
    from .canevas import PAR_CODE
    avec = sorted((l for l in res.forme if plan.forme.get(l.code)), key=lambda l: plan.forme[l.code])
    sans = [l for l in res.forme if not plan.forme.get(l.code) and l.code in PAR_CODE
            and l.code not in ("justification", "annonce_plan", "annexes") and l.statut != NON_APPLICABLE]
    for l in sans:
        rub = PAR_CODE[l.code]
        famille = {rub.code, rub.parent} | {r.code for r in PAR_CODE.values() if r.parent in (rub.code, rub.parent)}
        pos = max((i for i, x in enumerate(avec) if x.code in famille), default=None)
        if pos is None:  # avant la ligne « Cohérence entre le sommaire… » (fin des rubriques)
            pos = next((i - 1 for i, x in enumerate(avec) if x.code in ("sommaire", "tableaux")), len(avec) - 1)
        avec.insert(pos + 1, l)
    return avec


def _ecrire_grille(doc, res, plan, avec_identification: bool) -> None:
    from .commentaires import aerer
    from .excel import _mention, suite_a_donner
    from .redaction import appreciation_fond, appreciation_forme, appreciation_generale
    lib, a = plan.libelles, plan.ancres

    def libelle_ligne(code, defaut, ligne=None):
        t = lib.get(ligne) if ligne else None
        if t and code in CORRECTIONS:
            attendu, correct = CORRECTIONS[code]
            if normaliser(t).strip(" -").startswith(attendu):
                return correct
        return _libelle(t) if t else defaut

    mention = _mention(res)
    p = doc.add_paragraph()
    r = p.add_run((mention + " – " if mention else "") + f"Rapport analysé : {res.doc.chemin.name}"
                  + (" (document scanné)" if res.doc.ocr else "") + f" – analyse du {date.today():%d/%m/%Y} (version {__version__})")
    r.italic = True
    r.font.size = Pt(8.5)
    r.font.color.rgb = RGBColor.from_string(BLEU_FONCE)

    # ---- identification
    if avec_identification:
        v = _valeurs(res)
        t = doc.add_table(rows=0, cols=2)
        _bordures(t)
        _grille(t, [6, 11.4])
        lignes = [(a.get("epn"), "EPN", v["EPN"]), (a.get("controleur"), "Contrôleur Budgétaire", v["CONTROLEUR"]),
                  (a.get("periode"), "Période couverte par le présent rapport", v["PERIODE"]),
                  (a.get("reception"), "Date de réception par la DCB", v["DATE_RECEPTION"]),
                  (a.get("charge"), "Chargé d'Études", v["CHARGE_ETUDES"] or "(à renseigner)"),
                  (a.get("canevas"), "Disposer du canevas en vigueur (dernière version)",
                   f"{res.canevas_en_vigueur[0]} – {res.canevas_en_vigueur[1]}")]
        for ligne, defaut, valeur in lignes:
            cells = t.add_row().cells
            cells[0].width, cells[1].width = Cm(6), Cm(11.4)
            _ecrire(cells[0], libelle_ligne(None, defaut, ligne), gras=True, taille=9.5)
            _ombrer(cells[0], "EEF2F7")
            _ecrire(cells[1], valeur, taille=9.5)

    # ---- I. délai
    titre_delai = next((_libelle(t) for r, t in sorted(lib.items()) if re.match(r"^\s*i\s*[.\-)]\s*d", t.lower())),
                       "I. DÉLAI DE TRANSMISSION")
    _titre_section(doc, titre_delai)
    largeurs = [3.2, 3.2, 3.3, 2.2, 5.5]
    t = _tableau(doc, ["Date de fin de période", "Date limite de transmission", "Date effective de transmission",
                       "Écart (jours)", "Appréciation du Chargé d'Études"], largeurs)
    cells = _ligne(t, [], largeurs)
    ecart = res.ecart_jours
    for c, val in zip(cells, [f"{res.periode.fin:%d/%m/%Y}" if res.periode.fin else "",
                              f"{res.date_limite:%d/%m/%Y}" if res.date_limite else "",
                              res.infos.date_reception.strftime("%d/%m/%Y") if res.infos.date_reception else "—",
                              "" if ecart is None else str(ecart)]):
        _ecrire(c, val, centre=True)
    _cases(cells[4], [("Délai respecté", ecart is not None and ecart <= 0), ("Hors délai", ecart is not None and ecart > 0)],
           vertical=True, centre=False, note="" if ecart is not None and ecart <= 0 else res.appreciation_delai)
    if ecart is not None:
        _ombrer(cells[4], "FFC7CE" if ecart > 0 else "C6EFCE")

    # ---- II. forme
    _titre_section(doc, libelle_ligne(None, "II. ANALYSE DE LA FORME DU RAPPORT", a.get("forme")))
    largeurs = [6.0, 3.0, 8.4]
    t = _tableau(doc, ["Critères", "Conforme / Non conforme", "Préciser"], largeurs)
    from .canevas import PAR_CODE
    for l in _ordre_forme(res, plan):
        ligne = plan.forme.get(l.code)
        rub = PAR_CODE.get(l.code)
        sous = (rub is not None and rub.niveau > 1) or (ligne and str(lib.get(ligne, "")).lstrip().startswith("-")) \
            or (l.code.startswith("T") and l.code[1:].isdigit())
        texte = libelle_ligne(l.code, l.libelle, ligne).lstrip("- ").strip()
        cells = _ligne(t, [], largeurs)
        _ecrire(cells[0], texte, gras=not sous, retrait=0.35 if sous else 0)
        _oui_non(cells[1], l.statut, CONFORME, NON_CONFORME)
        precision = l.redige or l.precision
        if l.statut not in (CONFORME, NON_CONFORME, NON_APPLICABLE):  # « À vérifier » : aucune case cochée
            precision = f"{l.statut} : {precision}"
        _ecrire(cells[2], precision, taille=8.5)
    _titre_section(doc, libelle_ligne(None, "Appréciation générale de la forme du rapport", a.get("appreciation_forme")))
    _paragraphes(doc, aerer(appreciation_forme(res)))

    # ---- III. fond
    _titre_section(doc, libelle_ligne(None, "III. ANALYSE DU FOND DU RAPPORT", a.get("fond")))
    largeurs = [5.2, 2.9, 2.9, 6.4]
    t = _tableau(doc, ["Rubriques (parties et sous-parties)", "Appréciation du Chargé d'Études", "", "Commentaires"],
                 largeurs, ["", "Fiabilité", "Cohérence", ""])
    for l in sorted((x for x in res.fond if plan.fond.get(x.code)), key=lambda x: plan.fond[x.code]):
        ligne = plan.fond[l.code]
        rub = PAR_CODE.get(l.code)
        sous = (rub is not None and rub.niveau > 1) or str(lib.get(ligne, "")).lstrip().startswith("-")
        cells = _ligne(t, [], largeurs)
        _ecrire(cells[0], libelle_ligne(l.code, l.libelle, ligne).lstrip("- ").strip(), gras=not sous,
                retrait=0.35 if sous else 0)
        _oui_non(cells[1], l.fiabilite, FIABLE, NON_FIABLE)
        _oui_non(cells[2], l.coherence, COHERENT, INCOHERENT)
        commentaire = l.redige or l.commentaire
        # Non renseigné, à apprécier : aucune case cochée, la mention précède le commentaire
        mentions = sorted({v for v in (l.fiabilite, l.coherence)
                           if v not in (FIABLE, NON_FIABLE, COHERENT, INCOHERENT, SANS_OBJET, NON_APPLICABLE)})
        if mentions and not commentaire.lower().startswith(tuple(m.lower() for m in mentions)
                                                            + ("point non abordé", "analyse non effectuée")):
            commentaire = f"{' / '.join(mentions)} : {commentaire}"
        _ecrire(cells[3], commentaire, taille=8.5)
    titre_fond = libelle_ligne(None, "Appréciation générale du fond du rapport", a.get("appreciation_fond"))
    _titre_section(doc, titre_fond.replace("de la forme", "du fond"))
    # le fichier Word n'a pas d'onglets : le renvoi à l'onglet « Contrôles automatiques » du fichier Excel est retiré
    _paragraphes(doc, aerer(appreciation_fond(res).replace(", détaillées à l'onglet « Contrôles automatiques »", "")))

    # ---- IV. difficultés et suggestions
    titre_ds = next((_libelle(t) for r, t in sorted(lib.items()) if re.match(r"^\s*iv\s*[.\-)]", t.lower())),
                    "IV. ANALYSE DES DIFFICULTÉS ET SUGGESTIONS FORMULÉES PAR LE CB")
    _titre_section(doc, titre_ds)
    for cle, ancre, titre, entetes, largeurs in (
            ("difficultes", "difficultes", "Difficultés formulées par le CB",
             ["Catégorie", "Difficultés formulées", "Élément du rapport qui le justifie", "Appréciation du Chargé d'Études"],
             [3.8, 6.8, 3.4, 3.4]),
            ("suggestions", "suggestions", "Suggestions formulées par le CB",
             ["Catégorie", "Suggestions formulées", "Appréciation du Chargé d'Études"], [3.8, 9.6, 4.0])):
        p = doc.add_paragraph()
        p.paragraph_format.keep_with_next = True
        p.paragraph_format.space_before = Pt(6)
        r = p.add_run(libelle_ligne(None, titre, a.get(ancre)))
        r.bold = True
        t = _tableau(doc, entetes, largeurs)
        elements = res.difficultes.get(cle, [])
        for cat, defaut in CATEGORIES_DS:
            prefixe = "diff" if cle == "difficultes" else "sugg"
            items = [e for e in elements if e.categorie == cat]
            cells = _ligne(t, [], largeurs)
            _ecrire(cells[0], libelle_ligne(None, defaut, a.get(f"{prefixe}_{cat}")), gras=True, taille=8.5)
            _ecrire(cells[1], "\n".join(f"• {e.texte}" for e in items) if items else "Aucun élément formulé dans cette catégorie.",
                    taille=8.5, italique=not items)
            if cle == "difficultes":
                pages = sorted({e.page for e in items if e.page})
                _ecrire(cells[2], (items[0].rubrique + (f" (p. {', '.join(map(str, pages))})" if pages else "")) if items else "",
                        taille=8.5)
            if items:  # critères de la fiche d'analyse, à cocher par le Chargé d'Études
                _cases(cells[-1], [(c, False) for c in CRITERES_DS[cle]], vertical=True, taille=8, centre=False)
        n = len(elements)
        _paragraphes(doc, (f"{n} difficulté(s) extraite(s) du rapport. " + ("Vérifier le classement par catégorie et apprécier leur pertinence." if n else
                           "Aucune difficulté n'a été extraite : vérifier la partie « Difficultés et suggestions »."))
                     if cle == "difficultes" else
                     (f"{n} suggestion(s) extraite(s) du rapport. " + ("Apprécier leur caractère opérationnel et leur lien avec les difficultés." if n else
                      "Aucune suggestion n'a été extraite.")), taille=9, avant=4)

    # ---- V. appréciation générale et suite à donner
    _titre_section(doc, libelle_ligne(None, "V. APPRÉCIATION GÉNÉRALE DU CHARGÉ D'ÉTUDES SUR LE RAPPORT",
                                      a.get("appreciation_generale")))
    _paragraphes(doc, aerer(appreciation_generale(res)))
    _titre_section(doc, libelle_ligne(None, "Suite à donner", a.get("suite")))
    suite = suite_a_donner(res)
    a_reviser = "retourné" in suite
    for libelle, cochee in (("Rapport validé", not a_reviser), ("Rapport à réviser (délai de révision : 2 semaines)", a_reviser)):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.keep_with_next = True
        _symbole(p, cochee, 12)
        r = p.add_run(" " + libelle)
        r.bold = cochee
    _paragraphes(doc, suite, avant=4)


# ------------------------------------------------------------------ grille vierge d'un modèle importé
# Un modèle Word sans repère {{ANALYSE}} est le plus souvent la fiche d'analyse vierge elle-même : sa grille (de
# l'identification du rapport à la suite à donner) est remplacée par la grille renseignée ; ce qui la précède
# (en-tête, titre) et la signature qui la suit sont conservés.
RE_NUM_TITRE = re.compile(r"^\s*([ivx]{1,5}|\d{1,2}|[a-h])\s*[.\-)]\s*")
RE_DEBUT_GRILLE = re.compile(
    r"^(identification|delai|analyse (de la |du )?(forme|fond)|forme du rapport|fond du rapport|epn\b|"
    r"etablissement\b|nom de l.?(epn|etablissement)|denomination|intitule de l.?(epn|etablissement)|"
    r"controleur budgetaire\s*:|nom du controleur|periode\b|date de (reception|transmission)|"
    r"charge d.?etudes\s*:|criteres\b|rubriques\b)")
RE_GRILLE_TABLEAU = re.compile(r"conforme|fiabilit|\bfiable|coheren|preciser|criteres|appreciation")
RE_SIGNATURE = re.compile(r"^(le |la |l')?(charge d.?etudes|sous.?directeur|directeur|visa|signature|fait a\b|"
                          r"abidjan|nom et prenoms|cachet)")


def _texte_brut(e) -> str:
    return "".join(t.text or "" for t in e.iter(qn("w:t")))


def _debut_grille(e) -> bool:
    if e.tag == qn("w:tbl"):
        texte = normaliser(_texte_brut(e))
        if RE_GRILLE_TABLEAU.search(texte):
            return True
        premieres = [normaliser(_texte_brut(tc)) for tr in e.iter(qn("w:tr")) for tc in tr.findall(qn("w:tc"))[:1]]
        return any(RE_DEBUT_GRILLE.match(RE_NUM_TITRE.sub("", c, count=1)) for c in premieres if c)
    brut = _texte_brut(e)
    if "{{" in brut:  # texte personnalisé avec des champs : conservé
        return False
    texte = normaliser(brut)
    return bool(texte) and (re.match(r"^i\s*[.\-)]\s", texte) is not None
                            or RE_DEBUT_GRILLE.match(RE_NUM_TITRE.sub("", texte, count=1)) is not None)


def _signature(e) -> bool:
    """Mention de signature (« Le Chargé d'Études », « Visa du Directeur », « Abidjan, le … ») : paragraphe court qui
    commence par elle, ou tableau de signatures ; pas un titre de la grille qui la cite."""
    if e.tag == qn("w:tbl"):
        texte = normaliser(_texte_brut(e))
        cellules = [normaliser(_texte_brut(tc)) for tc in e.iter(qn("w:tc"))]
        return any(RE_SIGNATURE.match(c) for c in cellules) and not RE_GRILLE_TABLEAU.search(texte)
    texte = normaliser(_texte_brut(e))
    return len(texte) <= 80 and RE_SIGNATURE.match(texte) is not None


def _retirer_grille_vierge(doc):
    """Retire la grille vierge du modèle. Renvoie (retirée ?, élément devant lequel placer la grille renseignée)."""
    corps = doc.element.body
    elements = [e for e in corps if e.tag in (qn("w:p"), qn("w:tbl"), qn("w:sdt"))]
    debut = next((i for i, e in enumerate(elements) if _debut_grille(e)), None)
    if debut is None:
        return False, None
    fin = len(elements)  # signature : derniers paragraphes (ou tableau de signatures) après la grille
    i = len(elements) - 1
    while i > debut and (elements[i].tag == qn("w:p") or _signature(elements[i])):
        if _signature(elements[i]):
            fin = i
        i -= 1
    for e in elements[debut:fin]:
        ppr = e.find(qn("w:pPr"))
        if ppr is not None and ppr.find(qn("w:sectPr")) is not None:  # saut de section : conservé, vidé
            for enfant in list(e):
                if enfant is not ppr:
                    e.remove(enfant)
        else:
            corps.remove(e)
    return True, (elements[fin] if fin < len(elements) else None)


def rediger_word(res, sortie: str | Path, modele_word: Path | None = None, institution: dict | None = None,
                 logo: Path | None = None) -> Path:
    """Fichier d'analyse Word d'un rapport analysé."""
    from . import canevas
    plan = canevas.plan()
    titre = _libelle(plan.libelles.get(1) or "Analyse du rapport du Contrôleur Budgétaire")
    doc = Document(modele_word) if modele_word else document_initial(titre, institution, logo)
    valeurs = _valeurs(res)
    paragraphes = list(_paragraphes_document(doc))
    repere = next((p for p in paragraphes if re.search(r"\{\{\s*ANALYSE\s*\}\}", p.text)), None)
    corps = doc.element.body
    suivant = None  # modèle sans {{ANALYSE}} : la grille renseignée prend la place de la grille vierge du modèle
    if modele_word and repere is None:
        _, suivant = _retirer_grille_vierge(doc)
        paragraphes = list(_paragraphes_document(doc))
    # éléments déjà présents (les objets sont conservés : un id() d'élément lxml non retenu peut être réattribué)
    avant = set(corps)
    # identification du rapport dans la grille, sauf si le modèle importé affiche déjà {{EPN}} lui-même
    champ_epn = any(re.search(r"\{\{\s*EPN\s*\}\}", p.text) for p in paragraphes)
    _ecrire_grille(doc, res, plan, avec_identification=modele_word is None or not champ_epn)
    nouveaux = [e for e in corps if e not in avant and e.tag != qn("w:sectPr")]
    if repere is not None and repere._p.getparent() is corps:
        for e in nouveaux:
            repere._p.addprevious(e)
        corps.remove(repere._p)
    elif suivant is not None:
        for e in nouveaux:
            suivant.addprevious(e)
    for p in _paragraphes_document(doc):
        _remplacer(p, valeurs)
    sortie = Path(sortie)
    sortie.parent.mkdir(parents=True, exist_ok=True)
    doc.save(sortie)
    return sortie


def modele_initial(sortie: Path, institution: dict | None = None, logo: Path | None = None) -> Path:
    """Modèle Word de départ (à personnaliser dans Word, puis à réimporter)."""
    from . import canevas
    titre = _libelle(canevas.plan().libelles.get(1) or "Analyse du rapport du Contrôleur Budgétaire")
    doc = document_initial(titre, institution, logo)
    p = doc.paragraphs[1]  # {{ANALYSE}}
    note = p.insert_paragraph_before()
    r = note.add_run("EPN : {{EPN}} – Contrôleur Budgétaire : {{CONTROLEUR}} – Période : {{PERIODE}} – "
                     "Reçu le {{DATE_RECEPTION}} (date limite : {{DATE_LIMITE}})")
    r.font.size = Pt(9)
    sortie.parent.mkdir(parents=True, exist_ok=True)
    doc.save(sortie)
    return sortie
