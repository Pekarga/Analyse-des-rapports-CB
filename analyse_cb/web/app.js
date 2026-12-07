/* Analyse des rapports des Contrôleurs Budgétaires – application (interface locale, sans dépendance externe) */
"use strict";

const JETON = new URLSearchParams(location.search).get("jeton") || "";
/* Les erreurs de l'interface sont consignées dans le journal de l'application. */
function signaler(message) {
  try { fetch("/api/journal", { method: "POST", headers: { "X-Jeton": JETON, "Content-Type": "application/json" }, body: JSON.stringify({ message: String(message).slice(0, 2000) }) }); } catch (_) { /* sans effet */ }
}
window.addEventListener("error", e => signaler(`${e.message} (${(e.filename || "").split("/").pop()}:${e.lineno}:${e.colno})`));
window.addEventListener("unhandledrejection", e => signaler((e.reason && (e.reason.stack || e.reason.message)) || e.reason));
const etat = { app: null, periode: null, epn: "", annee: null, analyse: { rapports: [], decrets: [], situations: [] }, suivi: null };

/* ------------------------------------------------------------------ icônes (24 × 24, trait) */
const ICONES = {
  accueil: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  analyse: "M4 20V11M10 20V4M16 20v-8M21 20H3",
  comparaison: "M3 3v18h18M7 15l4-4 3 3 6-7",
  alerte: "M12 3.5 2.5 20h19zM12 10v4.5M12 17.4v.1",
  rapports: "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M8.5 13h7M8.5 17h5",
  parametres: "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1",
  aide: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.3-2.7 4.2M12 17.4v.1",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.6v.1",
  utilisateur: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  quitter: "M9 21H5.5A1.5 1.5 0 0 1 4 19.5v-15A1.5 1.5 0 0 1 5.5 3H9M16 17l5-5-5-5M21 12H9",
  actualiser: "M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5",
  calendrier: "M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM4 10h16M8.5 3v4M15.5 3v4",
  base: "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  coche: "M5 12.5 9.5 17 19 7",
  pourcent: "M19 5 5 19M7 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM17 14.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z",
  cloche: "M6 9a6 6 0 1 1 12 0c0 6.5 2.5 8 2.5 8h-17S6 15.5 6 9zM10.2 20.5a2 2 0 0 0 3.6 0",
  ampoule: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z",
  exclamation: "M12 6.5v7M12 17.3v.2",
  tableau: "M3.5 5h17v14h-17zM3.5 10h17M9.5 10v9M15 10v9",
  courbe: "M3 17l6-6 4 4 8-8M15 7h6v6",
  camembert: "M12 3v9h9M20.5 15.5A9 9 0 1 1 8.5 3.7",
  histogramme: "M3 21h18M6.5 17v-6M11.5 17V6M16.5 17v-9",
  depot: "M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15",
  fichier: "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5",
  dossier: "M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z",
  ouvrir: "M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5",
  lecture: "M7 4.5 19.5 12 7 19.5z",
  arret: "M6.5 6.5h11v11h-11z",
  corbeille: "M4 7h16M9.5 7V4h5v3M6 7l1 13.5h10L18 7",
  export: "M12 4v11M7.5 10.5 12 15l4.5-4.5M4 20h16",
  balance: "M12 4v16M5 20h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0zM17 8l-3 6a3 3 0 0 0 6 0z",
  couches: "M12 3 2.5 8 12 13l9.5-5zM2.5 12.5 12 17.5l9.5-5M2.5 16.5 12 21.5l9.5-5",
};
function icone(nom, extra = "") {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${ICONES[nom] || ""}"/></svg>`;
}

/* ------------------------------------------------------------------ outils */
const nf1 = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
function esc(t) { return String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
/* Montants écrits en entier (FCFA), avec séparateur de milliers ; les graphiques gardent une unité abrégée (u). */
function montant(v, u, avecUnite = true) { return v == null ? "—" : nf0.format(Math.round(v)) + (avecUnite ? "\u00a0FCFA" : ""); }
function pct(v) { return v == null ? "—" : nf1.format(v) + " %"; }
function signe(v, txt) { return (v > 0 ? "+" : v < 0 ? "−" : "") + txt; }
function dateFr(iso) { if (!iso) return "—"; const [a, m, j] = iso.slice(0, 10).split("-"); return `${j}/${m}/${a}`; }
function initiales(nom) { return (nom || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(m => m[0].toUpperCase()).join(""); }

async function api(chemin, options = {}) {
  const r = await fetch(chemin, { ...options, headers: { "X-Jeton": JETON, ...(options.headers || {}) } });
  let d = {};
  try { d = await r.json(); } catch (_) { /* réponse vide */ }
  if (!r.ok || d.erreur) throw new Error(d.erreur || `Erreur ${r.status}`);
  return d;
}
const post = (chemin, data) => api(chemin, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data || {}) });

function toast(message, type = "") {
  const t = document.createElement("div");
  t.className = "toast " + type;
  t.textContent = message;
  document.getElementById("toasts").appendChild(t);
  setTimeout(() => t.remove(), type === "erreur" ? 7000 : 4000);
}
const contenu = () => document.getElementById("contenu");

/* ------------------------------------------------------------------ navigation */
const PAGES = [
  ["tableau", "Tableau de bord", "accueil"],
  ["analyse", "Analyse des rapports", "analyse"],
  ["comparaison", "Comparaison budgétaire", "comparaison"],
  ["ratios", "Analyse des ratios", "pourcent"],
  ["natures", "Nature économique", "couches"],
  ["alertes", "Alertes & Anomalies", "alerte"],
  ["epn", "Analyses par EPN", "dossier"],
  ["parametres", "Paramètres", "parametres"],
  ["aide", "Aide", "aide"],
  ["apropos", "À propos", "utilisateur"],
];
function construireNav() {
  document.getElementById("nav").innerHTML = PAGES.map(([id, lib, ic]) =>
    `<a href="#/${id}" data-page="${id}" title="${lib}" aria-label="${lib}">${icone(ic)}<span>${lib}</span>${id === "alertes" ? '<span class="badge" id="badge" hidden></span>' : ""}</a>`).join("");
  document.getElementById("quitter").innerHTML = icone("quitter") + "<span>Quitter l'application</span>";
  document.getElementById("quitter").onclick = quitter;
}
function majBadge(n) {
  const b = document.getElementById("badge");
  if (!b) return;
  b.hidden = !n;
  b.textContent = n > 99 ? "99+" : n;
}
async function majEnvironnement() {
  try {
    const e = await api("/api/etat");
    etat.app = e;
    document.getElementById("inst1").textContent = e.institution.ligne1 || "";
    document.getElementById("inst2").textContent = e.institution.ligne2 || "";
    document.getElementById("logo").innerHTML = e.logo
      ? `<img src="/api/logo?jeton=${encodeURIComponent(JETON)}&t=${Date.now()}" alt="Logo de l'institution">`
      : `<img src="/favicon.ico" alt="Analyse des rapports des CB">`;
    document.getElementById("profil-nom").textContent = e.utilisateur.nom || "Profil à compléter";
    document.getElementById("profil-role").textContent = e.utilisateur.fonction || "Chargé d'Études";
    document.getElementById("avatar").textContent = e.utilisateur.nom ? initiales(e.utilisateur.nom) : "";
    if (!e.utilisateur.nom) document.getElementById("avatar").innerHTML = icone("utilisateur", 'style="width:20px;height:20px"');
    majBadge(e.badge);
  } catch (err) { toast(err.message, "erreur"); }
}
async function router() {
  const chemin = (location.hash.replace(/^#\/?/, "") || "tableau").split("?")[0];
  const [page, ...reste] = chemin.split("/");
  const param = decodeURIComponent(reste.join("/"));
  const actif = page === "rapports" ? "epn" : page;
  window.scrollTo(0, 0);
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("actif", a.dataset.page === actif));
  const rendu = { tableau: pageTableau, analyse: pageAnalyse, comparaison: pageComparaison, ratios: pageRatios, natures: pageNatures, alertes: pageAlertes,
    epn: () => pageEpn(param), rapports: pageRapports, parametres: pageParametres, aide: pageAide, apropos: pageAPropos }[page] || pageTableau;
  try { await rendu(); } catch (err) { contenu().innerHTML = videHtml("alerte", "Une erreur est survenue", esc(err.message)); }
  contenu().focus();
}
async function quitter() {
  let enCours = false;
  try { enCours = !!(await api("/api/travail")).en_cours; } catch (_) { /* serveur déjà arrêté */ }
  if (enCours && !confirm("Une analyse est en cours. Quitter quand même ?")) return;
  try { await post("/api/quitter"); } catch (_) { /* déjà arrêté */ }
  fermerFenetre();
}

/* ------------------------------------------------------------------ présence de la fenêtre
   L'application reste ouverte tant qu'une fenêtre de l'interface l'est : chaque fenêtre se signale régulièrement et
   prévient de sa fermeture ; elle se ferme si l'application a été quittée. */
const PAGE = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
let fermee = false;
function fermerFenetre() {
  if (fermee) return;
  fermee = true;
  document.body.innerHTML = '<div class="vide"><h3>Application fermée</h3><p>Vous pouvez fermer cette fenêtre.</p></div>';
  window.close();
}
async function presence() {
  if (fermee) return;
  try {
    const r = await fetch("/api/presence?page=" + PAGE, { method: "POST", headers: { "X-Jeton": JETON } });
    if ((await r.json()).quitter) fermerFenetre();
  } catch (_) { /* application arrêtée */ }
}
window.addEventListener("pagehide", () => {
  try { navigator.sendBeacon(`/api/fermeture?jeton=${encodeURIComponent(JETON)}&page=${PAGE}`); } catch (_) { /* sans effet */ }
});
window.addEventListener("beforeunload", e => { if (etat.sondage && !fermee) { e.preventDefault(); e.returnValue = ""; } });
/* Navigation sans ajout à l'historique : la fenêtre peut ainsi être fermée par « Quitter l'application ». */
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest('a[href^="#/"]');
  if (!a || e.ctrlKey || e.shiftKey || e.metaKey) return;
  e.preventDefault();
  if (location.hash !== a.getAttribute("href")) location.replace(a.getAttribute("href"));
});

/* ------------------------------------------------------------------ éléments communs */
function entete(titre, sous, actions = "") {
  return `<div class="entete"><div><h1>${titre}</h1><div class="sous">${sous}</div></div><div class="actions">${actions}</div></div>`;
}
function choixPeriode(periodes, actuelle, avecToutes = false) {
  const opts = (avecToutes ? [`<option value="">Toutes les périodes</option>`] : [])
    .concat(periodes.map(p => `<option value="${p.cle}" ${p.cle === actuelle ? "selected" : ""}>${esc(p.libelle)}</option>`));
  return `<div class="choix-periode">${icone("calendrier")}<label for="periode">Période :</label><select id="periode">${opts.join("")}</select></div>`;
}
function brancherPeriode(rafraichir) {
  const s = document.getElementById("periode");
  if (s) s.onchange = () => { etat.periode = s.value || null; rafraichir(); };
}
/* EPN suivi : « Ensemble des EPN » ("") ou un EPN, commun aux pages et mémorisé sur ce poste. */
function lireEpn() { try { return localStorage.getItem("epn") || ""; } catch (_) { return ""; } }
/* Thème de l'interface (« Verre liquide » par défaut, « Classique »), mémorisé sur ce poste. */
const THEMES = [["verre", "Verre liquide", "Panneaux translucides et dépolis sur fond dégradé"],
  ["classique", "Classique", "Panneaux blancs sur fond uni"]];
function lireTheme() { try { return localStorage.getItem("theme") || "verre"; } catch (_) { return "verre"; } }
function appliquerTheme(t) { document.documentElement.dataset.theme = THEMES.some(([v]) => v === t) ? t : "verre"; }
function choisirTheme(t) {
  appliquerTheme(t);
  try { localStorage.setItem("theme", t); } catch (_) { /* stockage indisponible */ }
}
function choisirEpn(cle) {
  etat.epn = cle || "";
  try { localStorage.setItem("epn", etat.epn); } catch (_) { /* stockage indisponible */ }
}
function requete(params) {
  const u = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) u.set(k, v); });
  return u.toString() ? "?" + u : "";
}
function choixEpnHtml(epns, actuel, ensemble = "") {
  if (!epns || !epns.length) return "";
  const opts = [`<option value="${ensemble}">Ensemble des EPN (${epns.length})</option>`].concat(epns.map(e =>
    `<option value="${esc(e.cle)}" ${e.cle === actuel ? "selected" : ""} title="${esc(e.epn)}">${esc(e.court)}${e.court !== e.epn ? " – " + esc(tronquer(e.epn, 38)) : ""}</option>`));
  return `<div class="choix-periode choix-epn">${icone("dossier")}<label for="epn">EPN :</label><select id="epn">${opts.join("")}</select></div>`;
}
function brancherEpn(rafraichir) {
  const s = document.getElementById("epn");
  if (s) s.onchange = () => { choisirEpn(s.value === "tous" ? "" : s.value); etat.periode = null; rafraichir(); };
}
function allerEpn(cle, page, periode = null) {
  choisirEpn(cle);
  etat.periode = periode;
  fermerTiroir();
  const cible = "#/" + page;
  if (location.hash === cible) router(); else location.replace(cible);
}
function videHtml(ic, titre, texte, bouton = "") {
  return `<div class="panneau vide">${icone(ic)}<h3>${titre}</h3><p>${texte}</p>${bouton}</div>`;
}
const BOUTON_ANALYSER = `<a class="bouton primaire" href="#/analyse">${icone("depot")}Analyser des rapports</a>`;
function statutTexte(statut) { return statut === "OK" ? statut : String(statut).toLowerCase(); }
function statutHtml(texte, couleur) { return `<span class="statut ${couleur}">${esc(texte)}</span>`; }

/* ------------------------------------------------------------------ graphiques SVG */
/* Chaque graphique est dessiné à la largeur réelle de son panneau (texte lisible), puis redessiné si la fenêtre change de taille. */
const DESSINS = new Map();
function graphique(el, dessin) {
  if (!el) return;
  const rendre = () => { el.innerHTML = dessin(Math.max(300, Math.round(el.clientWidth || 600))); };
  DESSINS.set(el, rendre);
  rendre();
}
window.addEventListener("resize", () => {
  clearTimeout(etat.redimension);
  etat.redimension = setTimeout(() => DESSINS.forEach((rendre, el) => { if (document.body.contains(el)) rendre(); else DESSINS.delete(el); }), 120);
});
function arrondiHaut(v) {
  if (!v || v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v - 1e-9) return m * p;
  return 10 * p;
}
const TXT = 'font-family="Segoe UI, Inter, system-ui, sans-serif"';
function svgBarresCourbe(points, u, L) {
  const H = 270, g = 46, d = 46, h = 18, b = 30, lw = L - g - d, lh = H - h - b;
  const vals = points.map(p => (p.credits || 0) / u.diviseur);
  const max = arrondiHaut(Math.max(...vals, 0) * 1.45);
  const taux = points.map(p => p.taux).filter(t => t != null);
  const tmax = Math.max(100, ...taux.map(t => Math.ceil(t / 20) * 20));
  const y = v => h + lh - (v / max) * lh, yt = t => h + lh - (t / tmax) * lh;
  const bande = lw / Math.max(points.length, 1), lb = Math.min(64, bande * 0.5);
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img" aria-label="Évolution de l'exécution budgétaire">`;
  for (let i = 0; i <= 5; i++) {
    const yy = h + lh - lh * i / 5;
    s += `<line x1="${g}" x2="${L - d}" y1="${yy}" y2="${yy}" stroke="#e8edf3"/>`;
    s += `<text x="${g - 7}" y="${yy + 4}" text-anchor="end" font-size="11.5" fill="#56657a">${nf0.format(max * i / 5)}</text>`;
    s += `<text x="${L - d + 7}" y="${yy + 4}" font-size="11.5" fill="#56657a">${nf0.format(tmax * i / 5)} %</text>`;
  }
  const centres = points.map((p, i) => g + bande * (i + 0.5));
  /* Étiquette du taux au-dessus du point ; si elle masque la valeur de la barre, la valeur passe dans la barre,
     ou l'étiquette passe sous le point. */
  const chevauche = (a, b) => a[0] < b[1] && a[1] > b[0];
  const boites = [];
  points.forEach((p, i) => {
    const cx = centres[i], v = vals[i], top = y(v), haut = h + lh - top;
    const yp = p.taux == null ? null : yt(p.taux);
    let ly = yp == null ? null : Math.max(2, yp - 34), dedans = false;
    const zone = l => [Math.min(l, yp - 8), Math.max(l + 22, yp + 8)];  // étiquette + point
    const dessus = [top - 20, top - 2], dessous = [top + 3, top + 22];
    if (yp != null && chevauche(zone(ly), dessus)) {
      if (haut > 26 && !chevauche(zone(ly), dessous)) dedans = true;
      else {
        ly = yp + 11;
        if (chevauche(zone(ly), dessus) && haut > 26 && !chevauche(zone(ly), dessous)) dedans = true;
        // point du taux posé sur le haut de la barre : valeur dans la barre, taux au-dessus du point
        else if (chevauche(zone(ly), dessus) && haut > 26) { ly = Math.max(2, yp - 34); dedans = true; }
      }
    }
    boites.push(ly);
    s += `<rect x="${cx - lb / 2}" y="${top}" width="${lb}" height="${haut}" fill="#1565d8" rx="3"/>`;
    s += dedans ? `<text x="${cx}" y="${top + 17}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fff">${nf1.format(v)}</text>`
                : `<text x="${cx}" y="${top - 7}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f1e36">${nf1.format(v)}</text>`;
    s += `<text x="${cx}" y="${H - 9}" text-anchor="middle" font-size="12.5" fill="#0f1e36">${esc(p.libelle)}</text>`;
  });
  const pts = points.map((p, i) => p.taux == null ? null : [centres[i], yt(p.taux), p.taux, boites[i]]).filter(Boolean);
  if (pts.length > 1) s += `<polyline points="${pts.map(q => q[0] + "," + q[1]).join(" ")}" fill="none" stroke="#1f9d4c" stroke-width="3" stroke-linejoin="round"/>`;
  pts.forEach(([x, yy, t, ly]) => {
    const lab = nf1.format(t) + " %", w = lab.length * 7.4 + 14;
    s += `<rect x="${x - w / 2}" y="${ly}" width="${w}" height="22" rx="6" fill="#1f9d4c"/>`;
    s += `<text x="${x}" y="${ly + 15.5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fff">${lab}</text>`;
    s += `<circle cx="${x}" cy="${yy}" r="5.5" fill="#fff" stroke="#1f9d4c" stroke-width="3"/>`;
  });
  return s + "</svg>";
}
function svgCourbe(points, L) {
  const H = 220, g = 46, d = 20, h = 26, b = 30, lw = L - g - d, lh = H - h - b;
  const ts = points.map(p => p.taux).filter(t => t != null);
  const max = Math.max(100, ...ts.map(t => Math.ceil(t / 20) * 20));
  const y = t => h + lh - (t / max) * lh, pas = lw / Math.max(points.length, 1);
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img" aria-label="Évolution du taux d'exécution">`;
  for (let i = 0; i <= 4; i++) {
    const v = max * i / 4;
    s += `<line x1="${g}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}" stroke="#e8edf3"/><text x="${g - 7}" y="${y(v) + 4}" text-anchor="end" font-size="11.5" fill="#56657a">${nf0.format(v)} %</text>`;
  }
  const pts = points.map((p, i) => [g + pas * (i + 0.5), p.taux == null ? null : y(p.taux), p]);
  const traces = pts.filter(q => q[1] != null);
  if (traces.length > 1) s += `<polyline points="${traces.map(q => q[0] + "," + q[1]).join(" ")}" fill="none" stroke="#1565d8" stroke-width="3" stroke-linejoin="round"/>`;
  pts.forEach(([x, yy, p]) => {
    s += `<text x="${x}" y="${H - 9}" text-anchor="middle" font-size="12.5" fill="#0f1e36">${esc(p.periode)}</text>`;
    if (yy != null) s += `<circle cx="${x}" cy="${yy}" r="5" fill="#fff" stroke="#1565d8" stroke-width="3"/><text x="${x}" y="${yy - 11}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f1e36">${pct(p.taux)}</text>`;
  });
  return s + "</svg>";
}

