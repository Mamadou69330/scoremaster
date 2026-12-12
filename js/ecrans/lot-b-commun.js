// Ce que partagent les écrans du lot B de l'étape 7 (Yam's, Qwixx, Très Futé !, King of Tokyo et King of New York) :
// le bouton « Annuler » et sa mémoire des derniers coups, la croix d'une case cochée, le dé dessiné.
// Les onglets de joueurs, l'en-tête et la fin de partie viennent du lot C (js/ecrans/lot-c-commun.js).
import { h, icone, confirmer } from '../ui.js';
import { copie, dessin } from './lot-c-commun.js';

// Mémoire des derniers états d'une feuille, pour « Annuler ». Elle ne dure que le temps de l'écran : après une
// fermeture de l'app, il n'y a plus rien à annuler (les cases se corrigent alors une à une).
export function memoireDesCoups(limite = 60) {
  const pile = [];
  return {
    noter(detail) { pile.push(copie(detail)); if (pile.length > limite) pile.shift(); },
    reprendre() { return pile.pop() ?? null; },
    get vide() { return pile.length === 0; },
  };
}

// Bouton « Annuler » de la barre du bas (flèche de retour, dessinée pour l'app).
const TRACE_ANNULER = 'M9 7L4 12l5 5 M4 12h11a5 5 0 0 1 0 10h-2';
export function boutonAnnuler(agir) {
  const fleche = dessin(`<svg aria-hidden="true" class="trace" width="20" height="20" viewBox="0 0 24 24" stroke-width="2"><path d="${TRACE_ANNULER}"/></svg>`);
  return h('button', { class: 'bouton-contour grand lb-annuler', type: 'button', onclick: agir }, fleche, 'Annuler');
}

// Grande croix d'une case cochée : elle couvre la case, le nombre reste deviné dessous.
export const croix = (trait = 3) => dessin(`<svg aria-hidden="true" class="lb-croix" viewBox="0 0 24 24" preserveAspectRatio="none"><path d="M6 5.5l12 13 M18 5.5l-12 13" stroke-width="${trait}"/></svg>`);

// Un dé dessiné, face de 1 à 6.
const POINTS = {
  1: [[12, 12]], 2: [[7.5, 7.5], [16.5, 16.5]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7.5, 7.5], [16.5, 7.5], [7.5, 16.5], [16.5, 16.5]],
  5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7.5, 6.5], [16.5, 6.5], [7.5, 12], [16.5, 12], [7.5, 17.5], [16.5, 17.5]],
};
export const de = (face, taille = 24) => dessin(`<svg aria-hidden="true" class="lb-de" width="${taille}" height="${taille}" viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="5.5"/>${
  (POINTS[face] ?? []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1"/>`).join('')}</svg>`);

// « Terminer » avant que la fin de partie soit atteinte : on demande confirmation.
export const terminerAvantLaFin = (texte) => confirmer({ titre: 'Terminer avant la fin ?', texte, action: 'Terminer', danger: false });

export { icone };
