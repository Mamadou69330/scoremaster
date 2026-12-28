// Encore! (Noch mal!) : logique de score. Fonctions pures, testées dans tests/feuilles.test.js ; l'écran est js/ecrans/encore.js.
//
// Feuille relue case par case sur le dessin de la règle de l'éditeur (Schmidt Spiele), le 28 décembre 2026 : sept rangs de
// quinze cases (colonnes A à O), 21 cases par couleur, une étoile par colonne (trois par couleur), huit jokers.
// Règle (texte de la même règle) :
// - Chaque lancer, on coche des cases d'une seule couleur, qui se touchent ; la première croix de la partie est dans la
//   colonne H, les suivantes touchent une case déjà cochée (ou sont dans la colonne H).
// - Colonne finie : le nombre du haut pour le premier (tous ceux qui la finissent au même lancer), celui du bas ensuite.
// - Couleur finie (ses 21 cases) : 5 points pour le premier, 3 pour les suivants.
// - Chaque joker non utilisé vaut 1 point ; chaque étoile non cochée en coûte 2.
// - La partie s'arrête à la fin du lancer où un joueur finit sa deuxième couleur. Égalité : le plus de jokers restants.
// - Seul : trente lancers.
// L'app ne sait pas quand un lancer finit : elle donne le nombre du haut au premier qui finit une colonne ou une couleur
// dans l'app, celui du bas aux suivants, et cette prise se bascule d'un toucher pour deux joueurs servis au même lancer.
//
// Détail enregistré : { feuilles: { p1: { croix: [7, 22], colonnes: { H: 'haut' }, couleurs: { j: 'bas' }, jokers: 2 } }, lancers: 12 } ;
// une case porte le numéro 15 × rang + colonne (de 0 à 104) ; « jokers » : ceux qui ont été utilisés ; « lancers » : en solo.
import { classer } from '../socle/classement.js';

export const LETTRES_ENCORE = 'ABCDEFGHIJKLMNO'.split('');
export const COULEURS_ENCORE = [
  { id: 'v', nom: 'Vert', feminin: 'vertes' }, { id: 'j', nom: 'Jaune', feminin: 'jaunes' }, { id: 'b', nom: 'Bleu', feminin: 'bleues' },
  { id: 'r', nom: 'Rose', feminin: 'roses' }, { id: 'o', nom: 'Orange', feminin: 'orange' },
];
// De haut en bas ; v vert, j jaune, b bleu, r rose, o orange.
export const GRILLE_ENCORE = [
  'vvvjjjjvbbbojjj',
  'ovjvjjoorbboovv',
  'bvrvvvvrrrjjovv',
  'brrvoobbvvjjorb',
  'roooorbbooorrrr',
  'rbbrrrrjjorbbbo',
  'jjbbbbrjjjvvvoo',
];
// Rang (de 0 en haut à 6 en bas) de l'étoile de chaque colonne, de A à O.
export const ETOILES_ENCORE = [2, 5, 1, 5, 1, 3, 2, 0, 5, 1, 5, 0, 6, 3, 5];
// [nombre du haut, nombre du bas] de chaque colonne, de A à O.
export const POINTS_COLONNES = [[5, 3], [3, 2], [3, 2], [3, 2], [2, 1], [2, 1], [2, 1], [1, 0], [2, 1], [2, 1], [2, 1], [3, 2], [3, 2], [3, 2], [5, 3]];
export const BONUS_COULEUR = [5, 3];
export const JOKERS = 8;
export const LANCERS_SOLO = 30;
const LARGEUR = 15;
const HAUTEUR = 7;
const NB_CASES = LARGEUR * HAUTEUR;
const DEPART = LETTRES_ENCORE.indexOf('H');

// « H1 » : la case de la colonne H au premier rang (celui du haut).
export const caseDe = (nom) => LARGEUR * (Number(nom.slice(1)) - 1) + LETTRES_ENCORE.indexOf(nom[0]);
const couleurDe = (i) => GRILLE_ENCORE[Math.floor(i / LARGEUR)][i % LARGEUR];
const idsDe = (partie) => partie.participants.map((p) => p.id);
const rangDe = (x) => (x === 'haut' || x === 'bas' ? x : null);
const CLES = { colonne: LETTRES_ENCORE, couleur: COULEURS_ENCORE.map((c) => c.id) };
const CHAMP = { colonne: 'colonnes', couleur: 'couleurs' };
const voisines = (i) => {
  const r = Math.floor(i / LARGEUR);
  const c = i % LARGEUR;
  return [r > 0 ? i - LARGEUR : -1, r < HAUTEUR - 1 ? i + LARGEUR : -1, c > 0 ? i - 1 : -1, c < LARGEUR - 1 ? i + 1 : -1].filter((x) => x >= 0);
};

