// Petits éléments d'interface communs à tous les écrans : création d'éléments, pictogrammes,
// pastille d'un joueur, vignette d'un jeu, feuille en bas d'écran, message bref, fenêtre de confirmation.
import { app, jeuDe } from './contexte.js';
import { svgDeVignette } from './jeux/vignettes.js';

// h('button', { class: 'x', onclick: fn }, 'Texte', enfant…) : crée un élément.
export function h(balise, attributs = {}, ...enfants) {
  const e = document.createElement(balise);
  for (const [nom, valeur] of Object.entries(attributs ?? {})) {
    if (valeur === null || valeur === undefined || valeur === false) continue;
    if (nom === 'class') e.className = valeur;
    else if (nom === 'style') for (const [p, v] of Object.entries(valeur)) e.style.setProperty(p, v);
    else if (nom.startsWith('on')) e.addEventListener(nom.slice(2), valeur);
    else e.setAttribute(nom, valeur === true ? '' : valeur);
  }
  e.append(...enfants.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

// Pictogrammes d'interface, dessinés pour l'app (trait, grille de 24).
const TRACES = {
  retour: 'M15 5l-7 7 7 7',
  suite: 'M9 5l7 7-7 7',
  bas: 'M6 9l6 6 6-6',
  fermer: 'M6 6l12 12 M18 6L6 18',
  plus: 'M12 5v14 M5 12h14',
  moins: 'M5 12h14',
  crayon: 'M4 20l1-4L16 5l3 3L8 19Z M14 7l3 3',
  trophee: 'M8 4h8v5a4 4 0 0 1-8 0Z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8.5 20h7',
  couronne: 'M4 18h16 M4 18L3 8l5 4 4-7 4 7 5-4-1 10',
  note: 'M5 4h14v12l-4 4H5Z M15 20v-4h4',
  rejouer: 'M4 12a8 8 0 1 0 2.6-5.9 M4 4v5h5',
  poignee: 'M5 9h14 M5 15h14',
  melanger: 'M3 7h4l10 10h4 M18 14l3 3-3 3 M3 17h4l3-3 M14 10l3-3h4 M18 4l3 3-3 3',
  coche: 'M5 12.5l4.5 4.5L19 7.5',
  corbeille: 'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13',
  photo: 'M4 8h3l2-3h6l2 3h3v11H4Z M12 10.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6Z',
  export: 'M12 15V4 M8 8l4-4 4 4 M5 13v6h14v-6',
  import: 'M12 4v11 M8 11l4 4 4-4 M5 13v6h14v-6',
  etoile: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7Z',
  image: 'M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z M4 16l4.5-4.5 4 4 2.5-2.5 5 5 M15 9.5h.01',
  horloge: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16Z M12 8v4.2l3 1.8',
  effacer: 'M9 6h11v12H9l-5-6Z M12.5 9.5l4 5 M16.5 9.5l-4 5',
  archive: 'M4 5h16v4H4Z M6 9v10h12V9 M10 13h4',
  joueur: 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8Z M4 20.5c0-3.5 3.6-5.5 8-5.5s8 2 8 5.5',
  points: 'M5 12h.01 M12 12h.01 M19 12h.01',
  cle: 'M11.5 12a4 4 0 1 0-8 0a4 4 0 1 0 8 0Z M11.5 12H21 M17.5 12v3 M21 12v2.5',
  regle: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z M5 17a3 3 0 0 1 3-3h11 M9 8h6',
  drapeau: 'M6 21V4 M6 4h11l-2.5 4L17 12H6',
};

export function icone(nom, taille = 22, trait = 2) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [a, v] of Object.entries({ 'aria-hidden': 'true', width: taille, height: taille, viewBox: '0 0 24 24', 'stroke-width': trait, class: 'trace' })) svg.setAttribute(a, v);
  const chemin = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  chemin.setAttribute('d', TRACES[nom] ?? TRACES.etoile);
  svg.append(chemin);
  return svg;
}

const initiale = (nom) => (String(nom).trim()[0] ?? '?').toUpperCase();

