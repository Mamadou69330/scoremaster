// Outils de table (étape 4) : Tirage au sort, Lancer de dés, Pile ou face, Minuteur.
// Ils s'utilisent sans lancer de partie. Les tirages viennent de js/socle/hasard.js, le temps de js/socle/minuteur.js,
// les sons de js/socle/sons.js. Choix de Yanis : six dés au plus, dés ivoire, sons « Bois », durées prêtes de 30 s et 1 min,
// seul le dernier résultat reste affiché, une partie peut se lancer avec les équipes ou le premier joueur tirés.
import { app } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, pastille, vignette, dire, entetePage, titreSection, ouvrirFeuille, pluriel, nomAffiche } from '../ui.js';
import { chercher } from '../tri.js';
import { MAX_DES, lancerDes, pileOuFace, premierJoueur, formerEquipes, ordreDeTable, dernierValide } from '../socle/hasard.js';
import * as M from '../socle/minuteur.js';
import { jouer, preparer, programmer, PAS_TIRAGE } from '../socle/sons.js';
import { feuilleJoueur } from './joueurs.js';
import { pageLancement, COULEURS_EQUIPES } from './jeu.js';


// Habitudes des outils (nombre de dés, durée, joueurs cochés) : rangées avec les réglages, sur le téléphone.
const DEPART = { nbDes: 2, duree: 60, mode: 'premier', nbEquipes: 2, coches: [] };
const prefs = () => ({ ...DEPART, ...(app.depot.reglages().outils ?? {}) });
function retenir(changements) {
  Promise.resolve(app.depot.regler({ outils: { ...prefs(), ...changements } })).catch(() => {});
}

// Derniers résultats : remplacés au tirage suivant, et rangés avec les habitudes des outils (choix de Yanis, étape 8) :
// on les retrouve après une fermeture complète de l'app. Relus une fois, contrôlés par dernierValide.
let souvenir = null;
const dernier = () => (souvenir ??= dernierValide(app.depot.reglages().outils?.dernier));
function garder(changement) {
  Object.assign(dernier(), changement);
  retenir({ dernier: { ...dernier() } });
}

const calme = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const page = (corps, pied) => [
  entetePage({ retour: 'Jeux', surRetour: () => nav.fermer() }),
  h('main', { class: 'corps-page outil-page' }, corps),
  h('footer', { class: 'barre-bas' }, pied),
];

// --- Lancer de dés ---

const FACES = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const creerDe = (v) => h('span', { class: 'de' }, Array.from({ length: 9 }, (_, i) => h('i', { class: FACES[v].includes(i) ? 'p' : null })));
const poserFace = (de, v) => [...de.children].forEach((point, i) => point.classList.toggle('p', FACES[v].includes(i)));
const somme = (valeurs) => valeurs.reduce((a, b) => a + b, 0);

