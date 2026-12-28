// Les Aventuriers du Rail : logique de score des huit boîtes (jeu de base, Europe, Scandinavie, puis, à l'étape 12,
// Märklin, Autour du Monde, Londres, New York et Allemagne).
// Fonctions pures, testées dans tests/lot-d.test.js et tests/etape-12.test.js ; l'écran, commun à toutes, est js/ecrans/aventuriers-du-rail.js.
//
// Règles (vérifiées, voir le journal de bord). Pendant la partie, chaque route posée fait avancer le pion sur la
// piste du plateau : 1, 2, 4, 7, 10, 15 points pour 1 à 6 wagons (Europe : 15 pour 6 et 21 pour 8 ; Scandinavie : 27 pour 9).
// À la fin : chaque billet réussi ajoute sa valeur, chaque billet raté la retire.
// - Jeu de base (2 à 5 joueurs) : 10 points pour le chemin le plus long, à tous les joueurs à égalité.
// - Europe (2 à 5) : de même (« Express européen »), et 4 points par gare gardée (trois gares par joueur).
// - Scandinavie (2 ou 3) : pas de chemin le plus long ; 10 points de Globe-trotter au joueur qui a réussi le plus
//   de billets, à tous les joueurs à égalité (personne si aucun billet n'est réussi).
// Égalité finale : le plus de billets réussis, puis (Europe) le plus de gares gardées, puis le chemin le plus long.
// Saisie (décision de Yanis, 11 décembre 2026) : le score de la piste, puis le décompte final ; un recompte des routes
// par longueur reste possible si un score de piste paraît faux.
//
// Détail enregistré : { feuilles: { p1: { piste: 87, reussis: [12, 9, 20], rates: [8], chemin: true, gares: 3, routes: { 3: 2 } } } }.
// « gares » : les gares gardées (3 tant que rien n'est saisi). « routes » : le dernier recompte, pour mémoire.
//
// Boîtes de l'étape 12 (règles lues à l'étape 11, adresses dans le registre de l'extension) :
// - « extras » : des compteurs en plus sur la feuille, écrits comme les lignes d'une recette (js/gabarits/recette.js),
//   rangés dans feuilles.<id>.extras = { port1: 1 }. Ports d'Autour du Monde (20, 30 ou 40 points selon le nombre de
//   billets réussis qui les citent, 4 de moins par port non construit, trois ports par joueur), quartiers de Londres
//   (en points), attractions de New York (1 point), voyageurs d'Allemagne (20 et 10 par couleur, entre les joueurs).
//   Un compteur peut porter un nom « court » pour la feuille ; « titreExtras » : [titre, précision] du rang.
// - « globe » peut valoir 15 (Allemagne) ; « sansPiste » : pas de piste sur le plateau, les trajets se comptent par
//   longueur (New York) ; « recompte: false » quand la piste porte autre chose que les trajets (marchandises de
//   Märklin, pièces échangées d'Autour du Monde) ; « pieces » : le nom des wagons de la boîte.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';
import { pointsLigne } from '../gabarits/recette.js';

const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const somme = (liste) => (Array.isArray(liste) ? liste : []).reduce((s, v) => s + (saisi(v) ? v : 0), 0);
export const BILLET_MAX = 99;
export const GARES = 3;

