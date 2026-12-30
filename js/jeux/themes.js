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
  // Lot D de l'étape 7 (maquettes acceptées par Yanis le 11 décembre 2026).
  // « Carnet antique » : bleu d'encre, or, les couleurs des cartes pour les lignes du carnet. Fin de partie : le soleil se lève.
  '7-wonders': {
    jeu: '7-wonders', fond: '#1B2330', surface: '#263142', filet: '#4A5D80', texte: '#F6EEDC', second: '#B9C4D4',
    or: '#E9B949', accent: '#E9B949', plein: '#E9B949', surPlein: '#221703', alerte: '#FF9A8A',
    titre: "'Playfair Display', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'soleil',
  },
  // « Royaume » : violet de nuit, jaune des couronnes, les six terrains. Fin de partie : villageois et châtelains en liesse.
  kingdomino: {
    jeu: 'kingdomino', fond: '#2E2148', surface: '#43326A', filet: '#7765A8', texte: '#FFF6E6', second: '#D2C6EA',
    or: '#FFCB3D', accent: '#FFCB3D', plein: '#FFCB3D', surPlein: '#2A1B00', alerte: '#FFA08F',
    titre: "'Grandstander', 'Bricolage Grotesque', system-ui, sans-serif", graisse: '800',
    fete: 'liesse',
  },
  // « Billet de train » : bleu de nuit du voyage, billets de papier crème. Fin de partie : le train passe.
  // Les trois boîtes partagent l'écran ; chacune a sa teinte (bleu, brun de gare, vert du nord).
  'les-aventuriers-du-rail': {
    jeu: 'les-aventuriers-du-rail', fond: '#1D4A61', surface: '#163B4E', filet: '#5E93AD', texte: '#FFF6E0', second: '#CFE2EB',
    or: '#F2C14E', accent: '#F2C14E', plein: '#F2C14E', surPlein: '#2A1B00', alerte: '#FFB3A7',
    titre: "'Alfa Slab One', 'Bricolage Grotesque', system-ui, serif", graisse: '400',
    fete: 'train',
  },
  'les-aventuriers-du-rail-europe': {
    jeu: 'les-aventuriers-du-rail-europe', fond: '#4A382B', surface: '#392A1F', filet: '#A1876A', texte: '#FFF6E0', second: '#E8D8C0',
    or: '#F2C14E', accent: '#F2C14E', plein: '#F2C14E', surPlein: '#2A1B00', alerte: '#FFB3A7',
    titre: "'Alfa Slab One', 'Bricolage Grotesque', system-ui, serif", graisse: '400',
    fete: 'train',
  },
  'les-aventuriers-du-rail-scandinavie': {
    jeu: 'les-aventuriers-du-rail-scandinavie', fond: '#0F5560', surface: '#0A414A', filet: '#5FA6AF', texte: '#FFF6E0', second: '#CFE8EA',
    or: '#F2C14E', accent: '#F2C14E', plein: '#F2C14E', surPlein: '#2A1B00', alerte: '#FFB3A7',
    titre: "'Alfa Slab One', 'Bricolage Grotesque', system-ui, serif", graisse: '400',
    fete: 'train',
  },
  // « Cité » : violet sombre, or des pièces, les cinq couleurs des quartiers. Fin de partie : pluie de pièces.
  citadelles: {
    jeu: 'citadelles', fond: '#261A38', surface: '#382850', filet: '#7560A0', texte: '#F6ECD9', second: '#CFC2E2',
    or: '#E8B84A', accent: '#E8B84A', plein: '#E8B84A', surPlein: '#241703', alerte: '#FFA08F',
    titre: "'Grenze Gotisch', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'pieces',
  },
  // « Cartes Victoire » : vert sombre des cartes Victoire, or. Fin de partie : feu d'artifice.
  dominion: {
    jeu: 'dominion', fond: '#1D3327', surface: '#2B4A39', filet: '#5A8A6F', texte: '#F7F0DC', second: '#C3D6C8',
    or: '#E8B84A', accent: '#E8B84A', plein: '#E8B84A', surPlein: '#241703', alerte: '#FFA08F',
    titre: "'Almendra', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'artifice',
  },
  // Lot B (maquettes acceptées par Yanis le 12 décembre 2026).
  // « Tapis vert » : feutre vert, dés d'ivoire, or. Fin de partie : la foule en liesse.
  'yam-s-yahtzee': {
    jeu: 'yam-s-yahtzee', fond: '#0F3D2E', surface: '#17523E', filet: '#4F8C74', texte: '#FBF4E2', second: '#BFD8CB',
    or: '#F2C14E', accent: '#F2C14E', plein: '#F2C14E', surPlein: '#221803', alerte: '#FFB3A7',
    titre: "'Playfair Display', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'liesse',
  },
  // « Quatre rangs » : fond presque noir, les quatre bandeaux de couleur de la feuille. Fin de partie : feu d'artifice.
  qwixx: {
    jeu: 'qwixx', fond: '#16181D', surface: '#22252C', filet: '#555B6A', texte: '#F7F5EF', second: '#B9BDC8',
    or: '#F7F5EF', accent: '#F7F5EF', plein: '#F7F5EF', surPlein: '#16181D', alerte: '#FF9A8A',
    titre: "'Bricolage Grotesque', system-ui, sans-serif", graisse: '700',
    fete: 'artifice',
  },
  // « Feuille noire » : le noir de la feuille, cinq zones aux couleurs vives, cases blanches. Fin de partie : confettis.
  'tres-fute': {
    jeu: 'tres-fute', fond: '#121216', surface: '#22222A', filet: '#5A5A6B', texte: '#FAFAF5', second: '#BDBDCB',
    or: '#FAFAF5', accent: '#FAFAF5', plein: '#FAFAF5', surPlein: '#121216', alerte: '#FF9A8A',
    titre: "'Grandstander', 'Bricolage Grotesque', system-ui, sans-serif", graisse: '800',
    fete: 'confettis',
  },
  // « Kaiju » : nuit sur la ville, jaune des étoiles, rouge des cœurs. Fin de partie : une grande bête surgit.
  // Les deux jeux partagent l'écran ; New York tire sur le violet.
  'king-of-tokyo': {
    jeu: 'king-of-tokyo', fond: '#141A33', surface: '#222B4F', filet: '#5567A3', texte: '#FFF8E1', second: '#C7CEEA',
    or: '#FFD21F', accent: '#FFD21F', plein: '#FFD21F', surPlein: '#1F1700', alerte: '#FFA08F',
    titre: "'Alfa Slab One', 'Bricolage Grotesque', system-ui, serif", graisse: '400',
    fete: 'creature',
  },
  'king-of-new-york': {
    jeu: 'king-of-new-york', fond: '#1F1733', surface: '#31264F', filet: '#7563A8', texte: '#FFF8E1', second: '#D3CBEC',
    or: '#FFD21F', accent: '#FFD21F', plein: '#FFD21F', surPlein: '#1F1700', alerte: '#FFA08F',
    titre: "'Alfa Slab One', 'Bricolage Grotesque', system-ui, serif", graisse: '400',
    fete: 'creature',
  },
  // Lot E de l'étape 7 (maquettes du 12 décembre 2026, acceptées par Yanis sans remarque).
  // « Atouts » : violet profond, or des atouts. Fin de partie : lâcher de lanternes.
  tarot: {
    jeu: 'tarot', fond: '#241640', surface: '#35235C', filet: '#7A63AE', texte: '#F7F0E0', second: '#CFC3E6',
    or: '#E8C15A', accent: '#E8C15A', plein: '#E8C15A', surPlein: '#231703', alerte: '#FFA08F',
    titre: "'Almendra', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'lanternes',
  },
  // « Comptoir » : bordeaux du tapis de bistrot, or du laiton. Fin de partie : la salle en liesse.
  'belote-coinche': {
    jeu: 'belote-coinche', fond: '#3B0D16', surface: '#561827', filet: '#A0606B', texte: '#FBEFE2', second: '#E6C4C4',
    or: '#F2C14E', accent: '#F2C14E', plein: '#F2C14E', surPlein: '#2A1903', alerte: '#FFB3A6',
    titre: "'Alfa Slab One', 'Bricolage Grotesque', system-ui, serif", graisse: '400',
    fete: 'liesse',
  },
  // « Club » : vert du tapis de jeu, cartes ivoire. Fin de partie : confettis.
  bridge: {
    jeu: 'bridge', fond: '#10302B', surface: '#1B4740', filet: '#5E968B', texte: '#F6F1E1', second: '#C2D9D2',
    or: '#E3B55A', accent: '#E3B55A', plein: '#E3B55A', surPlein: '#231803', alerte: '#FFA08F',
    titre: "'Playfair Display', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'confettis',
  },
  // « Laque » : noir de laque, or. Fin de partie : le dragon passe.
  tichu: {
    jeu: 'tichu', fond: '#18110F', surface: '#2B1E19', filet: '#8A675A', texte: '#F8EBD7', second: '#D8C2B2',
    or: '#E9B949', accent: '#E9B949', plein: '#E9B949', surPlein: '#241703', alerte: '#FF9A8A',
    titre: "'Kaisei Decol', 'Bricolage Grotesque', system-ui, serif", graisse: '700',
    fete: 'dragon',
  },
  // Lot F de l'étape 7 (maquettes du 12 décembre 2026, acceptées par Yanis : « continue »).
  // « Nationale » : bitume, jaune de signalisation, borne à chapeau rouge. Fin de partie : le bolide passe le drapeau.
  'mille-bornes': {
    jeu: 'mille-bornes', fond: '#1E2B33', surface: '#2C3D48', filet: '#64808F', texte: '#FDF6E3', second: '#C7D4DA',
    or: '#F6C63C', accent: '#F6C63C', plein: '#F6C63C', surPlein: '#221A00', alerte: '#FFA08F',
    titre: "'Bricolage Grotesque', system-ui, sans-serif", graisse: '700',
    fete: 'vehicule',
  },
  // « Chevalet » : bleu profond, tuiles ivoire sur un chevalet de bois. Fin de partie : confettis.
  rummikub: {
    jeu: 'rummikub', fond: '#14324F', surface: '#1F4770', filet: '#6C99C6', texte: '#FFF8EA', second: '#C8DAEC',
    or: '#FFB04A', accent: '#FFB04A', plein: '#FFB04A', surPlein: '#231300', alerte: '#FFB3A6',
    titre: "'Alfa Slab One', 'Bricolage Grotesque', system-ui, serif", graisse: '400',
    fete: 'confettis',
  },
  // « Comptoir » : bleu canard du comptoir à sushis, saumon. Fin de partie : lâcher de lanternes.
  'sushi-go': {
    jeu: 'sushi-go', fond: '#12424A', surface: '#1B5761', filet: '#63A6AF', texte: '#FFF7E8', second: '#C9E4E4',
    or: '#FFB89A', accent: '#FFB89A', plein: '#FFB89A', surPlein: '#2B1005', alerte: '#FFC2B0',
    titre: "'Grandstander', 'Bricolage Grotesque', system-ui, sans-serif", graisse: '800',
    fete: 'lanternes',
  },
  // « Soirée » : prune, orange des lampions. Fin de partie : feu d'artifice.
  'sushi-go-party': {
    jeu: 'sushi-go-party', fond: '#3A1B47', surface: '#502762', filet: '#9F78B4', texte: '#FFF6E9', second: '#DECBE8',
    or: '#FFB23E', accent: '#FFB23E', plein: '#FFB23E', surPlein: '#2A1700', alerte: '#FFB3A6',
    titre: "'Grandstander', 'Bricolage Grotesque', system-ui, sans-serif", graisse: '800',
    fete: 'artifice',
  },
};