function pageDes() {
  let tic = null;
  let fin = null;
  let occupe = false;
  const arreter = () => { clearInterval(tic); clearTimeout(fin); occupe = false; };
  return {
    onglets: false,
    quitter: arreter,
    rendre() {
      arreter();
      const { nbDes } = prefs();
      const valeurs = dernier().des?.length === nbDes ? dernier().des : null;
      const des = Array.from({ length: nbDes }, (_, i) => creerDe(valeurs?.[i] ?? 0));
      const total = h('span', { class: 'num' }, valeurs ? String(somme(valeurs)) : '-');
      const aide = h('p', { class: 'aide centre' }, valeurs ? 'Dernier lancer. Touche les dés pour relancer.' : 'Touche les dés pour lancer.');

      function lancer() {
        if (occupe) return;
        jouer('des');
        const tirage = lancerDes(nbDes);
        garder({ des: tirage });
        const poser = () => {
          des.forEach((de, i) => { poserFace(de, tirage[i]); de.classList.remove('roule'); });
          total.textContent = String(somme(tirage));
          aide.textContent = 'Touche les dés pour relancer.';
          occupe = false;
        };
        if (calme()) { poser(); return; }
        occupe = true;
        total.textContent = '…';
        des.forEach((de, i) => {
          de.style.animationDelay = `${i * 35}ms`;
          de.classList.remove('roule');
          void de.offsetWidth; // relance l'animation
          de.classList.add('roule');
        });
        tic = setInterval(() => des.forEach((de) => poserFace(de, 1 + Math.floor(Math.random() * 6))), 70); // faces de passage : le vrai tirage est déjà fait
        fin = setTimeout(() => { clearInterval(tic); poser(); }, 620 + nbDes * 35);
      }
      const changer = (n) => { garder({ des: null }); retenir({ nbDes: n }); nav.rafraichir(); };

      return page([
        h('h1', {}, 'Lancer de dés'),
        h('button', { class: 'plateau-des', type: 'button', 'aria-label': nbDes > 1 ? 'Lancer les dés' : 'Lancer le dé', onclick: lancer }, h('span', { class: 'des', 'data-nb': String(nbDes) }, des)),
        h('p', { class: 'somme-des', 'aria-live': 'polite' }, h('span', { class: 'etiquette' }, nbDes > 1 ? 'Somme' : 'Résultat'), total),
        aide,
        h('div', { class: 'ligne-reglage' },
          h('span', { class: 'libelle' }, pluriel(nbDes, 'dé'), h('small', {}, `De 1 à ${MAX_DES} dés à six faces`)),
          h('span', { class: 'pas-a-pas' },
            h('button', { type: 'button', 'aria-label': 'Un dé de moins', disabled: nbDes <= 1, onclick: () => changer(nbDes - 1) }, '−'),
            h('button', { type: 'button', 'aria-label': 'Un dé de plus', disabled: nbDes >= MAX_DES, onclick: () => changer(nbDes + 1) }, '+'))),
      ], h('button', { class: 'bouton-plein large grand', type: 'button', onclick: lancer }, nbDes > 1 ? 'Lancer les dés' : 'Lancer le dé'));
    },
  };
}

// --- Pile ou face ---

// Pièce dessinée pour l'app : le pion côté face, le podium côté pile. Aucune monnaie réelle n'est reprise.
const FOND_PIECE = '<circle cx="50" cy="50" r="49" fill="#C9972B"/><circle cx="50" cy="50" r="45" fill="#F2C14E"/><circle cx="50" cy="50" r="38.5" fill="none" stroke="#C9972B" stroke-width="1.5" stroke-dasharray="1.5 4" stroke-linecap="round"/>';
const COTES = {
  face: `${FOND_PIECE}<g fill="#8A6410"><circle cx="50" cy="35" r="9.5"/><path d="M39.5 69c2.5-9 6-14 6.5-22h8c.5 8 4 13 6.500 22Z"/><rect x="34" y="68" width="32" height="6.5" rx="3.25"/></g>`,
  pile: `${FOND_PIECE}<g fill="#8A6410"><rect x="41" y="32" width="18" height="40" rx="2"/><rect x="23" y="46" width="18" height="26" rx="2"/><rect x="59" y="54" width="18" height="18" rx="2"/></g>`,
};
const NOMS_COTES = { pile: 'Pile', face: 'Face' };

function coteDePiece(nom) {
  const e = h('span', { class: `cote ${nom}`, 'aria-hidden': 'true' });
  e.innerHTML = `<svg viewBox="0 0 100 100">${COTES[nom]}</svg>`;
  return e;
}

function pagePiece() {
  let fin = null;
  let occupe = false;
  let angle = 0;
  const arreter = () => { clearTimeout(fin); occupe = false; };
  return {
    onglets: false,
    quitter: arreter,
    rendre() {
      arreter();
      angle = dernier().piece === 'pile' ? 180 : 0;
      const piece = h('span', { class: 'piece', style: { transform: `rotateX(${angle}deg)` } }, coteDePiece('face'), coteDePiece('pile'));
      const saut = h('span', { class: 'saut' }, piece);
      const resultat = h('p', { class: 'resultat-outil', 'aria-live': 'polite' }, dernier().piece ? NOMS_COTES[dernier().piece] : '-');
      const aide = h('p', { class: 'aide centre' }, dernier().piece ? 'Dernier lancer. Touche la pièce pour relancer.' : 'Touche la pièce pour la lancer.');

      function lancer() {
        if (occupe) return;
        jouer('piece');
        const cote = pileOuFace();
        garder({ piece: cote });
        const tours = angle + 1800; // cinq tours de plus, puis le bon côté vers le haut
        angle = tours - (tours % 360) + (cote === 'pile' ? 180 : 0);
        piece.style.transform = `rotateX(${angle}deg)`;
        aide.textContent = 'Touche la pièce pour relancer.';
        if (calme()) { resultat.textContent = NOMS_COTES[cote]; return; }
        occupe = true;
        resultat.textContent = '…';
        saut.classList.remove('vol');
        void saut.offsetWidth;
        saut.classList.add('vol');
        fin = setTimeout(() => { resultat.textContent = NOMS_COTES[cote]; occupe = false; }, 900);
      }

      return page([
        h('h1', {}, 'Pile ou face'),
        h('button', { class: 'plateau-piece', type: 'button', 'aria-label': 'Lancer la pièce', onclick: lancer }, saut),
        resultat,
        aide,
        h('p', { class: 'aide petit centre' }, 'Face : le pion. Pile : le podium.'),
      ], h('button', { class: 'bouton-plein large grand', type: 'button', onclick: lancer }, 'Lancer la pièce'));
    },
  };
}