function boite({ id, nom, joueurs, bareme, chemin, gares, globe, rappel, extras = [], titreExtras = null, plafonds = [], sansPiste = false, recompte = true, pieces = ['wagon', 'wagons'], departageExtras = false }) {
  const valeurGlobe = globe === true ? 10 : (saisi(globe) ? globe : 0);
  return {
    id, nom, joueurs, bareme, extras, titreExtras, sansPiste, recompte, pieces, valeurGlobe,
    aLeChemin: chemin, aLesGares: gares, aLeGlobe: valeurGlobe > 0,
    longueurs: Object.keys(bareme).map(Number),

    depart: () => ({ feuilles: {} }),
    feuille: (detail, idJoueur) => detail.feuilles?.[idJoueur] ?? {},
    saisi(detail, idJoueur) { return saisi(this.feuille(detail, idJoueur).piste); },
    billets(detail, idJoueur, sorte) { const liste = this.feuille(detail, idJoueur)[sorte]; return Array.isArray(liste) ? liste.filter(saisi) : []; },
    garesGardees(detail, idJoueur) { const g = this.feuille(detail, idJoueur).gares; return saisi(g) ? Math.max(0, Math.min(GARES, g)) : GARES; },

    // Points d'un recompte des routes : { longueur: nombre de routes }.
    pointsRoutes(routes) { return this.longueurs.reduce((s, l) => s + (saisi(routes?.[l]) ? routes[l] : 0) * bareme[l], 0); },

    // Joueurs qui ont réussi le plus de billets (Globe-trotter) : personne si aucun billet n'est réussi.
    globeTrotters(partie) {
      if (!valeurGlobe) return [];
      const nb = (idJoueur) => this.billets(partie.detail, idJoueur, 'reussis').length;
      const max = Math.max(0, ...idsDe(partie).map(nb));
      return max ? idsDe(partie).filter((idJoueur) => nb(idJoueur) === max) : [];
    },

    // Compteurs en plus de la boîte : valeur saisie (0 par défaut), points de chacun, changement d'un pas.
    extra(detail, idJoueur, idExtra) { const n = this.feuille(detail, idJoueur).extras?.[idExtra]; return saisi(n) ? n : 0; },
    pointsExtras(partie, idJoueur) {
      const ids = idsDe(partie);
      const valeurs = Object.fromEntries(extras.map((e) => [e.id, Object.fromEntries(ids.map((j) => [j, this.extra(partie.detail, j, e.id)]))]));
      return Object.fromEntries(extras.map((e) => [e.id, pointsLigne(e, valeurs, idJoueur, ids) ?? 0]));
    },
    // Message si le pas est refusé (sous zéro, au-delà du maximum de la ligne ou d'un plafond commun), sinon null.
    refusExtra(detail, idJoueur, idExtra, delta) {
      const e = extras.find((x) => x.id === idExtra);
      const n = this.extra(detail, idJoueur, idExtra) + delta;
      if (!e || n < 0) return '';
      if (saisi(e.max) && n > e.max) return `Pas plus de ${e.max}.`;
      for (const p of plafonds) {
        if (delta > 0 && p.ids.includes(idExtra) && p.ids.reduce((s, x) => s + this.extra(detail, idJoueur, x), 0) + delta > p.max) return p.refus;
      }
      return null;
    },
    // Rend la nouvelle valeur, ou null si le pas est refusé.
    changerExtra(detail, idJoueur, idExtra, delta) {
      if (this.refusExtra(detail, idJoueur, idExtra, delta) !== null) return null;
      const f = ((detail.feuilles ??= {})[idJoueur] ??= {});
      const n = this.extra(detail, idJoueur, idExtra) + delta;
      (f.extras ??= {})[idExtra] = n;
      return n;
    },

    // { piste, reussis, rates, chemin, gares, globe, total } ; « extras » en plus pour une boîte qui en a.
    decompte(partie, idJoueur) {
      const f = this.feuille(partie.detail, idJoueur);
      const d = {
        piste: saisi(f.piste) ? f.piste : 0,
        reussis: somme(f.reussis),
        rates: somme(f.rates),
        chemin: chemin && f.chemin === true ? 10 : 0,
        gares: gares ? 4 * this.garesGardees(partie.detail, idJoueur) : 0,
        globe: this.globeTrotters(partie).includes(idJoueur) ? valeurGlobe : 0,
      };
      if (extras.length) d.extras = Object.values(this.pointsExtras(partie, idJoueur)).reduce((s, v) => s + v, 0);
      return { ...d, total: d.piste + d.reussis - d.rates + d.chemin + d.gares + d.globe + (d.extras ?? 0) };
    },
    total(partie, idJoueur) { return this.decompte(partie, idJoueur).total; },
    totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie, idJoueur)])); },
    sansSaisie(partie) { return idsDe(partie).filter((idJoueur) => !this.saisi(partie.detail, idJoueur)); },

    blocage(partie) {
      const sans = this.sansSaisie(partie).length;
      const quoi = sansPiste ? 'les trajets' : 'le score de piste';
      return sans ? (sans > 1 ? `Il manque ${quoi} de ${sans} joueurs.` : `Il manque ${quoi} d’un joueur.`) : null;
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = this.totaux(partie);
      // Départage : billets réussis, puis gares gardées (Europe), puis chemin le plus long ; en Allemagne, puis le plus de voyageurs.
      const departage = Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur,
        this.billets(partie.detail, idJoueur, 'reussis').length * 1000 + (gares ? this.garesGardees(partie.detail, idJoueur) * 10 : 0) + (chemin && this.feuille(partie.detail, idJoueur).chemin === true ? 1 : 0)
          + (departageExtras ? extras.reduce((s, e) => s + this.extra(partie.detail, idJoueur, e.id), 0) : 0)]));
      const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', departage);
      return { scores, rangs, vainqueurs };
    },

    rappel,
  };
}

