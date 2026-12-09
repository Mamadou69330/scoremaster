// Thèmes des jeux à écran sur mesure : palette reprise des codes couleurs du jeu, police de titre libre de droits.
// Contrastes vérifiés par calcul (tests/jeux-themes.test.js). Les autres jeux gardent le thème provisoire.
// Un thème évoque le jeu sans le copier : ni logo, ni illustration, ni lettrage de l'éditeur.
import { themeProvisoire } from '../socle/theme.js';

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

export const themeDuJeu = (jeu) => THEMES[jeu.id] ?? themeProvisoire(jeu.couleur);