/* ------------------------------------------------------------------ 1. tableau de bord */
function variationHtml(v, comp, points = false, inverse = false, neutre = false) {
  if (v == null) return `<div class="delta">${comp ? "Sans comparaison" : "Première période analysée"}</div>`;
  const bon = inverse ? v < 0 : v >= 0;
  const fl = v >= 0 ? "↑" : "↓";
  const txt = points ? nf1.format(Math.abs(v)) + " pt" : nf1.format(Math.abs(v)) + " %";
  // neutre : une hausse des crédits n'est ni bonne ni mauvaise (gris)
  return `<div class="delta"><span class="${neutre ? "neutre" : bon ? "hausse" : "baisse"}">${fl} ${signe(v, txt)}</span> ${esc(comp)}</div>`;
}
/* Taux d'exécution au regard du taux attendu à la fin de la période (repère plein) et du seuil « OK » (repère pointillé). */
function jaugeTaux(taux, attendu, seuil) {
  const max = Math.max(100, taux || 0), pos = v => Math.max(0, Math.min(100, v / max * 100));
  const coul = taux == null ? "#a0aec0" : taux > 100.05 ? "var(--rouge)" : taux >= seuil ? "var(--vert)" : "var(--orange)";
  return `<div class="jauge-taux" title="Taux attendu à la fin de la période : ${nf0.format(attendu)} % ; statut « OK » à partir de ${nf0.format(seuil)} %">
    <i style="width:${pos(taux || 0)}%;background:${coul}"></i><b class="repere" style="left:${pos(attendu)}%"></b><b class="repere seuil" style="left:${pos(seuil)}%"></b></div>`;
}
function enumererCourt(xs, n = 3) {
  return xs.length <= n ? xs.join(", ") : `${xs.slice(0, n).join(", ")} et ${xs.length - n} autre${xs.length - n > 1 ? "s" : ""}`;
}
/* Suivi des rapports de la période : ensemble des EPN (reçus, délais, retours) ou EPN suivi (transmission, qualité, suite). */
function suiviHtml(d) {
  const s = d.suivi;
  if (!s) return "";
  const carte = (ic, coul, libelle, valeur, detail) => `<div class="suivi ${coul}"><span class="pastille-suivi">${icone(ic)}</span>
    <div style="min-width:0"><div class="libelle">${libelle}</div><div class="valeur-suivi">${valeur}</div><div class="detail">${detail}</div></div></div>`;
  let cartes;
  if (d.epn) {
    const l = d.lignes[0] || {};
    const recu = l.date_reception ? `reçu le ${dateFr(l.date_reception)}` : "date de réception non saisie";
    const limite = l.date_limite ? ` · limite ${dateFr(l.date_limite)}` : "";
    cartes = [
      l.ecart_jours == null ? carte("calendrier", "gris", "Transmission du rapport", "Non renseignée", esc(recu + limite))
        : l.ecart_jours > 0 ? carte("calendrier", "rouge", "Transmission du rapport", `${l.ecart_jours} j de retard`, esc(recu + limite))
          : carte("calendrier", "vert", "Transmission du rapport", "Dans les délais", esc(recu + limite)),
      carte("fichier", l.anomalies_majeures ? "orange" : "vert", "Qualité du rapport", `Forme ${pct(l.forme)} · fond ${pct(l.fond)}`,
        l.anomalies_majeures ? `${accord(l.anomalies_majeures, "anomalie majeure", "anomalies majeures")}` : "aucune anomalie majeure"),
      l.retour ? carte("exclamation", "rouge", "Suite à donner", "Retour au CB", "rapport à faire corriger par le Contrôleur Budgétaire")
        : carte("coche", "vert", "Suite à donner", "Exploitable", "aucun retour au CB nécessaire"),
    ];
  } else {
    const hors = s.hors_delai.map(h => `${h.court} (${h.jours} j)`);
    const delais = [hors.length ? `hors délai : ${enumererCourt(hors)}` : "", s.delai_inconnu.length ? `date non saisie : ${enumererCourt(s.delai_inconnu)}` : ""].filter(Boolean);
    cartes = [
      carte("depot", s.en_attente.length ? "orange" : "vert", "Rapports reçus", `${s.recus} / ${s.attendus}`,
        s.en_attente.length ? `en attente : ${esc(enumererCourt(s.en_attente))}` : "tous les EPN suivis dans l'exercice"),
      carte("calendrier", hors.length ? "rouge" : s.delai_inconnu.length ? "gris" : "vert", "Transmis dans les délais",
        `${s.dans_delais.length} / ${s.recus}`, esc(delais.join(" · ") || "tous les rapports reçus dans les délais")),
      carte(s.retours.length ? "exclamation" : "coche", s.retours.length ? "rouge" : "vert", "Rapports à retourner au CB", `${s.retours.length}`,
        s.retours.length ? esc(enumererCourt(s.retours)) : "aucun rapport à retourner"),
    ];
  }
  return `<div class="suivis">${cartes.join("")}</div>`;
}
/* Message d'un tableau d'exécution d'après les statuts (mêmes statuts que les pastilles du tableau). */
function messageStatuts(lignes, nom, nomPluriel, feminin = false) {
  const par = st => lignes.filter(l => l.statut === st).map(l => l.court || l.libelle);
  const morceaux = [["Dépassement", "en dépassement"], ["Sous-exécution", "en sous-exécution"], ["À surveiller", "à surveiller"]]
    .map(([st, lib]) => [par(st), lib]).filter(([xs]) => xs.length)
    .map(([xs, lib]) => `${accord(xs.length, nom, nomPluriel)} ${lib} (${enumererCourt(xs, 4)})`);
  if (morceaux.length) return morceaux.join(" ; ");
  const avec = lignes.filter(l => l.statut !== "Non renseigné");
  return avec.length ? `${avec.length > 1 ? (feminin ? "Toutes les " : "Tous les ") + nomPluriel : (feminin ? "La " : "L'") + nom} au niveau d'exécution attendu` : "Montants non renseignés";
}
const COUL_STATUT = { vert: "#1f9d4c", jaune: "#f59e0b", orange: "#ea580c", rouge: "#e03b3b", gris: "#a0aec0" };
/* Classement des taux d'exécution (barres horizontales triées), avec le taux attendu et le seuil « OK ». */
function svgClassement(items, attendu, seuil, u, L) {
  const rows = items.filter(x => x.taux != null).sort((a, b) => b.taux - a.taux);
  const g = Math.min(200, Math.max(96, Math.round(L * 0.22))), d = 62, h0 = 24, hb = 22, ecart = 12, bas = 22;
  const lw = Math.max(80, L - g - d);
  const max = Math.max(100, ...rows.map(x => Math.ceil(x.taux / 25) * 25));
  const X = t => g + lw * Math.max(0, Math.min(t, max)) / max;
  const H = h0 + rows.length * (hb + ecart) + bas;
  const car = Math.max(8, Math.floor((g - 14) / 7.2));
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img" aria-label="Classement des taux d'exécution">`;
  for (let t = 0; t <= max; t += 25) {
    s += `<line x1="${X(t)}" x2="${X(t)}" y1="${h0 - 4}" y2="${H - bas + 2}" stroke="#e8edf3"/><text x="${X(t)}" y="${H - 6}" text-anchor="middle" font-size="11.5" fill="#56657a">${t} %</text>`;
  }
  const valeurs = [];
  rows.forEach((x, i) => {
    const y = h0 + i * (hb + ecart), nom = x.libelle.length > car ? x.libelle.slice(0, car - 1) + "…" : x.libelle;
    const info = `${x.libelle} : ${pct(x.taux)} (${statutTexte(x.statut)}) – exécuté ${montant(x.realise, u)} sur ${montant(x.prevu, u)}`;
    s += `<g ${x.cle ? `class="barre-epn" data-epn="${esc(x.cle)}"` : ""}><title>${esc(info)}${x.cle ? " – cliquer pour afficher son tableau de bord" : ""}</title>`;
    s += `<text x="${g - 10}" y="${y + hb / 2 + 4.5}" text-anchor="end" font-size="12.5" font-weight="600" fill="#0f1e36">${esc(nom)}</text>`;
    s += `<rect x="${g}" y="${y}" width="${Math.max(2, X(x.taux) - g)}" height="${hb}" rx="3" fill="${COUL_STATUT[x.couleur] || "#a0aec0"}"/>`;
    s += "</g>";
    valeurs.push(`<text x="${X(x.taux) + 6}" y="${y + hb / 2 + 4.5}" font-size="12.5" font-weight="700" fill="#0f1e36" stroke="#fff" stroke-width="4" paint-order="stroke" pointer-events="none">${pct(x.taux)}</text>`);
  });
  // repères, par-dessus les barres et sous les valeurs : seuil « OK » (étiquette à gauche du trait) et taux attendu (à droite)
  s += `<line x1="${X(seuil)}" x2="${X(seuil)}" y1="${h0 - 8}" y2="${H - bas + 2}" stroke="#6b778a" stroke-width="1.5" stroke-dasharray="2 3"/>`;
  s += `<line x1="${X(attendu)}" x2="${X(attendu)}" y1="${h0 - 8}" y2="${H - bas + 2}" stroke="#0f1e36" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  const libSeuil = `seuil ${nf0.format(seuil)} %`, libAttendu = `attendu ${nf0.format(attendu)} %`;
  if (X(attendu) + 4 + libAttendu.length * 6.8 <= L) {
    s += `<text x="${X(seuil) - 4}" y="${h0 - 11}" text-anchor="end" font-size="11.5" fill="#56657a">${libSeuil}</text>`;
    s += `<text x="${X(attendu) + 4}" y="${h0 - 11}" font-size="11.5" font-weight="700" fill="#0f1e36">${libAttendu}</text>`;
  } else {  // taux attendu au bord droit (fin d'exercice) : une seule étiquette, à gauche des repères
    s += `<text x="${X(attendu) - 4}" y="${h0 - 11}" text-anchor="end" font-size="11.5" fill="#56657a">${libSeuil} · <tspan font-weight="700" fill="#0f1e36">${libAttendu}</tspan></text>`;
  }
  s += valeurs.join("");
  return s + "</svg>";
}
const UNITE_KPI = ' <span class="unite-kpi">(FCFA)</span>';
function carteKpi(ic, fond, libelle, valeur, delta) {
  return `<div class="kpi"><div class="icone ${fond}">${icone(ic)}</div><div style="min-width:0"><div class="libelle">${libelle}</div><div class="valeur">${valeur}</div>${delta}</div></div>`;
}
async function pageTableau() {
  let d = await api("/api/tableau" + requete({ periode: etat.periode, epn: etat.epn }));
  if (etat.epn && !d.epn) {  // EPN retiré de l'historique : retour à l'ensemble des EPN
    choisirEpn("");
    d = await api("/api/tableau" + requete({ periode: etat.periode }));
  }
  if (d.vide) {
    contenu().innerHTML = entete("Tableau de bord", "Analyse des rapports des contrôleurs budgétaires")
      + videHtml("analyse", "Aucun rapport analysé pour le moment", "Analysez les rapports des Contrôleurs Budgétaires : le tableau de bord se remplit automatiquement.", BOUTON_ANALYSER);
    return;
  }
  etat.periode = d.periode.cle;
  majBadge(d.badge);
  const u = d.unite, k = d.kpi, c = d.comparaison, unEpn = !!d.epn;
  const actions = choixEpnHtml(d.epns, etat.epn) + choixPeriode(d.periodes, d.periode.cle)
    + `<button class="bouton" id="exporter">${icone("export")}Exporter</button>`
    + `<button class="bouton primaire" id="actualiser">${icone("actualiser")}Actualiser</button>`;
  const sousExec = d.lignes.filter(l => l.statut === "Sous-exécution" || l.statut === "À surveiller").length;
  const kpis = `<div class="kpis">
    ${carteKpi("base", "fond-bleu", `Crédits budgétaires${UNITE_KPI}`, montant(k.credits, u, false), variationHtml(c.credits, c.libelle, false, false, true))}
    ${carteKpi("coche", "fond-vert", `Exécution budgétaire${UNITE_KPI}`, montant(k.execution, u, false), variationHtml(c.execution, c.libelle))}
    ${carteKpi("pourcent", "fond-orange", "Taux d'exécution", pct(k.taux), jaugeTaux(k.taux, d.attendu, d.objectif)
      + (c.taux != null ? variationHtml(c.taux, `${c.libelle} · attendu ${nf0.format(d.attendu)} %`, true)
        : `<div class="delta">attendu ${nf0.format(d.attendu)} % · seuil ${nf0.format(d.objectif)} %</div>`))}
    ${carteKpi("alerte", "fond-rouge", `Écarts à analyser${UNITE_KPI}`, montant(k.ecarts, u, false),
      c.ecarts != null ? variationHtml(c.ecarts, c.libelle, false, true)
        : unEpn ? `<div class="delta">statut : ${esc(statutTexte((d.lignes[0] || {}).statut || "—"))}</div>` : `<div class="delta">${sousExec} EPN à suivre sur ${k.epn}</div>`)}
  </div>`;

  const titreEvolution = k.taux == null ? "Évolution de l'exécution budgétaire"
    : c.taux == null ? `Taux d'exécution de ${pct(k.taux)} au ${d.periode.court}`
      : `Taux d'exécution ${Math.abs(c.taux) < 0.05 ? "stable" : c.taux > 0 ? "en hausse" : "en baisse"} : ${pct(k.taux)} au ${d.periode.court} (${signe(c.taux, nf1.format(Math.abs(c.taux)) + " pt")})`;
  const evolution = `<div class="panneau"><h2>${icone("histogramme")}${esc(titreEvolution)}</h2>
    <div class="libelle-panneau">Évolution de l'exécution budgétaire sur l'exercice ${d.periode.annee}</div>
    <div class="graphique" id="graph-evolution-tdb"></div>
    <div class="legende sous"><span><i style="background:#1565d8"></i>Crédits (${esc(u.libelle)})</span><span><i class="rond" style="background:#1f9d4c"></i>Taux d'exécution (%)</span></div></div>`;

  const panneauRatios = panneauRatiosHtml(d.ratios);

  const sy = d.synthese;
  const points = sy.points.map(p => {
    const ic = p.niveau === "critique" ? "exclamation" : p.niveau === "attention" ? "alerte" : "info";
    let detail = esc(p.texte || "");
    if (p.valeur != null) detail = `${esc(p.texte)} : ${signe(p.valeur, montant(Math.abs(p.valeur), u))}`;
    if (p.taux != null) detail = `${pct(p.taux)} (objectif ≥ ${nf0.format(p.objectif)} %)`;
    return `<div class="point"><span class="pastille ${p.niveau}">${icone(ic)}</span><div><div class="titre">${esc(p.titre)}</div><div class="detail">${detail}</div></div></div>`;
  }).join("");
  const synthese = `<div class="panneau alertes-panneau"><div class="tete">${icone("cloche")}Synthèse & Alertes</div>${points || '<div class="point"><div class="detail">Aucune alerte pour cette période.</div></div>'}
    <div class="reco">${icone("ampoule")}<div><div class="titre">Recommandation</div><div class="detail">${esc(sy.recommandation)}</div></div></div></div>`;

  const tot = d.kpi;
  const ecartHtml = v => v == null ? "—" : signe(v, nf0.format(Math.round(Math.abs(v))));
  const ligneHtml = (l, parEpn) => `<tr ${parEpn ? `class="cliquable" tabindex="0" data-epn="${esc(l.epn_cle)}" title="Afficher le tableau de bord de cet EPN"` : ""}>
      <td class="texte"><b>${esc(parEpn ? l.court : l.libelle)}</b><div class="sous-ligne">${esc(parEpn ? l.tutelle : `${l.epn} EPN`)}</div></td>
      <td>${montant(l.credits, u, false)}</td><td>${montant(l.execution, u, false)}</td>
      <td class="${l.statut === "OK" ? "taux-ok" : l.statut === "Non renseigné" ? "" : "taux-ko"}">${pct(l.taux)}</td>
      <td>${ecartHtml(l.ecart)}</td><td class="centre">${statutHtml(l.statut, l.couleur)}</td></tr>`;
  const ligneTotal = `<tr class="total"><td class="texte">Total</td><td>${montant(tot.credits, u, false)}</td><td>${montant(tot.execution, u, false)}</td><td>${pct(tot.taux)}</td><td>${ecartHtml(tot.ecart_net)}</td><td class="centre">–</td></tr>`;
  const sources = [...new Set(d.lignes.map(l => l.source).filter(Boolean))];
  const enTete = `<tr><th id="col-detail">${unEpn ? "Catégorie de dépense" : "EPN"}</th><th>Crédits<small>FCFA</small></th><th>Exécution<small>FCFA</small></th><th>Taux<small>%</small></th><th>Écart<small>FCFA</small></th><th>Statut</th></tr>`;
  const pied = `<p class="aide" style="margin:10px 0 0">Taux attendu à la fin de la période : ${nf0.format(d.attendu)} % (statut « OK » à partir de ${nf0.format(d.objectif)} %).</p>`;
  const detail = unEpn
    ? `<div class="panneau"><h2>${icone("tableau")}${esc(messageStatuts(d.categories, "catégorie", "catégories", true))}</h2>
        <div class="libelle-panneau">Exécution par catégorie de dépense</div>
        <div class="defilant"><table class="donnees"><thead>${enTete}</thead><tbody>
        ${d.categories.map(l => `<tr><td class="texte"><b>${esc(l.libelle)}</b></td><td>${montant(l.credits, u, false)}</td><td>${montant(l.execution, u, false)}</td>
          <td class="${l.statut === "OK" ? "taux-ok" : l.statut === "Non renseigné" ? "" : "taux-ko"}">${pct(l.taux)}</td><td>${ecartHtml(l.ecart)}</td><td class="centre">${statutHtml(l.statut, l.couleur)}</td></tr>`).join("")
          || `<tr><td colspan="6" class="texte" style="text-align:center;color:#6b778a">Répartition par catégorie non disponible pour ce rapport.</td></tr>`}
        ${ligneTotal}</tbody></table></div>${pied}</div>`
    : `<div class="panneau"><h2>${icone("tableau")}<span id="message-detail"></span>
        <span class="droite onglets compact" id="onglets-detail"><button data-v="epn" class="actif">EPN</button><button data-v="ministere">Ministère</button></span></h2>
        <div class="libelle-panneau" id="titre-detail">Détail par EPN</div>
        <div class="defilant"><table class="donnees"><thead>${enTete}</thead><tbody id="corps-detail"></tbody></table></div>
        <p class="aide" style="margin:8px 0 0">Cliquez sur un EPN pour afficher son propre tableau de bord.</p>${pied}</div>`;

  // Classement des taux d'exécution : par EPN ou par catégorie de dépense (un seul EPN : ses catégories)
  const vues = unEpn ? [["categories", "Par catégorie de dépense"]] : [["epn", "Par EPN"], ["nature", "Par catégorie de dépense"]];
  const itemsGraph = cle => cle === "categories" ? d.categories.map(x => ({ ...x, prevu: x.credits, realise: x.execution })) : (d.graphiques[cle] || []);
  const graph = `<div class="panneau"><h2>${icone("courbe")}<span id="message-graph"></span></h2>
    <div class="libelle-panneau">Classement des taux d'exécution – attendu ${nf0.format(d.attendu)} % à la fin de la période, statut « OK » à partir de ${nf0.format(d.objectif)} %</div>
    ${vues.length > 1 ? `<div class="onglets" id="onglets-graph">${vues.map(([cle, lib], i) => `<button data-g="${cle}" class="${i ? "" : "actif"}">${lib}</button>`).join("")}</div>` : ""}
    <div class="graphique" id="graph-analyse"></div>
    <div class="legende sous" id="legende-graph"></div>${unEpn ? "" : '<p class="aide" style="margin:6px 0 0">Cliquez sur un EPN pour afficher son propre tableau de bord.</p>'}</div>`;

  const titre = unEpn ? `Tableau de bord <span class="titre-epn">${esc(d.epn.court)}</span>` : "Tableau de bord";
  const sous = unEpn ? `${esc(d.epn.epn)}${d.epn.tutelle ? " · " + esc(d.epn.tutelle) : ""} · <a class="lien-fiche" href="#/epn/${encodeURIComponent(d.epn.cle)}">${icone("dossier")}Fiche et analyses de l'EPN</a>`
    : "Ensemble des EPN · analyse des rapports des contrôleurs budgétaires";
  const fraicheur = `<span class="fraicheur">Montants : ${esc(sources.join(" ; ") || "non renseignés")} · ${accord(d.lignes.length, "rapport analysé", "rapports analysés")}${d.suivi && d.suivi.derniere_analyse ? ` · dernière analyse le ${dateFr(d.suivi.derniere_analyse)}` : ""}</span>`;
  contenu().innerHTML = entete(titre, sous + fraicheur, actions)
    + kpis + suiviHtml(d) + `<div class="grille-3">${evolution}${panneauRatios}${synthese}</div>` + detail + graph
    + panneauDifficultesHtml(d.difficultes);
  brancherDifficultes();

  const dessiner = cle => {
    const donnees = itemsGraph(cle).filter(x => x.taux != null);
    const el = document.getElementById("graph-analyse");
    const [nom, noms, fem] = cle === "epn" ? ["EPN", "EPN", false] : ["catégorie", "catégories", true];
    const ok = donnees.filter(x => x.statut === "OK").length;
    document.getElementById("message-graph").textContent = !donnees.length ? "Classement des taux d'exécution"
      : ok === donnees.length ? `${donnees.length > 1 ? (fem ? "Toutes les " : "Tous les ") + noms + " atteignent" : (fem ? "La " : "L'") + nom + " atteint"} le seuil de ${nf0.format(d.objectif)} %`
        : !ok ? `${fem ? "Aucune" : "Aucun"} ${nom} n'atteint le seuil de ${nf0.format(d.objectif)} %`
          : `${ok} ${ok > 1 ? noms : nom} sur ${donnees.length} ${ok > 1 ? "atteignent" : "atteint"} le seuil de ${nf0.format(d.objectif)} %`;
    const ORDRE = ["OK", "À surveiller", "Sous-exécution", "Dépassement", "Non renseigné"];
    const presents = [...new Set(donnees.map(x => x.couleur + "|" + x.statut))].sort((a, b) => ORDRE.indexOf(a.split("|")[1]) - ORDRE.indexOf(b.split("|")[1]));
    document.getElementById("legende-graph").innerHTML = presents.map(c => { const [coul, st] = c.split("|"); return `<span><i style="background:${COUL_STATUT[coul] || "#a0aec0"}"></i>${esc(st)}</span>`; }).join("")
      + `<span><i class="trait-repere"></i>taux attendu</span><span><i class="trait-repere seuil"></i>seuil « OK »</span>`;
    if (donnees.length) graphique(el, L => svgClassement(donnees, d.attendu, d.objectif, u, L));
    else { DESSINS.delete(el); el.innerHTML = `<p class="aide">Données non disponibles pour cette vue.</p>`; }
    document.querySelectorAll("#onglets-graph button").forEach(b => b.classList.toggle("actif", b.dataset.g === cle));
  };
  document.getElementById("graph-analyse").onclick = ev => {
    const b = ev.target.closest && ev.target.closest(".barre-epn");
    if (b) { choisirEpn(b.dataset.epn); window.scrollTo(0, 0); pageTableau(); }
  };
  graphique(document.getElementById("graph-evolution-tdb"), L => svgBarresCourbe(d.evolution, u, L));
  dessiner(vues[0][0]);
  document.querySelectorAll("#onglets-graph button").forEach(b => b.onclick = () => dessiner(b.dataset.g));
  if (!unEpn) {
    const vueDetail = v => {
      const parEpn = v === "epn";
      document.getElementById("corps-detail").innerHTML = (parEpn ? d.lignes : d.ministeres).map(l => ligneHtml(l, parEpn)).join("") + ligneTotal;
      document.getElementById("titre-detail").textContent = parEpn ? "Détail par EPN" : "Détail par ministère";
      document.getElementById("message-detail").textContent = parEpn ? messageStatuts(d.lignes, "EPN", "EPN") : messageStatuts(d.ministeres, "ministère", "ministères");
      document.getElementById("col-detail").textContent = parEpn ? "EPN" : "Ministère de tutelle";
      document.querySelectorAll("#onglets-detail button").forEach(b => b.classList.toggle("actif", b.dataset.v === v));
      document.querySelectorAll("#corps-detail tr.cliquable").forEach(tr => tr.onclick = () => { choisirEpn(tr.dataset.epn); window.scrollTo(0, 0); pageTableau(); });
    };
    vueDetail("epn");
    document.querySelectorAll("#onglets-detail button").forEach(b => b.onclick = () => vueDetail(b.dataset.v));
  }
  brancherPeriode(pageTableau);
  brancherEpn(pageTableau);
  document.getElementById("actualiser").onclick = async () => { await majEnvironnement(); await pageTableau(); toast("Tableau de bord actualisé."); };
  document.getElementById("exporter").onclick = async () => {
    try { const r = await post("/api/exporter", { periode: etat.periode, epn: etat.epn }); toast("Tableau de bord exporté : " + r.chemin); }
    catch (err) { toast(err.message, "erreur"); }
  };
}

