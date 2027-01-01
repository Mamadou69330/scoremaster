// Pavé numérique intégré : la saisie est une chaîne (« », « - », « -12 », « 104 »).
// Fonctions pures, testées dans tests/classement.test.js.

const CHIFFRES_MAX = 5;

// « chiffresMax » : le nombre de chiffres permis, quand un jeu en demande plus de cinq (un total dépensé de QE).
export function appuyer(saisie, touche, chiffresMax = CHIFFRES_MAX) {
  const negatif = saisie.startsWith('-');
  const chiffres = negatif ? saisie.slice(1) : saisie;
  if (touche === '-') return negatif ? chiffres : `-${chiffres}`;
  if (touche === 'effacer') return saisie.slice(0, -1);
  if (!/^[0-9]$/.test(touche)) return saisie;
  if (chiffres === '0') return (negatif ? '-' : '') + touche;
  if (chiffres.length >= chiffresMax) return saisie;
  return saisie + touche;
}

// Nombre saisi, ou null tant qu'aucun chiffre n'est entré.
export function valeur(saisie) {
  if (saisie === '' || saisie === '-') return null;
  const n = Number(saisie);
  return Object.is(n, -0) ? 0 : n;
}

export const versSaisie = (nombre) => (nombre === null || nombre === undefined ? '' : String(nombre));