// --- Minuteur ---
// Le minuteur vit en dehors de son écran : il continue si l'on va voir un autre écran de l'app.

let minuteur = null;
let pageDuMinuteur = null; // l'écran du minuteur, quand il est ouvert
let finPrevue = null;
let sonPrevu = null;
let verrou = null;

const leMinuteur = () => (minuteur ??= M.creerMinuteur(prefs().duree));

// L'écran reste allumé pendant le décompte, si l'iPhone le permet.
async function garderAllume(oui) {
  try {
    if (oui && !verrou && navigator.wakeLock) {
      verrou = await navigator.wakeLock.request('screen');
      verrou.addEventListener('release', () => { verrou = null; });
      if (pageDuMinuteur && nav.sommet() === pageDuMinuteur) nav.rafraichir(); // l'écran le dit
    } else if (!oui && verrou) {
      const v = verrou;
      verrou = null;
      await v.release();
    }
  } catch { /* refusé (batterie faible, vieil iPhone) : le minuteur marche quand même */ }
}

function prevoirFin() {
  clearTimeout(finPrevue);
  sonPrevu?.annuler();
  sonPrevu = null;
  if (minuteur?.etat !== 'marche') { garderAllume(false); return; }
  const reste = M.resteMs(minuteur, Date.now());
  sonPrevu = programmer('fin', reste / 1000);
  finPrevue = setTimeout(verifierFin, reste + 30);
  garderAllume(true);
}

function verifierFin() {
  if (!minuteur) return;
  const prevuA = minuteur.finA;
  const pas = M.avancer(minuteur, Date.now());
  minuteur = pas.minuteur;
  if (!pas.fini) {
    if (minuteur.etat === 'marche') { clearTimeout(finPrevue); finPrevue = setTimeout(verifierFin, M.resteMs(minuteur, Date.now()) + 30); }
    return;
  }
  // Fin constatée en retard (app passée à l'arrière-plan) : le son prévu n'est plus à l'heure, on le rejoue tout de suite.
  if (Date.now() - prevuA > 400) { sonPrevu?.annuler(); jouer('fin'); }
  sonPrevu = null;
  garderAllume(false);
  if (pageDuMinuteur && nav.sommet() === pageDuMinuteur) nav.rafraichir(); else dire('Minuteur : temps écoulé.');
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden || minuteur?.etat !== 'marche') return;
  verifierFin();
  if (minuteur.etat === 'marche') garderAllume(true);
});

// Coupe un son de fin déjà programmé : appelé quand les sons sont coupés dans Réglages.
export function couperSonPrevu() {
  sonPrevu?.annuler();
  sonPrevu = null;
}

const VERRE = 'M20 14H100C100 60 66 78 66 90C66 102 100 120 100 166H20C20 120 54 102 54 90C54 78 20 60 20 14Z';

function creerSablier() {
  const e = h('span', { class: 'sablier', 'aria-hidden': 'true' });
  e.innerHTML = `<svg viewBox="0 0 120 180">
    <defs><clipPath id="verre-sablier"><path d="${VERRE}"/></clipPath></defs>
    <g clip-path="url(#verre-sablier)">
      <rect class="sable haut" x="0" width="120" y="26" height="64"/>
      <rect class="sable bas" x="0" width="120" y="166" height="0"/>
      <rect class="sable filet-sable" x="58.5" width="3" y="90" height="76"/>
    </g>
    <path class="verre" d="${VERRE}"/>
    <rect class="socle-sablier" x="12" y="5" width="96" height="9" rx="4.5"/>
    <rect class="socle-sablier" x="12" y="166" width="96" height="9" rx="4.5"/>
  </svg>`;
  return e;
}

