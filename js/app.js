// ScoreMaster - démarrage, accueil et onglets.
// Accueil : recherche, quatre outils, favoris, les jeux de A à Z, index latéral, menu d'appui long.
// Les autres écrans sont dans js/ecrans/, les données dans js/socle/ (voir LISEZ-MOI.md).
import { grouperParLettre, comparerJeux, chercher, tranches } from './tri.js';
import { app } from './contexte.js';
import { nav } from './navigation.js';
import { brancherGesteRetour } from './geste-retour.js';
import { h, dire, ouvrirFeuille, action, nomAffiche } from './ui.js';
import { svgDeVignette } from './jeux/vignettes.js';
import { ouvrirDepot } from './socle/depot.js';
import { ouvrirMagasin, demanderStockageDurable, reprendreAncienStockage } from './socle/stockage.js';
import { choisirFichier } from './socle/photo.js';
import { cadrerPhoto } from './cadrage.js';
import { rendreOngletJoueurs } from './ecrans/joueurs.js';
import { rendreOngletHistorique, filtrerHistorique } from './ecrans/historique.js';
import { rendreOngletReglages, sauvegardeEnRetard } from './ecrans/reglages.js';
import { pageJeu } from './ecrans/jeu.js';
import { pageOutil } from './ecrans/outils.js';
import { ajusterEntete } from './ecrans/entete.js';

const OUTILS = [
  { id: 'tirage', nom: 'Tirage au sort', picto: 'tirage' },
  { id: 'des', nom: 'Lancer de dés', picto: 'de' },
  { id: 'piece', nom: 'Pile ou face', picto: 'piece' },
  { id: 'minuteur', nom: 'Minuteur', picto: 'sablier' },
];
const LETTRES = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const DUREE_APPUI_LONG = 480;

const $ = (id) => document.getElementById(id);
const el = {
  entete: $('entete'), champ: $('recherche'), effacer: $('effacer'),
  vueJeux: $('vue-jeux'), outils: $('outils'), liste: $('liste'),
  vide: $('vide'), videTexte: $('vide-texte'), retourListe: $('retour-liste'),
  index: $('index'), repere: $('repere'), page: $('page'), onglets: $('onglets'),
  bandeauMaj: $('bandeau-maj'), appliquerMaj: $('appliquer-maj'),
};

const etat = {
  jeux: [],            // triés de A à Z
  parId: new Map(),
  groupes: [],         // [{ lettre, jeux }]
  favoris: new Set(),  // relus du dépôt à chaque affichage
  enCours: new Set(),  // jeux qui ont une partie en cours
  requete: '',
  onglet: 'jeux',
  defilementJeux: 0,
};

// --- Construction des éléments ---

// Noms longs : classe « serre », « serre tres-serre » ou « serre tres-serre mini » retenue par jeu, pour tenir sur deux lignes.
const largeurDesNoms = new Map();

const idGroupe = (lettre) => (lettre === '#' ? 'l-num' : 'l-' + lettre);
const nomPicto = (p) => String(p || 'etoile').replace(/[^a-z]/g, '') || 'etoile';
const estEnCours = (jeu) => etat.enCours.has(jeu.id);

// Dessins des tuiles : posés quand la tuile approche de l'écran. Trois cents scènes d'un coup ralentiraient l'ouverture
// et le défilement ; en attendant, la tuile montre la couleur du jeu.
const guetteur = 'IntersectionObserver' in window
  ? new IntersectionObserver((entrees) => {
    for (const e of entrees) if (e.isIntersecting) { guetteur.unobserve(e.target); poserDessin(e.target); }
  }, { rootMargin: '500px 0px' })
  : null;

function poserDessin(tuile) {
  tuile.querySelector('.visuel').innerHTML = svgDeVignette(app.dessins[tuile.dataset.id]);
}