// Pastille ronde d'un joueur : sa photo, sinon son initiale sur sa couleur.
export function pastille(joueur, taille = 36) {
  const style = { '--t': `${taille}px`, '--c': joueur?.couleur ?? '#8E99AE' };
  if (joueur?.photo) return h('span', { class: 'pastille', style, 'aria-hidden': 'true' }, h('img', { src: joueur.photo, alt: '' }));
  return h('span', { class: 'pastille', style, 'aria-hidden': 'true' }, joueur ? initiale(joueur.nom) : '?');
}

// Pastilles d'un participant : une seule pour un joueur, un petit groupe qui se chevauche pour une équipe.
export function pastilles(participant, taille = 36) {
  const joueurs = participant.joueurs.map((id) => app.depot.joueur(id));
  if (joueurs.length === 1) return pastille(joueurs[0], taille);
  const petite = Math.round(taille * 0.72);
  return h('span', { class: 'pastilles' }, joueurs.slice(0, 3).map((j) => pastille(j, petite)));
}

const nomPicto = (p) => String(p || 'etoile').replace(/[^a-z]/g, '') || 'etoile';

// Vignette carrée d'un jeu : la photo posée par Yanis, sinon le dessin de sa tuile, sinon le pictogramme sur sa couleur.
export function vignette(idJeu, taille = 44) {
  const jeu = jeuDe(idJeu);
  const image = app.depot.image(idJeu);
  const e = h('span', { class: 'vignette', 'aria-hidden': 'true', style: { '--t': `${taille}px`, '--c': /^#[0-9A-Fa-f]{6}$/.test(jeu.couleur) ? jeu.couleur : '#4A4038' } });
  if (image) e.append(h('img', { src: image, alt: '', loading: 'lazy' }));
  else if (app.dessins[idJeu]) e.innerHTML = svgDeVignette(app.dessins[idJeu]);
  else e.innerHTML = `<svg class="picto" aria-hidden="true" width="${Math.round(taille * 0.56)}" height="${Math.round(taille * 0.56)}" stroke-width="1.5"><use href="#p-${nomPicto(jeu.picto)}"/></svg>`;
  return e;
}

// Espace insécable avant « : », « ! » et « ? ».
export const nomAffiche = (nom) => String(nom).replace(/ ([:!?])/g, ' $1');

// --- Message bref ---

let minuterieMessage = null;
export function dire(texte) {
  const zone = document.getElementById('message');
  zone.textContent = texte;
  zone.hidden = false;
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(() => { zone.hidden = true; }, 2800);
}

// --- Feuille en bas d'écran ---

let feuilleOuverte = null;

// ouvrirFeuille({ titre, contenu, fermer: 'Fermer' }) → { fermer() }. Une seule feuille à la fois.
export function ouvrirFeuille({ titre, contenu, fermer = 'Fermer', surFermeture = null }) {
  feuilleOuverte?.fermer();
  const retourFocus = document.activeElement;
  const ouverteA = Date.now();
  const feuille = h('div', { class: 'feuille', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre, tabindex: '-1' },
    h('div', { class: 'poignee', 'aria-hidden': 'true' }),
    h('h2', {}, titre),
    h('div', { class: 'feuille-corps' }, contenu),
    fermer && h('button', { class: 'fermer', type: 'button', onclick: () => api.fermer() }, fermer));
  const voile = h('div', { class: 'voile', onclick: (e) => { if (e.target === voile && Date.now() - ouverteA > 400) api.fermer(); } }, feuille);
  const clavier = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); api.fermer(); return; }
    if (e.key !== 'Tab') return;
    const cibles = [...voile.querySelectorAll('button:not([disabled]), input, textarea')];
    if (!cibles.length) return;
    const [premier, dernier] = [cibles[0], cibles[cibles.length - 1]];
    if (e.shiftKey && (document.activeElement === premier || document.activeElement === feuille)) { e.preventDefault(); dernier.focus(); }
    else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
  };
  const api = {
    element: feuille,
    fermer() {
      if (feuilleOuverte !== api) return;
      feuilleOuverte = null;
      document.removeEventListener('keydown', clavier);
      voile.remove();
      document.body.style.overflow = '';
      if (retourFocus && document.body.contains(retourFocus)) retourFocus.focus({ preventScroll: true });
      surFermeture?.();
    },
  };
  feuilleOuverte = api;
  document.addEventListener('keydown', clavier);
  document.body.append(voile);
  document.body.style.overflow = 'hidden';
  feuille.focus({ preventScroll: true });
  return api;
}

