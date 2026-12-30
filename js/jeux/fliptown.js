// Fliptown : logique du plateau et du score. Fonctions pures, testées dans tests/fliptown.test.js ; l'écran est
// js/ecrans/fliptown.js.
//
// Plateau relu le 30 décembre 2026 sur les photos du plateau de la boîte : l'édition brésilienne (critique de
// cardsrealm.com : plateau entier, piste, Badlands, cimetière, mine, ville, poker), recoupée sur l'édition anglaise
// (photos d'opinionatedgamers.com : armurerie, tableau des mains, cimetière, shérif, avis de recherche, batées et
// marteaux). Règle lue dans le livret de l'éditeur (Write Stuff Games, PDF anglais « Not Final ») et son résumé sur
// rulespal.com. Le livret donne + 3 et + 6 au pistolet et à la carabine ; les deux plateaux imprimés disent + 2 et
// + 4 : le plateau fait foi.
// Le plateau entier est dans l'app, comme à Three Sisters et à Fleet : chaque joueur remplit le sien.
// - Trois manches de cinq tours. À chaque tour, trois cartes : la couleur choisit la région (cœur : piste ; pique :
//   Badlands ; carreau : mine ; trèfle : ville), la valeur le lieu, la troisième entre dans la main de poker de la
//   manche. On peut laisser couleur et valeur pour fouiller une tombe du cimetière.
// - Piste : treize arrêts de l'as au roi. On avance jusqu'à un arrêt dont la carte ne dépasse pas la sienne ; les
//   arrêts sautés sont perdus.
// - Badlands : douze cibles. On en entoure une et on tire une carte de braquage : au moins la valeur de la cible, tout
//   est gagné (avis, étoiles, dollars) ; sinon tous les avis, la moitié des étoiles, pas de dollars. Les trois cibles
//   d'un rang entourées, réussies ou non, donnent une action ailleurs.
// - Mine : quatorze salles sur quatre niveaux ; on descend d'une salle entourée à sa voisine du dessous. Les cinq
//   salles du fond valent des étoiles d'argent, comptées à la fin.
// - Ville : treize bâtiments, un par carte, qu'on peut revisiter ; la première visite donne une étoile ou une action.
// - Cimetière : neuf tombes, celle du centre déjà entourée ; 1 avis par tombe ; une récompense entre deux tombes
//   voisines entourées.
// - Fin de manche : la main de poker est payée, puis 1 pépite par batée et 2 dollars par marteau, puis le shérif : on
//   le paie (1 pépite par avis) ou on retourne sa carte ; plus petite que ses avis, on est arrêté et on perd des
//   dollars ou des étoiles.
// - Fin : 1 point par étoile, par 4 dollars, par 2 pépites, plus les étoiles d'argent de la mine et de l'hôtel.
// L'app ne connaît pas les cartes : elle entoure, donne ce que chaque lieu rapporte, note au carnet les actions gagnées
// ailleurs, lit la main de poker, paie la fin de manche et compte. Ni personnages, ni cartes Prime, ni cowbots.
//
// Détail enregistré : { manche: 2, phase: 0 (tours) ou 1 (shérif), carteSherif: 6 ou null, feuilles: { p1: {
//   dollars, or, etoiles, avis, batees, marteaux, piste: [2, 5] (arrêts entourés), cibles: { 9: 'rate' },
//   mine: ['m11'], ville: ['A', '5'] (bâtiments entourés), objets: ['bandana'], banque: ['rouge'], hotel: 2 (nuits),
//   terres: [0, 1] (cases de la grille), horsLaLoi: ['Q'], tombes: [7, 8], poker: [[{ v: 12, c: 'carreau' }], [], []],
//   mains: ['paire', null, null], sherif: ['libre', null, null], carnet: ['ville'] } } }.
import { classer } from '../socle/classement.js';

// --- Le plateau ---

export const VALEURS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const COULEURS = ['carreau', 'trefle', 'coeur', 'pique']; // l'ordre des colonnes de poker du plateau
export const REGIONS = ['piste', 'badlands', 'mine', 'ville', 'cimetiere'];
export const MANCHES = 3;
export const CARTES_PAR_MANCHE = 5;
export const DEPART = { dollars: 4, or: 2 };
export const OUTILS_MAX = 4; // quatre batées et quatre marteaux sur le plateau
const RESERVE_MAX = 999;

// La piste, de gauche à droite. « gracie » : des avis de recherche barrés ; « bonus » : une action dans une région.
export const PISTE = [
  { carte: 'A', etoiles: 2 },
  { carte: '2', choix: ['batee', 'marteau'] },
  { carte: '3', etoiles: 1, bonus: 'cimetiere' },
  { carte: '4', etoiles: 3, avis: 1 },
  { carte: '5', dollars: 12 },
  { carte: '6', bonus: 'badlands' },
  { carte: '7', etoiles: 4, avis: 1 },
  { carte: '8', or: 8 },
  { carte: '9', bonus: 'ville' },
  { carte: '10', etoiles: 5, avis: 2 },
  { carte: 'J', gracie: 6 },
  { carte: 'Q', bonus: 'mine' },
  { carte: 'K', etoiles: 6, avis: 3 },
];

// Les Badlands : quatre rangs de trois cibles. Avis et étoiles du rang, dollars de chaque cible.
export const CIBLES = [
  { id: 'poulet', nom: 'Poulets', avis: 1, etoiles: 2, bonus: 'cimetiere', cartes: ['2', '3', '4'], dollars: [1, 2, 3] },
  { id: 'betail', nom: 'Bétail', avis: 2, etoiles: 4, bonus: 'mine', cartes: ['5', '6', '7'], dollars: [1, 3, 5] },
  { id: 'diligence', nom: 'Diligences', avis: 3, etoiles: 6, bonus: 'ville', cartes: ['8', '9', '10'], dollars: [2, 4, 7] },
  { id: 'train', nom: 'Trains', avis: 4, etoiles: 8, bonus: 'piste', cartes: ['J', 'Q', 'K'], dollars: [3, 6, 10] },
];