const BASE = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15 };
const COMMUN = [
  'Pendant la partie, chaque route posée fait avancer ton pion sur la piste du plateau. À la fin, tape le score de la piste.',
  'Chaque billet réussi ajoute sa valeur ; chaque billet raté la retire. Saisis-les un par un : l’app compte aussi le nombre de billets réussis.',
];
const RECOMPTE = 'Un score de piste paraît faux ? Le menu propose de recompter les routes par longueur.';

export const aventuriers = boite({
  id: 'les-aventuriers-du-rail', nom: 'Les Aventuriers du Rail', joueurs: [2, 5], bareme: BASE, chemin: true, gares: false, globe: false,
  rappel: [
    ...COMMUN,
    'Routes : 1 wagon vaut 1 point, 2 wagons 2, 3 wagons 4, 4 wagons 7, 5 wagons 10, 6 wagons 15.',
    'Le chemin continu le plus long rapporte 10 points, à tous les joueurs à égalité.',
    RECOMPTE,
    'Le plus grand total gagne. À égalité, le plus de billets réussis l’emporte, puis le chemin le plus long ; sinon la victoire est partagée.',
  ],
});

export const aventuriersEurope = boite({
  id: 'les-aventuriers-du-rail-europe', nom: 'Les Aventuriers du Rail : Europe', joueurs: [2, 5], bareme: { 1: 1, 2: 2, 3: 4, 4: 7, 6: 15, 8: 21 }, chemin: true, gares: true, globe: false,
  rappel: [
    ...COMMUN,
    'Routes : 1 wagon vaut 1 point, 2 wagons 2, 3 wagons 4, 4 wagons 7, 6 wagons 15, 8 wagons 21.',
    'Chaque gare gardée en réserve vaut 4 points : tu en as trois au départ.',
    'L’Express européen, le chemin continu le plus long, rapporte 10 points, à tous les joueurs à égalité.',
    RECOMPTE,
    'Le plus grand total gagne. À égalité, le plus de billets réussis l’emporte, puis le plus de gares gardées, puis le chemin le plus long.',
  ],
});

export const aventuriersScandinavie = boite({
  id: 'les-aventuriers-du-rail-scandinavie', nom: 'Les Aventuriers du Rail : Scandinavie', joueurs: [2, 3], bareme: { ...BASE, 9: 27 }, chemin: false, gares: false, globe: true,
  rappel: [
    ...COMMUN,
    'Routes : 1 wagon vaut 1 point, 2 wagons 2, 3 wagons 4, 4 wagons 7, 5 wagons 10, 6 wagons 15, et la route de 9 wagons 27.',
    'Pas de bonus du chemin le plus long. Le Globe-trotter rapporte 10 points au joueur qui a réussi le plus de billets, à tous les joueurs à égalité : l’app le donne seule.',
    RECOMPTE,
    'Le plus grand total gagne. À égalité, le plus de billets réussis l’emporte ; sinon la victoire est partagée.',
  ],
});

