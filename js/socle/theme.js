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

// Thème d'un jeu à compteur générique, calculé à partir des deux couleurs de sa fiche du catalogue
// (« fond » : la couleur dominante du jeu ; « accent » : sa couleur vive), en sombre ou en clair (« clair »).
// On ne choisit que ces deux couleurs par jeu ; le reste de la palette en découle, et chaque contraste
// est garanti par le calcul (tests/fiches.test.js) : texte principal à 7 au moins, le reste à 4,5 au moins.
const HEX = /^#[0-9A-Fa-f]{6}$/;
const melange = (hex, cible, part) => ecrire(vers(lire(hex), cible, part));
// Rapproche « couleur » de « cible » (0 = noir, 255 = blanc) jusqu'à ce que « ok » soit vrai.
function jusqua(couleur, cible, ok) {
  for (let part = 0; part <= 1.0001; part += 0.04) {
    const c = melange(couleur, cible, Math.min(1, part));
    if (ok(c)) return c;
  }
  return cible ? '#FFFFFF' : '#000000';
}

export function themeDeFiche({ fond, accent, clair = false } = {}) {
  const base = HEX.test(fond ?? '') ? fond : SECOURS;
  const vif = HEX.test(accent ?? '') ? accent : '#F2C14E';
  if (clair) {
    const texte = melange(base, 0, 0.86);
    // Fond clair teinté ; la surface est plus claire que le fond : c'est sur le fond que les encres sont les moins lisibles.
    const fondClair = jusqua(melange(base, 255, 0.55), 255, (c) => contraste(texte, c) >= 9);
    const sur = (encre) => contraste(encre, fondClair) >= 4.5;
    const or = jusqua(vif, 0, sur);
    const surface = melange(fondClair, 255, 0.6);
    return {
      clair: true, fond: fondClair, surface, filet: melange(fondClair, 0, 0.24), texte,
      second: jusqua(melange(texte, 255, 0.34), 0, sur),
      or, accent: or, plein: or, surPlein: jusqua(surface, 255, (c) => contraste(c, or) >= 4.5),
      alerte: jusqua('#B3261E', 0, sur),
    };
  }
  // Sombre : la surface est plus claire que le fond : c'est sur elle que les encres sont les moins lisibles.
  const surfaceDe = (c) => melange(c, 255, 0.09);
  const fondSombre = jusqua(base, 0, (c) => contraste(TEXTE, surfaceDe(c)) >= 9);
  const surface = surfaceDe(fondSombre);
  const sur = (encre) => contraste(encre, surface) >= 4.5;
  const or = jusqua(vif, 255, sur);
  return {
    fond: fondSombre, surface, filet: jusqua(melange(fondSombre, 255, 0.2), 255, (c) => contraste(c, fondSombre) >= 1.3), texte: TEXTE,
    second: jusqua(melange(base, 255, 0.62), 255, sur),
    or, accent: or, plein: or, surPlein: jusqua(fondSombre, 0, (c) => contraste(c, or) >= 4.5),
    alerte: jusqua('#FF8A7A', 255, sur),
  };
}
