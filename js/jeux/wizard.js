// Wizard – logique de score. Fonctions pures, testées dans tests/lot-a.test.js ; l'écran est js/ecrans/wizard.js.
//
// Règle (édition 2024, vérifiée, voir le journal de bord) : 3 à 6 joueurs, 60 cartes. La manche n se joue à n cartes,
// jusqu'à épuisement du paquet : 20 manches à 3, 15 à 4, 12 à 5, 10 à 6. Pari tenu : 20 points, plus 10 par pli gagné.
// Pari manqué : 10 points de moins par pli d'écart. Le plus grand total gagne ; égalité : victoire partagée.
//
// Décision de Yanis (10 décembre 2026) : paris libres, sans la contrainte du dernier parieur. L'écran affiche
// le total des paris à côté du nombre de plis, à titre d'information.
import { jeuDePlis } from './plis.js';

const CARTES = 60;

export const wizard = jeuDePlis({
  id: 'wizard',
  nom: 'Wizard',
  joueurs: [3, 6],
  nbManches: (nbParticipants) => Math.max(1, Math.floor(CARTES / Math.max(1, nbParticipants))),
  mancheVide: () => ({ paris: {}, plis: {} }),

  points: ({ pari, plis }) => (pari === plis ? 20 + 10 * plis : -10 * Math.abs(plis - pari)),

  rappel: [
    'La première manche se joue à une carte, la suivante à deux, et ainsi de suite jusqu’à distribuer tout le paquet : 20 manches à trois joueurs, 15 à quatre, 12 à cinq, 10 à six.',
    'Chacun parie le nombre de plis qu’il pense gagner. Les paris sont libres : leur total peut égaler le nombre de plis.',
    'Pari tenu : 20 points, plus 10 par pli gagné. Un pari de zéro tenu vaut donc 20 points.',
    'Pari manqué : 10 points de moins par pli d’écart, en plus comme en moins.',
    'Le plus grand total gagne ; à égalité, la victoire est partagée.',
  ],
});