// La mine. « acces » : [salle du dessus (null : l'entrée), première carte, dernière carte]. « compte » : ce que
// comptent les étoiles d'argent d'une salle du fond.
export const MINE = [
  { id: 'm11', niveau: 1, marteau: 1, or: 1, acces: [[null, 'A', '7']] },
  { id: 'm12', niveau: 1, batee: 1, or: 1, acces: [[null, '8', 'K']] },
  { id: 'm21', niveau: 2, bonus: 'badlands', or: 1, acces: [['m11', 'A', '4']] },
  { id: 'm22', niveau: 2, bonus: 'piste', or: 1, acces: [['m11', '5', '7'], ['m12', '8', '10']] },
  { id: 'm23', niveau: 2, bonus: 'ville', or: 1, acces: [['m12', 'J', 'K']] },
  { id: 'm31', niveau: 3, etoiles: 1, avis: 1, or: 6, acces: [['m21', 'A', '3']] },
  { id: 'm32', niveau: 3, etoiles: 2, avis: 1, or: 4, acces: [['m21', '4', '5'], ['m22', '6', '7']] },
  { id: 'm33', niveau: 3, etoiles: 3, avis: 1, or: 2, acces: [['m22', '8', '9'], ['m23', '10', 'J']] },
  { id: 'm34', niveau: 3, etoiles: 4, avis: 1, acces: [['m23', 'Q', 'K']] },
  { id: 'm41', niveau: 4, avis: 1, compte: 'tombes', acces: [['m31', 'A', '2']] },
  { id: 'm42', niveau: 4, avis: 2, compte: 'batiments', acces: [['m31', '3', '4'], ['m32', '5', '6']] },
  { id: 'm43', niveau: 4, avis: 3, compte: 'salles', acces: [['m32', '7', '8'], ['m33', '9', '10']] },
  { id: 'm44', niveau: 4, avis: 2, compte: 'arrets', acces: [['m33', '10', 'J'], ['m34', 'J', 'Q']] },
  { id: 'm45', niveau: 4, avis: 1, compte: 'braquages', acces: [['m34', 'Q', 'K']] },
];

// La ville : « prime » est le cadeau de la première visite.
export const VILLE = [
  { carte: 'A', id: 'croque-mort', nom: 'Croque-mort', prime: { bonus: 'mine' } },
  { carte: '2', id: 'banque', nom: 'Banque', prime: { etoiles: 1 } },
  { carte: '3', id: 'cachette', nom: 'Cachette', prime: { etoiles: 1 } },
  { carte: '4', id: 'ecuries', nom: 'Écuries', prime: { bonus: 'cimetiere' } },
  { carte: '5', id: 'magasin', nom: 'Magasin général', prime: { bonus: 'piste' } },
  { carte: '6', id: 'eglise', nom: 'Église', prime: { etoiles: 1 } },
  { carte: '7', id: 'hotel', nom: 'Hôtel', prime: { bonus: 'badlands' } },
  { carte: '8', id: 'terres', nom: 'Bureau foncier', prime: { bonus: 'cimetiere' } },
  { carte: '9', id: 'armurerie', nom: 'Armurerie', prime: { bonus: 'piste' } },
  { carte: '10', id: 'cautions', nom: 'Cautions', prime: { etoiles: 1 } },
  { carte: 'J', id: 'sherif', nom: 'Bureau du shérif', prime: { bonus: 'mine' } },
  { carte: 'Q', id: 'saloon', nom: 'Saloon', prime: { etoiles: 1 } },
  { carte: 'K', id: 'club', nom: 'Club des prospecteurs', prime: { bonus: 'badlands' } },
];
// Ce qu'on garde une fois acheté ou gagné (« batee » : la batée du magasin, pour ne pas la revendre).
export const OBJETS = ['pelle', 'cheval-travail', 'cheval-piste', 'batee', 'pioche', 'bandana', 'pistolet', 'carabine'];
export const PLUS = { 'cheval-piste': 6, pistolet: 2, carabine: 4, pioche: 2, bandana: 1 };
export const BANQUE = { prix: 4, mises: ['rouge', 'noir'] };
export const CACHETTE = { max: 4 };
export const ECURIES = { travail: { objet: 'cheval-travail', prix: 3, marteau: 1, etoiles: 1 }, piste: { objet: 'cheval-piste', prix: 4 } };
export const MAGASIN = { batee: { objet: 'batee', prix: 3, batee: 1, etoiles: 1 }, pioche: { objet: 'pioche', prix: 2, etoiles: 1 }, bandana: { objet: 'bandana', prix: 1 } };
export const EGLISE = { prix: 1, max: 8 };
export const HOTEL = { prix: 2, etoiles: [2, 7, 14, 23] };
export const TERRES = { valeurs: [3, 1, 1, 1, 2, 1, 1, 1, 3], prix: { deux: 4, ligne: 6, coude: 8 }, prime: 7 };
export const ARMURERIE = { pistolet: { objet: 'pistolet', prix: 3 }, carabine: { objet: 'carabine', prix: 4 } };
export const HORS_LA_LOI = ['J', 'Q', 'K'];
export const PRIMES = { dollars: { dollars: 4 }, or: { or: 2 }, gracie: { gracie: 2 } };
export const BUREAU = { etoile: { etoiles: 1 }, gracie: { gracie: 2 } };
export const SALOON = { prix: 2, max: 8 };
export const CLUB = { prix: 1, max: 8 };

