// Les Aventuriers du Rail : logique de score des trois boîtes (jeu de base, Europe, Scandinavie).
// Fonctions pures, testées dans tests/lot-d.test.js ; l'écran, commun aux trois, est js/ecrans/aventuriers-du-rail.js.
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
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const somme = (liste) => (Array.isArray(liste) ? liste : []).reduce((s, v) => s + (saisi(v) ? v : 0), 0);
export const BILLET_MAX = 99;
export const GARES = 3;

function boite({ id, nom, joueurs, bareme, chemin, gares, globe, rappel }) {
  return {
    id, nom, joueurs, bareme,
    aLeChemin: chemin, aLesGares: gares, aLeGlobe: globe,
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
      if (!globe) return [];
      const nb = (idJoueur) => this.billets(partie.detail, idJoueur, 'reussis').length;
      const max = Math.max(0, ...idsDe(partie).map(nb));
      return max ? idsDe(partie).filter((idJoueur) => nb(idJoueur) === max) : [];
    },

    // { piste, reussis, rates, chemin, gares, globe, total }
    decompte(partie, idJoueur) {
      const f = this.feuille(partie.detail, idJoueur);
      const d = {
        piste: saisi(f.piste) ? f.piste : 0,
        reussis: somme(f.reussis),
        rates: somme(f.rates),
        chemin: chemin && f.chemin === true ? 10 : 0,
        gares: gares ? 4 * this.garesGardees(partie.detail, idJoueur) : 0,
        globe: this.globeTrotters(partie).includes(idJoueur) ? 10 : 0,
      };
      return { ...d, total: d.piste + d.reussis - d.rates + d.chemin + d.gares + d.globe };
    },
    total(partie, idJoueur) { return this.decompte(partie, idJoueur).total; },
    totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie, idJoueur)])); },
    sansSaisie(partie) { return idsDe(partie).filter((idJoueur) => !this.saisi(partie.detail, idJoueur)); },

    blocage(partie) {
      const sans = this.sansSaisie(partie).length;
      return sans ? (sans > 1 ? `Il manque le score de piste de ${sans} joueurs.` : 'Il manque le score de piste d’un joueur.') : null;
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = this.totaux(partie);
      // Départage : billets réussis, puis gares gardées (Europe), puis chemin le plus long.
      const departage = Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur,
        this.billets(partie.detail, idJoueur, 'reussis').length * 100 + (gares ? this.garesGardees(partie.detail, idJoueur) * 10 : 0) + (chemin && this.feuille(partie.detail, idJoueur).chemin === true ? 1 : 0)]));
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

export const BOITES_AVENTURIERS = [aventuriers, aventuriersEurope, aventuriersScandinavie];