function creerTuile(jeu) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tuile';
  b.dataset.id = jeu.id;
  b.style.setProperty('--c', /^#[0-9A-Fa-f]{6}$/.test(jeu.couleur) ? jeu.couleur : '#4A4038');
  b.innerHTML = `<span class="visuel"><svg class="picto" aria-hidden="true" width="44" height="44" stroke-width="1.4"><use href="#p-${nomPicto(jeu.picto)}"/></svg></span><span class="bandeau"><span></span></span>`;
  const nom = b.querySelector('.bandeau span');
  nom.textContent = nomAffiche(jeu.nom);
  const image = app.depot.image(jeu.id); // photo de la boîte posée par Yanis
  b.imageBoite = image; // pour savoir si la liste gardée est encore juste
  if (image) b.querySelector('.visuel').replaceChildren(h('img', { src: image, alt: '', loading: 'lazy' }));
  else if (app.dessins[jeu.id]) {
    b.classList.add('illustree');
    b.querySelector('.visuel').replaceChildren();
    if (guetteur) guetteur.observe(b); else poserDessin(b);
  }
  const etroit = largeurDesNoms.get(jeu.id);
  if (etroit) nom.className = etroit;
  if (estEnCours(jeu)) {
    const etiquette = document.createElement('span');
    etiquette.className = 'en-cours';
    etiquette.textContent = 'En cours';
    b.append(etiquette);
  }
  return b;
}

function creerGroupe({ id, titre, grand, jeux, progressif = false }) {
  const section = document.createElement('section');
  section.className = 'groupe';
  if (id) section.id = id;
  const h2 = document.createElement('h2');
  h2.textContent = titre;
  if (grand) {
    const ligne = document.createElement('div');
    ligne.className = 'lettre';
    ligne.append(h2);
    section.append(ligne);
  } else {
    section.append(h2);
  }
  const grille = document.createElement('div');
  grille.className = 'grille';
  if (progressif) poserParTranches(grille, jeux);
  else grille.append(...jeux.map(creerTuile));
  section.append(grille);
  return section;
}

// Résultats nombreux (une seule lettre tapée : des centaines de jeux) : les premières tuiles tout de suite,
// le reste par tranches, une par image. Une nouvelle saisie arrête les tranches de la précédente.
const PREMIERE_TRANCHE = 36;
const TRANCHE = 120;
let chantier = 0;

// Liste complète gardée entre deux affichages : la refaire coûte cher avec près de mille tuiles.
// Elle est refaite quand les favoris, les parties en cours ou une photo de boîte changent, ou la largeur de l'écran.
let listeComplete = null;

function poserParTranches(grille, jeux) {
  const numero = ++chantier;
  const [premiere, ...suite] = tranches(jeux.length, PREMIERE_TRANCHE, TRANCHE);
  if (premiere) grille.append(...jeux.slice(...premiere).map(creerTuile));
  const poser = () => {
    if (numero !== chantier || !suite.length) return;
    grille.append(...jeux.slice(...suite.shift()).map(creerTuile));
    ajusterNoms();
    requestAnimationFrame(poser);
  };
  requestAnimationFrame(poser);
}

function creerOutil(outil) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'outil';
  b.dataset.outil = outil.id;
  b.innerHTML = `<span class="rond"><svg class="picto" aria-hidden="true" width="26" height="26" stroke-width="1.8"><use href="#p-${nomPicto(outil.picto)}"/></svg></span><span class="nom"></span>`;
  b.querySelector('.nom').textContent = outil.nom;
  return b;
}

// --- Affichage de l'onglet Jeux ---

function afficher() {
  chantier++; // les tranches d'une recherche précédente s'arrêtent
  if (guetteur) guetteur.disconnect(); // les tuiles sont refaites : on ne guette plus les anciennes
  etat.favoris = new Set(app.depot.favoris());
  etat.enCours = new Set(app.depot.partiesEnCours().map((p) => p.jeu));
  const resultat = chercher(etat.jeux, OUTILS, etat.requete);
  const enRecherche = resultat !== null;
  el.effacer.hidden = etat.requete === '';
  el.index.hidden = enRecherche || etat.onglet !== 'jeux';

  const outils = enRecherche ? resultat.outils : OUTILS;
  el.outils.replaceChildren(...outils.map(creerOutil));
  el.outils.hidden = outils.length === 0;

  if (!enRecherche) {
    const signature = `${[...etat.favoris].join(',')}|${[...etat.enCours].join(',')}`;
    const gardee = listeComplete;
    if (gardee && gardee.signature === signature && gardee.tuiles.every((t) => t.imageBoite === app.depot.image(t.dataset.id))) {
      // Rien n'a changé depuis la dernière fois (retour d'une recherche, d'une page) : la liste est reposée telle quelle.
      el.liste.replaceChildren(...gardee.sections);
      if (guetteur) for (const t of gardee.tuiles) if (t.classList.contains('illustree') && !t.querySelector('svg.dessin')) guetteur.observe(t);
    } else {
      const sections = [];
      const favoris = etat.jeux.filter((j) => etat.favoris.has(j.id));
      if (favoris.length) sections.push(creerGroupe({ id: 'favoris', titre: 'Favoris', jeux: favoris }));
      for (const g of etat.groupes) sections.push(creerGroupe({ id: idGroupe(g.lettre), titre: g.lettre, grand: true, jeux: g.jeux }));
      el.liste.replaceChildren(...sections);
      ajusterNoms();
      listeComplete = { signature, sections, tuiles: [...el.liste.querySelectorAll('.tuile')] };
    }
    el.vide.hidden = true;
    return;
  }
  el.liste.replaceChildren(...(resultat.jeux.length ? [creerGroupe({ id: 'resultats', titre: 'Jeux trouvés', jeux: resultat.jeux, progressif: true })] : []));
  ajusterNoms();
  const rien = resultat.jeux.length === 0 && resultat.outils.length === 0;
  el.vide.hidden = !rien;
  if (rien) el.videTexte.textContent = `Aucun jeu ne correspond à « ${etat.requete.trim()} ».`;
}