// Le cimetière : neuf tombes en trois rangs (0 à 8), celle du centre déjà entourée ; une récompense entre deux voisines.
export const CENTRE = 4;
export const CIMETIERE = [
  { entre: [0, 1], bonus: 'badlands' }, { entre: [1, 2], etoiles: 2 },
  { entre: [0, 3], or: 4 }, { entre: [1, 4], marteau: 1 }, { entre: [2, 5], bonus: 'piste' },
  { entre: [3, 4], dollars: 4 }, { entre: [4, 5], or: 2 },
  { entre: [3, 6], bonus: 'mine' }, { entre: [4, 7], batee: 1 }, { entre: [5, 8], dollars: 8 },
  { entre: [6, 7], etoiles: 2 }, { entre: [7, 8], bonus: 'ville' },
];

// Le tableau des mains de poker, de la plus forte à la plus faible.
export const MAINS = [
  { id: 'quinte-royale', nom: 'Quinte flush royale', dollars: 10, etoiles: 9 },
  { id: 'quinte-flush', nom: 'Quinte flush', dollars: 9, etoiles: 8 },
  { id: 'carre', nom: 'Carré', dollars: 8, etoiles: 7 },
  { id: 'full', nom: 'Full', dollars: 7, etoiles: 6 },
  { id: 'couleur', nom: 'Couleur', dollars: 6, etoiles: 5 },
  { id: 'quinte', nom: 'Quinte', dollars: 5, etoiles: 4 },
  { id: 'brelan', nom: 'Brelan', dollars: 4, etoiles: 3 },
  { id: 'deux-paires', nom: 'Deux paires', dollars: 3, etoiles: 2 },
  { id: 'paire', nom: 'Une paire', dollars: 2, etoiles: 1 },
];
// Ce que coûte une arrestation, manche par manche : des dollars ou des étoiles. À 14 avis ou plus, des étoiles.
export const PEINES = [{ dollars: 10, etoiles: 4 }, { dollars: 14, etoiles: 6 }, { dollars: 18, etoiles: 8 }];
export const AVIS_SANS_RECOURS = 14;
export const DOLLARS_PAR_MARTEAU = 2;
// Les titres de fin de partie du livret : un mot pour le score, un mot pour les avis de recherche.
const TITRES_SCORE = [[80, 'Legendary'], [70, 'Sharpshootin’'], [60, 'Pioneerin’'], [50, 'Rusty'], [0, 'Tenderfooted']];
const TITRES_AVIS = [[14, 'Outlaw'], [10, 'Desperado'], [7, 'Buckaroo'], [4, 'Homesteader'], [0, 'Deputy']];

const salle = (id) => MINE.find((s) => s.id === id) ?? null;
const batiment = (id) => VILLE.find((b) => b.id === id) ?? null;
const rangDe = (carte) => CIBLES.find((r) => r.cartes.includes(carte)) ?? null;
const carteValide = (c) => Boolean(c) && Number.isInteger(c.v) && c.v >= 1 && c.v <= VALEURS.length && COULEURS.includes(c.c);

// La main que font des cartes de poker : l'identifiant d'une ligne du tableau, ou null (moins qu'une paire). Une
// quinte et une couleur demandent cinq cartes ; l'as vaut 1 ou suit le roi.
export function mainDe(cartes) {
  const valides = (Array.isArray(cartes) ? cartes : []).filter(carteValide);
  const comptes = new Map();
  for (const c of valides) comptes.set(c.v, (comptes.get(c.v) ?? 0) + 1);
  const groupes = [...comptes.values()].sort((a, b) => b - a);
  const valeurs = [...comptes.keys()].sort((a, b) => a - b);
  const cinq = valides.length === CARTES_PAR_MANCHE;
  const couleur = cinq && valides.every((c) => c.c === valides[0].c);
  const royale = valeurs.join() === '1,10,11,12,13';
  const suite = cinq && valeurs.length === CARTES_PAR_MANCHE && (valeurs[4] - valeurs[0] === 4 || royale);
  if (couleur && royale) return 'quinte-royale';
  if (couleur && suite) return 'quinte-flush';
  if (groupes[0] === 4) return 'carre';
  if (groupes[0] === 3 && groupes[1] === 2) return 'full';
  if (couleur) return 'couleur';
  if (suite) return 'quinte';
  if (groupes[0] === 3) return 'brelan';
  if (groupes[0] === 2 && groupes[1] === 2) return 'deux-paires';
  if (groupes[0] === 2) return 'paire';
  return null;
}

// La forme que dessinent des cases de la grille du bureau foncier : 'deux' (deux cases voisines), 'ligne' (trois en
// ligne), 'coude' (trois en angle), ou null. Les formes se tournent et se retournent.
export function formeDe(cases) {
  if (!Array.isArray(cases) || new Set(cases).size !== cases.length || cases.some((k) => !Number.isInteger(k) || k < 0 || k > 8)) return null;
  const voisines = (a, b) => Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) + Math.abs((a % 3) - (b % 3)) === 1;
  if (cases.length === 2) return voisines(cases[0], cases[1]) ? 'deux' : null;
  if (cases.length !== 3) return null;
  if ([[0, 1], [0, 2], [1, 2]].filter(([i, j]) => voisines(cases[i], cases[j])).length !== 2) return null;
  return new Set(cases.map((k) => Math.floor(k / 3))).size === 1 || new Set(cases.map((k) => k % 3)).size === 1 ? 'ligne' : 'coude';
}

// --- La feuille d'un joueur ---

const idsDe = (partie) => partie.participants.map((p) => p.id);
const nombre = (x, defaut = 0, max = RESERVE_MAX) => (Number.isInteger(x) ? Math.max(0, Math.min(max, x)) : defaut);
const liste = (x) => (Array.isArray(x) ? x : []);
const mancheDe = (detail) => Math.max(1, nombre(detail?.manche, 1, MANCHES));
const phaseDe = (detail) => (detail?.phase === 1 ? 1 : 0);
const carteSherifDe = (detail) => (Number.isInteger(detail?.carteSherif) && detail.carteSherif >= 1 && detail.carteSherif <= VALEURS.length ? detail.carteSherif : null);
const REGLEMENTS = ['pot-de-vin', 'libre', 'dollars', 'etoiles'];