// --- Boîtes de l'étape 12 ---

const GLOBE = (points) => `Le Globe-trotter rapporte ${points} points au joueur qui a réussi le plus de billets, à tous les joueurs à égalité : l’app le donne seule.`;

export const aventuriersMarklin = boite({
  id: 'les-aventuriers-du-rail-marklin', nom: 'Les Aventuriers du Rail : Märklin', joueurs: [2, 5], bareme: { ...BASE, 7: 18 }, chemin: false, gares: false, globe: 10, recompte: false,
  rappel: [
    'La partie s’arrête quand un joueur n’a plus que 0, 1 ou 2 wagons à la fin de son tour : chacun joue un dernier tour.',
    'La piste du plateau porte les routes (1, 2, 4, 7, 10, 15 et 18 points de 1 à 7 wagons) et les jetons Marchandise ramassés par tes passagers. À la fin, tape le score de la piste.',
    COMMUN[1],
    `Pas de bonus du chemin le plus long. ${GLOBE(10)}`,
    'Le plus grand total gagne. À égalité, le plus de billets réussis l’emporte, puis le plus de jetons Marchandise (à comparer sur la table).',
  ],
});

export const aventuriersMonde = boite({
  id: 'les-aventuriers-du-rail-autour-du-monde', nom: 'Les Aventuriers du Rail : Autour du Monde', joueurs: [2, 5], bareme: { ...BASE, 7: 18, 8: 21 }, chemin: false, gares: false, globe: false, recompte: false, pieces: ['pièce', 'pièces'],
  extras: [
    { id: 'port1', nom: 'Ports sur 1 billet', sous: '20 points chacun', calcul: { type: 'fois', valeur: 20 }, max: 3 },
    { id: 'port2', nom: 'Ports sur 2 billets', sous: '30 points chacun', calcul: { type: 'fois', valeur: 30 }, max: 3 },
    { id: 'port3', nom: 'Ports sur 3 billets ou plus', sous: '40 points chacun', calcul: { type: 'fois', valeur: 40 }, max: 3 },
    { id: 'port-non', nom: 'Ports non construits', sous: '4 points de moins chacun', calcul: { type: 'fois', valeur: 4 }, moins: true, max: 3 },
  ],
  plafonds: [{ ids: ['port1', 'port2', 'port3', 'port-non'], max: 3, refus: 'Trois ports par joueur.' }],
  rappel: [
    'Règle de la carte du Monde. La partie s’arrête quand un joueur n’a plus que six pièces (wagons et bateaux) ou moins : chacun, lui compris, joue encore deux tours.',
    'La piste du plateau porte les routes (1, 2, 4, 7, 10, 15, 18 et 21 points de 1 à 8 pièces), moins 1 point par pièce échangée. À la fin, tape le score de la piste.',
    `${COMMUN[1]} Un billet Tour vaut plus si l’ordre de ses villes est respecté.`,
    'Chaque port construit vaut 20, 30 ou 40 points selon qu’il figure sur 1, 2, ou 3 billets réussis et plus ; un port resté en réserve coûte 4 points. Tu as trois ports.',
    'Pas de bonus du chemin le plus long. Sur la carte des Grands Lacs, vérifie les valeurs dans le livret.',
    'Le plus grand total gagne. À égalité, le plus de billets réussis l’emporte ; sinon la victoire est partagée.',
  ],
});