// Un nom qui dépasse deux lignes passe en lettres plus étroites, en deux crans ; en dernier recours, un corps un peu plus petit.
function ajusterNoms() {
  const deborde = (s) => s.scrollHeight > s.clientHeight + 1;
  const aVoir = [...el.liste.querySelectorAll('.tuile')].filter((t) => !largeurDesNoms.has(t.dataset.id));
  const noms = aVoir.map((t) => ({ id: t.dataset.id, span: t.querySelector('.bandeau span') }));
  const longs = noms.filter((n) => deborde(n.span));
  for (const n of noms) largeurDesNoms.set(n.id, '');
  for (const n of longs) { n.span.className = 'serre'; largeurDesNoms.set(n.id, 'serre'); }
  const tresLongs = longs.filter((n) => deborde(n.span));
  for (const n of tresLongs) { n.span.className = 'serre tres-serre'; largeurDesNoms.set(n.id, 'serre tres-serre'); }
  const enormes = tresLongs.filter((n) => deborde(n.span));
  for (const n of enormes) { n.span.className = 'serre tres-serre mini'; largeurDesNoms.set(n.id, 'serre tres-serre mini'); }
  if (!longs.length) return;
  // Les autres exemplaires déjà affichés du même jeu (favoris) prennent la même largeur.
  for (const t of el.liste.querySelectorAll('.tuile')) {
    const c = largeurDesNoms.get(t.dataset.id);
    if (c) t.querySelector('.bandeau span').className = c;
  }
}

function construireIndex() {
  const presentes = new Set(etat.groupes.map((g) => g.lettre));
  el.index.replaceChildren(...LETTRES.map((lettre) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.lettre = lettre;
    b.textContent = lettre;
    b.setAttribute('aria-label', lettre === '#' ? 'Aller aux titres en chiffres' : `Aller à la lettre ${lettre}`);
    if (!presentes.has(lettre)) b.classList.add('sans-jeu');
    return b;
  }));
}

// --- Recherche ---

function chercherMaintenant(texte) {
  etat.requete = texte;
  afficher();
  window.scrollTo(0, 0);
}

function viderRecherche({ focus = false } = {}) {
  el.champ.value = '';
  chercherMaintenant('');
  if (focus) el.champ.focus();
}

el.champ.addEventListener('input', () => chercherMaintenant(el.champ.value));
el.champ.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && el.champ.value) { e.preventDefault(); viderRecherche(); }
  if (e.key === 'Enter') el.champ.blur();
});
el.effacer.addEventListener('click', () => viderRecherche({ focus: true }));
el.retourListe.addEventListener('click', () => viderRecherche());

// --- Index # A-Z : toucher ou glisser ---

function allerA(lettre) {
  const rang = LETTRES.indexOf(lettre);
  const cible = etat.groupes.find((g) => LETTRES.indexOf(g.lettre) >= rang) ?? etat.groupes[etat.groupes.length - 1];
  const section = cible && $(idGroupe(cible.lettre));
  if (section) section.scrollIntoView({ block: 'start', behavior: 'instant' });
}

let glisse = false;
let lettreVisee = null;

