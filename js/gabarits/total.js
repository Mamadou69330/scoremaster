// Gabarit « Total de fin de partie » : un nombre par participant, saisi une fois, à la fin.
// Logique pure, testée dans tests/gabarits.test.js ; l'écran qui s'en sert est js/ecrans/comptage.js.
//
// À l'étape 3, ce gabarit sert de compteur d'essai sur tous les jeux, le temps que leurs vrais
// compteurs arrivent (étapes 5 à 7). Détail enregistré : { scores: { p1: 41, … } }, ou
// { scores: { commun: 21 } } pour un jeu coopératif.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

const saisi = (x) => typeof x === 'number' && Number.isFinite(x);

export const total = {
  id: 'total',
  nom: 'Total de fin de partie',

  depart: () => ({ scores: {} }),

  // Lignes de saisie : une par participant, ou une seule pour un score commun.
  lignes: (partie) => (partie.sens === 'commun' ? [{ id: 'commun' }] : partie.participants.map((p) => ({ id: p.id }))),

  manquants(partie) {
    return this.lignes(partie).filter((l) => !saisi(partie.detail.scores?.[l.id])).length;
  },

  resultat(partie) {
    if (this.manquants(partie)) throw new ErreurSocle('scores-manquants', 'Tous les scores ne sont pas saisis.');
    const s = partie.detail.scores;
    const scores = Object.fromEntries(partie.participants.map((p) => [p.id, partie.sens === 'commun' ? s.commun : s[p.id]]));
    const { rangs, vainqueurs } = classer(partie.participants, scores, partie.sens);
    return { scores, rangs, vainqueurs };
  },
};