export const aventuriersLondres = boite({
  id: 'les-aventuriers-du-rail-londres', nom: 'Les Aventuriers du Rail : Londres', joueurs: [2, 4], bareme: { 1: 1, 2: 2, 3: 4, 4: 7 }, chemin: false, gares: false, globe: false, pieces: ['bus', 'bus'],
  extras: [{ id: 'quartiers', nom: 'Quartiers reliés', sous: 'Le chiffre inscrit sur leurs lieux', max: 30 }],
  rappel: [
    'La partie s’arrête quand un joueur n’a plus que deux bus ou moins : chacun, lui compris, joue encore un tour.',
    COMMUN[0],
    COMMUN[1],
    'Trajets : 1 bus vaut 1 point, 2 bus 2, 3 bus 4, 4 bus 7.',
    'Quartiers : un quartier dont tous les lieux sont reliés entre eux par tes bus rapporte le chiffre inscrit sur ces lieux. Additionne tes quartiers.',
    RECOMPTE,
    'Le plus grand total gagne. À égalité, le plus de billets réussis l’emporte ; sinon la victoire est partagée.',
  ],
});

export const aventuriersNewYork = boite({
  id: 'les-aventuriers-du-rail-new-york', nom: 'Les Aventuriers du Rail : New York', joueurs: [2, 4], bareme: { 1: 1, 2: 2, 3: 4, 4: 7 }, chemin: false, gares: false, globe: false, sansPiste: true, pieces: ['taxi', 'taxis'],
  extras: [{ id: 'attractions', nom: 'Attractions touristiques', sous: '1 point par lieu que touche un de tes trajets', calcul: { type: 'fois', valeur: 1 }, max: 20 }],
  rappel: [
    'La partie s’arrête quand un joueur n’a plus que deux taxis ou moins : chacun, lui compris, joue encore un tour.',
    'Il n’y a pas de piste sur le plateau : compte tes trajets par longueur, l’app donne 1, 2, 4 et 7 points de 1 à 4 taxis.',
    COMMUN[1],
    'Attractions : 1 point par lieu touristique que touche au moins un de tes trajets.',
    'Le plus grand total gagne. À égalité, le plus de billets réussis l’emporte ; sinon la victoire est partagée.',
  ],
});

const VOYAGEURS = { type: 'majorite', points: [20, 10], egalite: 'plein' };
export const aventuriersAllemagne = boite({
  id: 'les-aventuriers-du-rail-allemagne', nom: 'Les Aventuriers du Rail : Allemagne', joueurs: [2, 5], bareme: { ...BASE, 7: 18 }, chemin: false, gares: false, globe: 15, departageExtras: true,
  extras: [['rouges', '#C4302A'], ['verts', '#2F8A4A'], ['bleus', '#2F6FC4'], ['jaunes', '#E8B820'], ['noirs', '#2A2118'], ['blancs', '#FFFDF4']]
    .map(([id, couleur]) => ({ id, nom: `Voyageurs ${id}`, court: id[0].toUpperCase() + id.slice(1), couleur, calcul: VOYAGEURS, max: 20 })),
  titreExtras: ['Voyageurs', '20 points au premier de chaque couleur, 10 au deuxième'],
  rappel: [
    'La partie s’arrête quand un joueur n’a plus que 0, 1 ou 2 wagons à la fin de son tour : chacun, lui compris, joue un dernier tour.',
    COMMUN[0],
    COMMUN[1],
    'Routes : 1, 2, 4, 7, 10, 15 et 18 points de 1 à 7 wagons.',
    `Pas de bonus du chemin le plus long. ${GLOBE(15)}`,
    'Voyageurs : compte tes voyageurs de chaque couleur. Dans chaque couleur, 20 points à qui en a le plus et 10 au deuxième ; des premiers à égalité prennent 20 chacun et il n’y a pas de deuxième ; des deuxièmes à égalité prennent 10 chacun. L’app les donne seule.',
    RECOMPTE,
    'Le plus grand total gagne. À égalité, le plus de billets réussis l’emporte, puis le plus de voyageurs ; sinon la victoire est partagée.',
  ],
});

export const BOITES_AVENTURIERS = [aventuriers, aventuriersEurope, aventuriersScandinavie, aventuriersMarklin, aventuriersMonde, aventuriersLondres, aventuriersNewYork, aventuriersAllemagne];