function viser(y) {
  const boutons = [...el.index.children];
  if (!boutons.length) return;
  const haut = boutons[0].getBoundingClientRect().top;
  const bas = boutons[boutons.length - 1].getBoundingClientRect().bottom;
  const i = Math.min(boutons.length - 1, Math.max(0, Math.floor(((y - haut) / (bas - haut)) * boutons.length)));
  const bouton = boutons[i];
  if (bouton.dataset.lettre === lettreVisee) return;
  lettreVisee = bouton.dataset.lettre;
  boutons.forEach((b) => b.classList.toggle('vise', b === bouton));
  const r = bouton.getBoundingClientRect();
  el.repere.textContent = lettreVisee;
  el.repere.style.top = `${r.top + r.height / 2}px`;
  el.repere.hidden = false;
  allerA(lettreVisee);
}

function finGlisse() {
  glisse = false;
  lettreVisee = null;
  el.repere.hidden = true;
  [...el.index.children].forEach((b) => b.classList.remove('vise'));
}

el.index.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  glisse = true;
  try { el.index.setPointerCapture(e.pointerId); } catch { /* capture facultative */ }
  viser(e.clientY);
});
el.index.addEventListener('pointermove', (e) => { if (glisse) viser(e.clientY); });
el.index.addEventListener('pointerup', finGlisse);
el.index.addEventListener('pointercancel', finGlisse);
el.index.addEventListener('keydown', (e) => {
  const bouton = e.target.closest('button');
  if (bouton && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); allerA(bouton.dataset.lettre); }
});

// --- Toucher et appui long sur une tuile ---

let minuterieAppui = null;
let departAppui = null;
let appuiLongFait = false;
let tuileAppuyee = null;

function annulerAppui() {
  clearTimeout(minuterieAppui);
  minuterieAppui = null;
  departAppui = null;
  if (tuileAppuyee) tuileAppuyee.classList.remove('appui');
  tuileAppuyee = null;
}

el.vueJeux.addEventListener('pointerdown', (e) => {
  const tuile = e.target.closest('.tuile');
  appuiLongFait = false;
  if (!tuile || (e.pointerType === 'mouse' && e.button !== 0)) return;
  annulerAppui();
  departAppui = { x: e.clientX, y: e.clientY };
  tuileAppuyee = tuile;
  tuile.classList.add('appui');
  minuterieAppui = setTimeout(() => {
    appuiLongFait = true;
    const id = tuile.dataset.id;
    annulerAppui();
    ouvrirMenu(id);
  }, DUREE_APPUI_LONG);
});
el.vueJeux.addEventListener('pointermove', (e) => {
  if (departAppui && Math.hypot(e.clientX - departAppui.x, e.clientY - departAppui.y) > 10) annulerAppui();
});
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) el.vueJeux.addEventListener(type, annulerAppui);
window.addEventListener('scroll', annulerAppui, { passive: true });

el.vueJeux.addEventListener('contextmenu', (e) => {
  const tuile = e.target.closest('.tuile');
  if (!tuile) return;
  e.preventDefault();
  annulerAppui();
  if (!document.querySelector('.voile')) ouvrirMenu(tuile.dataset.id);
});

el.vueJeux.addEventListener('click', (e) => {
  const tuile = e.target.closest('.tuile');
  if (tuile) {
    if (appuiLongFait) { appuiLongFait = false; return; }
    if (etat.parId.has(tuile.dataset.id)) nav.ouvrir(pageJeu(tuile.dataset.id));
    return;
  }
  const outil = e.target.closest('.outil');
  if (outil) {
    const pageDeLOutil = pageOutil(outil.dataset.outil);
    if (pageDeLOutil) nav.ouvrir(pageDeLOutil);
  }
});

// --- Menu d'appui long ---

function ouvrirMenu(id) {
  const jeu = etat.parId.get(id);
  if (!jeu) return;
  const depot = app.depot;
  const favori = etat.favoris.has(id);
  const image = depot.image(id);
  const feuille = ouvrirFeuille({
    titre: nomAffiche(jeu.nom),
    contenu: [
      action('etoile', favori ? 'Retirer des favoris' : 'Ajouter aux favoris', { classe: favori ? 'est-favori' : '', onclick: async () => {
        feuille.fermer();
        const ajoute = await depot.basculerFavori(id);
        afficher();
        dire(ajoute ? `${jeu.nom} ajouté aux favoris.` : `${jeu.nom} retiré des favoris.`);
      } }),
      action('image', 'Changer l’image', { precision: 'Ta photo de la boîte, cadrée en carré', onclick: async () => {
        feuille.fermer();
        const fichier = await choisirFichier('image/*');
        if (!fichier) return;
        try {
          const cadree = await cadrerPhoto(fichier, { cote: 360, titre: 'Cadrer l’image' });
          if (cadree) { await depot.definirImage(id, cadree); afficher(); dire(`Image de ${jeu.nom} changée.`); }
        } catch { dire('Cette image n’a pas pu être lue.'); }
      } }),
      image && action('rejouer', 'Revenir à l’illustration', { onclick: async () => { feuille.fermer(); await depot.definirImage(id, null); afficher(); } }),
      action('horloge', 'Historique du jeu', { onclick: () => { feuille.fermer(); app.ouvrirHistorique({ jeu: id }); } }),
    ],
  });
}

