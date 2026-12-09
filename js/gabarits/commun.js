// Gabarit « Score commun » : jeu coopératif, un seul score pour toute la table, comparé au barème du jeu.
// Logique pure, testée dans tests/gabarits-etape6.test.js ; l'écran est js/ecrans/gabarits.js.
//
// Détail enregistré : { regle: { max?, paliers?: [{ min, nom }] }, score: 21 | null }.
// Les paliers sont rangés du plus bas au plus haut ; leurs noms sont écrits avec nos mots, pas ceux de la règle.
import { ErreurSocle } from '../socle/sauvegarde.js';
import { saisi, idsDe } from './regle.js';

export const commun = {
  id: 'commun',
  nom: 'Score commun',

  depart: (regle = {}) => ({ regle, score: null }),

  // Rang du palier atteint dans le barème, ou −1 (pas de score, pas de barème).
  palier(partie) {
    const { regle, score } = partie.detail;
    if (!saisi(score)) return -1;
    let rang = -1;
    (regle?.paliers ?? []).forEach((p, i) => { if (score >= p.min) rang = i; });
    return rang;
  },

  // Texte des bornes de chaque palier : « 0 à 5 », « 25 », « 10 et plus ».
  bornes(regle) {
    const paliers = regle?.paliers ?? [];
    return paliers.map((p, i) => {
      const fin = i + 1 < paliers.length ? paliers[i + 1].min - 1 : regle.max;
      if (!saisi(fin)) return `${p.min} et plus`;
      return fin <= p.min ? String(p.min) : `${p.min} à ${fin}`;
    });
  },

  blocage(partie) {
    const { regle, score } = partie.detail;
    if (!saisi(score)) return 'Saisis le score commun.';
    if (saisi(regle?.max) && score > regle.max) return `Le score ne dépasse pas ${regle.max}.`;
    return null;
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    return { scores: Object.fromEntries(idsDe(partie).map((id) => [id, partie.detail.score])), rangs: {}, vainqueurs: [] };
  },
};
