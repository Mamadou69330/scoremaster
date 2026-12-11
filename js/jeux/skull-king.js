// Skull King – logique de score. Fonctions pures, testées dans tests/lot-a.test.js ; l'écran est js/ecrans/skull-king.js.
//
// Règle (édition 2022, vérifiée sur la règle française et la règle de l'éditeur, voir le journal de bord) :
// 10 manches, la manche n se joue à n cartes. Pari d'au moins un pli tenu : 20 points par pli ; manqué : 10 points
// de moins par pli d'écart. Pari de zéro tenu : 10 points par carte de la manche ; manqué : autant en moins.
// Bonus, seulement si le pari est tenu : 14 de couleur 10, 14 noir 20, sirène prise par un pirate 20,
// pirate pris par le Skull King 30, Skull King pris par une sirène 40. Pas de départage : victoire partagée.
//
// Décision de Yanis (10 décembre 2026) : ce barème seul. Ni Butin, ni Kraken, ni Baleine blanche, ni score
// « Canaille », ni formats raccourcis. Sans Kraken, le total des plis d'une manche est toujours son nombre de cartes.
import { jeuDePlis } from './plis.js';

// Les cinq bonus, dans l'ordre de l'écran : points de chaque prise et nombre de prises possibles dans une manche
// (trois 14 de couleur, un 14 noir, deux sirènes, cinq pirates et la Tigresse jouée en pirate, un Skull King).
export const BONUS_SKULL = [
  { id: 'c14', nom: '14 couleur', points: 10, max: 3 },
  { id: 'n14', nom: '14 noir', points: 20, max: 1 },
  { id: 'sirene', nom: 'Sirène', points: 20, max: 2 },
  { id: 'pirate', nom: 'Pirate', points: 30, max: 6 },
  { id: 'skull', nom: 'Skull King', points: 40, max: 1 },
];

const compte = (n, max) => (Number.isInteger(n) && n > 0 ? Math.min(n, max) : 0);
const bonus = (prises = {}) => BONUS_SKULL.reduce((total, b) => total + compte(prises?.[b.id], b.max) * b.points, 0);

export const skullKing = jeuDePlis({
  id: 'skull-king',
  nom: 'Skull King',
  joueurs: [2, 8],
  nbManches: () => 10,
  mancheVide: () => ({ paris: {}, plis: {}, bonus: {} }),

  bonus,

  points({ pari, plis, cartes, bonus: prises }) {
    if (pari === 0) return plis === 0 ? 10 * cartes : -10 * cartes;
    if (pari !== plis) return -10 * Math.abs(plis - pari);
    return 20 * pari + bonus(prises);
  },

  rappel: [
    'Dix manches : la première se joue à une carte, la dixième à dix. Chacun parie le nombre de plis qu’il pense gagner, puis on note les plis gagnés.',
    'Pari tenu : 20 points par pli. Pari manqué : 10 points de moins par pli d’écart, en plus comme en moins.',
    'Pari de zéro tenu : 10 points par carte de la manche. Manqué : autant de points en moins.',
    'Bonus, seulement si le pari est tenu : 10 par 14 de couleur dans ses plis, 20 pour le 14 noir, 20 par sirène prise par un pirate, 30 par pirate pris par le Skull King, 40 pour le Skull King pris par une sirène.',
    'Barème de l’édition 2022, sans Butin, Kraken ni Baleine blanche. Le plus grand total gagne ; à égalité, la victoire est partagée.',
  ],
});