// --- Onglets et pages ---

const VUES = { jeux: el.vueJeux, joueurs: $('vue-joueurs'), historique: $('vue-historique'), reglages: $('vue-reglages') };
const RENDUS = { joueurs: rendreOngletJoueurs, historique: rendreOngletHistorique, reglages: rendreOngletReglages };

function rendreOnglet(nom) {
  if (nom === 'jeux') afficher();
  else VUES[nom].replaceChildren(...RENDUS[nom]().flat().filter(Boolean));
  document.querySelector('.onglets [data-onglet="reglages"]').classList.toggle('a-rappel', sauvegardeEnRetard());
}

// Appelé par la navigation à chaque changement : une page ouverte recouvre l'onglet.
function surPage(page) {
  const ouverte = Boolean(page);
  el.page.hidden = !ouverte;
  el.page.replaceChildren(...(ouverte ? [].concat(page.rendre()).flat().filter(Boolean) : []));
  for (const [cle, vue] of Object.entries(VUES)) vue.hidden = ouverte || cle !== etat.onglet;
  el.entete.hidden = ouverte || etat.onglet !== 'jeux';
  el.index.hidden = ouverte || etat.onglet !== 'jeux' || etat.requete.trim() !== '';
  el.onglets.hidden = ouverte && !page.onglets;
  document.body.classList.toggle('sans-onglets', el.onglets.hidden);
  if (!ouverte) rendreOnglet(etat.onglet); else ajusterEntete();
}
nav.brancher(surPage);
brancherGesteRetour();

function ouvrirOnglet(nom) {
  if (!VUES[nom]) return;
  const pageOuverte = nav.profondeur() > 0;
  if (nom === etat.onglet && !pageOuverte) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (etat.onglet === 'jeux' && !pageOuverte) etat.defilementJeux = window.scrollY;
  const memeOnglet = nom === etat.onglet;
  etat.onglet = nom;
  for (const b of document.querySelectorAll('.onglets button')) {
    if (b.dataset.onglet === nom) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  if (pageOuverte) nav.retourRacine(); else surPage(null);
  window.scrollTo(0, nom === 'jeux' && !memeOnglet ? etat.defilementJeux : nom === 'jeux' ? nav.defilement : 0);
}

el.onglets.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-onglet]');
  if (b) ouvrirOnglet(b.dataset.onglet);
});

app.ouvrirOnglet = ouvrirOnglet;
app.ouvrirHistorique = (filtre) => {
  filtrerHistorique(filtre);
  if (etat.onglet === 'historique' && !nav.profondeur()) { surPage(null); window.scrollTo(0, 0); } else ouvrirOnglet('historique');
};
app.surDonneesRemplacees = () => { largeurDesNoms.clear(); listeComplete = null; filtrerHistorique(); };

// --- Hors ligne et mises à jour ---

async function installerHorsLigne() {
  if (app.dansUnCadre || !('serviceWorker' in navigator) || !/^https?:$/.test(window.location.protocol)) return;
  try {
    const service = navigator.serviceWorker;
    const inscription = await service.register('sw.js');
    let majDemandee = false;
    const etatChange = (e) => { app.horsLigne.etat = e; if (etat.onglet === 'reglages' && !nav.profondeur()) surPage(null); };
    const proposer = () => { el.bandeauMaj.hidden = false; };
    const surveiller = (sw) => sw?.addEventListener('statechange', () => {
      if (sw.state === 'installed' && service.controller) proposer(); // une nouvelle version attend
      if (sw.state === 'activated') etatChange('pret');
    });
    etatChange(inscription.active ? 'pret' : 'installation');
    if (inscription.waiting && service.controller) proposer();
    surveiller(inscription.installing);
    inscription.addEventListener('updatefound', () => surveiller(inscription.installing));
    service.addEventListener('controllerchange', () => { if (majDemandee) window.location.reload(); });
    el.appliquerMaj.addEventListener('click', () => {
      majDemandee = true;
      el.appliquerMaj.disabled = true;
      (inscription.waiting ?? inscription.installing)?.postMessage({ type: 'appliquer' });
    });
    app.horsLigne.verifier = async () => {
      try { await inscription.update(); if (!inscription.installing && !inscription.waiting) dire('ScoreMaster est à jour.'); }
      catch { dire('Pas de réseau : la recherche de mise à jour attendra.'); }
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) inscription.update().catch(() => {}); });
  } catch (erreur) {
    console.warn('Hors-ligne indisponible :', erreur);
  }
}

