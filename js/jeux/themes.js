// Thèmes des jeux à écran sur mesure : palette reprise des codes couleurs du jeu, police de titre libre de droits.
// Contrastes vérifiés par calcul (tests/jeux-themes.test.js). Les autres jeux gardent le thème provisoire.
// Un thème évoque le jeu sans le copier : ni logo, ni illustration, ni lettrage de l'éditeur.
import { themeProvisoire, themeDeFiche } from '../socle/theme.js';
import { urlMotif } from './motifs.js';

export const THEMES = {
  // « Cartes sur table » : bleu nuit des cartes négatives ; les scores de manche sont des cartes de couleur.
  skyjo: {
    jeu: 'skyjo', fond: '#1A1E44', surface: '#272C5E', filet: '#434A8F', texte: '#F6F4EC', second: '#BCC1E8',
    or: '#FFD24A', accent: '#FFD24A', plein: '#63D48A', surPlein: '#10203A', alerte: '#FF9A8A',
    titre: "'Grandstander', 'Bricolage Grotesque', system-ui, sans-serif", graisse: '800',
    fete: 'artifice', // fin de partie : feu d'artifice (js/socle/fete.js)
  },
  // « Parchemin » : fond parchemin, encre brune, rouge de bannière.
  'chateau-combo': {
    jeu: 'chateau-combo', clair: true, fond: '#F2DFAE', surface: '#FFF5D6', filet: '#CDAE63', texte: '#2A1A10', second: '#63441F',
    or: '#8E1B1B', accent: '#8E1B1B', plein: '#8E1B1B', surPlein: '#FFF5D6', alerte: '#9E1C12',
    titre: "'Grenze Gotisch', 'Bricolage Grotesque', system-ui, sans-serif", graisse: '700',
    fete: 'liesse', // fin de partie : confettis, villageois et châtelains en liesse
  },
};

// Cartes de score de Skyjo : [fond, encre], du plus froid au plus chaud, comme les cartes du jeu.
export const CARTES_SKYJO = [['#3147C9', '#FFFFFF'], ['#8FD3F4', '#10203A'], ['#63D48A', '#10203A'], ['#FFD24A', '#10203A'], ['#F0685A', '#10203A']];
// Palier d'un score de manche : négatif, zéro, de 1 à 9, de 10 à 19, 20 et plus.
export const palierSkyjo = (points) => (points < 0 ? 0 : points === 0 ? 1 : points < 10 ? 2 : points < 20 ? 3 : 4);

// Sceau de cire de Château Combo : les points saisis sur une carte s'affichent dans un sceau rouge, chiffre gravé clair.
// [reflet, cire, ombre] : le chiffre doit rester lisible sur les trois (tests/jeux-themes.test.js). Mêmes valeurs dans css/jeux.css.
export const SCEAU_CHATEAU = { cire: ['#B5302C', '#9E2020', '#7C1414'], chiffre: '#FFF5D6' };

// Polices de titre embarquées (dossier polices/, licences SIL OFL 1.1) : la fiche d'un jeu en choisit une (theme.police).
// Les chiffres gardent la police commune.
const suite = "'Bricolage Grotesque', system-ui, sans-serif";
export const POLICES = {
  bricolage: { titre: suite, graisse: '700' },                                    // moderne, par défaut
  grandstander: { titre: `'Grandstander', ${suite}`, graisse: '800' },            // rond, familial
  grenze: { titre: `'Grenze Gotisch', ${suite}`, graisse: '700' },                // gothique
  almendra: { titre: `'Almendra', ${suite}`, graisse: '700' },                    // médiéval, fantastique
  'alfa-slab': { titre: `'Alfa Slab One', ${suite}`, graisse: '400' },            // affiche, western, chemin de fer
  playfair: { titre: `'Playfair Display', ${suite}`, graisse: '700' },            // élégant, classique, nature
  kaisei: { titre: `'Kaisei Decol', ${suite}`, graisse: '700' },                  // Asie, délicat
  orbitron: { titre: `'Orbitron', ${suite}`, graisse: '700' },                    // espace, science-fiction
};

// Thème d'un jeu : celui de son écran sur mesure, sinon celui de sa fiche du catalogue (deux couleurs, une police,
// un motif d'en-tête, une scène de fête), sinon le thème provisoire tiré de la couleur de sa tuile.
export function themeDuJeu(jeu) {
  if (Object.hasOwn(THEMES, jeu.id)) return THEMES[jeu.id];
  const fiche = jeu.theme;
  if (!fiche || typeof fiche !== 'object') return themeProvisoire(jeu.couleur);
  const palette = themeDeFiche(fiche);
  const police = Object.hasOwn(POLICES, fiche.police ?? '') ? POLICES[fiche.police] : POLICES.bricolage;
  const motif = urlMotif(fiche.motif, palette.filet);
  return { jeu: jeu.id, ...palette, ...police, ...(fiche.fete ? { fete: fiche.fete } : {}), ...(motif ? { motif } : {}) };
}