/* ------------------------------------------------------------------ analyses par EPN */
const ORDRE_PERIODES = [[1, "T1"], [2, "T2"], [3, "T3"], [4, "T4"], [5, "Annuel"]];
function friseHtml(periodes, annee, avecAnnee = false) {
  return `<div class="frise">${avecAnnee ? `<span class="annee-frise">${annee}</span>` : ""}${ORDRE_PERIODES.map(([rang, lib]) => {
    const p = periodes.find(x => x.annee === annee && x.rang === rang);
    if (!p && rang === 5) return "";
    const cls = !p ? "absent" : p.retour ? "retour" : "present";
    const titre = !p ? `${lib} ${annee} : rapport non analysé` : `${lib} ${annee} : ${p.retour ? "retour au CB" : "exploitable"}${p.forme != null ? ", forme " + nf0.format(p.forme) + " %" : ""}`;
    return `<span class="puce-periode ${cls}" title="${esc(titre)}" ${p ? `data-id="${p.id}"` : ""}>${lib}</span>`;
  }).join("")}</div>`;
}
async function pageEpn(cle) {
  if (cle) return ficheEpn(cle);
  const { epns } = await api("/api/epns");
  const bascule = `<div class="onglets compact"><button class="actif" type="button">Par EPN</button><button type="button" id="vers-liste">Toutes les analyses</button></div>`;
  if (!epns.length) {
    contenu().innerHTML = entete("Analyses par EPN", "Les analyses effectuées, rangées par EPN") + videHtml("dossier", "Aucune analyse enregistrée", "Les analyses réalisées apparaîtront ici, rangées par EPN.", BOUTON_ANALYSER);
    return;
  }
  contenu().innerHTML = entete("Analyses par EPN", `${accord(epns.length, "EPN suivi", "EPN suivis")} · ${accord(epns.reduce((a, e) => a + e.nb, 0), "analyse enregistrée", "analyses enregistrées")} : cliquez sur un EPN pour ouvrir sa fiche`,
    bascule + `<div class="choix-periode"><input id="recherche-epn" placeholder="Rechercher un EPN, une tutelle, un CB…" style="border:0;outline:0;min-width:240px"></div>`)
    + `<div class="grille-epn" id="grille-epn"></div>`;
  const remplir = () => {
    const q = document.getElementById("recherche-epn").value.toLowerCase();
    const liste = epns.filter(e => !q || `${e.court} ${e.epn} ${e.tutelle} ${e.controleur}`.toLowerCase().includes(q));
    document.getElementById("grille-epn").innerHTML = liste.map(e => `<div class="carte-epn" data-cle="${esc(e.cle)}" tabindex="0" role="button">
        <div class="tete-epn"><span class="sigle-epn">${esc(e.court)}</span><span class="nb-epn">${accord(e.nb, "analyse", "analyses")}</span></div>
        <div class="nom-epn">${esc(e.epn)}</div><div class="sous-ligne">${esc(e.tutelle || "")}${e.controleur ? " · CB : " + esc(e.controleur) : ""}</div>
        ${friseHtml(e.periodes, e.annees[0], true)}
        <div class="pied-epn"><span>Dernière : <b>${esc(e.derniere.periode)}</b> · forme ${pct(e.derniere.forme)}</span>${statutHtml(e.derniere.retour ? "Retour au CB" : "Exploitable", e.derniere.retour ? "rouge" : "vert")}</div></div>`).join("")
      || `<div class="panneau vide"><p>Aucun EPN ne correspond à la recherche.</p></div>`;
    document.querySelectorAll(".carte-epn").forEach(c => {
      c.onclick = () => location.replace("#/epn/" + encodeURIComponent(c.dataset.cle));
      c.onkeydown = ev => { if (ev.key === "Enter") c.onclick(); };
    });
  };
  document.getElementById("recherche-epn").oninput = remplir;
  document.getElementById("vers-liste").onclick = () => location.replace("#/rapports");
  remplir();
}
async function ficheEpn(cle) {
  let f;
  try { f = await api("/api/epn?cle=" + encodeURIComponent(cle)); }
  catch (err) { location.replace("#/epn"); return; }
  const actions = `<button class="bouton primaire" id="f-tdb">${icone("accueil")}Tableau de bord</button>
    <button class="bouton" id="f-comp">${icone("comparaison")}Comparer les rapports</button>
    <button class="bouton" id="f-nat">${icone("couches")}Nature économique</button>
    <button class="bouton" id="f-dossier" ${f.dossier_existe || f.analyses.some(a => a.fichier_existe) ? "" : "disabled"}>${icone("dossier")}Ouvrir le dossier</button>`;
  const lignes = a => `<tr>
      <td class="centre"><b>${esc(a.court)}</b></td><td class="texte"><span title="${esc(a.rapport)}">${esc(tronquer(a.rapport, 46))}</span><div class="sous-ligne">CB : ${esc(a.controleur || "non identifié")} · analysé le ${dateFr(a.date_analyse)}</div></td>
      <td class="centre">${a.ecart_jours == null ? '<span class="nc">non renseigné</span>' : a.ecart_jours > 0 ? statutHtml(`${a.ecart_jours} j de retard`, "rouge") : statutHtml("Dans les délais", "vert")}
        <div class="sous-ligne">${a.date_reception ? `reçu le ${dateFr(a.date_reception)} · ` : ""}${a.date_limite ? `limite ${dateFr(a.date_limite)}` : ""}</div></td>
      <td>${pct(a.score_forme)}</td><td>${pct(a.score_fond)}</td><td class="centre">${a.anomalies_majeures}</td>
      <td class="centre">${statutHtml(a.retour ? "Retour au CB" : "Exploitable", a.retour ? "rouge" : "vert")}</td>
      <td class="centre"><div class="actions-ligne"><button class="bouton petit" data-voir="${a.id}">Voir</button><button class="bouton petit" data-word="${a.id}" ${a.word_existe ? "" : "disabled"} title="${a.word_existe ? "Ouvrir le fichier d'analyse au format Word" : "Pas de fichier Word pour cette analyse (antérieure à la version 3.8 ou format Excel seul)"}">Word</button><button class="bouton petit" data-excel="${a.id}" ${a.fichier_existe && a.fichier_excel !== false ? "" : "disabled"} title="Ouvrir le fichier d'analyse au format Excel">Excel</button><span class="paire-actions"><button class="bouton petit" data-rapport="${a.id}" ${a.rapport_conserve ? "" : "disabled"} title="${a.rapport_conserve ? "Ouvrir le rapport du CB" : "Rapport non conservé (analyse antérieure à la version 3.4)"}">Rapport</button>${boutonSupprimer(a.id)}</span></div></td></tr>`;
  const exercices = f.annees.map(an => {
    const liste = f.analyses.filter(a => a.annee === an).sort((x, y) => x.rang - y.rang);
    return `<div class="panneau" style="margin-top:16px"><h2>${icone("calendrier")}Exercice ${an}<span class="droite">${friseHtml(liste.map(a => ({ ...a, retour: a.retour, forme: a.score_forme })), an)}</span></h2>
      <div class="defilant"><table class="donnees table-fiche"><thead><tr><th>Période</th><th>Rapport</th><th>Transmission</th><th>Forme</th><th>Fond</th><th>Anomalies majeures</th><th>Suite</th><th></th></tr></thead>
      <tbody>${liste.map(lignes).join("")}</tbody></table></div></div>`;
  }).join("");
  contenu().innerHTML = entete(`<a class="fil" href="#/epn">Analyses par EPN</a> <span class="fil-sep">›</span> ${esc(f.sigle || tronquer(f.epn, 40))}`,
    `${esc(f.epn)}${f.tutelle ? " · " + esc(f.tutelle) : ""}${f.controleurs.length ? " · CB : " + esc(f.controleurs.join(", ")) : ""}`, actions)
    + `<div class="panneau"><h2>${icone("dossier")}Conservation des analyses</h2><p class="aide" style="margin:0">${accord(f.analyses.length, "analyse enregistrée", "analyses enregistrées")}.
      ${f.dossier_existe ? `Les fichiers d'analyse et les rapports sont rangés dans <b>${esc(f.dossier)}</b>, un sous-dossier par période.` : "Les analyses antérieures à la version 3.4 restent à leur emplacement d'origine ; les prochaines seront rangées dans un dossier propre à l'EPN."}</p></div>`
    + exercices;
  document.getElementById("f-tdb").onclick = () => allerEpn(cle, "tableau");
  document.getElementById("f-comp").onclick = () => allerEpn(cle, "comparaison");
  document.getElementById("f-nat").onclick = () => allerEpn(cle, "natures");
  document.getElementById("f-dossier").onclick = () => post("/api/ouvrir", { quoi: "dossier_epn", cle }).catch(err => toast(err.message, "erreur"));
  document.querySelectorAll("[data-voir]").forEach(b => b.onclick = () => ouvrirRapport(+b.dataset.voir));
  document.querySelectorAll("[data-excel]").forEach(b => b.onclick = () => post("/api/ouvrir", { quoi: "fichier", id: +b.dataset.excel }).catch(err => toast(err.message, "erreur")));
  document.querySelectorAll("[data-word]").forEach(b => b.onclick = () => post("/api/ouvrir", { quoi: "word", id: +b.dataset.word }).catch(err => toast(err.message, "erreur")));
  document.querySelectorAll("[data-rapport]").forEach(b => b.onclick = () => post("/api/ouvrir", { quoi: "rapport", id: +b.dataset.rapport }).catch(err => toast(err.message, "erreur")));
  document.querySelectorAll(".puce-periode[data-id]").forEach(x => x.onclick = () => ouvrirRapport(+x.dataset.id));
  brancherSupprimer(id => {
    const a = f.analyses.find(x => x.id === id);
    return a && { epn: f.sigle || f.epn, periode: a.court };
  }, () => f.analyses.length > 1 ? ficheEpn(cle) : location.replace("#/epn"));
}
/* Suppression d'une analyse : retirée de l'historique (tableau de bord, comparaisons, fiche de l'EPN) ; les fichiers
   d'analyse Word et Excel et la copie du rapport restent dans leur dossier. */
function boutonSupprimer(id) {
  return `<button class="bouton petit danger supprimer-analyse" type="button" data-supprimer-analyse="${id}" title="Supprimer cette analyse" aria-label="Supprimer cette analyse">${icone("corbeille")}<span>Supprimer</span></button>`;
}
async function supprimerAnalyse(id, info) {
  const nom = info ? [info.epn, info.periode].filter(Boolean).join(" – ") : "";
  const quoi = nom ? `l'analyse « ${nom} »` : "cette analyse";
  if (!confirm(`Supprimer ${quoi} ?\n\nElle sera retirée de l'historique, du tableau de bord et des comparaisons. Les fichiers d'analyse (Word, Excel) et la copie du rapport restent dans leur dossier.`)) return false;
  try { await post("/api/supprimer", { id }); }
  catch (err) { toast(err.message, "erreur"); return false; }
  toast("Analyse supprimée.");
  await majEnvironnement();
  return true;
}
function brancherSupprimer(infos, apres) {
  document.querySelectorAll("[data-supprimer-analyse]").forEach(b => b.onclick = async ev => {
    ev.stopPropagation();  // la ligne ouvre l'analyse : le clic sur le bouton ne doit pas l'ouvrir
    const id = +b.dataset.supprimerAnalyse;
    if (await supprimerAnalyse(id, infos(id))) await apres();
  });
}

/* ------------------------------------------------------------------ ratios de gestion *//* ------------------------------------------------------------------ ratios de gestion */
const COUL_RATIOS = { RRP: "#1f9d4c", RDP: "#9b59b6", RDF: "#f59e0b", RDI: "#1565d8", RDA: "#a0aec0" };
const FOND_RATIOS = { RRP: "fond-vert", RDP: "fond-violet", RDF: "fond-orange", RDI: "fond-bleu", RDA: "fond-gris" };
const COUL_CATEGORIES = { personnel: "#9b59b6", biens_services: "#f59e0b", transferts: "#14a3a3", investissement: "#1565d8", autres: "#a0aec0" };
function pluriel(n, mot) { return `${n} ${mot}${n > 1 ? "s" : ""}`; }
function accord(n, singulier, plurielForme) { return `${n} ${n > 1 ? plurielForme : singulier}`; }
function variationPoints(v) {
  return v == null ? "" : `<small class="neutre">${v >= 0 ? "↑" : "↓"} ${signe(v, nf1.format(Math.abs(v)) + " pt")}</small>`;
}
function jaugesRatios(liste, uni = false) {
  return liste.map(x => `<div class="ratio" title="${esc(x.libelle)} : ${esc(x.formule)}">
      <div class="ratio-tete"><span><b>${x.code}</b> ${esc(x.court)}</span>
        <span class="ratio-val">${x.valeur == null ? '<span class="nc">non calculable</span>' : pct(x.valeur)} ${variationPoints(x.variation)}</span></div>
      <div class="jauge"><i style="width:${Math.max(0, Math.min(100, x.valeur || 0))}%;background:${uni ? "var(--bleu)" : COUL_RATIOS[x.code]}"></i></div></div>`).join("");
}
function citationsHtml(c) {
  if (!c || !c.rapports) return "";
  const parts = [];
  if (c.concordants) parts.push(`<span><i class="puce-c vert"></i>${pluriel(c.concordants, "concordant")}</span>`);
  if (c.discordants) parts.push(`<span><i class="puce-c rouge"></i>${pluriel(c.discordants, "discordant")}</span>`);
  if (c.non_verifiables) parts.push(`<span><i class="puce-c gris"></i>${pluriel(c.non_verifiables, "non vérifiable")}</span>`);
  if (c.rapports_sans_ratio) parts.push(`<span><i class="puce-c orange"></i>${c.rapports_sans_ratio === c.rapports && c.rapports === 1 ? "aucun ratio cité" : `${pluriel(c.rapports_sans_ratio, "rapport")} sans ratio cité`}</span>`);
  return `<div class="citations"><div class="titre">Ratios cités par les CB</div><div class="ligne">${parts.join("")}</div></div>`;
}
function panneauRatiosHtml(r) {
  const tete = `<h2>${icone("pourcent")}Analyse des ratios<a class="droite lien-detail" href="#/ratios">Voir le détail</a></h2>`;
  if (!r || !r.disponibles) {
    return `<div class="panneau">${tete}<p class="aide" style="margin:0">Ratios non disponibles pour cette période : relancez l'analyse des rapports avec cette version de l'application.</p></div>`;
  }
  const manque = r.rapports - r.disponibles;
  return `<div class="panneau">${tete}${jaugesRatios(r.agreges.filter(x => x.code !== "RDA" || x.valeur != null), true)}${citationsHtml(r.citations)}
    <p class="aide pied">${r.portee ? esc(r.portee) : "Ensemble des EPN, pondéré par les montants"}. Base : ${esc(r.bases.join(", "))} ; source : ${esc(r.sources.join(", "))}.${manque ? ` ${pluriel(manque, "rapport")} à réanalyser.` : ""}</p></div>`;
}
function svgStructure(lignes, L) {
  const rows = lignes.filter(l => l.structure.length);
  const h0 = 24, hb = 24, ecart = 16, g = Math.min(150, Math.round(L * 0.26)), d = 14, lw = L - g - d;
  const H = h0 + rows.length * (hb + ecart);
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img" aria-label="Structure des dépenses">`;
  [0, 25, 50, 75, 100].forEach(t => {
    const x = g + lw * t / 100;
    s += `<line x1="${x}" x2="${x}" y1="${h0 - 4}" y2="${H - ecart + 4}" stroke="#e8edf3"/><text x="${x}" y="${h0 - 9}" text-anchor="middle" font-size="11" fill="#56657a">${t} %</text>`;
  });
  const car = Math.max(8, Math.floor(g / 7.5));
  rows.forEach((l, i) => {
    const y = h0 + i * (hb + ecart);
    const nom = l.court.length > car ? l.court.slice(0, car - 1) + "…" : l.court;
    s += `<text x="${g - 8}" y="${y + hb / 2 + 4}" text-anchor="end" font-size="12.5" font-weight="600" fill="#0f1e36"><title>${esc(l.epn)}</title>${esc(nom)}</text>`;
    let x = g;
    l.structure.forEach(seg => {
      const w = Math.max(0, lw * seg.part / 100);
      s += `<rect x="${x}" y="${y}" width="${w}" height="${hb}" fill="${COUL_CATEGORIES[seg.cle] || "#a0aec0"}"><title>${esc(seg.libelle)} : ${pct(seg.part)}</title></rect>`;
      if (w > 38) s += `<text x="${x + w / 2}" y="${y + hb / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff">${nf0.format(seg.part)} %</text>`;
      x += w;
    });
  });
  return s + "</svg>";
}
function svgCourbes(points, codes, L) {
  const H = 240, g = 46, d = 18, h = 18, b = 30, lw = L - g - d, lh = H - h - b;
  const y = v => h + lh - (v / 100) * lh, pas = lw / Math.max(points.length, 1);
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img" aria-label="Évolution des ratios">`;
  for (let i = 0; i <= 4; i++) {
    const v = 25 * i;
    s += `<line x1="${g}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}" stroke="#e8edf3"/><text x="${g - 7}" y="${y(v) + 4}" text-anchor="end" font-size="11.5" fill="#56657a">${v} %</text>`;
  }
  points.forEach((p, i) => { s += `<text x="${g + pas * (i + 0.5)}" y="${H - 9}" text-anchor="middle" font-size="12.5" fill="#0f1e36">${esc(p.periode)}</text>`; });
  const etiquettes = [];
  codes.forEach(code => {
    const pts = points.map((p, i) => p[code] == null ? null : [g + pas * (i + 0.5), y(p[code]), p[code]]).filter(Boolean);
    if (pts.length > 1) s += `<polyline points="${pts.map(q => q[0] + "," + q[1]).join(" ")}" fill="none" stroke="${COUL_RATIOS[code]}" stroke-width="2.5" stroke-linejoin="round"/>`;
    pts.forEach(([x, yy, v]) => { s += `<circle cx="${x}" cy="${yy}" r="4.5" fill="#fff" stroke="${COUL_RATIOS[code]}" stroke-width="2.5"><title>${code} : ${pct(v)}</title></circle>`; });
    const dernier = pts[pts.length - 1];
    if (dernier) etiquettes.push({ code, x: dernier[0] + 9, y: dernier[1] + 4 });
  });
  etiquettes.sort((a, b) => a.y - b.y);  // étiquettes espacées d'au moins 13 px
  for (let i = 1; i < etiquettes.length; i++) if (etiquettes[i].y - etiquettes[i - 1].y < 13) etiquettes[i].y = etiquettes[i - 1].y + 13;
  etiquettes.forEach(e => { s += `<text x="${e.x}" y="${e.y}" font-size="11.5" font-weight="700" fill="${COUL_RATIOS[e.code]}">${e.code}</text>`; });
  return s + "</svg>";
}
function insecable(t) { return esc(t).replace(/ (%|FCFA|:|;|\?|!)/g, "\u00a0$1").replace(/(n°) /g, "$1\u00a0"); }
function celluleRatio(x) {
  if (!x) return `<td class="centre">—</td>`;
  let html = x.valeur == null ? '<span class="nc">—</span>' : `<b>${pct(x.valeur)}</b>`;
  if (x.cite != null) {
    const [cls, lib] = x.coherent === true ? ["ok", "concordant"] : x.coherent === false ? ["ko", "discordant"] : ["nv", "non vérifiable"];
    html += `<div class="cite ${cls}" title="${esc(x.phrase || "")}">cité ${pct(x.cite)} · ${lib}</div>`;
  }
  if (x.rapport != null && x.valeur != null && Math.abs(x.rapport - x.valeur) >= 0.5) html += `<div class="cite nv">tableaux : ${pct(x.rapport)}</div>`;
  return `<td class="centre">${html}</td>`;
}

/* ------------------------------------------------------------------ difficultés et suggestions */
const CATEGORIES_DS = [{ code: "execution", libelle: "Exécution du budget" }, { code: "controle", libelle: "Contrôle de l'exécution du budget" },
  { code: "gestion", libelle: "Gestion de l'établissement" }];