function feuilleDuree(surChoix) {
  const actuelle = leMinuteur().duree;
  let minutes = Math.floor(actuelle / 60);
  let secondes = Math.round((actuelle % 60) / 5) * 5 % 60;
  const apercu = h('p', { class: 'resultat-outil num' });
  const libMinutes = h('span', { class: 'libelle' });
  const libSecondes = h('span', { class: 'libelle' });
  const peindre = () => {
    apercu.textContent = M.afficher(M.dureeLibre(minutes, secondes) * 1000);
    libMinutes.textContent = pluriel(minutes, 'minute');
    libSecondes.textContent = pluriel(secondes, 'seconde');
  };
  const pas = (libelle, nom, moins, plus) => h('div', { class: 'ligne-reglage' }, libelle,
    h('span', { class: 'pas-a-pas' },
      h('button', { type: 'button', 'aria-label': `Moins de ${nom}`, onclick: () => { moins(); peindre(); } }, '−'),
      h('button', { type: 'button', 'aria-label': `Plus de ${nom}`, onclick: () => { plus(); peindre(); } }, '+')));
  peindre();
  const feuille = ouvrirFeuille({
    titre: 'Autre durée', fermer: 'Annuler',
    contenu: [
      apercu,
      pas(libMinutes, 'minutes', () => { minutes = Math.max(0, minutes - 1); }, () => { minutes = Math.min(99, minutes + 1); }),
      pas(libSecondes, 'secondes', () => { secondes = (secondes + 55) % 60; }, () => { secondes = (secondes + 5) % 60; }),
      h('button', { class: 'bouton-plein large grand', type: 'button', onclick: () => { feuille.fermer(); surChoix(M.dureeLibre(minutes, secondes)); } }, 'Utiliser cette durée'),
    ],
  });
}

const libelleDuree = (s) => (s < 60 ? `${s} s` : s % 60 === 0 ? `${s / 60} min` : M.afficher(s * 1000));