// Feuille remise en forme : listes et nombres sûrs, quoi qu'on ait enregistré.
function feuilleDe(detail, idJoueur) {
  const f = detail?.feuilles?.[idJoueur] ?? {};
  const prises = (champ, cles) => Object.fromEntries(cles.filter((k) => rangDe(f[champ]?.[k])).map((k) => [k, f[champ][k]]));
  return {
    croix: [...new Set((Array.isArray(f.croix) ? f.croix : []).filter((i) => Number.isInteger(i) && i >= 0 && i < NB_CASES))],
    colonnes: prises('colonnes', CLES.colonne),
    couleurs: prises('couleurs', CLES.couleur),
    jokers: Number.isInteger(f.jokers) ? Math.max(0, Math.min(JOKERS, f.jokers)) : 0,
  };
}
const avec = (detail, idJoueur, f) => ({ ...detail, feuilles: { ...(detail?.feuilles ?? {}), [idJoueur]: f } });
// Une colonne ou une couleur est-elle finie sur cette feuille ?
function finie(f, genre, cle) {
  if (genre === 'colonne') { const c = LETTRES_ENCORE.indexOf(cle); return Array.from({ length: HAUTEUR }, (_, r) => LARGEUR * r + c).every((i) => f.croix.includes(i)); }
  return f.croix.filter((i) => couleurDe(i) === cle).length === 21;
}
const points = (genre, cle, rang) => (genre === 'colonne' ? POINTS_COLONNES[LETTRES_ENCORE.indexOf(cle)] : BONUS_COULEUR)[rang === 'haut' ? 0 : 1];