// Feuille remise en forme : chaque liste triée, sans doublon, dans ses bornes. C'est toujours une copie.
function feuilleDe(detail, idJoueur) {
  const s = detail?.feuilles?.[idJoueur] ?? {};
  const mine = [];
  for (const x of MINE) if (liste(s.mine).includes(x.id) && x.acces.some(([parent]) => parent === null || mine.includes(parent))) mine.push(x.id);
  const cibles = {};
  for (const carte of CIBLES.flatMap((r) => r.cartes)) if (['reussi', 'rate'].includes(s.cibles?.[carte])) cibles[carte] = s.cibles[carte];
  const poker = Array.from({ length: MANCHES }, (_, m) => {
    const colonne = [];
    for (const c of liste(liste(s.poker)[m])) {
      if (!carteValide(c) || colonne.length >= CARTES_PAR_MANCHE || colonne.some((x) => x.v === c.v && x.c === c.c)) continue;
      colonne.push({ v: c.v, c: c.c });
    }
    return colonne;
  });
  return {
    dollars: nombre(s.dollars, DEPART.dollars),
    or: nombre(s.or, DEPART.or),
    etoiles: nombre(s.etoiles),
    avis: nombre(s.avis),
    batees: nombre(s.batees, 0, OUTILS_MAX),
    marteaux: nombre(s.marteaux, 0, OUTILS_MAX),
    piste: PISTE.map((_, k) => k).filter((k) => liste(s.piste).includes(k)),
    cibles, mine,
    ville: VILLE.map((b) => b.carte).filter((c) => liste(s.ville).includes(c)),
    objets: OBJETS.filter((o) => liste(s.objets).includes(o)),
    banque: BANQUE.mises.filter((c) => liste(s.banque).includes(c)),
    hotel: nombre(s.hotel, 0, HOTEL.etoiles.length),
    terres: TERRES.valeurs.map((_, k) => k).filter((k) => liste(s.terres).includes(k)),
    horsLaLoi: HORS_LA_LOI.filter((c) => liste(s.horsLaLoi).includes(c)),
    tombes: [0, 1, 2, 3, 5, 6, 7, 8].filter((k) => liste(s.tombes).includes(k)),
    poker,
    mains: Array.from({ length: MANCHES }, (_, m) => (MAINS.some((x) => x.id === liste(s.mains)[m]) || liste(s.mains)[m] === 'rien' ? s.mains[m] : null)),
    sherif: Array.from({ length: MANCHES }, (_, m) => (REGLEMENTS.includes(liste(s.sherif)[m]) ? s.sherif[m] : null)),
    carnet: liste(s.carnet).filter((r) => REGIONS.includes(r)),
  };
}
const avec = (detail, idJoueur, f) => ({ ...detail, manche: mancheDe(detail), phase: phaseDe(detail), carteSherif: carteSherifDe(detail), feuilles: { ...(detail?.feuilles ?? {}), [idJoueur]: f } });

// Les gestes qui changent une feuille (ils la modifient sur place : la feuille est une copie).
// Donne une récompense du plateau : étoiles, dollars, pépites, avis de recherche (ou avis barrés), outils, action.
function donner(f, r) {
  f.etoiles = Math.min(RESERVE_MAX, f.etoiles + (r.etoiles ?? 0));
  f.dollars = Math.min(RESERVE_MAX, f.dollars + (r.dollars ?? 0));
  f.or = Math.min(RESERVE_MAX, f.or + (r.or ?? 0));
  f.avis = Math.max(0, Math.min(RESERVE_MAX, f.avis + (r.avis ?? 0) - (r.gracie ?? 0)));
  f.batees = Math.min(OUTILS_MAX, f.batees + (r.batee ?? 0));
  f.marteaux = Math.min(OUTILS_MAX, f.marteaux + (r.marteau ?? 0));
  if (r.bonus) f.carnet.push(r.bonus);
}
// Raye du carnet une action de cette région : c'est elle qu'on vient de jouer, s'il y en avait une.
function jouer(f, region) {
  const k = f.carnet.indexOf(region);
  if (k >= 0) f.carnet.splice(k, 1);
}
const positionDe = (f) => (f.piste.length ? f.piste[f.piste.length - 1] : -1);
const armeDe = (f) => (f.objets.includes('carabine') ? 'carabine' : f.objets.includes('pistolet') ? 'pistolet' : null);