// Ligne d'action d'une feuille : pictogramme, libellé, précision facultative.
export function action(nomIcone, libelle, { precision = null, onclick, classe = '', desactive = false } = {}) {
  return h('button', { class: `action ${classe}`, type: 'button', onclick, disabled: desactive },
    icone(nomIcone, 24, 1.8),
    h('span', { class: 'texte' }, libelle, precision && h('small', {}, precision)));
}

// --- Fenêtre de confirmation ---

let fenetreOuverte = null;

// confirmer({ titre, texte, action }) → promesse : vrai si l'on confirme, faux si l'on annule (bouton « Annuler »,
// touche Échap, toucher à côté de la fenêtre). Elle s'ouvre par-dessus une feuille sans la fermer.
// danger : le bouton d'action est rouge (abandon, suppression, archivage).
export function confirmer({ titre, texte = null, action: libelleAction, annuler = 'Annuler', danger = true }) {
  fenetreOuverte?.repondre(false);
  return new Promise((resoudre) => {
    const retourFocus = document.activeElement;
    const ouverteA = Date.now();
    const non = h('button', { class: 'bouton-contour', type: 'button', onclick: () => api.repondre(false) }, annuler);
    const oui = h('button', { class: `bouton-plein${danger ? ' fenetre-danger' : ''}`, type: 'button', onclick: () => api.repondre(true) }, libelleAction);
    const fenetre = h('div', { class: 'fenetre', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': titre, tabindex: '-1' },
      h('h2', {}, titre),
      texte && h('p', {}, texte),
      h('div', { class: 'fenetre-choix' }, non, oui));
    const voile = h('div', { class: 'voile-fenetre', onclick: (e) => { if (e.target === voile && Date.now() - ouverteA > 400) api.repondre(false); } }, fenetre);
    // Tant que la fenêtre est ouverte, le clavier ne va ni à la feuille du dessous ni au pavé du jeu.
    const clavier = (e) => {
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); api.repondre(false); return; }
      if (e.key !== 'Tab') return;
      e.preventDefault();
      (document.activeElement === non ? oui : non).focus();
    };
    const api = {
      repondre(reponse) {
        if (fenetreOuverte !== api) return;
        fenetreOuverte = null;
        document.removeEventListener('keydown', clavier, true);
        voile.remove();
        if (retourFocus && document.body.contains(retourFocus)) retourFocus.focus({ preventScroll: true });
        resoudre(reponse);
      },
    };
    fenetreOuverte = api;
    document.addEventListener('keydown', clavier, true);
    document.body.append(voile);
    non.focus({ preventScroll: true });
  });
}

// --- Briques d'écran ---

// En-tête d'une page : retour à gauche, action facultative à droite.
export function entetePage({ retour, surRetour, droite = null, centre = null }) {
  return h('header', { class: 'entete-page' },
    h('button', { class: 'retour', type: 'button', 'data-retour': 'oui', onclick: surRetour, 'aria-label': retour ? null : 'Retour' }, icone('retour'), retour),
    centre && h('span', { class: 'centre' }, centre),
    droite ?? h('span', {}));
}

export const titreSection = (texte, droite = null) => h('div', { class: 'titre-section' }, h('h2', {}, texte), droite);

// Barre de proportion (victoires sur parties).
export const barre = (part) => h('span', { class: 'barre', 'aria-hidden': 'true' }, h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, part)) * 100)}%` } }));

export const pluriel = (n, un, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;