// Lot E : couleurs fixes des écrans, lisibilité vérifiée dans tests/lot-e.test.js. Mêmes valeurs dans css/jeux.css.
// Bridge : la carte ivoire, son encre, et les quatre couleurs (dessins de l'app).
export const COULEURS_BRIDGE = { carte: '#F6F1E1', encre: '#1D1D24', trefle: '#1F7A3A', carreau: '#C96F0C', coeur: '#C8352B', pique: '#1D1D24' };
// Tichu : une annonce réussie (vert), manquée (rouge), et l'encre qui se lit sur les deux.
export const COULEURS_TICHU = { reussie: '#5CC79B', manquee: '#E0503C', encre: '#18110F', encreManquee: '#18110F' };

// Lot B : couleurs fixes des écrans, lisibilité vérifiée dans tests/lot-b.test.js. Mêmes valeurs dans css/jeux.css.
// Yam's : le dé d'ivoire et ses points.
export const COULEURS_YAMS = { ivoire: '#FBF4E2', points: '#1B1B1B' };
// Qwixx, par rang : [bandeau, case, chiffre de la case, encre sur le bandeau]. La croix est en #16181D.
export const COULEURS_QWIXX = {
  rouge: ['#D8382E', '#FBE3DF', '#A1241C', '#FFFFFF'], jaune: ['#F2C200', '#FFF6CC', '#6E5300', '#231A00'],
  vert: ['#1B8236', '#DDF2E0', '#17642A', '#FFFFFF'], bleu: ['#2B6FD6', '#DCE8FA', '#1B4A96', '#FFFFFF'],
};
// Qwinto (étape 12) : le papier gris de la feuille, son encre, la case blanche ; par rangée : [bandeau, encre sur le bandeau].
// Lisibilité vérifiée dans tests/feuilles.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_QWINTO = {
  papier: '#E9E7EE', encre: '#1E1A2B', case: '#FFFFFF',
  rangees: { orange: ['#E8641B', '#1E1A2B'], jaune: ['#F5C518', '#1E1A2B'], violet: ['#4B3A96', '#FFFFFF'] },
};
// Encore! (étape 12) : le noir de la feuille (aussi l'encre des croix et des nombres) et les cinq couleurs de ses cases.
// Lisibilité vérifiée dans tests/feuilles.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_FEUILLE_ENCORE = { papier: '#0B1622', encre: '#0B1622', cases: { v: '#8CC63F', j: '#FFD21F', b: '#4FC3F0', r: '#EC3E8C', o: '#F7941D' } };
// Three Sisters (étape 12) : le papier crème de la feuille, son encre, la case blanche, la terre des pieds et celle des
// courges ; marchandises en orange, compost en brun, points en bleu, texte secondaire en gris vert ; la teinte de chaque
// vivace entre deux courges. Lisibilité vérifiée dans tests/three-sisters.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_THREE_SISTERS = {
  papier: '#F3EFD9', encre: '#23301C', case: '#FFFFFF', terre: '#DCE9B8', courges: '#F8DDB0',
  marchandises: '#A33A0A', compost: '#6B4423', points: '#1A5FA8', gris: '#4C5A40',
  vivaces: { tulipe: '#F6C9C4', hortensia: '#CBD6F7', iris: '#D9CCF2', jacinthe: '#F2C6EA', crocus: '#E6DCF7', jonquille: '#F7E7A1' },
};
// Fleet : The Dice Game (étape 12) : le bleu pâle de l'eau de la feuille, son encre marine, la case blanche, le brun doré
// des pièces, le bleu des points, le texte secondaire et la couleur de chaque espèce (texte blanc dessus).
// Lisibilité vérifiée dans tests/fleet-the-dice-game.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_FLEET = {
  papier: '#DCECF2', encre: '#12283A', case: '#FFFFFF', pieces: '#7A4E00', points: '#1A5FA8', gris: '#3F5566',
  especes: { crevette: '#2E7D32', cabillaud: '#1F4FB5', homard: '#C62828', espadon: '#7A4B3A', huitre: '#6A3FA0' },
};
// Fliptown (étape 12) : le sable du plateau, son encre brune, la case ivoire, le brun des dollars et des pépites, le
// rouge des étoiles, le texte secondaire, le rouge et le noir des couleurs de cartes.
// Lisibilité vérifiée dans tests/fliptown.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_FLIPTOWN = {
  papier: '#F7E3C0', encre: '#3A1A0E', case: '#FFFDF6', dollars: '#7A4A00', points: '#A3231A', gris: '#5C4033', rouge: '#B3261E', noir: '#1E1A17',
};
// Paper Dungeons (étape 12) : le parchemin de la feuille, son encre brune, la case ivoire, le vert des boucliers de
// points, le texte secondaire, le rouge des dégâts, et la couleur de chaque héros.
// Lisibilité vérifiée dans tests/paper-dungeons.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_DONJON = {
  papier: '#F3E4C3', encre: '#2E1F14', case: '#FFFCF2', points: '#2F5E1E', gris: '#5E4A35', degats: '#A3231A',
  heros: { guerrier: '#9A2E12', mage: '#1F5673', clerc: '#7A5200', voleur: '#5A2A6E' },
};
// Twilight Inscription (étape 12) : le bleu nuit des feuilles, leur encre claire, la case plus claire, l'or des points, le
// texte secondaire, le rouge des points perdus, la couleur de chaque feuille et celle des quatre pistes d'industrie.
// Lisibilité vérifiée dans tests/twilight-inscription.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_INSCRIPTION = {
  papier: '#0E1332', encre: '#F1F4FF', case: '#1C2450', points: '#FFD257', gris: '#B9C2E4', perte: '#FF9A8C',
  feuilles: { navigation: '#6DBBFF', expansion: '#6BD694', industrie: '#F5B84A', guerre: '#FF8573' },
  rangs: { conseil: '#E79AD0', rouge: '#FF8F7E', bleu: '#7FC4FF', jaune: '#EDC777' },
};
// Vraiment Très Futé ! et Clever Cubed (étape 12) : la feuille noire de Très Futé !, l'encre des cases et, pour chaque
// zone, sa couleur vive (liseré, score), le fond de la zone et son texte clair. Lisibilité vérifiée dans
// tests/vraiment-tres-fute.test.js et tests/clever-cubed.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_FUTE = {
  'vraiment-tres-fute': {
    encre: '#17171C',
    zones: {
      argent: { vif: '#C3C7D1', fond: '#2A2C33', clair: '#E3E5EA' }, jaune: { vif: '#F2C81E', fond: '#3B3207', clair: '#F7E7A6' },
      bleu: { vif: '#3D94EA', fond: '#0E2A4A', clair: '#D6E7FA' }, vert: { vif: '#7CC242', fond: '#1B3310', clair: '#CDEBB0' },
      rose: { vif: '#F27DB4', fond: '#421229', clair: '#FBD0E4' },
    },
  },
  'clever-cubed': {
    encre: '#17171C',
    zones: {
      jaune: { vif: '#F2C81E', fond: '#3B3207', clair: '#F7E7A6' }, turquoise: { vif: '#2FB8B4', fond: '#07302F', clair: '#B5E9E6' },
      bleu: { vif: '#8E7CF0', fond: '#1D1446', clair: '#D9D2FB' }, brun: { vif: '#C98F52', fond: '#3A2410', clair: '#EDD3B4' },
      rose: { vif: '#F27DB4', fond: '#421229', clair: '#FBD0E4' },
    },
  },
};
// Next Station : London (étape 12) : le papier du plan, l'encre des stations, le jaune de la zone de score et les quatre
// crayons. Lisibilité vérifiée dans tests/next-station.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_PLAN_LONDRES = { papier: '#FFFFFF', encre: '#27235C', score: '#FFE600', crayons: { vert: '#2E9E2B', rose: '#E6197E', bleu: '#0090D9', violet: '#662D91' } };
// Les Châteaux de Bourgogne : Le Jeu de Dés : le fond du duché, le parchemin des zones de score, l'encre et les six
// terrains. Lisibilité vérifiée dans tests/chateaux-de-bourgogne-des.test.js. Mêmes valeurs dans css/jeux.css.
export const COULEURS_DUCHE = {
  fond: '#3A3324', parchemin: '#F1E7CB', encre: '#2A2416', blanc: '#FFFFFF',
  terrains: { violet: '#8A63B8', gris: '#8C9299', bleu: '#3E8FD6', orange: '#E8923C', vert: '#3E8F46', jaune: '#D4D63A' },
};
// Très Futé, par zone : [couleur, fond de la zone]. Encre sombre sur toutes les couleurs ; « fois » : les ×2 et ×3 de l'orange.
export const COULEURS_TRES_FUTE = {
  jaune: ['#F2C81E', '#3B3207'], bleu: ['#3D94EA', '#0E2A4A'], vert: ['#3BAA4A', '#0F3317'], orange: ['#F08A24', '#3E2206'], violet: ['#A57BE0', '#27143F'],
  encre: '#17171C', case: '#FAFAF5', fois: '#9A4D00', renard: '#E5372C',
};
// King of Tokyo et King of New York : l'étoile des points de victoire et son encre, le cœur de la vie.
export const COULEURS_KING = { etoile: '#FFD21F', encre: '#1F1700', coeur: '#F0483E' };