// --- Démarrage ---

function declarerManifeste() {
  // Seulement hors d'un cadre : un vrai hébergement, pas la page d'aperçu.
  if (app.dansUnCadre) return;
  const lien = document.createElement('link');
  lien.rel = 'manifest';
  lien.href = 'manifest.json';
  document.head.append(lien);
}

function panne(texte, bouton = 'Recharger') {
  el.index.hidden = true;
  el.outils.hidden = true;
  el.vide.hidden = false;
  el.videTexte.textContent = texte;
  el.retourListe.textContent = bouton;
  el.retourListe.addEventListener('click', () => window.location.reload(), { once: true });
}

// Les dessins des tuiles ne sont pas indispensables : s'ils manquent, les tuiles gardent leur pictogramme.
async function chargerDessins() {
  try {
    const reponse = await fetch('donnees/vignettes.json');
    if (!reponse.ok) throw new Error(`dessins : réponse ${reponse.status}`);
    const dessins = await reponse.json();
    return dessins && typeof dessins === 'object' ? dessins : {};
  } catch (erreur) {
    console.warn(erreur);
    return {};
  }
}

async function demarrer() {
  try { app.dansUnCadre = window.self !== window.top; } catch { app.dansUnCadre = true; }
  declarerManifeste();

  let dernierAvis = 0;
  try {
    app.depot = await ouvrirDepot(await ouvrirMagasin(), {
      surErreur: (erreur) => {
        console.error(erreur);
        if (Date.now() - dernierAvis < 8000) return;
        dernierAvis = Date.now();
        dire('L’enregistrement a échoué. Ta saisie reste à l’écran : exporte une sauvegarde depuis Réglages dès que possible.');
      },
    });
  } catch (erreur) {
    console.error(erreur);
    panne(erreur.code === 'version-trop-recente'
      ? 'Les données de ce téléphone viennent d’une version plus récente de ScoreMaster. Recharge la page pour récupérer la dernière version.'
      : 'Les données de ScoreMaster n’ont pas pu être ouvertes. Recharge la page.');
    return;
  }
  for (const id of reprendreAncienStockage()) if (!app.depot.favoris().includes(id)) await app.depot.basculerFavori(id);
  demanderStockageDurable();

  try {
    const [reponse, dessins] = await Promise.all([fetch('donnees/catalogue.json'), chargerDessins()]);
    if (!reponse.ok) throw new Error(`catalogue : réponse ${reponse.status}`);
    const jeux = await reponse.json();
    app.dessins = dessins;
    if (!Array.isArray(jeux) || !jeux.length) throw new Error('catalogue vide');
    etat.jeux = jeux.filter((j) => j && j.id && j.nom).sort(comparerJeux);
    etat.parId = new Map(etat.jeux.map((j) => [j.id, j]));
    etat.groupes = grouperParLettre(etat.jeux);
    app.jeux = etat.jeux;
    app.parId = etat.parId;
    construireIndex();
    try { await document.fonts.ready; } catch { /* mesure avec la police de secours */ }
    rendreOnglet('jeux');
  } catch (erreur) {
    console.error(erreur);
    panne('Le catalogue des jeux n’a pas pu être chargé. Vérifie la connexion, puis recharge la page.');
    return;
  }
  if (app.depot.genre === 'memoire') dire('Cette page ne peut rien enregistrer : les parties seront perdues à la fermeture.');
  installerHorsLigne();
}

// Changement de largeur d'écran : les noms sont remesurés.
let largeurConnue = window.innerWidth;
window.addEventListener('resize', () => {
  ajusterEntete();
  if (window.innerWidth === largeurConnue) return;
  largeurConnue = window.innerWidth;
  largeurDesNoms.clear();
  listeComplete = null;
  if (etat.jeux.length && etat.onglet === 'jeux' && !nav.profondeur()) afficher();
});

demarrer();