function pageMinuteur() {
  let boucle = null;
  const cettePage = {
    onglets: false,
    quitter() {
      clearInterval(boucle);
      if (pageDuMinuteur === cettePage) pageDuMinuteur = null;
    },
    rendre() {
      clearInterval(boucle);
      pageDuMinuteur = cettePage;
      const m = M.avancer(leMinuteur(), Date.now()).minuteur;
      minuteur = m;
      const { etat, duree } = m;

      const sablier = creerSablier();
      const [haut, bas, filet] = ['.haut', '.bas', '.filet-sable'].map((s) => sablier.querySelector(s));
      const temps = h('p', { class: 'temps num', role: 'timer', 'aria-label': 'Temps restant' });
      function peindre() {
        const maintenant = Date.now();
        const reste = M.resteMs(minuteur, maintenant);
        const plein = M.part(minuteur, maintenant);
        temps.textContent = M.afficher(reste);
        const yHaut = 26 + (1 - plein) * 64;
        haut.setAttribute('y', yHaut.toFixed(1));
        haut.setAttribute('height', (90 - yHaut).toFixed(1));
        const hBas = (1 - plein) * 58;
        bas.setAttribute('y', (166 - hBas).toFixed(1));
        bas.setAttribute('height', hBas.toFixed(1));
        filet.setAttribute('height', minuteur.etat === 'marche' && plein > 0 ? (76 - hBas).toFixed(1) : '0');
      }
      peindre();
      if (etat === 'marche') boucle = setInterval(peindre, 100);

      const agir = (suite) => { minuteur = suite; prevoirFin(); nav.rafraichir(); };
      const choisir = (d) => { retenir({ duree: d }); agir(M.regler(minuteur, d)); };
      const lancer = () => { preparer(); agir(M.demarrer(minuteur, Date.now())); };
      const libre = !M.DUREES_PRETES.includes(duree);

      const durees = h('div', { class: 'segments', role: 'group', 'aria-label': 'Durée' },
        M.DUREES_PRETES.map((d) => h('button', { type: 'button', 'aria-pressed': String(duree === d), disabled: etat === 'marche', onclick: () => choisir(d) }, libelleDuree(d))),
        h('button', { type: 'button', 'aria-pressed': String(libre), disabled: etat === 'marche', onclick: () => feuilleDuree(choisir) }, libre ? libelleDuree(duree) : 'Autre'));

      const phrase = { pret: 'Prêt', marche: verrou ? 'L’écran reste allumé pendant le décompte.' : 'Décompte en cours', pause: 'En pause', fini: 'Temps écoulé' }[etat];
      const zero = () => h('button', { class: 'bouton-contour grand', type: 'button', onclick: () => agir(M.remettre(minuteur)) }, 'Remettre à zéro');
      const principal = () => ({
        pret: () => h('button', { class: 'bouton-plein large grand', type: 'button', onclick: lancer }, 'Démarrer'),
        marche: () => h('div', { class: 'rangee egale' }, zero(), h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => agir(M.mettreEnPause(minuteur, Date.now())) }, 'Pause')),
        pause: () => h('div', { class: 'rangee egale' }, zero(), h('button', { class: 'bouton-plein grand', type: 'button', onclick: lancer }, 'Reprendre')),
        fini: () => h('div', { class: 'rangee egale' }, zero(), h('button', { class: 'bouton-plein grand', type: 'button', onclick: lancer }, 'Relancer')),
      }[etat]());

      return [
        entetePage({ retour: 'Jeux', surRetour: () => nav.fermer() }),
        h('main', { class: `corps-page outil-page minuteur etat-${etat}` },
          h('h1', {}, 'Minuteur'),
          durees,
          h('div', { class: 'zone-outil' }, sablier, temps, h('p', { class: etat === 'fini' ? 'resultat-outil' : 'aide centre', 'aria-live': 'polite' }, phrase))),
        h('footer', { class: 'barre-bas' }, principal()),
      ];
    },
  };
  return cettePage;
}

// --- Tirage au sort ---

