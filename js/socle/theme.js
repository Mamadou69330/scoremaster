// Couleurs calculées : contraste, thème provisoire d'un jeu, couleurs de joueurs.
// Fonctions pures, testées dans tests/dates.test.js.
//
// Thème provisoire : en attendant le vrai thème de chaque jeu (étapes 5 à 7), l'écran de comptage
// et la fin de partie prennent une version sombre de la couleur de la tuile.

const SECOURS = '#4A4038';
const TEXTE = '#F4F1E8';

// Couleurs proposées pour un joueur : assez claires pour porter une initiale bleu nuit (#0B1F45).
export const COULEURS_JOUEURS = [
  '#4C9BF0', '#F0B24A', '#4CC79A', '#F07A95', '#B79CF2', '#F28B5B',
  '#5CD0E0', '#E6D15A', '#F2A0D0', '#9BD15A', '#D9D4C7', '#C9A37A',
];

const lire = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const ecrire = (rvb) => '#' + rvb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const vers = (rvb, cible, part) => rvb.map((v) => v + (cible - v) * part);

function luminance(hex) {
  const [r, v, b] = lire(hex).map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
}

// Rapport de contraste entre deux couleurs « #RRGGBB » (de 1 à 21).
export function contraste(a, b) {
  const [clair, sombre] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (clair + 0.05) / (sombre + 0.05);
}

export function themeProvisoire(couleur) {
  const base = lire(/^#[0-9A-Fa-f]{6}$/.test(couleur) ? couleur : SECOURS);
  // On assombrit la couleur jusqu'à ce que les deux textes soient lisibles sur le fond et sur les surfaces.
  for (let ombre = 0.53; ombre <= 0.96; ombre += 0.04) {
    const fond = ecrire(vers(base, 0, ombre));
    const surface = ecrire(vers(base, 0, ombre - 0.18));
    const filet = ecrire(vers(base, 0, ombre - 0.34));
    for (const clarte of [0.68, 0.78, 0.88]) {
      const second = ecrire(vers(base, 255, clarte));
      if (contraste(TEXTE, surface) >= 7 && contraste(second, surface) >= 4.5) {
        return { fond, surface, filet, texte: TEXTE, second, or: '#F2C14E' };
      }
    }
  }
  return { fond: '#101010', surface: '#1E1E1E', filet: '#3A3A3A', texte: TEXTE, second: '#C8C8C8', or: '#F2C14E' };
}
