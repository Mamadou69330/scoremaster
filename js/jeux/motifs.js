// Motifs d'en-tête : un petit dessin discret, en haut à droite de l'écran d'un jeu, teinté d'une couleur du thème.
// Dessins originaux, au trait, dans un cadre de 120 × 56. La fiche du jeu (catalogue, champ theme.motif) en choisit un.
// Ajouter un motif : une entrée ici ; tests/fiches.test.js vérifie qu'il donne une image.
const trait = (d, extra = '') => `<path d="${d}" fill="none" stroke="C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const plein = (d) => `<path d="${d}" fill="C"/>`;
const rond = (x, y, r, vide = true) => (vide ? `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="C" stroke-width="2.4"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="C"/>`);

export const MOTIFS = {
  // deux paires de cornes
  cornes: trait('M34 40c-12-4-16-16-10-28 2 12 8 18 18 20M70 40c12-4 16-16 10-28-2 12-8 18-18 20M40 34h24M92 46c-7-2-9-9-6-16 1 7 5 10 10 11M112 46c7-2 9-9 6-16-1 7-5 10-10 11'),
  // remparts et tours crénelées
  tours: trait('M22 52V22h4v-6h5v6h5v-6h5v6h4v30M45 52V32h5v-4h5v4h6v-4h5v4h6v-4h5v4h5v20M82 52V14h4V8h5v6h5V8h5v6h4v38M30 52V40a3 3 0 016 0v12M90 30v8'),
  // alvéoles
  hexagones: trait('M38 10l12 7v14l-12 7-12-7V17zM62 24l12 7v14l-12 7-12-7V31zM86 10l12 7v14l-12 7-12-7V17zM110 24l8 5M110 52l8-5'),
  // branche feuillue
  branche: trait('M18 46C44 44 78 32 112 10M40 42c-2-10 4-16 12-18 2 9-3 16-12 18zM62 34c-1-10 5-15 13-16 1 9-4 15-13 16zM84 24c0-9 6-13 13-13 0 8-5 13-13 13zM52 40c6 6 14 6 20 1-6-6-14-6-20-1zM76 31c6 5 13 5 19 0-6-5-13-5-19 0z'),
  // bouquets de feu d'artifice
  gerbes: trait('M40 26V10M40 26l-11-11M40 26l11-11M40 26H24M40 26h16M40 26l-9 12M40 26l9 12M88 32V20M88 32l-9-8M88 32l9-8M88 32H76M88 32h12M88 32l-7 9M88 32l7 9M64 50v-8M64 50l-6-5M64 50l6-5'),
  // voie ferrée qui file
  rails: trait('M14 50L58 8M54 50L78 8M24 41h34M34 31h29M44 21h25M52 13h22M92 50l8-42M112 50l-2-42M94 40h18M96 28h15M98 16h13'),
  // vagues
  vagues: trait('M12 18c8-8 16-8 24 0s16 8 24 0 16-8 24 0 16 8 24 0M12 34c8-8 16-8 24 0s16 8 24 0 16-8 24 0 16 8 24 0M36 48c8-8 16-8 24 0s16 8 24 0 16-8 24 0'),
  // ciel étoilé
  etoiles: trait('M36 8l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM84 22l4 11 11 4-11 4-4 11-4-11-11-4 11-4zM64 8v6M61 11h6M108 10v6M105 13h6M52 42v6M49 45h6'),
  // rouages
  engrenages: trait('M44 14l4 1 2-4 5 3-2 4 3 3 4-2 3 5-4 2 1 4-1 4 4 2-3 5-4-2-3 3 2 4-5 3-2-4-4 1-4-1-2 4-5-3 2-4-3-3-4 2-3-5 4-2-1-4 1-4-4-2 3-5 4 2 3-3-2-4 5-3 2 4zM90 28l3 1 2-3 3 2-1 3 2 2 3-1 2 4-3 1v3l3 1-2 4-3-1-2 2 1 3-3 2-2-3-3 1-3-1-2 3-3-2 1-3-2-2-3 1-2-4 3-1v-3l-3-1 2-4 3 1 2-2-1-3 3-2 2 3z') + rond(44, 30, 6) + rond(90, 38, 4),
  // pile de pièces
  pieces: `<ellipse cx="42" cy="18" rx="16" ry="6" fill="none" stroke="C" stroke-width="2.4"/><ellipse cx="88" cy="30" rx="16" ry="6" fill="none" stroke="C" stroke-width="2.4"/>` + trait('M26 18v24c0 3 7 6 16 6s16-3 16-6V18M26 26c0 3 7 6 16 6s16-3 16-6M26 34c0 3 7 6 16 6s16-3 16-6M72 30v14c0 3 7 6 16 6s16-3 16-6V30M72 38c0 3 7 6 16 6s16-3 16-6'),
  // éventail de cartes
  cartes: trait('M30 20l18-6 9 28-18 6zM54 10h20v30H54zM82 14l18 6-9 28-18-6zM64 20l4 5-4 5-4-5z'),
  // deux dés
  des: trait('M26 14h26v26H26zM72 22l22-8 8 22-22 8z') + rond(33, 21, 2, false) + rond(45, 33, 2, false) + rond(39, 27, 2, false) + rond(82, 24, 2, false) + rond(92, 34, 2, false),
  // crêtes de montagnes
  montagnes: trait('M10 50l24-34 12 16 10-12 22 30M34 16l-6 12 6-3 5 5M70 50l18-26 22 26M88 24l-4 8 5-2 4 5M96 10a4 4 0 100 .1'),
  // soleil rayonnant
  soleil: rond(76, 30, 12) + trait('M76 6v6M76 48v6M52 30h6M94 30h6M59 13l4 4M89 43l4 4M93 13l-4 4M63 43l-4 4M30 22h12M24 34h16M32 46h10'),
  // couronne et fleurons
  couronne: trait('M40 44l-6-28 14 12 16-20 16 20 14-12-6 28zM40 50h48') + rond(34, 13, 2.5, false) + rond(64, 5, 2.5, false) + rond(94, 13, 2.5, false),
  // épées croisées
  epees: trait('M34 8l40 36M94 8L54 44M70 36l10 10M58 36L48 46M76 40l-8 8M52 40l8 8M34 8l2 10 8-2zM94 8l-2 10-8-2z'),
  // planète à anneau et astres
  planete: rond(70, 28, 13) + trait('M50 36c-12 6-10 10 6 6 14-3 32-11 38-17 5-5-2-7-10-4M28 14v6M25 17h6M104 40v6M101 43h6') + rond(40, 44, 1.8, false),
  // épis et sillons
  epis: trait('M30 52V20M30 26c-6-1-9-5-9-10 6 1 9 5 9 10zM30 26c6-1 9-5 9-10-6 1-9 5-9 10zM30 38c-6-1-9-5-9-10 6 1 9 5 9 10zM30 38c6-1 9-5 9-10-6 1-9 5-9 10zM64 52V14M64 20c-6-1-9-5-9-10 6 1 9 5 9 10zM64 20c6-1 9-5 9-10-6 1-9 5-9 10zM64 32c-6-1-9-5-9-10 6 1 9 5 9 10zM64 32c6-1 9-5 9-10-6 1-9 5-9 10zM64 44c-6-1-9-5-9-10 6 1 9 5 9 10zM64 44c6-1 9-5 9-10-6 1-9 5-9 10zM98 52V24M98 30c-6-1-9-5-9-10 6 1 9 5 9 10zM98 30c6-1 9-5 9-10-6 1-9 5-9 10zM98 42c-6-1-9-5-9-10 6 1 9 5 9 10zM98 42c6-1 9-5 9-10-6 1-9 5-9 10z'),
  // envol d'oiseaux
  oiseaux: trait('M22 26c6-8 12-8 16 0 4-8 10-8 16 0M62 14c5-6 9-6 12 0 3-6 7-6 12 0M78 40c6-8 12-8 16 0 4-8 10-8 16 0M46 44c3-4 6-4 8 0 2-4 5-4 8 0'),
  // tuiles et carreaux
  carreaux: trait('M22 8h22v22H22zM48 8h22v22H48zM74 8h22v22H74zM48 34h22v16M74 34h22v16M100 8h14M100 34h14M33 8v22M22 19h22M59 14l5 5-5 5-5-5zM85 34l11 16M96 34L85 50'),
  // pagode et lanternes
  pagode: trait('M40 50V40h28v10M34 40h40l-6-8H40zM44 32v-8h20v8M38 24h32l-6-8H44zM54 16V8M92 14v6M86 20h12v14H86zM92 34v8M108 8v10M104 18h8v10h-8z'),
  // pyramides et dune
  pyramides: trait('M12 50l30-38 30 38zM42 12l10 38M62 50l20-26 20 26zM82 24l6 26M100 12a5 5 0 100 .1M104 50c4-4 8-4 12 0'),
  // sabliers et rouleau (jeux abstraits, classiques)
  damier: trait('M26 8h64v40H26zM42 8v40M58 8v40M74 8v40M26 18h64M26 28h64M26 38h64') + plein('M26 8h16v10H26zM58 8h16v10H58zM42 18h16v10H42zM74 18h16v10H74zM26 28h16v10H26zM58 28h16v10H58zM42 38h16v10H42zM74 38h16v10H74z'),
  // empreintes de pattes
  pattes: trait('M34 34c-5 0-8 4-8 8s4 5 8 3c4 2 8 1 8-3s-3-8-8-8zM24 26a3 4 0 100 .1M31 20a3 4 0 100 .1M39 20a3 4 0 100 .1M46 26a3 4 0 100 .1M88 24c-5 0-8 4-8 8s4 5 8 3c4 2 8 1 8-3s-3-8-8-8zM78 16a3 4 0 100 .1M85 10a3 4 0 100 .1M93 10a3 4 0 100 .1M100 16a3 4 0 100 .1'),
};

// Image du motif, teintée, prête pour une variable CSS (background). Rien si le motif n'existe pas.
export function urlMotif(nom, couleur) {
  if (!Object.hasOwn(MOTIFS, nom ?? '')) return undefined;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 56">${MOTIFS[nom].replaceAll('"C"', `"${couleur}"`)}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