// Ce que demande une visite : { motif } si elle est refusée, sinon ce qu'elle coûte (dollars, or), l'objet gagné, la
// récompense, et « apres » pour ce qui s'écrit sur la feuille.
function projet(f, b, choix) {
  const dejaVenu = f.ville.includes(b.carte);
  const vide = choix === null || choix === undefined || choix === 0;
  const simple = () => (dejaVenu ? { motif: 'rien' } : {}); // une visite pour le seul cadeau de la première fois
  if (b.id === 'croque-mort') return !dejaVenu ? {} : f.objets.includes('pelle') ? { motif: 'rien' } : { objet: 'pelle' };
  if (b.id === 'cachette') { const n = Math.min(CACHETTE.max, f.avis); return n ? { gain: { gracie: n } } : simple(); }
  if (b.id === 'sherif') return Object.hasOwn(BUREAU, choix ?? '') ? { gain: BUREAU[choix] } : { motif: 'choix' };
  if (vide) return simple();
  if (b.id === 'banque') {
    if (!BANQUE.mises.includes(choix)) return { motif: 'choix' };
    return f.banque.includes(choix) ? { motif: 'deja' } : { dollars: BANQUE.prix, apres: (x) => { x.banque = BANQUE.mises.filter((c) => c === choix || x.banque.includes(c)); } };
  }
  if (b.id === 'ecuries' || b.id === 'magasin' || b.id === 'armurerie') {
    const rayon = { ecuries: ECURIES, magasin: MAGASIN, armurerie: ARMURERIE }[b.id];
    if (typeof choix !== 'string' || !Object.hasOwn(rayon, choix)) return { motif: 'choix' };
    const article = rayon[choix];
    if (f.objets.includes(article.objet)) return { motif: 'deja' };
    if (choix === 'carabine' && !f.objets.includes('pistolet')) return { motif: 'pistolet' };
    return { dollars: article.prix, objet: article.objet, gain: article };
  }
  if (b.id === 'eglise' || b.id === 'saloon' || b.id === 'club') {
    const regle = { eglise: EGLISE, saloon: SALOON, club: CLUB }[b.id];
    if (!Number.isInteger(choix) || choix < 0) return { motif: 'choix' };
    if (choix > regle.max) return { motif: 'trop' };
    if (b.id === 'eglise') return choix > f.avis ? { motif: 'avis' } : { dollars: choix * regle.prix, gain: { gracie: choix } };
    return b.id === 'saloon' ? { dollars: choix * regle.prix, gain: { etoiles: choix } } : { or: choix * regle.prix, gain: { etoiles: choix } };
  }
  if (b.id === 'hotel') {
    if (choix !== 'nuit') return { motif: 'choix' };
    return f.hotel >= HOTEL.etoiles.length ? { motif: 'plein' } : { dollars: HOTEL.prix, apres: (x) => { x.hotel += 1; } };
  }
  if (b.id === 'terres') {
    const forme = formeDe(choix);
    if (!forme) return { motif: 'forme' };
    if (choix.some((k) => f.terres.includes(k))) return { motif: 'prises' };
    const etoiles = choix.reduce((s, k) => s + TERRES.valeurs[k], 0) + (f.terres.length + choix.length === TERRES.valeurs.length ? TERRES.prime : 0);
    return { dollars: TERRES.prix[forme], gain: { etoiles }, apres: (x) => { x.terres = [...x.terres, ...choix].sort((a, c) => a - c); } };
  }
  if (b.id === 'cautions') {
    if (!HORS_LA_LOI.includes(choix)) return { motif: 'choix' };
    return f.horsLaLoi.includes(choix) ? { motif: 'deja' } : { apres: (x) => { x.horsLaLoi = HORS_LA_LOI.filter((c) => c === choix || x.horsLaLoi.includes(c)); } };
  }
  return { motif: 'batiment' };
}

