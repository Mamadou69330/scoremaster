// Gabarit « Course à un seuil » : le premier à N points l'emporte. Un compteur par participant,
// des boutons + et − ; l'app signale quand le seuil est atteint, les joueurs décident de terminer.
// Pour un grand seuil (500, 10 000…), le jeu prend le gabarit « piste » avec un seuil dans sa règle.
// Logique pure, testée dans tests/gabarits-etape6.test.js ; l'écran est js/ecrans/gabarits.js.
//
// Détail enregistré : { regle: { seuil }, points: { p1: 7, … } }.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';
import { saisi, idsDe } from './regle.js';

export const seuil = {
  id: 'seuil',
  nom: 'Course à un seuil',

  depart: (regle = {}) => ({ regle, points: {} }),

  points(partie) {
    return Object.fromEntries(idsDe(partie).map((id) => [id, saisi(partie.detail.points?.[id]) ? partie.detail.points[id] : 0]));
  },

  // Points d'un participant après un pas (+1 ou −1) : jamais sous zéro.
  apres(partie, id, pas) {
    return Math.max(0, this.points(partie)[id] + pas);
  },

  // Participants qui ont atteint le seuil.
  atteint(partie) {
    const n = partie.detail.regle?.seuil;
    if (!saisi(n)) return [];
    const points = this.points(partie);
    return idsDe(partie).filter((id) => points[id] >= n);
  },

  blocage(partie) {
    return Object.values(this.points(partie)).some((v) => v !== 0) ? null : 'Aucun point n’est encore marqué.';
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.points(partie);
    const { rangs, vainqueurs } = classer(partie.participants, scores, partie.sens);
    return { scores, rangs, vainqueurs };
  },
};
