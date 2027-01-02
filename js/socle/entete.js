// Le titre et le motif d'un en-tête de jeu : de combien le motif doit s'effacer quand le titre vient sur lui.
// Fonction pure, testée dans tests/entete.test.js ; la mesure à l'écran est dans js/ecrans/entete.js.
export const MOTIF = 112; // largeur du motif, collé au bord droit (css/jeux.css, .entete-jeu::after)
export const MARGE = 6; // blanc gardé entre la fin du titre et le motif

// « droite » : le bord droit du texte du titre ; « largeur » : celle de l'écran. Rend la part cachée du motif, en points.
export const motifCache = (droite, largeur) => Math.min(MOTIF, Math.max(0, Math.ceil(droite - (largeur - MOTIF) + MARGE)));