// Lot D : couleurs fixes des écrans, lisibilité vérifiée dans tests/lot-d.test.js. Mêmes valeurs dans css/jeux.css.
// 7 Wonders : la pastille de chaque ligne du carnet (pictogramme blanc dessus).
export const COULEURS_7W = {
  militaire: '#C8352B', tresor: '#A9791F', merveille: '#9A7446', civil: '#2F6FD0', commerce: '#B07F14', science: '#2F8F4E',
  guildes: '#8250B8', leaders: '#6F7B8B', cities: '#0C0F14', armada: '#1C7F8C',
};
// Kingdomino : les six terrains, le château [fond, encre], la couronne [or, contour].
export const TERRAINS_KINGDOMINO = {
  B: '#F2C230', F: '#2F7D3B', L: '#3D8FE0', P: '#9CCB4A', M: '#B9A88A', N: '#7A7282',
  chateau: ['#FFF6E6', '#2E2148'], couronne: ['#FFD84A', '#3A2600'],
};
// Les Aventuriers du Rail : la feuille de papier du décompte et ses encres.
export const PAPIER_AVENTURIERS = { papier: '#F7EBD0', talon: '#FFFDF4', encre: '#2A2118', second: '#6A5A43', trait: '#C9B48A', reussi: '#1F6B3A', rate: '#A3231A' };
// Citadelles : les cinq types de quartiers, la pièce d'or du coût et son encre.
export const COULEURS_QUARTIERS = {
  noble: '#E9B949', religieux: '#5B9BEA', marchand: '#58B36A', militaire: '#E2604E', merveille: '#B07AE0',
  piece: '#F6D46B', bordPiece: '#B9851A', encre: '#241703',
};
// Dominion : le liseré d'une tuile selon le type de la carte.
export const TYPES_CARTES_DOMINION = { victoire: '#63B06A', malediction: '#B08AE0', tresor: '#E8C24E', action: '#EDE6D2', deck: '#8FA89A', jetons: '#E8B84A' };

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

