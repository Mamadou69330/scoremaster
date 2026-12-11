// Non Merci ! – logique de score. Fonctions pures, testées dans tests/lot-c.test.js ; l'écran est js/ecrans/non-merci.js.
//
// Règle (vérifiée, voir le journal de bord) : 3 à 7 joueurs. 33 cartes de 3 à 35, dont 9 écartées sans être vues :
// 24 cartes sont prises pendant la partie. Jetons au départ : 11 chacun de 3 à 5 joueurs, 9 à 6, 7 à 7.
// Score d'un joueur : la somme de ses cartes, une suite de nombres qui se suivent ne comptant que pour sa plus
// petite carte ; chaque jeton gardé retire 1 point. Le plus petit total gagne. Égalité : victoire partagée.
//
// Détail enregistré : { cartes: { p1: [12, 13, 14] }, jetons: { p1: 9 } }. Une carte n'est qu'à un joueur.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const CARTES_NM = { min: 3, max: 35, enJeu: 24 };
const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const valable = (c) => Number.isInteger(c) && c >= CARTES_NM.min && c <= CARTES_NM.max;
const idsDe = (partie) => partie.participants.map((p) => p.id);

export const nonMerci = {
  id: 'non-merci',
  nom: 'Non Merci !',
  joueurs: [3, 7],

  depart: () => ({ cartes: {}, jetons: {} }),
  jetonsDepart: (nb) => (nb >= 7 ? 7 : nb === 6 ? 9 : 11),

  // Les cartes d'un joueur, triées, sans doublon.
  main: (detail, id) => [...new Set((detail.cartes?.[id] ?? []).filter(valable))].sort((a, b) => a - b),

  // Les cartes regroupées en suites de nombres qui se suivent.
  suites(cartes) {
    const tri = [...new Set(cartes.filter(valable))].sort((a, b) => a - b);
    const groupes = [];
    for (const c of tri) {
      const dernier = groupes[groupes.length - 1];
      if (dernier && dernier[dernier.length - 1] === c - 1) dernier.push(c); else groupes.push([c]);
    }
    return groupes;
  },
  points(cartes) { return this.suites(cartes).reduce((somme, suite) => somme + suite[0], 0); },

  total(detail, id) { return this.points(this.main(detail, id)) - (saisi(detail.jetons?.[id]) ? detail.jetons[id] : 0); },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((id) => [id, this.total(partie.detail, id)])); },

  // À qui est chaque carte : { 12: 'p1', … }.
  proprietaires(detail) {
    const table = {};
    for (const [id, cartes] of Object.entries(detail.cartes ?? {})) for (const c of cartes) if (valable(c)) table[c] = id;
    return table;
  },
  placees(partie) { return idsDe(partie).reduce((n, id) => n + this.main(partie.detail, id).length, 0); },

  // Un toucher sur une carte : elle passe au joueur ; s'il l'avait déjà, elle redevient libre.
  donner(detail, id, carte) {
    if (!valable(carte)) return;
    detail.cartes ??= {};
    const avait = (detail.cartes[id] ?? []).includes(carte);
    for (const autre of Object.keys(detail.cartes)) detail.cartes[autre] = detail.cartes[autre].filter((c) => c !== carte);
    if (!avait) detail.cartes[id] = [...(detail.cartes[id] ?? []), carte].sort((a, b) => a - b);
  },

  jetonsAttendus(partie) { return partie.participants.length * this.jetonsDepart(partie.participants.length); },
  jetonsComptes(partie) { return idsDe(partie).reduce((n, id) => n + (saisi(partie.detail.jetons?.[id]) ? partie.detail.jetons[id] : 0), 0); },
  sansJetons(partie) { return idsDe(partie).filter((id) => !saisi(partie.detail.jetons?.[id])); },

  // Message si la partie ne peut pas être terminée, sinon null.
  blocage(partie) {
    const placees = this.placees(partie);
    const manque = CARTES_NM.enJeu - placees;
    if (manque > 0) return manque > 1 ? `Il manque ${manque} cartes : ${CARTES_NM.enJeu} cartes sont prises pendant une partie.` : `Il manque une carte : ${CARTES_NM.enJeu} cartes sont prises pendant une partie.`;
    if (manque < 0) return `${placees} cartes placées : il n’y en a que ${CARTES_NM.enJeu} en jeu.`;
    const sans = this.sansJetons(partie).length;
    if (sans) return sans > 1 ? `Il manque les jetons de ${sans} joueurs.` : 'Il manque les jetons d’un joueur.';
    const comptes = this.jetonsComptes(partie);
    const attendus = this.jetonsAttendus(partie);
    if (comptes !== attendus) return `Jetons : ${comptes} comptés pour ${attendus} distribués.`;
    return null;
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux(partie);
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'bas');
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Le jeu compte 33 cartes, de 3 à 35. Neuf sont écartées sans être vues : 24 cartes sont prises pendant la partie.',
    'Chaque carte prise vaut son nombre en points. Quand des cartes se suivent (12, 13, 14), seule la plus petite de la suite compte.',
    'Chaque jeton gardé à la fin retire 1 point.',
    'Jetons au départ : 11 chacun de 3 à 5 joueurs, 9 à 6 joueurs, 7 à 7 joueurs. Aucun jeton ne quitte la table : leur total se retrouve à la fin.',
    'Le plus petit total gagne. À égalité, la victoire est partagée.',
  ],
};