function pageTirage() {
  const depot = app.depot;
  let { mode, nbEquipes } = prefs();
  let coches = new Set(prefs().coches);
  let minuteries = [];
  let enCours = false;
  let vientDeTirer = false;
  const arreter = () => { minuteries.forEach(clearTimeout); minuteries = []; enCours = false; };
  const jouable = (id) => { const j = depot.joueur(id); return Boolean(j) && !j.archiveLe; };

  function montrer(resultat, anime) {
    if (resultat.mode === 'premier') {
      const joueur = depot.joueur(resultat.premier);
      return [h('div', { class: 'elu' }, pastille(joueur, 96)), h('p', { class: 'resultat-outil' }, `${joueur.nom} commence`)];
    }
    return [h('div', { class: 'equipes-tirees' }, resultat.equipes.map((equipe, i) => h('div', { class: `equipe-tiree${anime ? ' apparait' : ''}`, style: { '--c': COULEURS_EQUIPES[i % COULEURS_EQUIPES.length], 'animation-delay': `${i * 130}ms` } },
      h('span', { class: 'nom-equipe' }, `Équipe ${i + 1}`),
      h('span', { class: 'membres' }, equipe.map((id) => h('span', { class: 'membre' }, pastille(depot.joueur(id), 30), h('span', { class: 'ell' }, depot.joueur(id).nom)))))))];
  }

  return {
    onglets: false,
    quitter: arreter,
    rendre() {
      arreter();
      const joueurs = depot.joueurs();
      const connus = new Set(joueurs.map((j) => j.id));
      coches = new Set([...coches].filter((id) => connus.has(id)));
      const participants = joueurs.filter((j) => coches.has(j.id)).map((j) => j.id);
      const nb = Math.min(nbEquipes, Math.max(2, Math.min(4, participants.length)));
      const manque = participants.length < 2 ? 'Coche au moins deux joueurs.' : '';

      const garde = dernier().tirage;
      const idsGardes = garde ? (garde.mode === 'premier' ? garde.ordre : garde.equipes.flat()) : [];
      const resultat = garde && garde.mode === mode && idsGardes.every((id) => depot.joueur(id)) ? garde : null;
      const anime = vientDeTirer;
      vientDeTirer = false;

      const zone = h('div', { class: 'zone-tirage', 'aria-live': 'polite' },
        resultat ? montrer(resultat, anime) : h('p', { class: 'aide centre' }, mode === 'premier' ? 'Coche les joueurs, puis tire au sort celui qui commence.' : 'Coche les joueurs, puis tire les équipes au sort.'));

      const choisirMode = (m) => { mode = m; retenir({ mode }); nav.rafraichir(); };
      const cocher = (id) => { if (coches.has(id)) coches.delete(id); else coches.add(id); retenir({ coches: [...coches] }); nav.rafraichir(); };
      const tout = coches.size === joueurs.length && joueurs.length > 0;

      function tirer() {
        if (enCours || manque) return;
        jouer('tirage');
        window.scrollTo({ top: 0, behavior: calme() ? 'auto' : 'smooth' });
        if (mode === 'equipes') {
          garder({ tirage: { mode, equipes: formerEquipes(participants, nb) } });
          vientDeTirer = true;
          nav.rafraichir();
          return;
        }
        const elu = premierJoueur(participants);
        garder({ tirage: { mode, premier: elu, ordre: ordreDeTable(participants, elu) } });
        if (calme()) { nav.rafraichir(); return; }
        // La roue : la lumière passe d'un joueur à l'autre en ralentissant, au rythme du son, et s'arrête sur le joueur tiré.
        enCours = true;
        const cases = participants.map((id) => pastille(depot.joueur(id), 56));
        zone.replaceChildren(h('div', { class: 'roue' }, cases), h('p', { class: 'resultat-outil' }, '…'));
        bouton.disabled = true;
        const n = cases.length;
        const depart = (((participants.indexOf(elu) - (PAS_TIRAGE.length - 1)) % n) + n) % n;
        let t = 0;
        PAS_TIRAGE.forEach((pas, i) => {
          minuteries.push(setTimeout(() => cases.forEach((c, k) => c.classList.toggle('vise', k === (depart + i) % n)), t * 1000));
          t += pas;
        });
        minuteries.push(setTimeout(() => { enCours = false; nav.rafraichir(); }, t * 1000 + 250));
      }

      function jouerAvec() {
        const depart = resultat.mode === 'equipes'
          ? { equipes: resultat.equipes.map((e) => e.filter(jouable)).filter((e) => e.length) }
          : { tablee: resultat.ordre.filter(jouable) };
        nav.ouvrir(pageChoixJeu(depart));
      }

      const bouton = h('button', { class: 'bouton-plein large grand', type: 'button', disabled: Boolean(manque), onclick: tirer }, resultat ? 'Tirer à nouveau' : 'Tirer au sort');

      return page([
        h('h1', {}, 'Tirage au sort'),
        h('div', { class: 'segments', role: 'group', 'aria-label': 'Type de tirage' },
          h('button', { type: 'button', 'aria-pressed': String(mode === 'premier'), onclick: () => choisirMode('premier') }, 'Premier joueur'),
          h('button', { type: 'button', 'aria-pressed': String(mode === 'equipes'), onclick: () => choisirMode('equipes') }, 'Équipes')),
        zone,
        mode === 'equipes' && h('div', { class: 'ligne-reglage' },
          h('span', { class: 'libelle' }, `${nb} équipes`, h('small', {}, 'Réparties au hasard, à un joueur près')),
          h('span', { class: 'pas-a-pas' },
            h('button', { type: 'button', 'aria-label': 'Une équipe de moins', disabled: nb <= 2, onclick: () => { nbEquipes = nb - 1; retenir({ nbEquipes }); nav.rafraichir(); } }, '−'),
            h('button', { type: 'button', 'aria-label': 'Une équipe de plus', disabled: nb >= 4 || nb >= participants.length, onclick: () => { nbEquipes = nb + 1; retenir({ nbEquipes }); nav.rafraichir(); } }, '+'))),
        h('section', {},
          titreSection(`Qui participe ?${participants.length ? ` · ${participants.length}` : ''}`, joueurs.length > 1 && h('button', { class: 'bouton-texte', type: 'button', onclick: () => {
            coches = tout ? new Set() : new Set(joueurs.map((j) => j.id));
            retenir({ coches: [...coches] });
            nav.rafraichir();
          } }, tout ? 'Tout décocher' : 'Tout cocher')),
          !joueurs.length && h('p', { class: 'aide' }, 'Aucun joueur pour l’instant : ajoute les joueurs de la table.'),
          h('div', { class: 'puces' },
            joueurs.map((j) => h('button', { class: `puce-joueur${coches.has(j.id) ? ' coche' : ''}`, type: 'button', 'aria-pressed': String(coches.has(j.id)), onclick: () => cocher(j.id) }, pastille(j, 30), h('span', { class: 'ell' }, j.nom))),
            h('button', { class: 'puce-joueur nouveau', type: 'button', onclick: () => feuilleJoueur({ apres: (j) => { coches.add(j.id); retenir({ coches: [...coches] }); nav.rafraichir(); } }) }, h('span', { class: 'rond-plus' }, icone('plus', 16, 2.4)), 'Ajouter un joueur'))),
      ], [
        manque && h('p', { class: 'aide petit centre' }, manque),
        resultat && h('button', { class: 'bouton-contour large', type: 'button', onclick: jouerAvec }, resultat.mode === 'equipes' ? 'Jouer avec ces équipes' : `Lancer une partie, ${depot.joueur(resultat.premier).nom} en tête`),
        bouton,
      ]);
    },
  };
}

