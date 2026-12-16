// Gabarit « Feuille à catégories » : le bloc de score du jeu, une ligne par catégorie, une colonne par
// participant, le total calculé par l'app. Les lignes viennent de la règle du jeu (catalogue).
// Logique pure, testée dans tests/gabarits-etape6.test.js ; l'écran est js/ecrans/gabarits.js.
//
// Détail enregistré : { regle: { lignes: [{ id, nom, moins? }] }, cases: { idLigne: { p1: 38 } } }.
// Une case vide compte zéro ; un participant sans aucune case remplie empêche de terminer (oubli probable).
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';
import { saisi, idsDe, sommeLignes } from './regle.js';

export const categories = {
  id: 'categories',
  nom: 'Feuille à catégories',

  depart: (regle = {}) => ({ regle, cases: {} }),

  totaux(partie) {
    const { regle, cases } = partie.detail;
    return Object.fromEntries(idsDe(partie).map((id) => [id, sommeLignes(regle?.lignes, cases, id, idsDe(partie))]));
  },

  blocage(partie) {
    const cases = Object.values(partie.detail.cases ?? {});
    const sans = idsDe(partie).filter((id) => !cases.some((ligne) => saisi(ligne[id]))).length;
    if (!sans) return null;
    return sans > 1 ? `${sans} joueurs n’ont encore aucun point saisi.` : 'Un joueur n’a encore aucun point saisi.';
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux(partie);
    const { rangs, vainqueurs } = classer(partie.participants, scores, partie.sens);
    return { scores, rangs, vainqueurs };
  },
};