export const fliptown = {
  id: 'fliptown',
  nom: 'Fliptown',
  joueurs: [1, 4],

  depart: () => ({ manche: 1, phase: 0, carteSherif: null, feuilles: {} }),
  feuille: feuilleDe,
  manche: mancheDe,
  phase: phaseDe,
  formeDe,
  // Ce que la feuille donne à lire : où l'on est sur la piste, ce que les objets ajoutent à la carte, les salles de la
  // mine (« faite », « ouverte », « fermee »), les tombes entourées (celle du centre comprise), la main de la manche.
  etat(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const position = positionDe(f);
    const arme = armeDe(f);
    const cartes = f.poker[mancheDe(detail) - 1];
    return {
      position,
      sautes: PISTE.map((_, k) => k).filter((k) => k < position && !f.piste.includes(k)),
      plus: { piste: f.objets.includes('cheval-piste') ? PLUS['cheval-piste'] : 0, braquage: arme ? PLUS[arme] : 0, mine: f.objets.includes('pioche') ? PLUS.pioche : 0 },
      moinsAvis: f.objets.includes('bandana') ? PLUS.bandana : 0,
      salles: Object.fromEntries(MINE.map((x) => [x.id, f.mine.includes(x.id) ? 'faite' : x.acces.some(([parent]) => parent === null || f.mine.includes(parent)) ? 'ouverte' : 'fermee'])),
      ami: f.ville.includes('A'),
      pelle: f.objets.includes('pelle'),
      arme,
      tombes: f.tombes.length + 1,
      cartes: cartes.length,
      main: mainDe(cartes),
    };
  },

  // --- La piste ---
  // Pourquoi on ne peut pas s'arrêter là : 'arret' (il n'existe pas), 'derriere' (on l'a passé), 'choix' (l'arrêt du 2
  // attend qu'on dise batée ou marteau) ; null si on peut.
  motifArret(detail, idJoueur, k, option = null) {
    if (!Number.isInteger(k) || !PISTE[k]) return 'arret';
    if (k <= positionDe(feuilleDe(detail, idJoueur))) return 'derriere';
    return PISTE[k].choix && !PISTE[k].choix.includes(option) ? 'choix' : null;
  },
  // S'arrête à un arrêt de la piste : les arrêts passés sans être entourés sont perdus.
  arret(detail, idJoueur, k, option = null) {
    if (this.motifArret(detail, idJoueur, k, option) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    jouer(f, 'piste');
    f.piste.push(k);
    donner(f, PISTE[k]);
    if (PISTE[k].choix) donner(f, option === 'batee' ? { batee: 1 } : { marteau: 1 });
    return avec(detail, idJoueur, f);
  },

  // --- Les Badlands ---
  // 'cible' (elle n'existe pas), 'faite' (déjà entourée) ; null si on peut la braquer.
  motifBraquage(detail, idJoueur, carte) {
    if (!rangDe(carte)) return 'cible';
    return feuilleDe(detail, idJoueur).cibles[carte] ? 'faite' : null;
  },
  // Entoure une cible. Réussi : tous les avis, les étoiles et les dollars ; raté : tous les avis, la moitié des
  // étoiles. Le bandana retire 1 avis. Les trois cibles du rang entourées donnent son action.
  braquer(detail, idJoueur, carte, reussi) {
    if (typeof reussi !== 'boolean' || this.motifBraquage(detail, idJoueur, carte) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    const rang = rangDe(carte);
    jouer(f, 'badlands');
    f.cibles[carte] = reussi ? 'reussi' : 'rate';
    donner(f, { avis: Math.max(0, rang.avis - (f.objets.includes('bandana') ? PLUS.bandana : 0)), etoiles: reussi ? rang.etoiles : rang.etoiles / 2, dollars: reussi ? rang.dollars[rang.cartes.indexOf(carte)] : 0 });
    if (rang.cartes.every((c) => f.cibles[c])) donner(f, { bonus: rang.bonus });
    return avec(detail, idJoueur, f);
  },

  // --- La mine ---
  // 'salle' (elle n'existe pas), 'faite', 'fermee' (aucune salle entourée n'y mène) ; null si on peut y descendre.
  motifSalle(detail, idJoueur, idSalle) {
    const x = salle(idSalle);
    if (!x) return 'salle';
    const f = feuilleDe(detail, idJoueur);
    if (f.mine.includes(idSalle)) return 'faite';
    return x.acces.some(([parent]) => parent === null || f.mine.includes(parent)) ? null : 'fermee';
  },
  descendre(detail, idJoueur, idSalle) {
    if (this.motifSalle(detail, idJoueur, idSalle) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    jouer(f, 'mine');
    f.mine = MINE.map((x) => x.id).filter((id) => id === idSalle || f.mine.includes(id));
    donner(f, salle(idSalle));
    return avec(detail, idJoueur, f);
  },

  // --- La ville ---
  // Pourquoi la visite est refusée : 'batiment', 'choix' (ce qu'on demande n'existe pas), 'rien' (rien à y gagner),
  // 'deja' (objet déjà acheté, hors-la-loi déjà traqué, mise déjà faite), 'dollars', 'or', 'trop' (plus de 8),
  // 'avis' (plus de dons que d'avis), 'plein' (hôtel), 'forme' et 'prises' (bureau foncier), 'pistolet' (la carabine
  // l'attend) ; null si on peut.
  motifVisite(detail, idJoueur, idBatiment, choix = null) {
    const b = batiment(idBatiment);
    if (!b) return 'batiment';
    const f = feuilleDe(detail, idJoueur);
    const p = projet(f, b, choix);
    if (p.motif) return p.motif;
    if ((p.dollars ?? 0) > f.dollars) return 'dollars';
    return (p.or ?? 0) > f.or ? 'or' : null;
  },
  // Visite un bâtiment. « choix » : 'rouge' ou 'noir' (banque : une mise par visite, les deux se cumulent), 'travail' ou 'piste' (écuries), 'batee', 'pioche' ou
  // 'bandana' (magasin), le nombre de dons (église), 'nuit' (hôtel), les cases prises (bureau foncier), 'pistolet' ou
  // 'carabine', 'J', 'Q' ou 'K' (cautions), 'etoile' ou 'gracie' (bureau du shérif), le nombre d'étoiles (saloon,
  // club). Sans choix : une première visite pour son seul cadeau.
  visiter(detail, idJoueur, idBatiment, choix = null) {
    if (this.motifVisite(detail, idJoueur, idBatiment, choix) !== null) return null;
    const b = batiment(idBatiment);
    const f = feuilleDe(detail, idJoueur);
    const p = projet(f, b, choix);
    jouer(f, 'ville');
    if (!f.ville.includes(b.carte)) {
      f.ville = VILLE.map((x) => x.carte).filter((c) => c === b.carte || f.ville.includes(c));
      donner(f, b.prime);
    }
    f.dollars -= p.dollars ?? 0;
    f.or -= p.or ?? 0;
    if (p.objet) f.objets = OBJETS.filter((o) => o === p.objet || f.objets.includes(o));
    if (p.gain) donner(f, p.gain);
    p.apres?.(f);
    return avec(detail, idJoueur, f);
  },
  // La banque paie : les trois cartes du tour sont d'une couleur misée. 1, 2 ou 3 étoiles selon la manche.
  banquePaie(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    if (!f.banque.length) return null;
    donner(f, { etoiles: mancheDe(detail) });
    return avec(detail, idJoueur, f);
  },
  // Un hors-la-loi traqué est sorti : 'dollars' (4), 'or' (2 pépites) ou 'gracie' (2 avis barrés).
  prime(detail, idJoueur, quoi) {
    const f = feuilleDe(detail, idJoueur);
    if (!f.horsLaLoi.length || typeof quoi !== 'string' || !Object.hasOwn(PRIMES, quoi)) return null;
    donner(f, PRIMES[quoi]);
    return avec(detail, idJoueur, f);
  },

  // --- Le cimetière ---
  // 'tombe' (elle n'existe pas), 'faite' (déjà entourée, comme celle du centre) ; null si on peut.
  motifTombe(detail, idJoueur, k) {
    if (!Number.isInteger(k) || k < 0 || k > 8) return 'tombe';
    return k === CENTRE || feuilleDe(detail, idJoueur).tombes.includes(k) ? 'faite' : null;
  },
  // Entoure une tombe : 1 avis de recherche (sauf ami du croque-mort), 1 étoile avec la pelle, et la récompense de
  // chaque paire de tombes voisines que cela complète.
  fouiller(detail, idJoueur, k) {
    if (this.motifTombe(detail, idJoueur, k) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    jouer(f, 'cimetiere');
    donner(f, { avis: f.ville.includes('A') ? 0 : 1, etoiles: f.objets.includes('pelle') ? 1 : 0 });
    for (const r of CIMETIERE) if (r.entre.includes(k) && r.entre.every((t) => t === k || t === CENTRE || f.tombes.includes(t))) donner(f, r);
    f.tombes = [...f.tombes, k].sort((a, b) => a - b);
    return avec(detail, idJoueur, f);
  },

  // --- Le poker ---
  // 'phase' (les tours sont finis), 'carte' (elle n'existe pas), 'pleine' (cinq cartes), 'double' ; null si on peut.
  motifCarte(detail, idJoueur, v, c) {
    if (!carteValide({ v, c })) return 'carte';
    if (phaseDe(detail) !== 0) return 'phase';
    const colonne = feuilleDe(detail, idJoueur).poker[mancheDe(detail) - 1];
    if (colonne.length >= CARTES_PAR_MANCHE) return 'pleine';
    return colonne.some((x) => x.v === v && x.c === c) ? 'double' : null;
  },
  // Pose la carte de poker du tour dans la colonne de la manche.
  poser(detail, idJoueur, v, c) {
    if (this.motifCarte(detail, idJoueur, v, c) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    f.poker[mancheDe(detail) - 1].push({ v, c });
    return avec(detail, idJoueur, f);
  },
  // Reprend la dernière carte posée dans la manche (une erreur de saisie).
  reprendre(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    if (phaseDe(detail) !== 0 || !f.poker[mancheDe(detail) - 1].length) return null;
    f.poker[mancheDe(detail) - 1].pop();
    return avec(detail, idJoueur, f);
  },
  // Les joueurs à qui il manque des cartes de poker dans la manche : [{ id, cartes }].
  cartesManquantes(detail, ids) {
    return ids.map((id) => ({ id, cartes: feuilleDe(detail, id).poker[mancheDe(detail) - 1].length })).filter((x) => x.cartes < CARTES_PAR_MANCHE);
  },

  // --- Les manches ---
  // Les joueurs que le shérif n'a pas encore réglés ([] pendant les tours).
  aRegler(detail, ids) {
    if (phaseDe(detail) !== 1) return [];
    return ids.filter((id) => feuilleDe(detail, id).sherif[mancheDe(detail) - 1] === null);
  },
  // Ce qui vient : 'sherif' (finir les tours), 'attente' (le shérif n'a pas réglé tout le monde), 'manche' (la manche
  // suivante), null après le shérif de la dernière manche.
  prochaine(detail, ids) {
    if (phaseDe(detail) === 0) return 'sherif';
    if (this.aRegler(detail, ids).length) return 'attente';
    return mancheDe(detail) < MANCHES ? 'manche' : null;
  },
  // Finit les tours (la main de chacun est payée, puis 1 pépite par batée et 2 dollars par marteau ; qui a 0 ou 1 avis
  // est libre d'office, la plus petite carte valant 1), ou passe à la manche suivante. Rend null s'il faut attendre.
  avancer(detail, ids) {
    const suite = this.prochaine(detail, ids);
    const m = mancheDe(detail);
    if (suite === 'manche') return { ...detail, manche: m + 1, phase: 0, carteSherif: null };
    if (suite !== 'sherif') return null;
    let d = { ...detail, feuilles: { ...(detail?.feuilles ?? {}) } };
    for (const id of ids) {
      const f = feuilleDe(d, id);
      const idMain = mainDe(f.poker[m - 1]);
      const paye = MAINS.find((x) => x.id === idMain);
      f.mains[m - 1] = idMain ?? 'rien';
      donner(f, { dollars: (paye?.dollars ?? 0) + DOLLARS_PAR_MARTEAU * f.marteaux, etoiles: paye?.etoiles ?? 0, or: f.batees });
      if (f.avis <= 1) f.sherif[m - 1] = 'libre';
      d = avec(d, id, f);
    }
    return { ...d, manche: m, phase: 1, carteSherif: null };
  },
  // La partie peut finir : le shérif de la troisième manche a réglé tout le monde.
  fin(partie) {
    const d = partie.detail;
    return mancheDe(d) === MANCHES && phaseDe(d) === 1 && this.aRegler(d, idsDe(partie)).length === 0 ? 'manches' : null;
  },
  blocage: () => null,

  // --- Le shérif ---
  // Où en est un joueur devant le shérif : { regle (ce qui a été décidé, ou null), avis, peutSoudoyer, carte (celle du
  // shérif, ou null), arrete (true, false, ou null tant que la carte n'est pas retournée), peine, peutPayer (en
  // dollars : il faut les avoir, et moins de 14 avis) }.
  verdict(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const m = mancheDe(detail);
    const carte = carteSherifDe(detail);
    const peine = PEINES[m - 1];
    return {
      regle: f.sherif[m - 1], avis: f.avis,
      peutSoudoyer: phaseDe(detail) === 1 && f.sherif[m - 1] === null && f.avis > 0 && f.or >= f.avis,
      carte, arrete: f.avis <= 1 ? false : carte === null ? null : carte < f.avis,
      peine, peutPayer: f.avis < AVIS_SANS_RECOURS && f.dollars >= peine.dollars,
    };
  },
  // Paie le shérif : 1 pépite par avis de recherche, sans en barrer aucun.
  soudoyer(detail, idJoueur) {
    if (!this.verdict(detail, idJoueur).peutSoudoyer) return null;
    const f = feuilleDe(detail, idJoueur);
    f.or -= f.avis;
    f.sherif[mancheDe(detail) - 1] = 'pot-de-vin';
    return avec(detail, idJoueur, f);
  },
  // Retourne la carte du shérif (de 1, l'as, à 13, le roi) : elle vaut pour toute la table.
  reveler(detail, v) {
    if (phaseDe(detail) !== 1 || carteSherifDe(detail) !== null || !Number.isInteger(v) || v < 1 || v > VALEURS.length) return null;
    return { ...detail, manche: mancheDe(detail), phase: 1, carteSherif: v };
  },
  // Le shérif règle un joueur : libre si la carte vaut au moins ses avis ; sinon « choix » dit ce qu'il perd,
  // 'dollars' ou 'etoiles' (autant d'étoiles qu'il en a).
  juger(detail, idJoueur, choix = null) {
    const v = this.verdict(detail, idJoueur);
    if (phaseDe(detail) !== 1 || v.regle !== null || v.arrete === null) return null;
    const f = feuilleDe(detail, idJoueur);
    if (!v.arrete) f.sherif[mancheDe(detail) - 1] = 'libre';
    else if (choix === 'dollars' && v.peutPayer) { f.dollars -= v.peine.dollars; f.sherif[mancheDe(detail) - 1] = 'dollars'; }
    else if (choix === 'etoiles') { f.etoiles = Math.max(0, f.etoiles - v.peine.etoiles); f.sherif[mancheDe(detail) - 1] = 'etoiles'; }
    else return null;
    return avec(detail, idJoueur, f);
  },

  // --- Le carnet et les réserves ---
  // Raye à la main une action du carnet (celle qu'on ne jouera pas).
  rayer(detail, idJoueur, k) {
    const f = feuilleDe(detail, idJoueur);
    if (!Number.isInteger(k) || k < 0 || k >= f.carnet.length) return null;
    f.carnet.splice(k, 1);
    return avec(detail, idJoueur, f);
  },
  // Corrige une réserve à la main : 'dollars', 'or', 'etoiles', 'avis', 'batees', 'marteaux'.
  ajuster(detail, idJoueur, quoi, n) {
    const f = feuilleDe(detail, idJoueur);
    if (!['dollars', 'or', 'etoiles', 'avis', 'batees', 'marteaux'].includes(quoi) || !Number.isInteger(n) || n === 0) return null;
    const max = quoi === 'batees' || quoi === 'marteaux' ? OUTILS_MAX : RESERVE_MAX;
    if (f[quoi] + n < 0 || f[quoi] + n > max) return null;
    f[quoi] += n;
    return avec(detail, idJoueur, f);
  },
  // Ce qu'un coup a changé : { dollars, or, etoiles, avis, batees, marteaux, bonus: [actions notées au carnet] }.
  effets(avant, apres, idJoueur) {
    const a = feuilleDe(avant, idJoueur);
    const b = feuilleDe(apres, idJoueur);
    const reste = [...a.carnet];
    const bonus = b.carnet.filter((r) => { const k = reste.indexOf(r); if (k < 0) return true; reste.splice(k, 1); return false; });
    return { dollars: b.dollars - a.dollars, or: b.or - a.or, etoiles: b.etoiles - a.etoiles, avis: b.avis - a.avis, batees: b.batees - a.batees, marteaux: b.marteaux - a.marteaux, bonus };
  },

  // --- Le décompte ---
  titre(total, avis) {
    const mot = (table, n) => table.find(([seuil]) => n >= seuil)[1];
    return `${mot(TITRES_SCORE, total)} ${mot(TITRES_AVIS, avis)}`;
  },
  // { etoiles, dollars (1 point par 4), or (1 par 2), mine (étoiles d'argent), hotel, total, avis, titre,
  //   salles: { m41: étoiles d'argent de la salle... } }
  decompte(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const comptes = { tombes: f.tombes.length + 1, batiments: f.ville.length, salles: f.mine.length, arrets: f.piste.length, braquages: Object.keys(f.cibles).length };
    const salles = Object.fromEntries(MINE.filter((x) => x.niveau === 4).map((x) => [x.id, f.mine.includes(x.id) ? comptes[x.compte] : 0]));
    const d = {
      etoiles: f.etoiles, dollars: Math.floor(f.dollars / 4), or: Math.floor(f.or / 2),
      mine: Object.values(salles).reduce((s, n) => s + n, 0), hotel: f.hotel ? HOTEL.etoiles[f.hotel - 1] : 0,
      salles, avis: f.avis,
    };
    d.total = d.etoiles + d.dollars + d.or + d.mine + d.hotel;
    d.titre = this.titre(d.total, d.avis);
    return d;
  },
  total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },

  // Égalité : le moins d'avis de recherche, puis le plus de pépites, puis le plus de dollars.
  resultat(partie) {
    const scores = this.totaux(partie);
    const departage = Object.fromEntries(idsDe(partie).map((idJoueur) => { const f = feuilleDe(partie.detail, idJoueur); return [idJoueur, -f.avis * 1e6 + f.or * 1e3 + f.dollars]; }));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', departage);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque joueur remplit son propre plateau : le téléphone passe de main en main. Trois manches de cinq tours. À chaque tour, trois cartes : la couleur de l’une choisit la région (cœur : piste ; pique : Badlands ; carreau : mine ; trèfle : ville), la valeur d’une autre le lieu, la troisième entre dans la main de poker. On peut laisser couleur et valeur pour fouiller une tombe.',
    'Piste : on s’arrête où l’on veut tant que sa carte vaut au moins celle de l’arrêt ; les arrêts sautés sont perdus. Badlands : on entoure une cible et on tire une carte de braquage ; au moins la valeur de la cible, on gagne tout, sinon tous les avis de recherche et la moitié des étoiles. Mine : on descend d’une salle entourée à sa voisine du dessous. Ville : un bâtiment par carte, qu’on peut revisiter.',
    'L’app donne ce que chaque lieu rapporte et note au carnet les actions gagnées dans une autre région : elles se jouent tout de suite, sans regarder la valeur de sa carte. Une pépite change la valeur de sa carte de 1, deux pépites changent sa couleur.',
    'Fin de manche, d’un toucher : la main de poker de chacun est payée (une paire : 2 dollars et 1 étoile, jusqu’à 10 dollars et 9 étoiles), puis 1 pépite par batée et 2 dollars par marteau. Vient le shérif : on le paie 1 pépite par avis de recherche, ou on retourne sa carte. Plus petite que ses avis, on est arrêté : 10, 14 puis 18 dollars, ou 4, 6 puis 8 étoiles ; à 14 avis ou plus, des étoiles.',
    'Fin : 1 point par étoile, 1 par 4 dollars, 1 par 2 pépites ; à l’hôtel, la dernière étoile d’argent entourée (2, 7, 14 ou 23) ; au fond de la mine, 1 étoile d’argent par tombe, bâtiment, salle, arrêt ou braquage entouré, selon la salle.',
    'Le plus grand total gagne. Égalité : le moins d’avis de recherche, puis le plus de pépites, puis le plus de dollars, sinon victoire partagée. Personnages, cartes Prime et cowbots ne sont pas dans l’app : leurs dollars, pépites et étoiles s’ajoutent à la main dans les réserves.',
  ],
};