// --- Choix du jeu, après un tirage ---

function pageChoixJeu(depart) {
  let requete = '';
  return {
    onglets: false,
    rendre() {
      const depot = app.depot;
      const enCours = new Set(depot.partiesEnCours().map((p) => p.jeu));
      const favoris = new Set(depot.favoris());
      const recents = [...new Set(depot.parties().map((p) => p.jeu))].map((id) => app.parId.get(id)).filter(Boolean).slice(0, 5);
      const liste = h('div', { class: 'liste' });

      function choisir(jeu) {
        if (enCours.has(jeu.id)) { dire(`Une partie est déjà en cours sur ${jeu.nom} : termine-la ou abandonne-la d’abord.`); return; }
        nav.remplacer(pageLancement(jeu.id, depart));
      }
      const ligne = (jeu) => h('button', { class: 'ligne', type: 'button', onclick: () => choisir(jeu) },
        vignette(jeu.id, 44),
        h('span', { class: 'corps' }, h('span', { class: 'ell nom' }, nomAffiche(jeu.nom)), enCours.has(jeu.id) && h('span', { class: 'sous' }, 'Partie en cours')),
        h('span', { class: 'chevron' }, icone('suite', 18)));
      const groupe = (titre, jeux) => (jeux.length ? [h('h2', { class: 'petit-titre titre-liste' }, titre), ...jeux.map(ligne)] : []);

      function peindre() {
        const trouve = chercher(app.jeux, [], requete);
        if (trouve) {
          liste.replaceChildren(...(trouve.jeux.length ? trouve.jeux.map(ligne) : [h('p', { class: 'aide' }, `Aucun jeu ne correspond à « ${requete.trim()} ».`)]));
          return;
        }
        liste.replaceChildren(
          ...groupe('Favoris', app.jeux.filter((j) => favoris.has(j.id))),
          ...groupe('Joués récemment', recents),
          ...groupe('Tous les jeux', app.jeux));
      }
      const champ = h('input', { class: 'champ', type: 'text', inputmode: 'search', enterkeyhint: 'search', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Rechercher un jeu…', 'aria-label': 'Rechercher un jeu', value: requete,
        oninput: () => { requete = champ.value; peindre(); },
        onkeydown: (e) => { if (e.key === 'Enter') champ.blur(); } });
      peindre();

      return [
        entetePage({ retour: 'Tirage au sort', surRetour: () => nav.fermer() }),
        h('main', { class: 'corps-page' },
          h('h1', {}, 'Quel jeu ?'),
          h('p', { class: 'aide' }, depart.equipes ? 'Les équipes tirées seront déjà en place.' : 'Le joueur tiré sera en tête de table.'),
          champ,
          liste),
      ];
    },
  };
}

const PAGES = { tirage: pageTirage, des: pageDes, piece: pagePiece, minuteur: pageMinuteur };
export const pageOutil = (id) => PAGES[id]?.() ?? null;