function tronquer(t, n) { t = String(t || ""); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }
function cleDs(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
/* Plusieurs EPN : une difficulté (ou suggestion) formulée dans les mêmes termes par plusieurs CB est présentée une
   seule fois, avec les EPN concernés (difficultés communes), les plus fréquentes d'abord. */
function regrouperDs(items) {
  const groupes = new Map();
  items.forEach(e => {
    const k = cleDs(e.texte);
    if (!groupes.has(k)) groupes.set(k, { ...e, epns: [] });
    if (!groupes.get(k).epns.some(x => x.id === e.id)) groupes.get(k).epns.push({ id: e.id, court: e.court });
  });
  return [...groupes.values()].sort((a, b) => b.epns.length - a.epns.length);
}
function listeDsHtml(elements, categories, avecEpn) {
  return categories.map(cat => ({ ...cat, items: elements.filter(e => e.categorie === cat.code) })).filter(g => g.items.length)
    .map(g => {
      const lignes = avecEpn ? regrouperDs(g.items) : g.items;
      const compte = lignes.length === g.items.length ? `(${g.items.length})` : `(${lignes.length} · ${g.items.length} mentions)`;
      return `<div class="groupe-ds"><div class="cat-ds">${esc(g.libelle)} <span>${compte}</span></div><ul>${lignes.map((e, i) =>
        `<li class="${i >= 3 && avecEpn ? "masque" : ""}" ${avecEpn ? `data-id="${e.epns[0].id}" tabindex="0" title="Voir l'analyse du rapport"` : ""}><span class="texte-ds">${insecable(avecEpn ? tronquer(e.texte, 280) : e.texte)}</span>${avecEpn
          ? `<span class="epns-ds">${e.epns.length > 1 ? `<span class="nb-ds">${e.epns.length} EPN</span>` : ""}${e.epns.map(x => `<span class="epn-ds" data-id="${x.id}" title="Voir l'analyse du rapport de ${esc(x.court)}">${esc(x.court)}</span>`).join("")}</span>` : ""}</li>`).join("")}</ul>
      ${avecEpn && lignes.length > 3 ? `<button class="lien voir-plus" type="button">${lignes.length === 4 ? "Voir le quatrième" : `Voir les ${lignes.length - 3} autres`}</button>` : ""}</div>`;
    }).join("");
}
function panneauDifficultesHtml(ds) {
  const n = ds ? ds.difficultes.length : 0, m = ds ? ds.suggestions.length : 0;
  const resume = ds && ds.rapports ? `${pluriel(n, "difficulté")} · ${pluriel(m, "suggestion")} · ${pluriel(ds.rapports, "rapport")}` : "";
  const tete = `<h2>${icone("ampoule")}Difficultés et suggestions des Contrôleurs Budgétaires<span class="droite aide" style="margin:0">${resume}</span></h2>`;
  if (!ds || !ds.rapports) {
    return `<div class="panneau ds">${tete}<p class="aide" style="margin:0">Non disponibles pour cette période : relancez l'analyse des rapports avec cette version de l'application.</p></div>`;
  }
  const colonne = (cle, titre, vide) => `<div class="colonne-ds ${cle}"><h3>${titre} <span class="compteur">${ds[cle].length}</span></h3>
    ${ds[cle].length ? listeDsHtml(ds[cle], ds.categories, true) : `<p class="aide" style="margin:0">${vide}</p>`}</div>`;
  const notes = [];
  if (ds.sans_difficultes.length && n) notes.push(`Aucune difficulté signalée : ${esc(ds.sans_difficultes.join(", "))}.`);
  if (ds.sans_suggestions.length && m) notes.push(`Aucune suggestion formulée : ${esc(ds.sans_suggestions.join(", "))}.`);
  if (ds.a_reanalyser) notes.push(`${pluriel(ds.a_reanalyser, "rapport")} analysé${ds.a_reanalyser > 1 ? "s" : ""} avec une version antérieure : relancez l'analyse pour l'inclure.`);
  return `<div class="panneau ds">${tete}<div class="grille-ds">
      ${colonne("difficultes", "Difficultés", "Aucune difficulté signalée par les Contrôleurs Budgétaires.")}
      ${colonne("suggestions", "Suggestions", "Aucune suggestion formulée par les Contrôleurs Budgétaires.")}</div>
    ${notes.length ? `<p class="aide pied">${notes.join(" ")}</p>` : ""}</div>`;
}
function brancherDifficultes() {
  document.querySelectorAll(".ds li[data-id]").forEach(li => li.onclick = () => ouvrirRapport(+li.dataset.id));
  document.querySelectorAll(".ds .epn-ds[data-id]").forEach(b => b.onclick = ev => { ev.stopPropagation(); ouvrirRapport(+b.dataset.id); });
  document.querySelectorAll(".ds .voir-plus").forEach(b => b.onclick = () => {
    b.parentElement.querySelectorAll("li.masque").forEach(li => li.classList.remove("masque"));
    b.remove();
  });
}

/* ------------------------------------------------------------------ nature économique */
function svgNatures(items, u, L, recettes = false) {
  const g = Math.min(330, Math.round(L * 0.42)), d = 118, h0 = 6, hb = 24, ecart = 12, lw = Math.max(80, L - g - d);
  const H = h0 + items.length * (hb + ecart);
  const max = Math.max(...items.map(x => x.actuel || 0), 1);
  const car = Math.max(14, Math.floor((g - 14) / 7.4));
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img" aria-label="Principales natures économiques">`;
  // Début de libellé commun à toutes les natures (ex. « Transferts reçus du budget général- ») : omis à l'affichage,
  // pour que la partie qui les distingue reste lisible.
  const mots = items.map(x => String(x.libelle || "").split(" "));
  let k = 0;
  while (items.length > 1 && mots.every(m => m.length > k + 1 && m[k] === mots[0][k])) k++;
  const commun = k ? mots[0].slice(0, k).join(" ") : "";
  items.forEach((x, i) => {
    const y = h0 + i * (hb + ecart), w = v => lw * (v || 0) / max;
    const lib = `${x.code} ${x.libelle}`;
    const court = commun.length >= 12 ? `${x.code} …${String(x.libelle).slice(commun.length).replace(/^[\s\-–:,]+/, " ")}` : lib;
    s += `<text x="${g - 10}" y="${y + hb / 2 + 4}" text-anchor="end" font-size="12.5" fill="#0f1e36"><title>${esc(lib)}</title>${esc(court.length > car ? court.slice(0, car - 1) + "…" : court)}</text>`;
    s += `<rect x="${g}" y="${y}" width="${w(x.actuel)}" height="${hb}" rx="3" fill="#dbe7fb"><title>${recettes ? "Prévisions" : "Crédits actuels"} : ${montant(x.actuel, u)}</title></rect>`;
    if (recettes) s += `<rect x="${g}" y="${y + 6}" width="${w(x.realise)}" height="12" rx="2" fill="#f59e0b"><title>Recouvrements : ${montant(x.realise, u)}</title></rect>`;
    else {
      s += `<rect x="${g}" y="${y + 3}" width="${w(x.engage)}" height="8" rx="2" fill="#1565d8"><title>Engagements : ${montant(x.engage, u)}</title></rect>`;
      s += `<rect x="${g}" y="${y + 13}" width="${w(x.realise)}" height="8" rx="2" fill="#f59e0b"><title>Ordonnancements : ${montant(x.realise, u)}</title></rect>`;
    }
    const taux = x.actuel ? (x.realise || 0) / x.actuel * 100 : null;
    s += `<text x="${g + w(x.actuel) + 8}" y="${y + hb / 2 + 4}" font-size="12" font-weight="700" fill="#0f1e36">${nf1.format((x.actuel || 0) / u.diviseur)}<tspan font-weight="400" fill="#56657a"> · ${taux == null ? "—" : nf0.format(taux) + " %"}</tspan></text>`;
  });
  return s + "</svg>";
}
async function pageNatures() {
  const d = await api("/api/natures" + requete({ periode: etat.periode, epn: etat.epn }));
  if (d.vide) {
    contenu().innerHTML = entete("Analyse par nature économique", "Exécution des dépenses et des recettes, nature par nature") + videHtml("couches", "Aucune donnée", "Analysez d'abord des rapports.", BOUTON_ANALYSER);
    return;
  }
  etat.periode = d.periode.cle;
  const u = d.unite;
  const choixEpn = choixEpnHtml(d.epns, etat.epn);
  const tete = entete("Analyse par nature économique", "Exécution des dépenses et des recettes, nature par nature", choixEpn + choixPeriode(d.periodes, d.periode.cle));
  if (!d.disponibles.length || d.non_disponible) {
    contenu().innerHTML = tete + videHtml("couches", "Analyse par nature non disponible", "Relancez l'analyse des rapports de cette période avec cette version de l'application (situation d'exécution SIGOBE de préférence).", BOUTON_ANALYSER);
    brancherPeriode(pageNatures);
    brancherEpn(pageNatures);
    return;
  }
  const t = d.total, inscrites = d.categories.reduce((a, c) => a + c.natures.length, 0);
  const cartes = `<div class="kpis">
    ${carteKpi("couches", "fond-bleu", "Natures dotées", `${d.natures}`, `<div class="delta">sur ${accord(inscrites, "nature inscrite", "natures inscrites")}</div>`)}
    ${carteKpi("coche", "fond-vert", "Taux d'engagement", pct(t.taux_engagement), `<div class="delta">ordonnancé : ${pct(t.taux)}</div>`)}
    ${carteKpi("base", "fond-orange", `Crédits disponibles${UNITE_KPI}`, montant((t.actuel || 0) - (t.engage || 0), u, false), `<div class="delta">non encore engagés, sur ${montant(t.actuel, u)}</div>`)}
    ${carteKpi("alerte", "fond-rouge", `Reste à payer${UNITE_KPI}`, montant((t.realise || 0) - (t.paye || 0), u, false), `<div class="delta">ordonnancé non pris en charge</div>`)}</div>`;
  const points = d.points.map(p => {
    const ic = p.niveau === "critique" ? "exclamation" : p.niveau === "attention" ? "alerte" : "info";
    return `<div class="point"><span class="pastille ${p.niveau}">${icone(ic)}</span><div><div class="titre">${esc(p.titre)}</div><div class="detail">${insecable(p.detail)}</div></div></div>`;
  }).join("") || `<p class="aide" style="margin:0">Aucun point d'attention.</p>`;
  const panneauPoints = `<div class="panneau points-natures"><h2>${icone("cloche")}Points d'attention</h2>${points}</div>`;
  const panneauLecture = `<div class="panneau"><h2>${icone("rapports")}Lecture</h2><div class="lecture"><p>${insecable(d.lecture || "—")}</p></div>
    <p class="aide pied">Sources : ${esc(d.sources.join(" ; ") || "—")}.${d.choix === "tous" ? " Natures cumulées sur l'ensemble des EPN de la période." : ""}${d.a_reanalyser ? ` ${pluriel(d.a_reanalyser, "rapport")} à réanalyser pour être pris en compte.` : ""}</p></div>`;
  const graph = d.top.length ? `<div class="panneau" style="margin-top:16px"><h2>${icone("histogramme")}Principales natures (crédits actuels)</h2>
    <div class="graphique" id="graph-natures"></div>
    <div class="legende sous"><span><i style="background:#dbe7fb"></i>Crédits actuels</span><span><i style="background:#1565d8"></i>Engagements</span><span><i style="background:#f59e0b"></i>Ordonnancements</span><span>Montants en ${esc(u.libelle)} · taux d'exécution</span></div></div>` : "";
  // crédits modifiés en cours d'exercice : crédits actuels différents des crédits initiaux (à 1 FCFA près)
  const modifiee = n => n.variation != null && Math.abs(n.variation) >= 1;
  const ligneNature = (n, dep) => `<tr class="nature ${["Dépassement", "Non engagé", "Sous-exécution", "À surveiller"].includes(n.statut) ? "a-examiner" : ""} ${n.statut === "Crédits supprimés" ? "supprimee" : ""} ${modifiee(n) ? "modifiee" : ""}">
      <td class="centre code">${esc(n.code)}</td><td class="texte">${esc(n.libelle)}${n.activites > 1 ? `<div class="sous-ligne">${n.activites} activités</div>` : ""}</td>
      <td>${montant(n.initial, u, false)}</td><td>${montant(n.actuel, u, false)}${modifiee(n) ? `<div class="variation-credits ${n.variation > 0 ? "hausse" : "baisse"}" title="Modification des crédits en cours d'exercice">${signe(n.variation, nf0.format(Math.round(Math.abs(n.variation))))}</div>` : ""}</td>
      ${dep ? `<td>${montant(n.engage, u, false)}</td>` : ""}<td>${montant(n.realise, u, false)}</td>
      <td>${pct(n.taux)}</td><td class="centre">${statutHtml(n.statut, n.couleur)}</td></tr>`;
  const ligneGroupe = (g, dep) => `<tr class="categorie"><td></td><td class="texte">${esc(g.libelle)}</td><td>${montant(g.initial, u, false)}</td><td>${montant(g.actuel, u, false)}</td>
      ${dep ? `<td>${montant(g.engage, u, false)}</td>` : ""}<td>${montant(g.realise, u, false)}</td><td>${pct(g.taux)}</td><td></td></tr>`;
  // Dépenses par activité (situation SIGOBE) : l'activité est indiquée au-dessus de ses natures économiques
  const acts = d.activites || [];
  const ligneActivite = a => `<tr class="categorie activite"><td class="centre code">${esc(a.code)}</td><td class="texte">${esc(a.libelle || "Activité " + a.code)}${a.epn ? `<div class="sous-ligne">${esc(a.epn)}</div>` : ""}</td>
      <td>${montant(a.initial, u, false)}</td><td>${montant(a.actuel, u, false)}</td><td>${montant(a.engage, u, false)}</td><td>${montant(a.realise, u, false)}</td><td>${pct(a.taux)}</td><td></td></tr>`;
  const tableDep = d.categories.length ? `<div class="panneau" style="margin-top:16px"><h2>${icone("tableau")}Dépenses par nature économique
      <span class="droite onglets compact" id="filtre-natures"><button data-f="toutes" class="actif">Toutes</button><button data-f="examiner">À examiner</button><button data-f="modifiees">Crédits modifiés</button><button data-f="supprimees">Crédits supprimés</button></span></h2>
    ${acts.length ? `<div class="onglets compact" id="vue-natures" style="margin:-4px 0 10px"><button data-v="activite" class="actif">Par activité (${acts.length})</button><button data-v="categorie">Par catégorie de dépense</button></div>` : ""}
    <div class="defilant"><table class="donnees" id="table-natures"><thead><tr><th>${acts.length ? '<span id="col-code">Activité / nature</span>' : "Nature"}</th><th>Libellé</th><th>Crédits initiaux<small>FCFA</small></th><th>Crédits actuels<small>FCFA</small></th><th>Engagements<small>FCFA</small></th><th>Ordonnancements<small>FCFA</small></th><th>Taux<small>%</small></th><th>Statut</th></tr></thead>
    <tbody id="corps-categories" ${acts.length ? "hidden" : ""}>${d.categories.map(g => ligneGroupe(g, true) + g.natures.map(n => ligneNature(n, true)).join("")).join("")}</tbody>
    ${acts.length ? `<tbody id="corps-activites">${acts.map(a => ligneActivite(a) + a.natures.map(n => ligneNature(n, true)).join("")).join("")}</tbody>` : ""}
    <tbody><tr class="total"><td></td><td class="texte">Total des dépenses</td><td>${montant(t.initial, u, false)}</td><td>${montant(t.actuel, u, false)}</td><td>${montant(t.engage, u, false)}</td><td>${montant(t.realise, u, false)}</td><td>${pct(t.taux)}</td><td></td></tr></tbody></table></div>
    ${!acts.length && d.activites_a_reanalyser ? `<p class="aide" style="margin:8px 0 0">Détail par activité : relancez l'analyse du rapport avec la situation d'exécution SIGOBE (version 3.13 ou suivante).</p>` : ""}
    <p class="aide" id="natures-vide" hidden style="text-align:center;margin:10px 0 0">Aucune nature ne correspond à ce filtre.</p>
    <p class="aide pied">Taux d'exécution : ordonnancements / crédits actuels. Statuts : « Dépassement » (engagements ou ordonnancements supérieurs aux crédits), « Non engagé » (crédits sans aucun engagement), « Crédits supprimés » (crédits initiaux ramenés à zéro), sinon selon le taux attendu à la fin de la période. « Crédits modifiés » : natures dont les crédits actuels diffèrent des crédits initiaux (modification indiquée sous les crédits actuels).</p></div>` : "";
  const tr = d.total_recettes;
  const tableRec = d.recettes.length ? `<div class="panneau" style="margin-top:16px"><h2>${icone("base")}Recettes par nature économique</h2>
    <div class="defilant"><table class="donnees"><thead><tr><th>Nature</th><th>Libellé</th><th>Prévisions initiales<small>FCFA</small></th><th>Prévisions actuelles<small>FCFA</small></th><th>Recouvrements<small>FCFA</small></th><th>Taux<small>%</small></th><th>Statut</th></tr></thead>
    <tbody>${d.recettes.map(g => ligneGroupe(g, false) + g.natures.map(n => ligneNature(n, false)).join("")).join("")}
      <tr class="total"><td></td><td class="texte">Total des recettes</td><td>${montant(tr.initial, u, false)}</td><td>${montant(tr.actuel, u, false)}</td><td>${montant(tr.realise, u, false)}</td><td>${pct(tr.taux)}</td><td></td></tr></tbody></table></div></div>` : "";
  contenu().innerHTML = tete + cartes + `<div class="grille-2-egal haut">${panneauPoints}${panneauLecture}</div>` + graph + tableDep + tableRec;
  if (d.top.length) graphique(document.getElementById("graph-natures"), L => svgNatures(d.top, u, L));
  // Filtre (toutes, à examiner, crédits modifiés, crédits supprimés) et vue (par activité, par catégorie)
  let filtreNat = "toutes";
  const appliquerNatures = () => {
    document.querySelectorAll("#table-natures tr.nature").forEach(tr => {
      const classe = { examiner: "a-examiner", modifiees: "modifiee", supprimees: "supprimee" }[filtreNat];
      tr.hidden = classe ? !tr.classList.contains(classe) : false;
    });
    // activités et catégories sans nature affichée masquées ; message si aucune nature ne correspond au filtre
    document.querySelectorAll("#table-natures tr.categorie").forEach(tc => {
      let x = tc.nextElementSibling, visible = false;
      while (x && x.classList.contains("nature")) { if (!x.hidden) visible = true; x = x.nextElementSibling; }
      tc.hidden = !visible;
    });
    const corps = document.querySelector("#table-natures tbody:not([hidden])");
    const vide = document.getElementById("natures-vide");
    if (vide && corps) vide.hidden = [...corps.querySelectorAll("tr.nature")].some(tr => !tr.hidden);
  };
  document.querySelectorAll("#filtre-natures button").forEach(b => b.onclick = () => {
    filtreNat = b.dataset.f;
    document.querySelectorAll("#filtre-natures button").forEach(x => x.classList.toggle("actif", x === b));
    appliquerNatures();
  });
  document.querySelectorAll("#vue-natures button").forEach(b => b.onclick = () => {
    const parActivite = b.dataset.v === "activite";
    document.querySelectorAll("#vue-natures button").forEach(x => x.classList.toggle("actif", x === b));
    document.getElementById("corps-activites").hidden = !parActivite;
    document.getElementById("corps-categories").hidden = parActivite;
    document.getElementById("col-code").textContent = parActivite ? "Activité / nature" : "Nature";
    appliquerNatures();
  });
  brancherPeriode(pageNatures);
  brancherEpn(pageNatures);
}

/* ------------------------------------------------------------------ analyse des ratios */
async function pageRatios() {
  const d = await api("/api/ratios" + requete({ periode: etat.periode, epn: etat.epn }));
  if (d.vide) {
    contenu().innerHTML = entete("Analyse des ratios", "Ratios de gestion du canevas") + videHtml("pourcent", "Aucune donnée", "Analysez d'abord des rapports.", BOUTON_ANALYSER);
    return;
  }
  etat.periode = d.periode.cle;
  const r = d.ratios;
  const cartes = `<div class="kpis">${r.agreges.filter(x => x.code !== "RDA").map(x => `<div class="kpi" title="${esc(x.libelle)} : ${esc(x.formule)}">
      <div class="icone ${FOND_RATIOS[x.code]}"><span class="code-ratio">${x.code}</span></div><div style="min-width:0"><div class="libelle">${esc(x.court)}</div>
      <div class="valeur">${x.valeur == null ? "—" : pct(x.valeur)}</div>
      <div class="delta">${x.variation != null ? `${variationPoints(x.variation)} vs ${esc(d.precedente)}` : `${pluriel(x.epn, "EPN")} ${x.epn > 1 ? "pris" : "pris"} en compte`}</div></div></div>`).join("")}</div>`;
  const avec = d.lignes.filter(l => l.ratios.length);
  const tableau = `<div class="panneau"><h2>${icone("tableau")}Ratios par EPN</h2>
    ${avec.length ? `<div class="defilant"><table class="donnees"><thead><tr><th>EPN</th>${d.definitions.map(x => `<th title="${esc(x.libelle)} : ${esc(x.formule)}">${x.code}<small>${esc(x.court)}</small></th>`).join("")}</tr></thead>
      <tbody>${avec.map(l => `<tr class="cliquable" data-id="${l.id}" title="Voir l'analyse du rapport"><td class="texte"><b>${esc(l.court)}</b><div class="sous-ligne">${esc(l.source)} · base : ${esc(l.base)}</div></td>${d.definitions.map(def => celluleRatio(l.ratios.find(x => x.code === def.code))).join("")}</tr>`).join("")}
      ${avec.length > 1 ? `<tr class="total"><td class="texte">Ensemble des EPN</td>${r.agreges.map(x => `<td class="centre">${x.valeur == null ? "—" : pct(x.valeur)}</td>`).join("")}</tr>` : ""}</tbody></table></div>`
      : `<p class="aide" style="margin:0">Ratios non disponibles : relancez l'analyse des rapports de cette période avec cette version de l'application.</p>`}
    <div class="definitions">${d.definitions.map(x => `<div><b>${x.code}</b> ${esc(x.libelle)} : ${esc(x.formule)}.</div>`).join("")}
      <div>La valeur retenue est calculée sur la situation d'exécution (SIGOBE) lorsqu'elle est fournie, sinon sur les tableaux du rapport ; « cité » indique la valeur donnée par le CB et sa concordance avec les tableaux de son rapport. Le RDA n'est pas calculable : les dépenses d'abonnement ne sont isolées ni dans les tableaux du canevas ni dans la situation d'exécution.</div></div></div>`;
  const presentes = new Set(avec.flatMap(l => l.structure.filter(x => x.part > 0.05).map(x => x.cle)));
  const legende = `<div class="legende sous">${[["personnel", "Personnel"], ["biens_services", "Biens et services"], ["transferts", "Transferts"], ["investissement", "Investissements"], ["autres", "Non classées"]]
    .filter(([c]) => presentes.has(c)).map(([c, l]) => `<span><i style="background:${COUL_CATEGORIES[c]}"></i>${l}</span>`).join("")}</div>`;
  const structure = `<div class="panneau"><h2>${icone("histogramme")}Structure des dépenses</h2><div class="graphique" id="graph-structure"></div>${legende}</div>`;
  const lecture = `<div class="panneau"><h2>${icone("rapports")}Lecture des ratios</h2><div class="lecture">${avec.map(l => `<p><b>${esc(l.court)}.</b> ${insecable(l.lecture)}</p>`).join("") || '<p class="aide">Aucune lecture disponible.</p>'}</div>${citationsHtml(r.citations)}</div>`;
  const options = avec.map((l, i) => `<option value="${i}">${esc(l.epn)}</option>`).join("");
  const evolution = `<div class="panneau" style="margin-top:16px"><h2>${icone("courbe")}Évolution des ratios</h2>
    <div class="champ" style="margin-bottom:10px;max-width:420px"><select id="epn-ratios">${options}</select></div>
    <div class="graphique" id="graph-ratios"></div>
    <div class="legende sous" id="legende-ratios">${["RRP", "RDP", "RDF", "RDI"].map(c => `<span><i class="rond" style="background:${COUL_RATIOS[c]}"></i>${c}</span>`).join("")}</div></div>`;
  contenu().innerHTML = entete("Analyse des ratios", d.epn ? "Ratios de gestion du canevas de l'EPN" : "Ratios de gestion du canevas, par EPN et pour l'ensemble de la période", choixEpnHtml(d.epns, etat.epn) + choixPeriode(d.periodes, d.periode.cle))
    + cartes + tableau + `<div class="grille-2-egal" style="margin-top:16px">${structure}${lecture}</div>` + (avec.length ? evolution : "");
  const elStructure = document.getElementById("graph-structure");
  if (avec.some(l => l.structure.length)) graphique(elStructure, L => svgStructure(avec, L));
  else elStructure.innerHTML = `<p class="aide">Répartition des dépenses par catégorie non disponible.</p>`;
  const courbe = () => {
    const l = avec[+document.getElementById("epn-ratios").value];
    const pts = d.evolution[l.epn] || [];
    const el = document.getElementById("graph-ratios");
    document.getElementById("legende-ratios").hidden = pts.length < 2;
    if (pts.length > 1) graphique(el, L => svgCourbes(pts, ["RRP", "RDP", "RDF", "RDI"], L));
    else { DESSINS.delete(el); el.innerHTML = `<p class="aide" style="margin:0">Une seule période analysée pour cet EPN : l'évolution s'affichera dès l'analyse du rapport d'une autre période.</p>`; }
  };
  if (avec.length) { courbe(); document.getElementById("epn-ratios").onchange = courbe; }
  document.querySelectorAll("tr.cliquable").forEach(tr => tr.onclick = () => ouvrirRapport(+tr.dataset.id));
  brancherPeriode(pageRatios);
  brancherEpn(pageRatios);
}

/* ------------------------------------------------------------------ 2. analyse des rapports */
function zoneDepot(id, titre, texte, petit = false) {
  return `<div class="depot ${petit ? "petit" : ""}" id="${id}" tabindex="0" role="button">${icone("depot")}<div class="titre">${titre}</div><div>${texte}</div></div>`;
}
function periodesProposees() {
  const a = new Date().getFullYear();
  const l = [["", "Détectée automatiquement"]];
  [a, a - 1].forEach(x => {
    l.push([`1er trimestre ${x}`, `1er trimestre ${x}`], [`2e trimestre ${x}`, `2e trimestre ${x} (rapport d'étape au 30 juin)`],
      [`3e trimestre ${x}`, `3e trimestre ${x}`], [`4e trimestre ${x}`, `4e trimestre ${x}`], [`exercice ${x}`, `Exercice ${x} (rapport annuel)`]);
  });
  return l;
}
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function jourMois(jjmm) { const [j, m] = String(jjmm || "").split("/").map(Number); return j && m ? `${j === 1 ? "1er" : j} ${MOIS[m - 1]}` : "—"; }
function dateLimitePeriode(valeur) {
  const d = etat.app && etat.app.delais, an = +((String(valeur || "").match(/(?:19|20)\d\d/) || [0])[0]);
  if (!d || !an) return null;
  const t = /^1er trimestre/.test(valeur) ? 1 : /^2e trimestre|semestre|étape/.test(valeur) ? 2 : /^3e trimestre/.test(valeur) ? 3 : /^4e trimestre/.test(valeur) ? 4 : null;
  const [jj, mm] = d[t ? `trimestre_${t}_date_limite` : "rapport_annuel_date_limite"].split("/").map(Number);
  const annee = t ? (mm < t * 3 ? an + 1 : an) : an + 1;  // 4e trimestre et rapport annuel : l'année suivante
  return new Date(Date.UTC(annee, mm - 1, jj));
}
function delaiHtml(r) {
  const lim = dateLimitePeriode(r.periode);
  if (!lim) return `Date limite : selon la période détectée à l'analyse`;
  let html = `Date limite : ${lim.toLocaleDateString("fr-FR", { timeZone: "UTC" })}`;
  if (r.reception) {
    const ecart = Math.round((Date.parse(r.reception) - lim.getTime()) / 86400000);
    html += ecart > 0 ? ` · <span class="retard">hors délai de ${pluriel(ecart, "jour")}</span>` : ` · <span class="a-temps">dans les délais</span>`;
  }
  return html;
}
function resumeDelais() {
  const d = etat.app && etat.app.delais;
  if (!d) return "";
  return `Dates limites de transmission : 1er trimestre le ${jourMois(d.trimestre_1_date_limite)}, 2e trimestre (rapport d'étape) le ${jourMois(d.trimestre_2_date_limite)}, `
    + `3e trimestre le ${jourMois(d.trimestre_3_date_limite)}, 4e trimestre le ${jourMois(d.trimestre_4_date_limite)} de l'année suivante, `
    + `rapport annuel le ${jourMois(d.rapport_annuel_date_limite)} de l'année suivante.`;
}
async function televerser(fichier, categorie) {
  const r = await fetch("/api/televerser", {
    method: "POST", body: fichier,
    headers: { "X-Jeton": JETON, "X-Nom-Fichier": encodeURIComponent(fichier.name), "X-Categorie": categorie },
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.erreur) throw new Error(d.erreur || "Échec de l'envoi du fichier.");
  return d;
}
function brancherDepot(id, categorie, extensions, quandAjoute) {
  const zone = document.getElementById(id);
  const input = document.createElement("input");
  input.type = "file"; input.multiple = categorie !== "logo"; input.accept = extensions.join(",");
  input.style.display = "none";
  zone.after(input);
  const traiter = async fichiers => {
    for (const f of fichiers) {
      if (!extensions.some(e => f.name.toLowerCase().endsWith(e))) { toast(`${f.name} : format non accepté.`, "erreur"); continue; }
      try { const r = await televerser(f, categorie); quandAjoute({ ...r, nom: f.name, taille: f.size }); }
      catch (err) { toast(`${f.name} : ${err.message}`, "erreur"); }
    }
  };
  zone.onclick = () => input.click();
  zone.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } };
  input.onchange = () => { traiter([...input.files]); input.value = ""; };
  zone.ondragover = e => { e.preventDefault(); zone.classList.add("survol"); };
  zone.ondragleave = () => zone.classList.remove("survol");
  zone.ondrop = e => { e.preventDefault(); zone.classList.remove("survol"); traiter([...e.dataTransfer.files]); };
}
function listeFichiersHtml(liste, cle) {
  return `<ul class="fichiers">${liste.map((f, i) => `<li>${icone("fichier")}<span class="nom" title="${esc(f.nom)}">${esc(f.nom)}</span><button class="retirer" data-liste="${cle}" data-i="${i}" title="Retirer">×</button></li>`).join("")}</ul>`;
}
async function pageAnalyse() {
  if (!etat.app) await majEnvironnement();
  const A = etat.analyse;
  const charge = A.charge ?? (etat.app && etat.app.utilisateur.nom) ?? "";
  const sortie = A.sortie ?? (etat.app && etat.app.sortie) ?? "";
  const lignes = A.rapports.map((r, i) => `<tr>
      <td class="texte">${icone("fichier", 'style="width:16px;height:16px;vertical-align:-3px;color:#6b778a"')} ${esc(r.nom)}</td>
      <td><input type="date" data-i="${i}" data-champ="reception" value="${esc(r.reception || "")}" aria-label="Date de réception"></td>
      <td><select data-i="${i}" data-champ="periode" aria-label="Période">${periodesProposees().map(([v, l]) => `<option value="${esc(v)}" ${v === (r.periode || "") ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
        <div class="note-delai" id="delai-${i}">${delaiHtml(r)}</div></td>
      <td class="centre etat-rapport" id="etat-${i}">${celluleEtat(r)}</td>
      <td class="centre"><button class="retirer lien" data-liste="rapports" data-i="${i}" title="Retirer" aria-label="Retirer">×</button></td></tr>`).join("");
  const aTraiter = A.rapports.filter(r => r.etat !== "ok").length;
  const message = aTraiter ? `${aTraiter} rapport${aTraiter > 1 ? "s" : ""} prêt${aTraiter > 1 ? "s" : ""} à analyser.`
    : A.dernier ? (A.dernier.erreur || A.dernier.message) : A.rapports.length ? "Tous les rapports de la liste ont été analysés." : "Ajoutez au moins un rapport.";
  contenu().innerHTML = entete("Analyse des rapports", "Rapports des CB, décrets de création et situations d'exécution")
    + `<div class="panneau"><h2>${icone("rapports")}Rapports des Contrôleurs Budgétaires</h2>
        ${zoneDepot("depot-rapports", "Déposez les rapports ici", "ou cliquez pour les choisir (Word ou PDF, y compris scannés)", A.rapports.length > 0)}
        ${A.rapports.length ? `<div class="defilant" style="margin-top:12px"><table class="donnees table-rapports"><thead><tr><th>Rapport</th><th>Date de réception</th><th>Période et date limite</th><th>État</th><th></th></tr></thead><tbody>${lignes}</tbody></table></div>
        <div class="barre-outils"><span class="aide" style="margin:0">Date de réception commune :</span><input type="date" id="date-commune" aria-label="Date de réception commune">
          <button class="bouton" id="meme-date">${icone("calendrier")}Appliquer à tous</button><button class="bouton" id="vider">${icone("corbeille")}Vider la liste</button></div>` : ""}
        <p class="aide pied">${resumeDelais()} Elles se modifient dans les Paramètres.</p>
      </div>
      <div class="grille-2-egal haut" style="margin-top:16px">
        <div class="panneau"><h2>${icone("balance")}Documents de référence <span class="droite aide" style="margin:0">facultatifs</span></h2>
          <div class="ligne-champs">
            <div>${zoneDepot("depot-decrets", "Décrets de création", "PDF, Word ou texte", true)}${listeFichiersHtml(A.decrets, "decrets")}</div>
            <div>${zoneDepot("depot-situations", "Situations d'exécution", "SIGOBE, Excel, CSV ou PDF", true)}${listeFichiersHtml(A.situations, "situations")}</div>
          </div>
          <p class="aide" style="margin:10px 0 0">Chaque rapport est rapproché du décret et de la situation de son EPN. De préférence, éditez la situation à la date de fin de période.</p>
        </div>
        <div class="panneau"><h2>${icone("lecture")}Lancement</h2>
          <div class="ligne-champs">
            <div class="champ"><label for="charge">Chargé d'Études</label><input id="charge" value="${esc(charge)}"></div>
            <div class="champ"><label for="sortie">Dossier des résultats</label><input id="sortie" value="${esc(sortie)}"></div>
          </div>
          <div style="display:flex;gap:10px;margin-top:14px;align-items:center;flex-wrap:wrap">
            <button class="bouton primaire grand" id="lancer">${icone("lecture")}Lancer l'analyse</button>
            <button class="bouton" id="arreter" disabled>${icone("arret")}Arrêter</button>
            <button class="bouton" id="ouvrir-sortie">${icone("dossier")}Dossier des résultats</button>
          </div>
          <div class="barre-progres"><div id="progres" style="width:${!aTraiter && A.dernier ? 100 : 0}%"></div></div>
          <div class="etat-texte" id="etat-texte">${esc(message)}</div>
        </div>
      </div>
      <div class="panneau" id="resultats" style="margin-top:16px" hidden></div>`;

  brancherDepot("depot-rapports", "rapport", [".docx", ".doc", ".pdf"], f => { A.rapports.push({ ...f, reception: "", periode: "", etat: "attente" }); pageAnalyse(); });
  brancherDepot("depot-decrets", "decret", [".pdf", ".docx", ".doc", ".txt"], f => { A.decrets.push(f); pageAnalyse(); });
  brancherDepot("depot-situations", "situation", [".xlsx", ".xlsm", ".csv", ".pdf", ".docx"], f => { A.situations.push(f); pageAnalyse(); });
  document.querySelectorAll("[data-champ]").forEach(el => el.onchange = () => {
    const i = +el.dataset.i;
    A.rapports[i][el.dataset.champ] = el.value;
    document.getElementById("delai-" + i).innerHTML = delaiHtml(A.rapports[i]);
  });
  document.querySelectorAll(".retirer[data-liste]").forEach(b => b.onclick = () => { A[b.dataset.liste].splice(+b.dataset.i, 1); pageAnalyse(); });
  document.getElementById("charge").oninput = e => { A.charge = e.target.value; };
  document.getElementById("sortie").oninput = e => { A.sortie = e.target.value; };
  const md = document.getElementById("meme-date");
  if (md) md.onclick = () => {
    const v = document.getElementById("date-commune").value;
    if (!v) { toast("Choisissez d'abord la date de réception commune.", "erreur"); return; }
    A.rapports.forEach(r => { if (r.etat !== "ok") r.reception = v; });
    pageAnalyse();
  };
  const vd = document.getElementById("vider");
  if (vd) vd.onclick = () => { if (etat.sondage) { toast("Attendez la fin de l'analyse en cours.", "erreur"); return; } A.rapports = []; A.dernier = null; pageAnalyse(); };
  document.getElementById("ouvrir-sortie").onclick = () => post("/api/ouvrir", { quoi: "sortie" }).catch(err => toast(err.message, "erreur"));
  document.getElementById("lancer").onclick = lancerAnalyse;
  document.getElementById("arreter").onclick = () => post("/api/arreter").then(() => toast("L'analyse s'arrêtera après le rapport en cours."));
  if (etat.sondage || (etat.app && etat.app.en_cours)) {
    document.getElementById("lancer").disabled = true;
    document.getElementById("arreter").disabled = false;
    demarrerSuivi();
  } else afficherResultats(A.dernier);
}
function etatRapport(e) {
  return { attente: ["En attente", "gris"], cours: ["En cours…", "bleu"], ok: ["Terminé", "vert"], erreur: ["Erreur", "rouge"], arret: ["Non traité", "gris"] }[e] || ["En attente", "gris"];
}
function celluleEtat(r) {
  return statutHtml(...etatRapport(r.etat)) + (r.erreur ? `<div class="erreur-ligne">${esc(r.erreur)}</div>` : "");
}
async function lancerAnalyse() {
  const A = etat.analyse;
  if (!A.rapports.length) { toast("Ajoutez au moins un rapport à analyser.", "erreur"); return; }
  let choisis = A.rapports.filter(r => r.etat !== "ok");
  if (!choisis.length) {
    if (!confirm("Tous les rapports de la liste ont déjà été analysés. Les analyser de nouveau ?")) return;
    choisis = A.rapports;
  }
  const sans = choisis.filter(r => !r.reception).length;
  if (sans && !confirm(`${sans > 1 ? `${sans} rapports n'ont` : "Un rapport n'a"} pas de date de réception : le délai de transmission ne pourra pas être apprécié. Continuer ?`)) return;
  try {
    await post("/api/analyser", {
      rapports: choisis.map(r => ({ id: r.id, reception: r.reception, periode: r.periode })),
      decrets: A.decrets.map(f => f.id), situations: A.situations.map(f => f.id),
      charge: document.getElementById("charge").value, sortie: document.getElementById("sortie").value,
    });
    choisis.forEach(r => { r.etat = "attente"; r.erreur = ""; });
    document.querySelectorAll(".etat-rapport").forEach((cel, i) => { cel.innerHTML = celluleEtat(A.rapports[i]); });
    document.getElementById("resultats").innerHTML = "";
    document.getElementById("resultats").hidden = true;
    etat.finAttendue = true;
    demarrerSuivi();
  } catch (err) { toast(err.message, "erreur"); }
}
function demarrerSuivi() {
  if (etat.sondage) return;
  etat.sondage = true;
  suivreAnalyse();
}
async function suivreAnalyse() {
  let t;
  try { t = await api("/api/travail"); } catch (err) { etat.sondage = false; toast(err.message, "erreur"); return; }
  const A = etat.analyse;
  (t.rapports || []).forEach(r => {
    const i = A.rapports.findIndex(x => x.id === r.id);
    if (i < 0) return;
    A.rapports[i].etat = r.etat;
    A.rapports[i].erreur = r.erreur;
    const cel = document.getElementById("etat-" + i);
    if (cel) cel.innerHTML = celluleEtat(A.rapports[i]);
  });
  if (document.getElementById("progres")) {
    document.getElementById("progres").style.width = (t.progres || 0) + "%";
    document.getElementById("etat-texte").textContent = t.erreur || t.message || "";
    document.getElementById("lancer").disabled = !!t.en_cours;
    document.getElementById("arreter").disabled = !t.en_cours;
    afficherResultats(t);
  }
  if (t.en_cours) { setTimeout(suivreAnalyse, 700); return; }
  etat.sondage = false;
  if (etat.app) etat.app.en_cours = false;
  if ((t.rapports || []).length) A.dernier = t;
  if (etat.finAttendue) {
    etat.finAttendue = false;
    const dernier = (t.resultats || [])[t.resultats.length - 1];
    if (dernier && dernier.epn_cle) { choisirEpn(dernier.epn_cle); etat.periode = dernier.periode_cle; }
    await majEnvironnement();
    const echecs = (t.rapports || []).filter(r => r.etat === "erreur").length;
    if (t.erreur) toast(t.erreur, "erreur");
    else toast((t.message || "Analyse terminée.") + (echecs ? ` ${echecs} rapport${echecs > 1 ? "s" : ""} en erreur.` : ""), echecs ? "erreur" : "");
  }
}
function afficherResultats(t) {
  const zone = document.getElementById("resultats");
  if (!zone || !t || !(t.resultats || []).length) return;
  zone.hidden = false;
  zone.innerHTML = `<h2>${icone("coche")}Résultats</h2>` + t.resultats.map(r => `<div class="carte-resultat">
      <div><div class="t">${esc(r.epn)}</div><div class="m">${esc(r.periode)} · date limite : ${dateFr(r.date_limite)}${r.date_reception ? ` · reçu le ${dateFr(r.date_reception)} · <span class="${r.ecart_jours > 0 ? "retard" : "a-temps"}">${esc(r.delai)}</span>` : " · date de réception non renseignée"}</div>
        <div class="etiquettes"><span class="etiquette">Forme ${pct(r.forme)}</span><span class="etiquette">Fond ${pct(r.fond)}</span><span class="etiquette">${r.anomalies_majeures} anomalies majeures</span>
        ${statutHtml(r.retour ? "Retour au CB" : "Exploitable", r.retour ? "rouge" : "vert")}</div>
        ${(r.avertissements || []).map(a => `<div class="m" style="margin-top:4px">⚠ ${esc(a)}</div>`).join("")}</div>
      <div class="b"><button class="bouton" data-detail="${r.id}">Voir l'analyse</button>${r.epn_cle ? `<button class="bouton" data-tdb="${esc(r.epn_cle)}">${icone("accueil")}Tableau de bord de l'EPN</button>` : ""}${r.word ? `<button class="bouton primaire" data-word="${r.id}">${icone("ouvrir")}Ouvrir le Word</button>` : ""}${r.excel ? `<button class="bouton ${r.word ? "" : "primaire"}" data-excel="${r.id}">${icone("ouvrir")}Ouvrir l'Excel</button>` : ""}</div></div>`).join("")
    + (t.tableau_de_bord ? `<div style="margin-top:10px"><button class="bouton" id="tdb-excel">${icone("tableau")}Tableau de bord consolidé (Excel)</button></div>` : "");
  zone.querySelectorAll("[data-detail]").forEach(b => b.onclick = () => ouvrirRapport(+b.dataset.detail));
  zone.querySelectorAll("[data-tdb]").forEach(b => b.onclick = () => allerEpn(b.dataset.tdb, "tableau"));
  zone.querySelectorAll("[data-excel]").forEach(b => b.onclick = () => post("/api/ouvrir", { quoi: "fichier", id: +b.dataset.excel }).catch(err => toast(err.message, "erreur")));
  zone.querySelectorAll("[data-word]").forEach(b => b.onclick = () => post("/api/ouvrir", { quoi: "word", id: +b.dataset.word }).catch(err => toast(err.message, "erreur")));
  const tdb = document.getElementById("tdb-excel");
  if (tdb) tdb.onclick = () => post("/api/ouvrir", { quoi: "chemin", chemin: t.tableau_de_bord }).catch(err => toast(err.message, "erreur"));
}

/* ------------------------------------------------------------------ 3. comparaison budgétaire */
function svgSeries(points, series, L, max = 100) {
  const H = 236, g = 46, d = 18, h = 26, b = 30, lw = L - g - d, lh = H - h - b;
  const haut = Math.max(max, ...points.flatMap(p => series.map(s => p[s.cle] || 0)).map(v => Math.ceil(v / 20) * 20));
  const y = v => h + lh - (v / haut) * lh, pas = lw / Math.max(points.length, 1);
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img">`;
  for (let i = 0; i <= 4; i++) {
    const v = haut * i / 4;
    s += `<line x1="${g}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}" stroke="#e8edf3"/><text x="${g - 7}" y="${y(v) + 4}" text-anchor="end" font-size="11.5" fill="#56657a">${nf0.format(v)} %</text>`;
  }
  points.forEach((p, i) => { s += `<text x="${g + pas * (i + 0.5)}" y="${H - 9}" text-anchor="middle" font-size="12.5" fill="#0f1e36">${esc(p.periode)}</text>`; });
  const etiquettes = [];
  series.forEach(se => {
    const pts = points.map((p, i) => p[se.cle] == null ? null : [g + pas * (i + 0.5), y(p[se.cle]), p[se.cle], i]).filter(Boolean);
    if (pts.length > 1) s += `<polyline points="${pts.map(q => q[0] + "," + q[1]).join(" ")}" fill="none" stroke="${se.couleur}" stroke-width="2.5" stroke-linejoin="round"/>`;
    pts.forEach(([x, yy, v, i]) => {
      s += `<circle cx="${x}" cy="${yy}" r="4.5" fill="#fff" stroke="${se.couleur}" stroke-width="2.5"><title>${esc(se.libelle)} : ${pct(v)}</title></circle>`;
      etiquettes.push({ i, x, yy, v, couleur: se.couleur });
    });
  });
  // Étiquettes au-dessus des points ; deux valeurs proches au même trimestre : la plus basse passe sous son point
  // (ou les deux s'empilent au-dessus quand la place manque sous le point).
  points.forEach((_, i) => {
    const ici = etiquettes.filter(e => e.i === i).sort((a, c) => a.yy - c.yy);
    ici.forEach((e, k) => {
      let ty = e.yy - 10;
      const prec = ici[k - 1];
      if (prec && e.yy - prec.yy < 17) ty = e.yy + 19 <= h + lh - 3 ? e.yy + 19 : prec.ty - 14;
      e.ty = ty;
      s += `<text x="${e.x}" y="${ty}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${e.couleur}" paint-order="stroke" stroke="#fff" stroke-width="3">${nf0.format(e.v)} %</text>`;
    });
  });
  return s + "</svg>";
}
/* Graphiques de la comparaison (barres en dégradé, anneaux, qualité par niveau) */
const QUALITE = [["bonne", "Bonne", "#2563eb"], ["moyenne", "Moyenne", "#f39c33"], ["faible", "Faible", "#43a047"], ["tres_faible", "Très faible", "#8e44ad"]];
function niveauQualite(v, sq) {
  return v >= sq.bonne ? QUALITE[0] : v >= sq.moyenne ? QUALITE[1] : v >= 25 ? QUALITE[2] : QUALITE[3];
}
const DEGRADES = `<defs><linearGradient id="dg-bleu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#1e40af"/></linearGradient>
  <linearGradient id="dg-orange" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9a94b"/><stop offset="1" stop-color="#ee8a1f"/></linearGradient>
  <linearGradient id="dg-vert" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#66bb6a"/><stop offset="1" stop-color="#2e9d48"/></linearGradient></defs>`;
function svgBarresDegrade(points, noms, u, L) {
  const H = 300, g = 58, d = 18, h = 34, b = 40, lw = L - g - d, lh = H - h - b;
  const max = arrondiHaut(Math.max(...points.flatMap(p => [(p.a || 0) / u.diviseur, (p.b || 0) / u.diviseur]), 0) * 1.08);
  const y = v => h + lh - (v / max) * lh;
  const bande = lw / Math.max(points.length, 1);
  const lb = Math.min(140, bande * 0.34), ecart = Math.min(16, bande * 0.05);
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img">${DEGRADES}`;
  for (let i = 0; i <= 4; i++) {
    const v = max * i / 4;
    s += `<line x1="${g}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}" stroke="#e6ebf2"/>`
      + `<text x="${g - 10}" y="${y(v) + 5}" text-anchor="end" font-size="14" fill="#1f2a3d">${nf0.format(v)}</text>`;
  }
  s += `<line x1="${g}" x2="${g}" y1="${h - 6}" y2="${h + lh}" stroke="#7b8aa0" stroke-width="1.5"/>`
    + `<line x1="${g}" x2="${L - d}" y1="${h + lh}" y2="${h + lh}" stroke="#7b8aa0" stroke-width="1.5"/>`;
  points.forEach((p, i) => {
    const cx = g + bande * (i + 0.5);
    [[p.a, "dg-bleu", -1, noms[0]], [p.b, "dg-orange", 1, noms[1]]].forEach(([val, grad, cote, nom]) => {
      if (val == null) return;
      const v = val / u.diviseur, x = cote < 0 ? cx - ecart / 2 - lb : cx + ecart / 2, top = y(v);
      s += `<rect x="${x}" y="${top}" width="${lb}" height="${Math.max(0, h + lh - top)}" rx="4" fill="url(#${grad})"><title>${esc(nom)} ${esc(p.libelle)} : ${montant(val, u)}</title></rect>`
        + `<text x="${x + lb / 2}" y="${top - 9}" text-anchor="middle" font-size="15" font-weight="700" fill="#0f1e36">${nf1.format(v)}</text>`;
    });
    s += `<text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="15" fill="#0f1e36">${esc(p.libelle)}</text>`;
  });
  return s + `<text x="4" y="${h - 16}" font-size="11.5" fill="#56657a">${esc(u.libelle)}</text></svg>`;
}
function svgAnneaux(exe, rec, sous, evolution, L) {
  const H = 270, R = Math.max(72, Math.min(112, (L - 230) / 2)), cx = R + 14, cy = H / 2;
  const e1 = 24, r1 = R - e1 / 2, e2 = 18, r2 = R - e1 - 8 - e2 / 2;
  const arc = (r, ep, v, couleur) => {
    const c = 2 * Math.PI * r, f = Math.max(0, Math.min(100, v || 0)) / 100;
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#dde5f0" stroke-width="${ep}"/>`
      + (f > 0 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${couleur}" stroke-width="${ep}" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>` : "");
  };
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img">${DEGRADES}
    <linearGradient id="dg-anneau" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#1e40af"/></linearGradient>`;
  s += arc(r1, e1, exe, "url(#dg-anneau)") + arc(r2, e2, rec, "url(#dg-vert)");
  s += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="${R > 95 ? 28 : 23}" font-weight="800" fill="#0f1e36">${exe == null ? "—" : nf1.format(exe) + " %"}</text>`
    + `<text x="${cx}" y="${cy + 25}" text-anchor="middle" font-size="12" font-weight="600" fill="#1f2a3d">Taux d'exécution</text>`;
  const x = cx + R + 28;
  const bloc = (y0, couleur, titre, v, idx) => {
    let t = `<circle cx="${x + 6}" cy="${y0 - 5}" r="6.5" fill="${couleur}"/>`
      + `<text x="${x + 20}" y="${y0}" font-size="14" fill="#1f2a3d">${titre}</text>`
      + `<text x="${x + 20}" y="${y0 + 26}" font-size="20" font-weight="800" fill="#0f1e36">${v == null ? "—" : nf1.format(v) + " %"}</text>`;
    if (evolution) {  // évolution trimestre par trimestre, trois périodes par ligne
      const morceaux = evolution.map(e => `${e[0]} ${e[idx] == null ? "—" : nf0.format(e[idx]) + " %"}`);
      for (let k = 0; k < morceaux.length; k += 3)
        t += `<text x="${x + 20}" y="${y0 + 46 + (k / 3) * 15}" font-size="11.5" fill="#56657a">${morceaux.slice(k, k + 3).join(" · ")}</text>`;
    }
    return t;
  };
  const pas = evolution ? (evolution.length > 3 ? 104 : 92) : 80;
  s += bloc(cy - pas / 2 - 14, "#2563eb", "Exécution des dépenses", exe, 1) + bloc(cy + pas / 2 - 14, "#43a047", "Recouvrement des recettes", rec, 2);
  return s + `<text x="${x}" y="${H - 8}" font-size="11.5" fill="#56657a">${esc(sous)}</text></svg>`;
}
function svgQualite(points, sq, L) {
  const H = 280, g = 50, d = 18, h = 26, b = 52, lw = L - g - d, lh = H - h - b;
  const y = v => h + lh - (Math.max(0, Math.min(100, v)) / 100) * lh;
  const pas = lw / Math.max(points.length, 1);
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" ${TXT} role="img">`;
  for (let i = 0; i <= 4; i++) {
    const v = 25 * i;
    s += `<line x1="${g}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}" stroke="#e6ebf2"/><text x="${g - 10}" y="${y(v) + 5}" text-anchor="end" font-size="14" fill="#1f2a3d">${v}</text>`;
  }
  s += `<line x1="${g}" x2="${g}" y1="${h - 6}" y2="${h + lh}" stroke="#7b8aa0" stroke-width="1.5"/>`
    + `<line x1="${g}" x2="${L - d}" y1="${h + lh}" y2="${h + lh}" stroke="#7b8aa0" stroke-width="1.5"/>`;
  points.forEach((p, i) => {
    const cx = g + pas * (i + 0.5), dx = Math.min(70, pas * 0.24);
    [["Forme", p.forme, cx - dx], ["Fond", p.fond, cx + dx]].forEach(([nom, v, x]) => {
      if (v == null) return;
      const [, niveau, couleur] = niveauQualite(v, sq);
      s += `<circle cx="${x}" cy="${y(v)}" r="9.5" fill="${couleur}" stroke="#fff" stroke-width="2"><title>${nom} ${esc(p.periode)} : ${pct(v)} (${niveau.toLowerCase()})</title></circle>`
        + `<text x="${x}" y="${y(v) - 16}" text-anchor="middle" font-size="14" font-weight="700" fill="#0f1e36">${nf1.format(v).replace(/,0$/, "")} %</text>`
        + `<text x="${x}" y="${h + lh + 18}" text-anchor="middle" font-size="12" fill="#56657a">${nom}</text>`;
    });
    s += `<text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="14" font-weight="700" fill="#0f1e36">${esc(p.periode)}</text>`;
  });
  return s + "</svg>";
}
async function pageComparaison() {
  const d = await api("/api/comparaison" + requete({ epn: etat.epn || (etat.comparaisonTous ? "tous" : ""), annee: etat.annee }));
  if (d.vide) {
    contenu().innerHTML = entete("Comparaison budgétaire", "Les rapports trimestriels d'un EPN, côte à côte") + videHtml("comparaison", "Aucune donnée", "Analysez d'abord des rapports.", BOUTON_ANALYSER);
    return;
  }
  etat.annee = d.annee;
  const u = d.unite, cols = d.colonnes, presents = cols.filter(c => c.present);
  const choixEpn = choixEpnHtml(d.epns, d.epn === "tous" ? "" : d.epn, "tous").replace('<option value="tous">', `<option value="tous" ${d.epn === "tous" ? "selected" : ""}>`);
  const choixAnnee = `<div class="choix-periode choix-annee">${icone("calendrier")}<label for="annee">Année :</label><select id="annee">${d.annees.map(a => `<option value="${a}" ${a === d.annee ? "selected" : ""}>${a}</option>`).join("")}</select></div>`;
  const val = (c, f) => c.present ? f(c) : '<span class="nc">—</span>';
  const ligne = (lib, f, aide = "") => `<tr><td class="texte">${lib}${aide ? `<div class="sous-ligne">${aide}</div>` : ""}</td>${cols.map(c => `<td>${val(c, f)}</td>`).join("")}</tr>`;
  const section = titre => `<tr class="categorie"><td class="texte" colspan="${cols.length + 1}">${titre}</td></tr>`;
  const mt = v => v == null ? '<span class="nc">—</span>' : montant(v, u, false);
  const basePeriode = c => c.base_periode != null && c.base_periode < c.nb ? `<div class="sous-ligne">sur ${accord(c.base_periode, "EPN suivi", "EPN suivis")} au trimestre précédent</div>` : "";
  const taux = (v, attendu) => v == null ? '<span class="nc">—</span>' : `${pct(v)}${attendu != null ? `<div class="sous-ligne">attendu ${nf0.format(attendu)} %</div>` : ""}`;
  // Recouvrement par nature économique de recettes : groupes de ressources, puis natures (code à 6 chiffres)
  const groupesRec = d.natures_recettes || [];
  const avecNatures = c => c.present && Object.keys(c.recettes_natures || {}).length > 0;
  const libNature = l => l && l === l.toUpperCase() ? l.charAt(0) + l.slice(1).toLowerCase() : l;
  // Cellule « prévisions » (prévisions actuelles ; prévisions initiales si elles ont été modifiées)
  const cellulePrevision = (c, n, groupe = false) => {
    if (!c.present) return '<span class="nc">—</span>';
    if (!avecNatures(c)) return `<span class="nc">${c.natures_a_reanalyser ? "à réanalyser" : "—"}</span>`;
    if (!n) return `<span class="nc">${groupe ? "—" : "non inscrite"}</span>`;
    if (n.prevu == null) return '<span class="nc">non renseignées</span>';
    const modifiee = n.initial != null && Math.abs(n.initial - n.prevu) >= 1;
    return `${mt(n.prevu)}${modifiee ? `<div class="sous-ligne">initiales : ${montant(n.initial, u, false)}</div>` : ""}`;
  };
  // Cellule « recouvrements » : cumul, taux de recouvrement des prévisions, montant recouvré au cours du trimestre
  const celluleRecouvrement = (c, n) => {
    if (!c.present || !avecNatures(c) || !n) return '<span class="nc">—</span>';
    if (!n.prevu && !n.realise) return '<span class="nc">—</span>';
    const nonRecouvree = n.prevu && !n.realise;
    const details = [n.prevu ? (n.taux == null ? "—" : nf1.format(n.taux) + " %") : "sans prévision"];
    if (n.periode != null && c.rang > 1) details.push(`${signe(n.periode, montant(Math.abs(n.periode), u, false))} au trimestre`);
    return `<span class="${nonRecouvree ? "taux-ko" : ""}">${mt(n.realise || 0)}</span><div class="sous-ligne">${details.join(" · ")}</div>`;
  };
  const libMesure = (gauche, mesure) => `<div class="lib-mesure"><span>${gauche}</span><span class="mesure">${mesure}</span></div>`;
  const deuxLignes = (classe, libelle, valeurs) =>
    `<tr class="${classe} ligne-prevision"><td class="texte">${libMesure(libelle, "prévisions")}</td>${cols.map(c => `<td>${cellulePrevision(c, valeurs(c), classe === "sous-total")}</td>`).join("")}</tr>`
    + `<tr class="${classe} ligne-recouvrement"><td class="texte">${libMesure("", "recouvrements")}</td>${cols.map(c => `<td>${celluleRecouvrement(c, valeurs(c))}</td>`).join("")}</tr>`;
  const sectionNaturesRecettes = groupesRec.length ? section("Prévisions et recouvrements par nature économique de recettes")
    + `<tr class="note"><td class="texte" colspan="${cols.length + 1}"><span class="sous-ligne">Pour chaque groupe de ressources et chaque nature : prévisions (actuelles, avec les prévisions initiales si elles ont été modifiées), puis recouvrements cumulés avec le taux de recouvrement des prévisions${presents.some(c => c.rang > 1) ? " et le montant recouvré au cours du trimestre" : ""}.</span></td></tr>`
    + groupesRec.map(g => deuxLignes("sous-total", esc(g.libelle), c => (c.recettes_groupes || {})[g.groupe])
      + g.natures.map(n => deuxLignes("nature-rec", `<span class="code-nature">${esc(n.code)}</span>${esc(libNature(n.libelle))}`, c => (c.recettes_natures || {})[n.code])).join("")).join("")
    : (presents.some(c => c.natures_a_reanalyser) ? section("Prévisions et recouvrements par nature économique de recettes")
      + `<tr><td class="texte" colspan="${cols.length + 1}"><span class="nc">Détail par nature non disponible : relancez l'analyse des rapports avec cette version (situation d'exécution des recettes SIGOBE de préférence).</span></td></tr>` : "");
  const derniereNat = [...presents].reverse().find(avecNatures);
  const pointsNat = derniereNat ? Object.entries(derniereNat.recettes_natures).filter(([, n]) => n.prevu)
    .sort((a, b) => b[1].prevu - a[1].prevu).slice(0, 8)
    .map(([code, n]) => ({ code, libelle: libNature(n.libelle), actuel: n.prevu, realise: n.realise || 0 })) : [];
  const categories = [["personnel", "Personnel"], ["biens_services", "Biens et services"], ["transferts", "Transferts"], ["investissement", "Investissements"]]
    .filter(([cle]) => presents.some(c => c.categories[cle]));
  const tableau = `<div class="panneau"><h2>${icone("tableau")}Rapports de l'exercice ${d.annee}, trimestre par trimestre<span class="droite aide" style="margin:0">montants en FCFA</span></h2>
    <div class="defilant"><table class="donnees comparaison-table"><thead><tr><th>Indicateur</th>${cols.map(c => `<th ${c.present && c.ids.length === 1 ? `class="cliquable-th" data-id="${c.ids[0]}" title="Voir l'analyse du rapport"` : ""}>${esc(c.code === "A" ? "Annuel" : c.code)}<small>${c.present ? (c.nb > 1 ? accord(c.nb, "rapport", "rapports") : "analysé") : c.a_venir ? `à venir${c.echeance ? " · " + dateFr(c.echeance).slice(0, 5) : ""}` : "non analysé"}</small></th>`).join("")}</tr></thead><tbody>
      ${section("Crédits et exécution des dépenses")}
      ${ligne("Crédits (budget actuel)", c => mt(c.credits))}
      ${ligne("Engagements", c => mt(c.engagements))}
      ${ligne("Ordonnancements (cumul)", c => mt(c.execution))}
      ${ligne("dont exécutés au cours de la période", c => mt(c.execution_periode) + basePeriode(c), "écart avec le rapport précédent")}
      ${ligne("Taux d'exécution", c => taux(c.taux, c.attendu))}
      ${ligne("Statut", c => statutHtml(c.statut, c.couleur))}
      ${section("Recettes")}
      ${ligne("Prévisions", c => mt(c.recettes_prevues))}
      ${ligne("Recouvrements (cumul)", c => mt(c.recettes_realisees))}
      ${ligne("dont recouvrés au cours de la période", c => mt(c.recettes_periode) + basePeriode(c))}
      ${ligne("Taux de recouvrement", c => taux(c.taux_recouvrement))}
      ${sectionNaturesRecettes}
      ${categories.length ? section("Dépenses par catégorie (ordonnancements)") : ""}
      ${categories.map(([cle, lib]) => ligne(lib, c => c.categories[cle] ? `${mt(c.categories[cle].realise)}<div class="sous-ligne">${c.categories[cle].taux == null ? "—" : nf0.format(c.categories[cle].taux) + " % des crédits"}</div>` : '<span class="nc">—</span>')).join("")}
      ${section("Ratios de gestion")}
      ${[["RRP", "Ressources propres"], ["RDP", "Personnel"], ["RDF", "Fonctionnement"], ["RDI", "Investissement"]].map(([code, lib]) => ligne(`${code} – ${lib}`, c => c.ratios[code] == null ? '<span class="nc">—</span>' : pct(c.ratios[code]))).join("")}
      ${section("Qualité du rapport")}
      ${ligne("Conformité de forme", c => pct(c.forme))}
      ${ligne("Fiabilité du fond", c => pct(c.fond))}
      ${ligne("Anomalies majeures", c => nf0.format(c.anomalies_majeures))}
      ${ligne("Délai de transmission", c => c.ecart_jours == null ? '<span class="nc">non renseigné</span>' : c.ecart_jours > 0 ? statutHtml(`+${c.ecart_jours} j`, "rouge") : statutHtml("Dans les délais", "vert"))}
      ${ligne("Suite à donner", c => c.retours ? statutHtml(c.nb > 1 ? `${c.retours} retour${c.retours > 1 ? "s" : ""} au CB` : "Retour au CB", "rouge") : statutHtml("Exploitable", "vert"))}
      ${ligne("Source des montants", c => `<span class="sous-ligne">${esc(c.sources.join(" ; ") || "—")}</span>`)}
    </tbody></table></div></div>`;
  const legendeBas = items => `<div class="legende legende-bas">${items.map(([c, l, rond]) => `<span><i ${rond ? 'class="rond"' : ""} style="background:${c}"></i>${l}</span>`).join("")}</div>`;
  const sq = d.seuils || { bonne: 75, moyenne: 50 };
  const graphes = presents.length ? `<div class="grille-2-egal graphes-comparaison" style="margin-top:16px">
      <div class="panneau"><h2>${icone("courbe")}Crédits et ordonnancements</h2><div class="graphique" id="g-depenses"></div>
        ${legendeBas([["linear-gradient(#3b82f6,#1e40af)", "Crédits"], ["linear-gradient(#f9a94b,#ee8a1f)", "Ordonnancements"]])}</div>
      <div class="panneau"><h2>${icone("tableau")}Recettes prévues et recouvrées</h2><div class="graphique" id="g-recettes"></div>
        ${legendeBas([["linear-gradient(#3b82f6,#1e40af)", "Prévisions"], ["linear-gradient(#f9a94b,#ee8a1f)", "Recouvrements"]])}</div>
      <div class="panneau"><h2>${icone("camembert")}Taux d'exécution et de recouvrement</h2><div class="graphique" id="g-taux"></div></div>
      <div class="panneau"><h2>${icone("rapports")}Qualité des rapports</h2><div class="graphique" id="g-qualite"></div>
        ${legendeBas(QUALITE.map(([cle, lib, coul]) => [coul, `<span title="${cle === "bonne" ? `${sq.bonne} % et plus` : cle === "moyenne" ? `de ${sq.moyenne} à ${sq.bonne} %` : cle === "faible" ? `de 25 à ${sq.moyenne} %` : "moins de 25 %"}">${lib}</span>`, true]))}
        <p class="aide" style="margin:4px 0 0;text-align:center">Conformité de forme et fiabilité du fond : bonne à partir de ${sq.bonne} %, moyenne de ${sq.moyenne} à ${sq.bonne} %, faible de 25 à ${sq.moyenne} %.</p></div></div>` : "";
  const grapheNatures = pointsNat.length ? `<div class="panneau" style="margin-top:16px"><h2>${icone("couches")}Recouvrement par nature de recettes<span class="droite aide" style="margin:0">${esc(derniereNat.code === "A" ? "rapport annuel" : "rapport du " + derniereNat.code + " " + d.annee)}</span></h2>
      <div class="graphique" id="g-natures-rec"></div><div class="legende sous"><span><i style="background:#dbe7fb"></i>Prévisions</span><span><i style="background:#f59e0b"></i>Recouvrements</span><span>Prévisions en ${esc(u.libelle)} · taux de recouvrement</span></div></div>` : "";
  const sujet = d.epn === "tous" ? "Ensemble des EPN, trimestre par trimestre" : `${esc(d.fiche ? d.fiche.epn : "")} · les rapports de l'exercice côte à côte`;
  contenu().innerHTML = entete(d.epn === "tous" ? "Comparaison budgétaire" : `Comparaison budgétaire <span class="titre-epn">${esc(d.fiche ? d.fiche.court : "")}</span>`, sujet, choixEpn + choixAnnee)
    + `<div class="panneau lecture-comparaison"><div class="lecture"><p>${insecable(d.lecture)}</p></div></div>` + tableau + graphes + grapheNatures;
  if (presents.length) {
    const lib = c => c.code === "A" ? "Annuel" : c.code;
    graphique(document.getElementById("g-depenses"), L => svgBarresDegrade(presents.map(c => ({ libelle: lib(c), a: c.credits, b: c.execution })),
      ["Crédits", "Ordonnancements"], u, L));
    graphique(document.getElementById("g-recettes"), L => svgBarresDegrade(presents.map(c => ({ libelle: lib(c), a: c.recettes_prevues, b: c.recettes_realisees })),
      ["Prévisions", "Recouvrements"], u, L));
    const dernier = presents[presents.length - 1];
    graphique(document.getElementById("g-taux"), L => svgAnneaux(dernier.taux, dernier.taux_recouvrement,
      `${lib(dernier) === "Annuel" ? "Rapport annuel" : "Rapport du " + lib(dernier)} ${d.annee}`,
      presents.length > 1 ? presents.map(c => [lib(c), c.taux, c.taux_recouvrement]) : null, L));
    graphique(document.getElementById("g-qualite"), L => svgQualite(presents.map(c => ({ periode: lib(c), forme: c.forme, fond: c.fond })), sq, L));
  }
  if (pointsNat.length) graphique(document.getElementById("g-natures-rec"), L => svgNatures(pointsNat, u, L, true));
  document.querySelectorAll(".cliquable-th").forEach(th => th.onclick = () => ouvrirRapport(+th.dataset.id));
  const sel = document.getElementById("epn");
  if (sel) sel.onchange = () => {
    etat.comparaisonTous = sel.value === "tous";
    choisirEpn(sel.value === "tous" ? "" : sel.value);
    etat.annee = null;
    pageComparaison();
  };
  document.getElementById("annee").onchange = e => { etat.annee = +e.target.value; pageComparaison(); };
}

/* ------------------------------------------------------------------ 4. alertes & anomalies */
async function pageAlertes() {
  const d = await api("/api/alertes" + requete({ periode: etat.periode, epn: etat.epn }));
  if (d.vide) {
    contenu().innerHTML = entete("Alertes & Anomalies", "Points d'attention issus des analyses") + videHtml("alerte", "Aucune alerte", "Aucune analyse n'a encore été réalisée.", BOUTON_ANALYSER);
    return;
  }
  etat.periode = d.periode.cle;
  const n = niv => d.alertes.filter(a => a.niveau === niv).length;
  majBadge(n("critique") + n("attention"));
  const groupe = (niv, titre) => {
    const liste = d.alertes.filter(a => a.niveau === niv);
    if (!liste.length) return "";
    const ic = niv === "critique" ? "exclamation" : niv === "attention" ? "alerte" : "info";
    return `<div class="panneau"><h2><span class="pastille ${niv}" style="width:26px;height:26px;border-radius:50%;display:grid;place-items:center;color:#fff">${icone(ic, 'style="width:15px;height:15px"')}</span>${titre} (${liste.length})</h2>
      <div class="liste-alertes">${liste.map(a => `<div class="alerte"><span class="puce ${a.niveau}"></span><div><b>${esc(a.titre)}</b> <span class="etiquette">${a.type === "execution" ? "Exécution budgétaire" : "Rapport"}</span>
        <div class="epn">${esc(a.epn || "")}</div><div>${esc(a.detail || "")}${a.valeur != null ? ` (${signe(a.valeur, montant(Math.abs(a.valeur), d.unite))})` : ""}</div></div>
        ${a.id ? `<button class="bouton" data-id="${a.id}">Voir le rapport</button>` : ""}</div>`).join("")}</div></div>`;
  };
  contenu().innerHTML = entete("Alertes & Anomalies", d.epn ? `Points d'attention de l'EPN pour la période` : "Points d'attention issus des analyses de la période", choixEpnHtml(d.epns, etat.epn) + choixPeriode(d.periodes, d.periode.cle))
    + `<div class="compteurs">${carteKpi("exclamation", "fond-rouge", "Critiques", n("critique"), "")}${carteKpi("alerte", "fond-orange", "À traiter", n("attention"), "")}${carteKpi("info", "fond-bleu", "Pour information", n("info"), "")}</div>`
    + (d.alertes.length ? `<div class="pile">${groupe("critique", "Alertes critiques")}${groupe("attention", "Points à traiter")}${groupe("info", "Pour information")}</div>`
      : videHtml("coche", "Aucune alerte pour cette période", "Les rapports analysés n'appellent pas d'observation particulière."));
  document.querySelectorAll("[data-id]").forEach(b => b.onclick = () => ouvrirRapport(+b.dataset.id));
  brancherPeriode(pageAlertes);
  brancherEpn(pageAlertes);
}

/* ------------------------------------------------------------------ 5. toutes les analyses (liste) */
async function pageRapports() {
  const d = await api("/api/rapports");
  if (!d.rapports.length) {
    contenu().innerHTML = entete("Analyses par EPN", "Toutes les analyses") + videHtml("rapports", "Aucun rapport analysé", "Les analyses réalisées apparaîtront ici.", BOUTON_ANALYSER);
    return;
  }
  const opts = [`<option value="">Toutes les périodes</option>`].concat(d.periodes.map(p => `<option value="${p.cle}">${esc(p.libelle)}</option>`)).join("");
  contenu().innerHTML = entete("Analyses par EPN", "Toutes les analyses, de la plus récente à la plus ancienne : cliquez sur une ligne pour lire l'analyse",
    `<div class="onglets compact"><button type="button" id="vers-epn">Par EPN</button><button class="actif" type="button">Toutes les analyses</button></div><div class="choix-periode">${icone("calendrier")}<select id="filtre-periode">${opts}</select></div><div class="choix-periode"><input id="recherche" placeholder="Rechercher un EPN, un CB…" style="border:0;outline:0;min-width:220px"></div>`)
    + `<div class="panneau"><div class="defilant"><table class="donnees" id="table-rapports"><thead><tr><th>EPN</th><th>Période</th><th>Contrôleur Budgétaire</th><th>Date limite</th><th>Réception</th><th>Délai</th><th>Forme</th><th>Fond</th><th>Anomalies majeures</th><th>Suite</th><th>Analysé le</th><th></th></tr></thead><tbody></tbody></table></div></div>`;
  const remplir = () => {
    const per = document.getElementById("filtre-periode").value, q = document.getElementById("recherche").value.toLowerCase();
    const rows = d.rapports.filter(r => (!per || r.periode_cle === per) && (!q || `${r.epn} ${r.controleur} ${r.tutelle}`.toLowerCase().includes(q)));
    document.querySelector("#table-rapports tbody").innerHTML = rows.map(r => `<tr class="cliquable" tabindex="0" data-id="${r.id}">
      <td class="texte"><b>${esc(r.epn)}</b><div style="color:#6b778a;font-size:12px">${esc(r.tutelle)}</div></td><td class="centre">${esc(r.periode)}</td>
      <td class="texte">${esc(r.controleur || "—")}</td><td class="centre">${dateFr(r.date_limite)}</td><td class="centre">${dateFr(r.date_reception)}</td>
      <td class="centre">${r.ecart_jours == null ? "—" : r.ecart_jours > 0 ? statutHtml(`+${r.ecart_jours} j`, "rouge") : statutHtml("Dans les délais", "vert")}</td>
      <td>${pct(r.score_forme)}</td><td>${pct(r.score_fond)}</td><td class="centre">${r.anomalies_majeures}</td>
      <td class="centre">${statutHtml(r.retour ? "Retour au CB" : "Exploitable", r.retour ? "rouge" : "vert")}</td><td class="centre">${dateFr(r.date_analyse)}</td>
      <td class="centre">${boutonSupprimer(r.id)}</td></tr>`).join("")
      || `<tr><td colspan="12" class="texte" style="text-align:center;color:#6b778a">Aucun rapport ne correspond à la recherche.</td></tr>`;
    document.querySelectorAll("#table-rapports tr.cliquable").forEach(tr => tr.onclick = () => ouvrirRapport(+tr.dataset.id));
    brancherSupprimer(id => d.rapports.find(r => r.id === id), async () => { d.rapports = (await api("/api/rapports")).rapports; d.rapports.length ? remplir() : pageRapports(); });
  };
  document.getElementById("filtre-periode").onchange = remplir;
  document.getElementById("recherche").oninput = remplir;
  document.getElementById("vers-epn").onclick = () => location.replace("#/epn");
  remplir();
}

/* ------------------------------------------------------------------ fiche de détail d'un rapport */
function fermerTiroir() { document.getElementById("tiroir").hidden = true; document.getElementById("voile").hidden = true; }
async function ouvrirRapport(id) {
  let r;
  try { r = await api("/api/rapport?id=" + id); } catch (err) { toast(err.message, "erreur"); return; }
  const D = r.donnees, m = D.montants || {};
  const u = { diviseur: Math.max(m.credits || 0, m.recettes_prevues || 0) >= 1e9 ? 1e9 : 1e6, libelle: Math.max(m.credits || 0, m.recettes_prevues || 0) >= 1e9 ? "Mds FCFA" : "M FCFA" };
  // paragraphes séparés par une ligne vide ; intitulés (« Insuffisances : ») et puces sur leur propre ligne
  const texteHtml = t => String(t || "").split(/\n\s*\n/).filter(p => p.trim()).map(p => `<p>${p.split("\n").map(insecable).join("<br>")}</p>`).join("");
  const paragraphes = texteHtml(D.appreciation);
  const t = document.getElementById("tiroir");
  t.innerHTML = `<button class="fermer" title="Fermer" aria-label="Fermer">×</button>
    <h2>${esc(r.epn)}</h2><div class="meta">${esc(r.periode)} · CB : ${esc(r.controleur || "non identifié")} · analysé le ${dateFr(r.date_analyse)}</div>
    <div class="etiquettes" style="margin-bottom:14px"><span class="etiquette">Forme ${pct(r.score_forme)} (${esc((D.mention_forme || "").toLowerCase())})</span>
      <span class="etiquette">Fond ${pct(r.score_fond)}</span><span class="etiquette">${r.anomalies_majeures} anomalies majeures</span>${D.delai ? `<span class="etiquette">${esc(D.delai)}</span>` : ""}
      ${statutHtml(r.retour ? "Retour au CB" : "Exploitable", r.retour ? "rouge" : "vert")}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
      ${r.fichier_word_existe ? `<button class="bouton primaire" id="t-word">${icone("ouvrir")}Ouvrir le Word</button>` : ""}
      <button class="bouton ${r.fichier_word_existe ? "" : "primaire"}" id="t-excel" ${r.fichier_existe ? "" : "disabled"}>${icone("ouvrir")}${r.fichier_excel === false ? "Ouvrir le fichier d'analyse" : r.fichier_word_existe ? "Ouvrir l'Excel" : "Ouvrir le fichier d'analyse"}</button>
      <button class="bouton" id="t-dossier" ${r.fichier_existe ? "" : "disabled"}>${icone("dossier")}Dossier</button>
      <button class="bouton" id="t-epn">${icone("accueil")}Fiche de l'EPN</button>
      <button class="bouton danger" id="t-supprimer">${icone("corbeille")}Supprimer l'analyse</button></div>
    <div class="panneau"><h2>Appréciation générale</h2><div class="prose">${paragraphes || "<p>—</p>"}</div>
      <h3 style="margin:12px 0 4px;font-size:14px">Suite à donner</h3><div class="prose">${texteHtml(D.suite) || "<p>—</p>"}</div></div>
    ${(D.alertes || []).length ? `<div class="panneau"><h2>Alertes</h2><ul class="constats">${D.alertes.map(a => `<li><span class="g ${a.niveau === "critique" ? "Majeure" : a.niveau === "attention" ? "Mineure" : "Information"}">${a.niveau === "critique" ? "Critique" : a.niveau === "attention" ? "À traiter" : "Info"}</span><span><b>${esc(a.titre)}</b> – ${esc(a.detail)}</span></li>`).join("")}</ul></div>` : ""}
    ${(D.ratios && D.ratios.liste && D.ratios.liste.length) ? `<div class="panneau"><h2>Ratios de gestion</h2>
      <table class="donnees"><thead><tr><th>Ratio</th><th>Valeur</th><th>Cité par le CB</th></tr></thead><tbody>
      ${D.ratios.liste.map(x => `<tr><td class="texte" title="${esc(x.formule)}"><b>${x.code}</b> ${esc(x.court)}</td><td>${x.valeur == null ? "—" : pct(x.valeur)}</td>
        <td class="centre">${x.cite == null ? '<span class="nc">non cité</span>' : `${pct(x.cite)} <span class="cite ${x.coherent === true ? "ok" : x.coherent === false ? "ko" : "nv"}">${x.coherent === true ? "concordant" : x.coherent === false ? "discordant" : "non vérifiable"}</span>`}</td></tr>`).join("")}</tbody></table>
      <p class="aide" style="margin:8px 0 0">Source : ${esc(D.ratios.source)} ; base : ${esc(D.ratios.base)}.</p>
      ${r.lecture_ratios ? `<p class="lecture" style="margin:8px 0 0">${insecable(r.lecture_ratios)}</p>` : ""}</div>` : ""}
    ${r.natures_resume ? `<div class="panneau"><h2>Nature économique</h2>
      <p class="lecture" style="margin:0 0 10px">${insecable(r.natures_resume.lecture)}</p>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="etiquette">${accord(r.natures_resume.natures, "nature dotée", "natures dotées")}</span>
        <span class="etiquette">${pluriel(r.natures_resume.points, "point")} d'attention</span>
        <button class="bouton" id="t-natures">${icone("couches")}Voir l'analyse par nature</button></div></div>` : ""}
    ${D.difficultes ? `<div class="panneau ds"><h2>Difficultés et suggestions</h2><div class="grille-ds une">
      <div class="colonne-ds difficultes"><h3>Difficultés <span class="compteur">${D.difficultes.difficultes.length}</span></h3>${D.difficultes.difficultes.length ? listeDsHtml(D.difficultes.difficultes, CATEGORIES_DS, false) : '<p class="aide" style="margin:0">Aucune difficulté signalée.</p>'}</div>
      <div class="colonne-ds suggestions"><h3>Suggestions <span class="compteur">${D.difficultes.suggestions.length}</span></h3>${D.difficultes.suggestions.length ? listeDsHtml(D.difficultes.suggestions, CATEGORIES_DS, false) : '<p class="aide" style="margin:0">Aucune suggestion formulée.</p>'}</div></div></div>` : ""}
    <div class="panneau"><h2>Principaux constats</h2><ul class="constats">${(D.constats || []).map(c => `<li><span class="g ${esc(c.gravite)}">${esc(c.gravite)}</span><span>${esc(c.texte)}</span></li>`).join("") || "<li>Aucun constat.</li>"}</ul></div>
    <div class="panneau"><h2>Montants retenus</h2><table class="donnees"><tbody>
      <tr><td class="texte">Crédits (budget actuel)</td><td>${montant(m.credits, u)}</td></tr>
      <tr><td class="texte">Engagements</td><td>${montant(m.engagements, u)}</td></tr>
      <tr><td class="texte">Exécution (ordonnancements)</td><td>${montant(m.execution, u)}</td></tr>
      <tr><td class="texte">Recettes prévues</td><td>${montant(m.recettes_prevues, u)}</td></tr>
      <tr><td class="texte">Recettes réalisées</td><td>${montant(m.recettes_realisees, u)}</td></tr></tbody></table>
      <p class="aide" style="margin:8px 0 0">Source : ${esc(m.source || "—")}.</p>
      ${D.decret ? `<p style="margin:8px 0 0"><b>Décret :</b> ${esc(D.decret)}</p>` : ""}${D.situation ? `<p style="margin:6px 0 0"><b>Situation d'exécution :</b> ${esc(D.situation)}</p>` : ""}</div>`;
  t.hidden = false;
  document.getElementById("voile").hidden = false;
  t.scrollTop = 0;
  t.querySelector(".fermer").onclick = fermerTiroir;
  document.getElementById("t-excel").onclick = () => post("/api/ouvrir", { quoi: "fichier", id }).catch(err => toast(err.message, "erreur"));
  const tWord = document.getElementById("t-word");
  if (tWord) tWord.onclick = () => post("/api/ouvrir", { quoi: "word", id }).catch(err => toast(err.message, "erreur"));
  document.getElementById("t-dossier").onclick = () => post("/api/ouvrir", { quoi: "dossier", id }).catch(err => toast(err.message, "erreur"));
  const lienNatures = document.getElementById("t-natures");
  if (lienNatures) lienNatures.onclick = () => allerEpn(r.epn_cle, "natures", r.periode_cle);
  document.getElementById("t-epn").onclick = () => { fermerTiroir(); location.replace("#/epn/" + encodeURIComponent(r.epn_cle)); };
  document.getElementById("t-supprimer").onclick = async () => {
    if (!(await supprimerAnalyse(id, { epn: r.sigle || r.epn, periode: r.periode }))) return;
    fermerTiroir(); router();
  };
}

/* ------------------------------------------------------------------ 6. paramètres */
const ONGLETS_PARAM = [["general", "Général"], ["canevas", "Canevas des rapports"], ["modele", "Modèle du fichier d'analyse"]];
function ongletsParamHtml(actif) {
  return `<div class="onglets onglets-param">${ONGLETS_PARAM.map(([c, l]) => `<button type="button" data-onglet-param="${c}" class="${c === actif ? "actif" : ""}">${l}</button>`).join("")}</div>`;
}
function brancherOngletsParam() {
  document.querySelectorAll("[data-onglet-param]").forEach(b => b.onclick = () => { etat.ongletParam = b.dataset.ongletParam; window.scrollTo(0, 0); pageParametres(); });
}
async function pageParametres() {
  if (etat.ongletParam === "canevas") return pageCanevas();
  if (etat.ongletParam === "modele") return pageModele();
  const p = await api("/api/parametres");
  if (!etat.app) await majEnvironnement();
  const c = (sec, cle, lib, note = "", type = "text") => `<div class="champ"><label for="${sec}-${cle}">${lib}</label><input id="${sec}-${cle}" data-sec="${sec}" data-cle="${cle}" type="${type}" value="${esc((p[sec] || {})[cle] ?? "")}">${note ? `<span class="note">${note}</span>` : ""}</div>`;
  contenu().innerHTML = entete("Paramètres", "Profil, institution, délais et seuils de l'analyse", `<button class="bouton primaire" id="enregistrer">${icone("coche")}Enregistrer</button>`)
    + ongletsParamHtml("general") + `<div class="grille-2-egal"><div class="pile">
      <div class="panneau section-param"><h2>${icone("utilisateur")}Profil</h2><div class="ligne-champs">${c("utilisateur", "nom", "Nom et prénoms")}${c("utilisateur", "fonction", "Fonction", "Ex. Chargé d'Études, Analyste budgétaire")}</div></div>
      <div class="panneau section-param"><h2>${icone("accueil")}Institution</h2><div class="ligne-champs">${c("institution", "ligne1", "Ministère / direction")}${c("institution", "ligne2", "Deuxième ligne", "Ex. Côte d'Ivoire")}</div>
        <div style="display:flex;gap:16px;align-items:center;margin-top:14px"><div class="apercu-logo" id="apercu-logo"></div>
        <div><div style="font-weight:600">Logo affiché dans la barre latérale</div><div class="aide" style="margin:2px 0 8px">Image PNG, JPG ou SVG (logo officiel de l'institution). Sans logo, l'icône de l'application est affichée.</div>
        <div style="display:flex;gap:8px"><button class="bouton" id="choisir-logo">${icone("depot")}Choisir une image</button><button class="bouton" id="retirer-logo">Retirer</button></div><div id="depot-logo" hidden></div></div></div></div>
      <div class="panneau section-param"><h2>${icone("parametres")}Apparence</h2><div class="choix-theme">${THEMES.map(([v, l, d]) =>
        `<label class="carte-theme ${lireTheme() === v ? "actif" : ""}"><input type="radio" name="theme" value="${v}" ${lireTheme() === v ? "checked" : ""}><span class="apercu-theme ${v}"></span><b>${l}</b><span class="aide">${d}</span></label>`).join("")}</div>
        <p class="aide" style="margin:8px 0 0">Appliqué immédiatement et mémorisé sur ce poste.</p></div>
      <div class="panneau section-param"><h2>${icone("dossier")}Analyse</h2>
        <div class="champ"><label for="sortie-param">Dossier des résultats</label><input id="sortie-param" value="${esc(p.sortie)}"></div>
        <div class="champ" style="margin-top:12px"><label for="format-fichier">Fichier d'analyse produit pour chaque rapport</label>
          <select id="format-fichier">${[["word_excel", "Word et Excel"], ["word", "Word"], ["excel", "Excel"]].map(([v, l]) => `<option value="${v}" ${p.analyse.format_fichier === v ? "selected" : ""}>${l}</option>`).join("")}</select>
          <span class="note">Le fichier Word reprend la grille du modèle de fichier d'analyse (onglet « Modèle du fichier d'analyse ») ; le fichier Excel comporte en plus les onglets de détail.</span></div>
        <label class="interrupteur" style="margin-top:12px"><input type="checkbox" id="validation" ${p.analyse.validation_directe ? "checked" : ""}> Produire les fichiers d'analyse sous forme définitive (statuts tranchés)</label></div>
    </div><div class="pile">
      <div class="panneau section-param"><h2>${icone("calendrier")}Délais de transmission</h2><div class="ligne-champs">
        ${c("delais", "trimestre_1_date_limite", "1er trimestre", "Date limite, format jj/mm")}${c("delais", "trimestre_2_date_limite", "2e trimestre (rapport d'étape)", "Date limite, format jj/mm")}
        ${c("delais", "trimestre_3_date_limite", "3e trimestre", "Date limite, format jj/mm")}${c("delais", "trimestre_4_date_limite", "4e trimestre", "Date limite l'année suivante, format jj/mm")}
        ${c("delais", "rapport_annuel_date_limite", "Rapport annuel", "Date limite l'année suivante, format jj/mm")}</div></div>
      <div class="panneau section-param"><h2>${icone("pourcent")}Appréciation des rapports</h2><div class="ligne-champs">
        ${c("appreciation", "tres_bien", "« Très satisfaisant » à partir de (%)", "", "number")}${c("appreciation", "bien", "« Satisfaisant » à partir de (%)", "", "number")}${c("appreciation", "passable", "« Passable » à partir de (%)", "", "number")}
        ${c("appreciation", "retour_cb_si_score_forme_inferieur_a", "Retour au CB si forme inférieure à (%)", "", "number")}${c("appreciation", "retour_cb_si_anomalies_majeures", "Retour au CB à partir de (anomalies majeures)", "", "number")}</div></div>
      <div class="panneau section-param"><h2>${icone("comparaison")}Exécution budgétaire</h2><div class="ligne-champs">
        ${c("execution", "seuil_vigilance", "« À surveiller » au-delà de (points)", "Écart, en points, au taux attendu indiqué ci-dessous", "number")}${c("execution", "seuil_sous_execution", "« Sous-exécution » au-delà de (points)", "", "number")}</div>
        <h3 class="sous-section-param">Taux d'exécution attendu à la fin de la période (%)</h3>
        <div class="ligne-champs">
        ${c("execution", "taux_attendu_t1", "1er trimestre (31 mars)", "", "number")}${c("execution", "taux_attendu_t2", "2e trimestre (30 juin)", "", "number")}
        ${c("execution", "taux_attendu_t3", "3e trimestre (30 septembre)", "", "number")}${c("execution", "taux_attendu_t4", "4e trimestre (31 décembre)", "", "number")}
        ${c("execution", "taux_attendu_annuel", "Rapport annuel", "", "number")}</div>
        <p class="aide" style="margin:6px 0 0">Le statut d'exécution d'un EPN compare son taux d'exécution à ce taux attendu : « OK », « À surveiller » ou « Sous-exécution » selon l'écart, « Dépassement » au-delà de 100 %.</p></div>
      <div class="panneau section-param"><h2>${icone("fichier")}Fichiers</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="bouton" data-ouvrir="referentiel">Référentiel des EPN</button><button class="bouton" data-ouvrir="parametres">Fichier des paramètres</button><button class="bouton" data-ouvrir="dossier_parametres">Dossier des paramètres</button><button class="bouton" data-ouvrir="journal">Journal de l'application</button></div>
        <p class="aide" style="margin:10px 0 0">Lecture des documents scannés : ${etat.app && etat.app.ocr.ok ? "disponible" : "indisponible – " + esc(etat.app ? etat.app.ocr.message : "")}.<br>Historique des analyses : ${esc(p.fichiers.historique)}</p></div>
    </div></div>`;
  const majLogo = () => { document.getElementById("apercu-logo").innerHTML = etat.app && etat.app.logo ? `<img src="/api/logo?jeton=${encodeURIComponent(JETON)}&t=${Date.now()}" alt="">` : `<img src="/favicon.ico" alt="">`; };
  majLogo();
  const depot = document.getElementById("depot-logo");
  depot.className = "depot"; depot.id = "zone-logo";
  brancherDepot("zone-logo", "logo", [".png", ".jpg", ".jpeg", ".gif", ".svg"], async () => { await majEnvironnement(); majLogo(); toast("Logo enregistré."); });
  document.getElementById("choisir-logo").onclick = () => document.getElementById("zone-logo").click();
  document.getElementById("retirer-logo").onclick = async () => { await post("/api/supprimer_logo"); await majEnvironnement(); majLogo(); };
  document.querySelectorAll("[data-ouvrir]").forEach(b => b.onclick = () => post("/api/ouvrir", { quoi: b.dataset.ouvrir }).catch(err => toast(err.message, "erreur")));
  document.querySelectorAll('input[name="theme"]').forEach(r => r.onchange = () => {
    choisirTheme(r.value);
    document.querySelectorAll(".carte-theme").forEach(c => c.classList.toggle("actif", c.contains(r)));
  });
  document.getElementById("enregistrer").onclick = async () => {
    const data = { sortie: document.getElementById("sortie-param").value,
      analyse: { validation_directe: document.getElementById("validation").checked, format_fichier: document.getElementById("format-fichier").value } };
    document.querySelectorAll("[data-sec]").forEach(el => { (data[el.dataset.sec] = data[el.dataset.sec] || {})[el.dataset.cle] = el.value; });
    try { await post("/api/parametres", data); await majEnvironnement(); etat.analyse.charge = undefined; etat.analyse.sortie = undefined; toast("Paramètres enregistrés."); }
    catch (err) { toast(err.message, "erreur"); }
  };
  brancherOngletsParam();
}

/* ------------------------------------------------------------------ Paramètres : canevas des rapports */
function optionsLigneHtml(lignes, choisie, effective) {
  const auto = choisie == null;
  return `<option value="auto" ${auto ? "selected" : ""}>Automatique${auto ? (effective ? ` (ligne ${effective})` : " (aucune)") : ""}</option>`
    + `<option value="0" ${choisie === 0 ? "selected" : ""}>Aucune ligne</option>`
    + lignes.map(l => `<option value="${l.ligne}" ${choisie === l.ligne ? "selected" : ""}>Ligne ${l.ligne} – ${esc(tronquer(l.libelle, 60))}</option>`).join("");
}
async function pageCanevas(donnees) {
  const cv = donnees || await api("/api/canevas");
  const b = etat.brouillonCanevas = donnees ? cv : (etat.brouillonCanevas && etat.brouillonCanevas.garder ? etat.brouillonCanevas : JSON.parse(JSON.stringify(cv)));
  b.garder = false;
  const exig = (liste, val) => liste.map(e => `<option value="${e.code}" ${e.code === val ? "selected" : ""}>${esc(e.libelle)}</option>`).join("");
  const lignesModele = cv.modele.lignes;
  const ligneRub = (r, i) => {
    const modifie = !r.perso && (r.libelle !== r.libelle_defaut || r.exigence !== r.exigence_defaut || (r.intitules || []).length);
    return `<tr class="niv-${r.niveau} ${r.perso ? "perso" : ""} ${modifie ? "modifie" : ""} ${r.exigence === "non_exigee" ? "ignoree" : ""}">
      <td class="texte"><div class="lib-rub"><input data-r="${i}" data-champ="libelle" value="${esc(r.libelle)}" aria-label="Libellé de la rubrique"
        title="${r.perso ? "Rubrique ajoutée" : "Libellé du canevas : " + esc(r.libelle_defaut)}">${r.perso ? `<span class="pastille-perso">ajoutée</span><button class="retirer" data-supprimer="${i}" title="Supprimer cette rubrique">×</button>` : ""}</div></td>
      <td><select data-r="${i}" data-champ="exigence" aria-label="Exigence">${exig(cv.exigences, r.exigence)}</select></td>
      <td class="centre"><input type="checkbox" data-r="${i}" data-champ="titre_requis" ${r.titre_requis ? "checked" : ""} ${r.perso ? "disabled" : ""} aria-label="Titre exigé"></td>
      <td><input type="number" min="0" class="etroit" data-r="${i}" data-champ="mots_min" value="${r.mots_min}" aria-label="Volume minimal (mots)"></td>
      <td><input data-r="${i}" data-champ="intitules" value="${esc((r.intitules || []).join(" ; "))}" placeholder="${r.perso ? "Intitulés du rapport, séparés par ;" : "Autres intitulés, séparés par ;"}" aria-label="Intitulés acceptés"></td>
      <td><select data-r="${i}" data-champ="ligne" aria-label="Ligne du modèle">${optionsLigneHtml(lignesModele, r.ligne_choisie, r.ligne)}</select></td></tr>`;
  };
  const ligneTab = (t, i) => `<tr class="${t.libelle !== t.libelle_defaut || t.exigence !== "obligatoire" ? "modifie" : ""} ${t.exigence === "non_exigee" ? "ignoree" : ""}">
      <td class="centre"><b>${t.numero}</b></td>
      <td class="texte"><input data-t="${i}" data-champ="libelle" value="${esc(t.libelle)}" title="Libellé du canevas : ${esc(t.libelle_defaut)}" aria-label="Libellé du tableau"></td>
      <td><select data-t="${i}" data-champ="exigence" aria-label="Exigence">${exig(cv.exigences_tableaux, t.exigence)}</select></td>
      <td><select data-t="${i}" data-champ="ligne" aria-label="Ligne du modèle">${optionsLigneHtml(lignesModele, t.ligne_choisie, t.ligne)}</select></td></tr>`;
  const actions = `<button class="bouton danger" id="retablir-canevas">${icone("actualiser")}Rétablir le canevas par défaut</button>
    <button class="bouton primaire" id="enregistrer-canevas">${icone("coche")}Enregistrer le canevas</button>`;
  contenu().innerHTML = entete("Paramètres", "Canevas de rédaction des rapports des Contrôleurs Budgétaires", actions) + ongletsParamHtml("canevas")
    + `<div class="panneau section-param"><h2>${icone("rapports")}Canevas en vigueur</h2>
      <div class="champ"><label for="reference-canevas">Texte qui institue le canevas</label><input id="reference-canevas" value="${esc(b.reference)}">
      <span class="note">Cité dans l'appréciation de la forme : « … examiné au regard du canevas fixé par la ${esc(b.reference)} ». Par défaut : ${esc(cv.reference_defaut)}.</span></div>
      <div class="import-canevas">
        <div class="depot petit" id="depot-canevas" tabindex="0" role="button">${icone("depot")}<div class="titre">Actualiser à partir d'un nouveau canevas</div>
          <div class="aide" style="margin:0">Déposez ici la note ou le canevas de la DCB (Word .docx ou .doc, PDF, y compris scanné)</div></div>
        <div class="aide" style="margin:0">L'application lit le plan du document (parties, sous-parties, éléments énumérés, tableaux prescrits) et sa référence, le compare au canevas en vigueur et propose les mises à jour : vous choisissez celles à retenir, puis vous enregistrez.
          ${cv.document ? `<div style="margin-top:8px">Dernier canevas importé : <b>${esc(cv.document.nom)}</b> (le ${dateFr(cv.document.importe_le)}) – <a href="#" id="ouvrir-doc-canevas">ouvrir</a></div>` : ""}</div>
      </div>
      <p class="aide" style="margin:10px 0 0">Les rubriques et les tableaux ci-dessous sont recherchés dans chaque rapport analysé. <b>Exigence</b> : une rubrique « obligatoire » absente est jugée non conforme ; « le cas échéant », elle n'est exigée que si l'EPN est concerné ; « rapport annuel seulement », elle n'est exigée que dans le rapport annuel ; « non exigée », elle n'est pas contrôlée.
      <b>Intitulés</b> : titres que le CB peut employer pour la rubrique, en plus de ceux que l'application reconnaît déjà (majuscules et accents indifférents). <b>Ligne du modèle</b> : ligne du fichier d'analyse où l'appréciation de la rubrique est reportée.${cv.modifie ? " <b>Le canevas a été modifié</b> : les lignes modifiées sont signalées par un trait bleu." : ""}</p></div>
    ${propositionsCanevasHtml(etat.propositionsCanevas)}
    <div class="panneau section-param" style="margin-top:16px"><h2>${icone("couches")}Parties et rubriques</h2>
      <div class="defilant"><table class="donnees table-canevas"><thead><tr><th>Rubrique</th><th>Exigence</th><th>Titre<br>exigé</th><th>Volume minimal<small>mots</small></th><th>Intitulés acceptés</th><th>Ligne du modèle</th></tr></thead>
      <tbody>${b.rubriques.map(ligneRub).join("")}</tbody></table></div>
      <div class="ajout-rubrique"><b>Ajouter une rubrique</b>
        <input id="nouv-libelle" placeholder="Libellé (ex. Analyse de la performance des programmes)">
        <select id="nouv-parent"><option value="">Nouvelle partie</option>${b.rubriques.filter(r => r.niveau === 1).map(r => `<option value="${esc(r.code)}">Dans la partie « ${esc(tronquer(r.libelle, 40))} »</option>`).join("")}</select>
        <select id="nouv-exigence">${exig(cv.exigences, "obligatoire")}</select>
        <input id="nouv-intitules" placeholder="Autres intitulés, séparés par ;">
        <button class="bouton" id="ajouter-rubrique">${icone("depot")}Ajouter</button></div></div>
    <div class="panneau section-param" style="margin-top:16px"><h2>${icone("tableau")}Tableaux obligatoires</h2>
      <div class="defilant"><table class="donnees table-canevas table-tab"><thead><tr><th>N°</th><th>Libellé</th><th>Exigence</th><th>Ligne du modèle</th></tr></thead>
      <tbody>${b.tableaux.map(ligneTab).join("")}</tbody></table></div>
      <p class="aide" style="margin:10px 0 0">Les tableaux sont reconnus d'après leur contenu (colonnes et montants). Leur libellé sert aux textes de l'analyse.</p></div>`;
  const lire = (el, champ) => champ === "titre_requis" ? el.checked
    : champ === "ligne" ? (el.value === "auto" ? null : +el.value)
    : champ === "mots_min" ? (el.value === "" ? 0 : +el.value)
    : champ === "intitules" ? el.value.split(";").map(x => x.trim()).filter(Boolean) : el.value;
  document.querySelectorAll("[data-r]").forEach(el => el.onchange = () => {
    const r = b.rubriques[+el.dataset.r], ch = el.dataset.champ;
    r[ch === "ligne" ? "ligne_choisie" : ch] = lire(el, ch);
    if (ch === "exigence") el.closest("tr").classList.toggle("ignoree", el.value === "non_exigee");
  });
  document.querySelectorAll("[data-t]").forEach(el => el.onchange = () => {
    const t = b.tableaux[+el.dataset.t], ch = el.dataset.champ;
    t[ch === "ligne" ? "ligne_choisie" : ch] = lire(el, ch);
  });
  document.getElementById("reference-canevas").onchange = e => { b.reference = e.target.value; };
  brancherDepot("depot-canevas", "canevas", [".docx", ".doc", ".pdf"], async f => {
    toast(`Lecture du canevas « ${f.nom} »…`);
    try {
      etat.propositionsCanevas = await post("/api/canevas/analyser", { id: f.id });
      b.garder = true;
      await pageCanevas(b);
      document.getElementById("propositions-canevas").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) { toast(err.message, "erreur"); }
  });
  const ouvrirDoc = document.getElementById("ouvrir-doc-canevas");
  if (ouvrirDoc) ouvrirDoc.onclick = e => { e.preventDefault(); post("/api/ouvrir", { quoi: "canevas_document" }).catch(err => toast(err.message, "erreur")); };
  brancherPropositions(b);
  document.querySelectorAll("[data-supprimer]").forEach(x => x.onclick = () => {
    const code = b.rubriques[+x.dataset.supprimer].code;
    b.rubriques = b.rubriques.filter(r => r.code !== code && r.parent !== code);
    b.garder = true;
    pageCanevas(b);
  });
  document.getElementById("ajouter-rubrique").onclick = () => {
    const libelle = document.getElementById("nouv-libelle").value.trim();
    if (!libelle) { toast("Saisissez le libellé de la rubrique à ajouter.", "erreur"); return; }
    const parent = document.getElementById("nouv-parent").value || null;
    const r = { code: "nouveau_" + Date.now(), libelle, niveau: parent ? 2 : 1, parent, exigence: document.getElementById("nouv-exigence").value,
      titre_requis: true, mots_min: 10, intitules: document.getElementById("nouv-intitules").value.split(";").map(x => x.trim()).filter(Boolean),
      perso: true, ligne: null, ligne_choisie: null };
    // position : après la dernière sous-rubrique de la partie, ou avant la conclusion pour une nouvelle partie
    let pos = parent ? Math.max(...b.rubriques.map((x, i) => (x.code === parent || x.parent === parent) ? i : -1)) + 1
      : b.rubriques.findIndex(x => x.code === "conclusion");
    if (pos < 0) pos = b.rubriques.length;
    b.rubriques.splice(pos, 0, r);
    b.garder = true;
    pageCanevas(b);
    toast("Rubrique ajoutée : cliquez sur « Enregistrer le canevas » pour la retenir.");
  };
  document.getElementById("enregistrer-canevas").onclick = async () => {
    const data = { reference: b.reference,
      rubriques: b.rubriques.map(r => ({ code: r.code, libelle: r.libelle, exigence: r.exigence, titre_requis: r.titre_requis, mots_min: r.mots_min,
        intitules: r.intitules, parent: r.parent, apres: r.apres || null, ligne: r.ligne_choisie == null ? "auto" : r.ligne_choisie })),
      tableaux: b.tableaux.map(t => ({ code: t.code, libelle: t.libelle, exigence: t.exigence, ligne: t.ligne_choisie == null ? "auto" : t.ligne_choisie })) };
    try { const r = await post("/api/canevas", data); etat.brouillonCanevas = null; await pageCanevas(r); toast("Canevas enregistré : il s'applique aux prochaines analyses."); }
    catch (err) { toast(err.message, "erreur"); }
  };
  document.getElementById("retablir-canevas").onclick = async () => {
    if (!confirm(`Rétablir le canevas fixé par la ${cv.reference_defaut} ? Les modifications et les rubriques ajoutées seront perdues.`)) return;
    try { const r = await post("/api/canevas/reinitialiser"); etat.brouillonCanevas = null; await pageCanevas(r); toast("Canevas par défaut rétabli."); }
    catch (err) { toast(err.message, "erreur"); }
  };
  brancherOngletsParam();
}

/* Propositions tirées d'un document de canevas : à cocher, puis appliquées au canevas en cours de modification. */
function propositionsCanevasHtml(p) {
  if (!p) return "";
  const exLib = { obligatoire: "obligatoire", cas_echeant: "le cas échéant", annuel: "rapport annuel seulement", non_exigee: "non exigée" };
  const caseHtml = (groupe, i, coche) => `<input type="checkbox" data-prop="${groupe}" data-i="${i}" ${coche ? "checked" : ""}>`;
  const li = (contenu) => `<label class="prop">${contenu}</label>`;
  const blocs = [];
  if (p.reference && p.reference !== p.reference_actuelle)
    blocs.push(`<h3>Référence du canevas</h3>${li(`${caseHtml("reference", 0, true)} Remplacer « ${esc(p.reference_actuelle)} » par <b>« ${esc(p.reference)} »</b>`)}`);
  if (p.nouvelles.length)
    blocs.push(`<h3>Rubriques nouvelles (${p.nouvelles.length})</h3>` + p.nouvelles.map((n, i) => li(`${caseHtml("nouvelles", i, true)}
      <span><b>${esc(n.libelle)}</b> <span class="sous-ligne">${n.niveau === 1 ? `nouvelle partie${n.apres_libelle ? `, après « ${esc(n.apres_libelle)} »` : ""}` : `dans la partie « ${esc(n.parent_libelle || "")} »`} · ${exLib[n.exigence]}</span></span>`)).join(""));
  const renommables = p.retrouvees.map((r, i) => ({ ...r, i })).filter(r => r.libelle_different);
  if (renommables.length)
    blocs.push(`<h3>Libellés différents (${renommables.length})</h3><p class="aide" style="margin:0 0 4px">Rubriques reconnues dont le document emploie un autre libellé : cochez pour adopter celui du document.</p>`
      + renommables.map(r => li(`${caseHtml("renommer", r.i, false)} <span>${esc(r.libelle)} → <b>${esc(r.texte)}</b></span>`)).join(""));
  if (p.absentes.length)
    blocs.push(`<h3>Rubriques du canevas en vigueur absentes du document (${p.absentes.length})</h3><p class="aide" style="margin:0 0 4px">Cochez celles qui ne doivent plus être exigées (elles resteront dans la liste, en « non exigée »).</p>`
      + p.absentes.map((a, i) => li(`${caseHtml("absentes", i, false)} <span>${esc(a.libelle)}${a.parent_libelle ? ` <span class="sous-ligne">(${esc(a.parent_libelle)})</span>` : ""}</span>`)).join(""));
  const tabChanges = p.tableaux.map((t, i) => ({ ...t, i })).filter(t => t.code && t.different);
  const tabNouveaux = p.tableaux.filter(t => !t.code);
  if (tabChanges.length || p.tableaux_absents.length || tabNouveaux.length)
    blocs.push(`<h3>Tableaux</h3>`
      + tabChanges.map(t => li(`${caseHtml("tableaux", t.i, true)} <span>Tableau ${t.numero} : ${esc(t.libelle_actuel)} → <b>${esc(t.libelle)}</b></span>`)).join("")
      + p.tableaux_absents.map((t, i) => li(`${caseHtml("tableaux_absents", i, false)} <span>Ne plus exiger le tableau ${t.numero} (${esc(t.libelle)}), absent du document</span>`)).join("")
      + (tabNouveaux.length ? `<p class="aide" style="margin:6px 0 0">${tabNouveaux.map(t => `Tableau ${t.numero} : ${esc(t.libelle)}`).join(" ; ")} : ${tabNouveaux.length > 1 ? "ces tableaux ne sont pas" : "ce tableau n'est pas"} contrôlé${tabNouveaux.length > 1 ? "s" : ""} automatiquement ; vous pouvez ajouter une rubrique pour ${tabNouveaux.length > 1 ? "les" : "le"} suivre.</p>` : ""));
  const resume = `${pluriel(p.elements, "élément")} du plan lu${p.elements > 1 ? "s" : ""}${p.ocr ? " (document scanné)" : ""} : ${pluriel(p.retrouvees.length, "rubrique")} reconnue${p.retrouvees.length > 1 ? "s" : ""}, ${pluriel(p.nouvelles.length, "nouvelle")}, ${pluriel(p.absentes.length, "absente")}.`;
  return `<div class="panneau section-param propositions" id="propositions-canevas" style="margin-top:16px"><h2>${icone("ampoule")}Propositions tirées de « ${esc(p.nom)} »</h2>
    <p class="aide" style="margin:0 0 10px">${resume}${p.elements ? "" : " Aucun plan n'a été reconnu dans ce document : vérifiez qu'il s'agit bien du canevas (titres numérotés I., II., … ou éléments énumérés)."}</p>
    ${blocs.join("") || '<p class="aide">Le document correspond au canevas en vigueur : aucune modification à proposer.</p>'}
    <div style="display:flex;gap:8px;margin-top:14px">${blocs.length ? `<button class="bouton primaire" id="appliquer-propositions">${icone("coche")}Appliquer les propositions cochées</button>` : ""}<button class="bouton" id="ignorer-propositions">Fermer</button></div></div>`;
}
function brancherPropositions(b) {
  const p = etat.propositionsCanevas;
  if (!p) return;
  document.getElementById("ignorer-propositions").onclick = () => { etat.propositionsCanevas = null; b.garder = true; pageCanevas(b); };
  const appliquer = document.getElementById("appliquer-propositions");
  if (!appliquer) return;
  appliquer.onclick = () => {
    const coches = g => [...document.querySelectorAll(`[data-prop="${g}"]:checked`)].map(x => +x.dataset.i);
    let n = 0;
    if (coches("reference").length) { b.reference = p.reference; n++; }
    const retenues = new Set();
    coches("nouvelles").forEach(i => {
      const x = p.nouvelles[i];
      if (x.parent && x.parent.startsWith("nouveau_doc_") && !retenues.has(x.parent)) return;  // partie non retenue
      if (b.rubriques.some(r => r.code === x.cle)) return;
      const ref = x.parent || x.apres;
      let pos = ref ? Math.max(...b.rubriques.map((r, k) => (r.code === ref || r.parent === ref) ? k : -1)) + 1 : -1;
      if (pos <= 0) pos = b.rubriques.findIndex(r => r.code === "conclusion");
      if (pos < 0) pos = b.rubriques.length;
      b.rubriques.splice(pos, 0, { code: x.cle, libelle: x.libelle, niveau: x.niveau, parent: x.parent, apres: x.apres, exigence: x.exigence,
        titre_requis: true, mots_min: 10, intitules: [], perso: true, ligne: null, ligne_choisie: null });
      retenues.add(x.cle);
      n++;
    });
    coches("renommer").forEach(i => { const r = b.rubriques.find(x => x.code === p.retrouvees[i].code); if (r) { r.libelle = p.retrouvees[i].texte; n++; } });
    coches("absentes").forEach(i => { const r = b.rubriques.find(x => x.code === p.absentes[i].code); if (r) { r.exigence = "non_exigee"; n++; } });
    coches("tableaux").forEach(i => { const t = b.tableaux.find(x => x.code === p.tableaux[i].code); if (t) { t.libelle = p.tableaux[i].libelle; n++; } });
    coches("tableaux_absents").forEach(i => { const t = b.tableaux.find(x => x.code === p.tableaux_absents[i].code); if (t) { t.exigence = "non_exigee"; n++; } });
    etat.propositionsCanevas = null;
    b.garder = true;
    pageCanevas(b);
    toast(`${pluriel(n, "modification")} appliquée${n > 1 ? "s" : ""} : vérifiez le tableau puis cliquez sur « Enregistrer le canevas ».`);
  };
}

/* ------------------------------------------------------------------ Paramètres : modèle du fichier d'analyse */
async function pageModele(donnees) {
  const cv = donnees || await api("/api/canevas");
  const m = cv.modele, w = cv.modele_word;
  const ancres = m.ancres.map(x => `<tr><td class="texte">${esc(x.designation)}</td><td class="centre">${x.ligne ? `ligne ${x.ligne}` : '<span class="nc">introuvable</span>'}</td></tr>`).join("");
  const pastille = perso => perso ? statutHtml("personnalisé", "bleu") : statutHtml("par défaut", "gris");
  const importe = d => d ? `<p class="aide" style="margin:0 0 6px">Importé le ${dateFr(d)} à ${d.slice(11, 16)}.</p>` : "";
  contenu().innerHTML = entete("Paramètres", "Modèles du fichier d'analyse produit pour chaque rapport (document de restitution)") + ongletsParamHtml("modele")
    + `<div class="grille-2-egal haut"><div class="pile">
      <div class="panneau section-param"><h2>${icone("tableau")}Modèle Excel (grille d'analyse)</h2>
        <p style="margin:0 0 6px"><b>${esc(m.nom)}</b> ${pastille(m.personnalise)}</p>${importe(m.importe_le)}
        <p class="aide" style="margin:0 0 10px">${m.manquantes.length ? `<span class="taux-ko">Lignes indispensables introuvables : ${esc(m.manquantes.join(" ; "))}. Le modèle de la DCB est utilisé à la place.</span>`
          : "Toutes les lignes indispensables du modèle sont repérées. Ses libellés et l'ordre de ses lignes servent aussi au fichier Word."}
          ${m.sans_ligne.length ? `<br>Sans ligne dans ce modèle (analysées et reportées dans l'onglet « Contrôle structure » du fichier Excel et dans le fichier Word) : ${esc(m.sans_ligne.join(" ; "))}.` : ""}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="bouton" data-exporter="excel">${icone("export")}Exporter le modèle Excel</button>
          ${m.personnalise ? `<button class="bouton danger" data-retablir="excel">${icone("actualiser")}Revenir au modèle de la DCB</button>` : ""}</div></div>
      <div class="panneau section-param"><h2>${icone("fichier")}Modèle Word (fichier d'analyse au format Word)</h2>
        <p style="margin:0 0 6px"><b>${esc(w.nom)}</b> ${pastille(w.personnalise)}</p>${importe(w.importe_le)}
        <p class="aide" style="margin:0 0 10px">${w.personnalise
          ? (w.champs.length ? `Champs trouvés dans le modèle : ${w.champs.map(c => `<code>{{${esc(c)}}}</code>`).join(" ")}. ` : "Aucun champ {{…}} dans ce modèle. ")
            + (w.repere_analyse ? "La grille d'analyse est insérée à l'emplacement de <code>{{ANALYSE}}</code>." : "Sans repère <code>{{ANALYSE}}</code>, la grille vierge du modèle (de l'identification du rapport à la suite à donner) est remplacée par la grille renseignée ; l'en-tête, le titre et la signature du modèle sont conservés.")
          : "Le fichier Word porte l'en-tête de l'institution (Paramètres, onglet Général), le titre du modèle Excel, la grille d'analyse et un bloc de signature. Exportez-le pour le personnaliser."}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="bouton" data-exporter="word">${icone("export")}Exporter le modèle Word</button>
          ${w.personnalise ? `<button class="bouton danger" data-retablir="word">${icone("actualiser")}Revenir au modèle Word par défaut</button>` : ""}</div>
        <details class="champs-word"><summary>Champs utilisables dans le modèle Word</summary>
          <table class="donnees"><tbody>${w.champs_disponibles.map(c => `<tr><td class="texte"><code>{{${esc(c.code)}}}</code></td><td class="texte">${esc(c.libelle)}</td></tr>`).join("")}</tbody></table></details></div>
      <div class="panneau section-param"><h2>${icone("depot")}Remplacer un modèle</h2>
        <ol class="etapes">
          <li><b>Exportez le modèle</b> (Excel ou Word) : une copie s'ouvre, rangée dans le dossier « Modèles » du dossier des résultats.</li>
          <li><b>Modifiez-le</b>. Excel : mise en forme, logo, libellés, nouvelles lignes de rubriques dans les parties II et III, en gardant la grille dans la première feuille et les intitulés de la colonne A qui repèrent les parties. Word : en-tête, logo, pied de page, styles, texte d'accompagnement, signature, avec les champs <code>{{EPN}}</code>, <code>{{PERIODE}}</code>… et <code>{{ANALYSE}}</code> là où la grille doit figurer.</li>
          <li><b>Importez le modèle modifié</b> ci-dessous : un classeur .xlsx remplace le modèle Excel, un document .docx ou .doc le modèle Word.</li></ol>
        <div class="depot petit" id="depot-modele" tabindex="0" role="button">${icone("depot")}<div class="titre">Importer un modèle (.xlsx, .docx ou .doc)</div><div class="aide" style="margin:0">Cliquez ou déposez le fichier ici</div></div></div>
    </div><div class="panneau section-param"><h2>${icone("tableau")}Lignes repérées dans le modèle Excel</h2>
      <div class="defilant"><table class="donnees"><thead><tr><th>Élément du fichier d'analyse</th><th>Ligne</th></tr></thead><tbody>${ancres}</tbody></table></div>
      <p class="aide" style="margin:10px 0 0">Les lignes sont retrouvées d'après les intitulés de la colonne A : un modèle dont des lignes ont été ajoutées ou déplacées reste utilisable.</p></div></div>`;
  brancherDepot("depot-modele", "modele", [".xlsx", ".docx", ".doc"], async f => {
    try { const r = await post("/api/modele/importer", { id: f.id }); await pageModele(r); toast(`Modèle « ${f.nom} » adopté : il s'applique aux prochaines analyses.`); }
    catch (err) { toast(err.message, "erreur"); }
  });
  document.querySelectorAll("[data-exporter]").forEach(b => b.onclick = async () => {
    try { const r = await post("/api/modele/exporter", { format: b.dataset.exporter }); toast("Modèle exporté : " + r.chemin); }
    catch (err) { toast(err.message, "erreur"); }
  });
  document.querySelectorAll("[data-retablir]").forEach(b => b.onclick = async () => {
    const word = b.dataset.retablir === "word";
    if (!confirm(word ? "Revenir au modèle Word par défaut ?" : "Revenir au modèle de la DCB fourni avec l'application ?")) return;
    try { const r = await post("/api/modele/reinitialiser", { format: b.dataset.retablir }); await pageModele(r); toast(word ? "Modèle Word par défaut rétabli." : "Modèle de la DCB rétabli."); }
    catch (err) { toast(err.message, "erreur"); }
  });
  brancherOngletsParam();
}

/* ------------------------------------------------------------------ 7. aide, 8. à propos */
function pageAide() {
  contenu().innerHTML = entete("Aide", "Mode d'emploi de l'application")
    + `<div class="grille-2-egal"><div class="panneau"><h2>${icone("lecture")}Analyser des rapports</h2><ol class="etapes">
      <li><b>Déposez les rapports</b> des Contrôleurs Budgétaires (Word ou PDF, y compris scannés) dans « Analyse des rapports », puis indiquez leur date de réception à la DCB.</li>
      <li><b>Ajoutez, si vous les avez, les décrets de création</b> des EPN et les <b>situations d'exécution</b> (états SIGOBE recettes et annexe des dépenses, Excel, CSV ou PDF).</li>
      <li><b>Lancez l'analyse.</b> Chaque rapport donne son fichier d'analyse au format Word et Excel (grille de la DCB rédigée ; format choisi dans les Paramètres) et alimente le tableau de bord.</li>
      <li><b>Consultez</b> le tableau de bord, les alertes et le détail de chaque rapport ; ouvrez le fichier Excel pour le transmettre.</li></ol>
      <h2 style="margin-top:14px">${icone("dossier")}Suivre un EPN</h2>
      <p class="aide" style="margin:0 0 8px">Le choix <b>EPN</b>, en haut des pages, vaut pour le tableau de bord, la comparaison, les ratios, la nature économique et les alertes ; il est mémorisé sur ce poste. Après une analyse, l'application se place sur l'EPN analysé. « Ensemble des EPN » revient à la vue consolidée.</p>
      <p class="aide" style="margin:0">La rubrique <b>Analyses par EPN</b> conserve les analyses effectuées, rangées par EPN et par exercice (T1 à T4, rapport annuel) ; chaque nouvelle analyse est enregistrée dans un dossier propre à l'EPN (fichier d'analyse et copie du rapport, un sous-dossier par période). La <b>Comparaison budgétaire</b> met côte à côte les rapports trimestriels de l'EPN pour un exercice.</p></div>
      <div class="panneau"><h2>${icone("aide")}Questions fréquentes</h2>
      <p><b>D'où viennent les montants du tableau de bord ?</b><br>De la situation d'exécution (SIGOBE) lorsqu'elle est fournie, sinon des tableaux du rapport. La source est indiquée sous le détail par EPN.</p>
      <p><b>Quelles sont les dates limites de transmission ?</b><br>${esc(resumeDelais())} Un rapport reçu après sa date limite est signalé « hors délai » (alerte, appréciation générale, fichier d'analyse). Ces dates se modifient dans les Paramètres.</p>
      <p><b>Comment est fixé le statut d'exécution ?</b><br>Le taux d'exécution est comparé au taux attendu en fin de période (25 %, 50 %, 75 %, 100 %). Les seuils se règlent dans les Paramètres.</p>
      <p><b>Le canevas ou la grille d'analyse de la DCB a changé.</b><br>Dans Paramètres, onglet « Canevas des rapports », déposez la nouvelle note de la DCB dans « Actualiser à partir d'un nouveau canevas » et retenez les mises à jour proposées, ou adaptez vous-même les rubriques (libellé, exigence, intitulés) ; onglet « Modèle du fichier d'analyse », exportez le modèle, modifiez-le dans Excel puis importez-le.</p>
      <p><b>Un document scanné n'est pas lu.</b><br>Vérifiez dans Paramètres que la lecture des documents scannés est disponible. À défaut, demandez la version Word du rapport.</p>
      <p><b>Où sont conservées les données ?</b><br>Uniquement sur ce poste : les fichiers d'analyse dans le dossier des résultats, l'historique dans le profil de l'utilisateur. Aucune donnée n'est envoyée sur Internet.</p>
      <p><b>L'interface ne s'affiche pas.</b><br>Si Microsoft Edge ne l'affiche pas, l'application l'ouvre d'elle-même dans le navigateur par défaut au bout de 45 secondes. Vous pouvez aussi utiliser le raccourci « Analyse des rapports des CB (dans le navigateur) » du menu Démarrer. Le déroulement est consigné dans le journal (Paramètres, Fichiers).</p></div></div>`;
}
function pageAPropos() {
  const v = etat.app ? etat.app.version : "";
  contenu().innerHTML = entete("À propos", "Analyse des rapports des Contrôleurs Budgétaires")
    + `<div class="panneau" style="max-width:760px"><h2>${icone("info")}Version ${esc(v)}</h2>
      <p>L'application analyse les rapports périodiques des Contrôleurs Budgétaires auprès des EPN au regard du canevas de rédaction institué par la note n°0580/MBPE/DGBF/DCB du 26 juillet 2023 (décret n°2021-677 du 03 novembre 2021), du décret de création de chaque EPN et de la situation d'exécution du budget.</p>
      <p>Pour chaque rapport, elle produit le fichier d'analyse de la DCB (forme, fond, difficultés et suggestions, appréciation générale) et alimente le tableau de bord de suivi de l'exécution budgétaire.</p>
      <p class="aide" style="margin:0">Toutes les données restent sur ce poste.</p></div>`;
}

/* ------------------------------------------------------------------ démarrage */
document.addEventListener("dragover", e => e.preventDefault());
document.addEventListener("drop", e => e.preventDefault());
document.addEventListener("keydown", e => {
  if (e.key === "Escape") fermerTiroir();
  // lignes et éléments cliquables atteints au clavier : Entrée ou Espace les activent
  if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("tr.cliquable[tabindex], .ds li[tabindex]")) {
    e.preventDefault();
    e.target.click();
  }
});
document.getElementById("voile").onclick = fermerTiroir;
window.addEventListener("hashchange", router);
appliquerTheme(lireTheme());
construireNav();
etat.epn = lireEpn();
presence();
setInterval(presence, 15000);
majEnvironnement().then(router);
