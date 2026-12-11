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
  // « Pavillon noir » : nuit en mer, doublons d'or, rouge du pavillon. Fin de partie : un voilier passe.
  'skull-king': {
    jeu: 'skull-king', fond: '#12151C', surface: '#1F2430', filet: '#3B4354', texte: '#F4ECD8', second: '#B7B09D',
    or: '#F2B632', accent: '#F2B632', plein: '#F2B632', surPlein: '#1A1407', alerte: '#FF8F7A',
    titre: "'Pirata One', 'Bricolage Grotesque', system-ui, serif", graisse: '400',
    fete: 'navire',
  },
  // « Grimoire » : violet de nuit, or des étoiles. Fin de partie : feu d'artifice.
  wizard: {
    jeu: 'wizard', fond: '#1B1540', surface: '#2B2363', filet: '#4D4499', texte: '#F3EEFF', second: '#C0B8EA',
    or: '#F6C445', accent: '#F6C445', plein: '#F6C445', surPlein: '#1B1540', alerte: '#FF9DB0',
    titre: "'Almendra', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'artifice',
  },
  // « Conte » : vert de sous-bois, roux du renard. Fin de partie : chute de feuilles.
  'le-renard-des-bois': {
    jeu: 'le-renard-des-bois', fond: '#16342E', surface: '#21483F', filet: '#3F6F61', texte: '#F6EEDC', second: '#B9CDC0',
    or: '#F5A45C', accent: '#F5A45C', plein: '#F08A3C', surPlein: '#1C1206', alerte: '#FFA08F',
    titre: "'Playfair Display', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'feuilles',
  },
  // « Carnet d'expérience » : papier de laboratoire, encre noire, les quatre couleurs du plateau. Fin de partie : confettis.
  'cat-in-the-box': {
    jeu: 'cat-in-the-box', clair: true, fond: '#F1EADB', surface: '#FFFDF6', filet: '#CFC3A8', texte: '#1D1B1A', second: '#5C5446',
    or: '#B3261E', accent: '#B3261E', plein: '#1D1B1A', surPlein: '#FFFDF6', alerte: '#B3261E',
    titre: "'Kaisei Decol', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'confettis',
  },
  // Lot C de l'étape 7 (maquettes acceptées par Yanis le 11 décembre 2026).
  // « Jetons rouges » : tapis bordeaux, cartes ivoire, jetons rouges. Fin de partie : pluie de pièces.
  'non-merci': {
    jeu: 'non-merci', fond: '#2B0E14', surface: '#43161F', filet: '#7A3040', texte: '#FFF3DF', second: '#E3BFB0',
    or: '#FFC857', accent: '#FFC857', plein: '#FFC857', surPlein: '#2B1500', alerte: '#FFA08F',
    titre: "'Grandstander', 'Bricolage Grotesque', system-ui, sans-serif", graisse: '800',
    fete: 'pieces',
  },
  // « Caméléon » : vert tendre, les sept couleurs des cartes. Fin de partie : confettis.
  coloretto: {
    jeu: 'coloretto', clair: true, fond: '#E9F2D0', surface: '#FBFFF0', filet: '#A9BF7C', texte: '#1E2A12', second: '#4A5936',
    or: '#2B6420', accent: '#2B6420', plein: '#2B6420', surPlein: '#FFFFFF', alerte: '#A3231A',
    titre: "'Bricolage Grotesque', system-ui, sans-serif", graisse: '700',
    fete: 'confettis',
  },
  // « Chapiteau » : orange vif, encre bleu nuit, table ivoire. Fin de partie : le public en liesse.
  // Sur l'orange, seule l'encre bleu nuit se lit : « second » et « alerte » sont donc très sombres ; les gris et le rouge
  // de la maquette ne servent que sur la table ivoire (css/jeux.css).
  scout: {
    jeu: 'scout', clair: true, fond: '#F0683A', surface: '#FFF3E0', filet: '#B9471F', texte: '#1D1B3A', second: '#2A2748',
    or: '#1D1B3A', accent: '#1D1B3A', plein: '#1D1B3A', surPlein: '#FFF3E0', alerte: '#4A0A10',
    titre: "'Alfa Slab One', 'Bricolage Grotesque', system-ui, serif", graisse: '400',
    fete: 'liesse',
  },
  // « Dix phases » : bleu roi, jaune vif, les quatre couleurs des cartes. Fin de partie : feu d'artifice.
  'phase-10': {
    jeu: 'phase-10', fond: '#12276B', surface: '#1D3A8F', filet: '#3D5BBF', texte: '#FFFFFF', second: '#C9D4F5',
    or: '#FFD43B', accent: '#FFD43B', plein: '#FFD43B', surPlein: '#1F1700', alerte: '#FFB3A7',
    titre: "'Grandstander', 'Bricolage Grotesque', system-ui, sans-serif", graisse: '800',
    fete: 'artifice',
  },
  // « Carnet d'expédition » : parchemin, encre sépia, terre cuite. Fin de partie : le soleil se lève sur les dunes.
  'les-cites-perdues': {
    jeu: 'les-cites-perdues', clair: true, fond: '#EDE0C4', surface: '#FAF3E0', filet: '#B9A476', texte: '#2A2118', second: '#5F4F3A',
    or: '#9C3A22', accent: '#9C3A22', plein: '#2A2118', surPlein: '#FAF3E0', alerte: '#A3231A',
    titre: "'Almendra', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'soleil',
  },
};

// Lot C : couleurs fixes des écrans, lisibilité vérifiée dans tests/lot-c.test.js. Mêmes valeurs dans css/jeux.css.
// Les sept couleurs des cartes de Coloretto : [fond, encre].
export const COULEURS_CARTES_COLORETTO = {
  orange: ['#F29A3F', '#1E2A12'], bleu: ['#6DB3F2', '#1E2A12'], marron: ['#8B5A3C', '#FFFFFF'], jaune: ['#F2CB3D', '#1E2A12'],
  gris: ['#A4ADB6', '#1E2A12'], vert: ['#5DBB58', '#1E2A12'], rose: ['#EE86B7', '#1E2A12'],
};
// Les quatre couleurs des cartes de Phase 10, et l'encre qui se lit sur chacune.
export const COULEURS_PHASE10 = { cartes: ['#F4666C', '#63B6FF', '#4CD08A', '#FFD43B'], encre: '#0E1C4D' };
// Les six expéditions des Cités Perdues : [carte posée, encre].
export const COULEURS_EXPEDITIONS = {
  jaune: ['#E3A917', '#2A2118'], bleu: ['#2D6DB5', '#FFFFFF'], blanc: ['#FFFFFF', '#2A2118'],
  vert: ['#2F7A3F', '#FFFFFF'], rouge: ['#B83227', '#FFFFFF'], pourpre: ['#7A4AA0', '#FFFFFF'],
};

// Les quatre couleurs du plateau de Cat in the Box (rouge, bleu, jaune, vert) : décor de l'écran. Mêmes valeurs dans css/jeux.css.
export const COULEURS_CAT = ['#D5433B', '#3A6ED4', '#E5B000', '#3F9A60'];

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