// Lot F : couleurs fixes des écrans, lisibilité vérifiée dans tests/lot-f.test.js. Mêmes valeurs dans css/jeux.css.
// Mille Bornes : la carte ivoire, son encre, les chiffres des cinq cartes de bornes (25, 50, 75, 100, 200), le chapeau de la borne.
export const COULEURS_MILLE_BORNES = { carte: '#FBF5E4', encre: '#1B242A', chiffres: ['#1B6B3E', '#1F5FBF', '#8A5A00', '#B83227', '#1B242A'], rouge: '#D8372B' };
// Rummikub : la tuile ivoire, les quatre couleurs de chiffres, le bois du chevalet et l'encre qui s'y lit.
export const COULEURS_RUMMIKUB = { tuile: '#FBF3DF', chiffres: ['#1D1D24', '#C8352B', '#1F5FBF', '#A35200'], bois: '#C89B5E', boisFonce: '#8F6A38', encreBois: '#1D1408' };
// Sushi Go! et Party : le liseré de chaque famille de cartes (un repère, doublé par l'ordre des cases).
export const COULEURS_SUSHI = { familles: { nigiri: '#F2C14E', rouleau: '#F0705A', entree: '#7BCB6A', special: '#6FB7EE', dessert: '#F4A3C4' } };