export const encore = {
  id: 'encore',
  nom: 'Encore!',
  joueurs: [1, 6],

  depart: () => ({ feuilles: {}, lancers: 0 }),
  feuille: feuilleDe,
  etoile: (i) => ETOILES_ENCORE[i % LARGEUR] === Math.floor(i / LARGEUR),
  couleur: couleurDe,

  // État d'une case pour un joueur : 'cochee', 'libre', ou 'loin' (ni dans la colonne H, ni voisine d'une croix).
  etat(detail, idJoueur, i) {
    if (!Number.isInteger(i) || i < 0 || i >= NB_CASES) return 'loin';
    const f = feuilleDe(detail, idJoueur);
    if (f.croix.includes(i)) return 'cochee';
    return i % LARGEUR === DEPART || voisines(i).some((v) => f.croix.includes(v)) ? 'libre' : 'loin';
  },
  // La prise d'un joueur sur une colonne ou une couleur : 'haut', 'bas', ou null.
  prise(detail, idJoueur, genre, cle) { return feuilleDe(detail, idJoueur)[CHAMP[genre]]?.[cle] ?? null; },
  // Un autre joueur que « sauf » a-t-il déjà fini cette colonne ou cette couleur ? (son nombre du haut est alors barré)
  prisePar(detail, genre, cle, sauf) { return Object.keys(detail?.feuilles ?? {}).some((id) => id !== sauf && this.prise(detail, id, genre, cle)); },
  // Cases d'une couleur qu'il reste à cocher.
  reste(detail, idJoueur, idCouleur) { return 21 - feuilleDe(detail, idJoueur).croix.filter((i) => couleurDe(i) === idCouleur).length; },

  // Coche une case. Rend { detail, gains } (les colonnes et couleurs finies par cette croix : { genre, cle, rang, points }),
  // ou null si la case ne peut pas être cochée.
  cocher(detail, idJoueur, i) {
    if (this.etat(detail, idJoueur, i) !== 'libre') return null;
    const f = feuilleDe(detail, idJoueur);
    f.croix.push(i);
    const gains = [];
    for (const [genre, cle] of [['colonne', LETTRES_ENCORE[i % LARGEUR]], ['couleur', couleurDe(i)]]) {
      if (!finie(f, genre, cle) || f[CHAMP[genre]][cle]) continue;
      const rang = this.prisePar(detail, genre, cle, idJoueur) ? 'bas' : 'haut';
      f[CHAMP[genre]][cle] = rang;
      gains.push({ genre, cle, rang, points: points(genre, cle, rang) });
    }
    return { detail: avec(detail, idJoueur, f), gains };
  },
  // Retire une croix ; la colonne et la couleur qu'elle finissait rendent leur prise. Rend null si la case n'est pas cochée.
  decocher(detail, idJoueur, i) {
    const f = feuilleDe(detail, idJoueur);
    if (!f.croix.includes(i)) return null;
    f.croix = f.croix.filter((x) => x !== i);
    delete f.colonnes[LETTRES_ENCORE[i % LARGEUR]];
    delete f.couleurs[couleurDe(i)];
    return avec(detail, idJoueur, f);
  },
  // Bascule une prise entre le nombre du haut et celui du bas (deux joueurs servis au même lancer). Rend null sans prise.
  basculer(detail, idJoueur, genre, cle) {
    const f = feuilleDe(detail, idJoueur);
    const actuelle = f[CHAMP[genre]]?.[cle];
    if (!actuelle) return null;
    f[CHAMP[genre]][cle] = actuelle === 'haut' ? 'bas' : 'haut';
    return avec(detail, idJoueur, f);
  },
  // Fixe le nombre de jokers utilisés (0 à 8).
  joker(detail, idJoueur, nb) { return avec(detail, idJoueur, { ...feuilleDe(detail, idJoueur), jokers: Math.max(0, Math.min(JOKERS, Number.isInteger(nb) ? nb : 0)) }); },
  // En solo : le compte des lancers (0 à 30).
  lancers: (detail) => (Number.isInteger(detail?.lancers) ? Math.max(0, Math.min(LANCERS_SOLO, detail.lancers)) : 0),
  lancer(detail, delta) { return { ...detail, lancers: Math.max(0, Math.min(LANCERS_SOLO, this.lancers(detail) + delta)) }; },

  // { colonnes, couleurs, jokers (restants), etoiles (non cochées), perdu (leurs points), total }
  decompte(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const d = {
      colonnes: Object.entries(f.colonnes).reduce((s, [cle, rang]) => s + points('colonne', cle, rang), 0),
      couleurs: Object.entries(f.couleurs).reduce((s, [cle, rang]) => s + points('couleur', cle, rang), 0),
      jokers: JOKERS - f.jokers,
      etoiles: ETOILES_ENCORE.filter((rang, col) => !f.croix.includes(LARGEUR * rang + col)).length,
    };
    d.perdu = 2 * d.etoiles;
    d.total = d.colonnes + d.couleurs + d.jokers - d.perdu;
    return d;
  },
  total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },

  // Pourquoi la partie est finie : 'couleurs' (un joueur a fini deux couleurs), 'lancers' (en solo, le trentième), ou null.
  fin(partie) {
    const ids = idsDe(partie);
    if (ids.some((idJoueur) => Object.keys(feuilleDe(partie.detail, idJoueur).couleurs).length >= 2)) return 'couleurs';
    if (ids.length === 1 && this.lancers(partie.detail) >= LANCERS_SOLO) return 'lancers';
    return null;
  },
  blocage: () => null,

  resultat(partie) {
    const scores = this.totaux(partie);
    // Égalité : le plus de jokers restants.
    const jokers = Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.decompte(partie.detail, idJoueur).jokers]));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', jokers);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque joueur coche sa propre feuille : le téléphone passe de main en main. La première croix est dans la colonne H ; ensuite, une croix touche toujours une case déjà cochée.',
    'Colonne finie : le nombre du haut pour le premier, celui du bas pour les suivants. Deux joueurs qui la finissent au même lancer prennent tous deux le nombre du haut : touche les points de la colonne pour passer de l’un à l’autre.',
    'Couleur finie (ses 21 cases) : 5 points pour le premier, 3 pour les suivants.',
    'Chaque joker non utilisé vaut 1 point. Chaque étoile non cochée coûte 2 points.',
    'La partie s’arrête à la fin du lancer où un joueur finit sa deuxième couleur. Le plus grand total gagne ; à égalité, le plus de jokers restants.',
    'Seul, on joue trente lancers, avec deux dés de couleur et deux dés de nombre.',
  ],
};
