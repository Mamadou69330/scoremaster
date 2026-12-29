// Three Sisters : logique de la feuille et du score. Fonctions pures, testées dans tests/three-sisters.test.js ;
// l'écran est js/ecrans/three-sisters.js.
//
// Règle lue le 29 décembre 2026 dans le livret de l'éditeur (Motor City Gameworks / 25th Century Games, PDF anglais) ;
// la feuille est relue sur ses dessins, regardés à 500 % : le jardin entier (page 5), la zone 1 (page 7), la tulipe
// (page 8), le rucher et le verger (page 9), la remise (page 10), les marchandises et le compost (page 5).
// La feuille entière est dans l'app, comme à Qwixx et à Très Futé ! : chaque joueur remplit la sienne.
// - Huit manches. À son tour on prend un dé : une action de jardin dans la zone du dé (planter jusqu'à deux plants,
//   ou arroser la zone), puis l'action de la case du plateau. Chaque manche finit par un événement commun.
// - Jardin : six zones. Un maïs a 4 cases, un haricot 2 (il ne se plante que si son maïs a déjà 2 cases), une courge
//   de 1 à 4 cases. Planter coche la case du bas ; arroser coche la case suivante de tous les plants de la zone.
//   La dernière case d'un plant le récolte. Maïs récolté : 3 points ; haricot : 1 ; courge : des marchandises.
//   Deux courges voisines récoltées : une action sur la vivace dessinée entre elles. Les douze courges font une ronde.
// - Vivaces, rucher, verger, remise : des pistes qu'on coche case après case ; certaines cases donnent des
//   marchandises, du compost ou des actions à jouer aussitôt. Une vivace, un outil ne comptent que finis.
// - Marchandises : une étoile toutes les cinq cases, qui donne une action bonus (partout sauf au jardin).
//   Le nombre de marchandises fixe ce que rapporte le marché. Compost : il se dépense pour corriger un dé de 1.
// - Fin : jardin + vivaces + rucher + verger + remise. Égalité : le plus de points au jardin, sinon victoire partagée.
// L'app ne connaît ni les dés ni le tour de chacun : elle coche, donne ce que chaque case rapporte, note les actions
// à jouer dans un carnet et compte. Le solo contre la fermière Edith (qui barre des cases) n'est pas dans l'app.
//
// Détail enregistré : { manche: 3, feuilles: { p1: { mais: [24 niveaux], haricots: [24], courges: [12],
//   vivaces: { tulipe: 2 }, rucher: { ruche: 5, cire: 1 }, fruits: { pommes: 3 }, outils: { tracteur: 6 },
//   marchandises: 12, compost: 3 (cases cochées), depense: 1 (cases barrées), carnet: ['fruit', 'crocus'],
//   semis: { zone: 2, nb: 1 } (l'action Planter en cours) } } }. Un niveau est le nombre de cases cochées.
import { classer } from '../socle/classement.js';

// --- La feuille ---

// Maïs et haricots vont par pieds : un maïs et son haricot. Nombre de pieds par zone, de la zone 1 à la zone 6.
const PIEDS_PAR_ZONE = [3, 5, 4, 3, 5, 4];
export const PIEDS = PIEDS_PAR_ZONE.flatMap((n, z) => Array.from({ length: n }, () => ({ zone: z + 1 })));
export const piedsDe = (zone) => PIEDS.flatMap((p, i) => (p.zone === zone ? [i] : []));
export const CASES_MAIS = 4;
export const CASES_HARICOT = 2;
export const MAIS_POUR_HARICOT = 2;
export const POINTS_MAIS = 3;
export const POINTS_HARICOT = 1;

// Les douze courges, dans le sens des aiguilles d'une montre depuis le haut de la zone 1. « lien » : la vivace dessinée
// entre cette courge et la suivante (la dernière touche la première). Marchandises selon la hauteur : 1, 1, 2, 3.
const MARCHANDISES_PAR_COURGE = [0, 1, 1, 2, 3];
const courge = (zone, cases, lien) => ({ zone, cases, lien, marchandises: MARCHANDISES_PAR_COURGE[cases] });
export const COURGES = [
  courge(1, 1, 'iris'), courge(2, 4, 'tulipe'), courge(3, 2, 'jacinthe'), courge(3, 3, 'iris'),
  courge(4, 4, 'jonquille'), courge(4, 3, 'crocus'), courge(4, 1, 'hortensia'), courge(5, 2, 'tulipe'),
  courge(6, 4, 'jacinthe'), courge(6, 3, 'jonquille'), courge(1, 4, 'crocus'), courge(1, 3, 'hortensia'),
];
// Les courges d'une zone, dans l'ordre de la ronde (la zone 1 est à cheval sur la fin et le début).
export function courgesDe(zone) {
  const rangs = COURGES.flatMap((c, i) => (c.zone === zone ? [i] : []));
  const coupure = rangs.findIndex((i, k) => k > 0 && i !== rangs[k - 1] + 1);
  return coupure > 0 ? [...rangs.slice(coupure), ...rangs.slice(0, coupure)] : rangs;
}

// Une case : « rond » (une récolte, ou la case d'un bonus), m (marchandises), c (compost), a (actions à jouer),
// p (points en fin de partie), peche (marchandises par pêche récoltée ensuite), de (correction permise sur le dé).
const rond = (x = {}) => ({ rond: true, ...x });
const repete = (n, faire) => Array.from({ length: n }, (_, i) => faire(i));

// Vivaces : six cases de bas en haut ; la sixième finit la plante, qui vaut alors ses points.
export const TULIPE_MAX = 15;
export const VIVACES = [
  { id: 'tulipe', nom: 'Tulipe', points: 'fruits', cases: [{ a: ['fruit'] }, { peche: 2 }, {}, { peche: 3 }, {}, {}] },
  { id: 'hortensia', nom: 'Hortensia', points: 7, cases: [{ a: ['pomme'] }, {}, { a: ['mure'] }, { a: ['framboise'] }, { a: ['peche'] }, {}] },
  { id: 'iris', nom: 'Iris', points: 12, cases: [{ c: 1 }, { de: 1 }, {}, { de: 2 }, {}, {}] },
  { id: 'jacinthe', nom: 'Jacinthe', points: 10, cases: [{ m: 2 }, { m: 2 }, {}, { m: 2 }, {}, {}] },
  { id: 'crocus', nom: 'Crocus', points: 6, cases: [{ c: 2 }, { c: 1 }, { c: 1 }, { c: 2 }, {}, {}] },
  { id: 'jonquille', nom: 'Jonquille', points: 4, cases: [{ a: ['remise'] }, {}, { a: ['remise'] }, { a: ['remise'] }, { a: ['remise'] }, {}] },
];

// Rucher : la ruche de bas en haut, puis, une fois la ruche finie, la cire, le miel et l'essaim (la ruche divisée).
export const RUCHER = [
  { id: 'ruche', nom: 'Ruche', cases: [{}, rond({ a: ['fruit'] }), {}, rond({ a: ['fruit', 'fruit'] }), {}] },
  { id: 'cire', nom: 'Cire', cases: [rond({ m: 2, p: 2 }), rond({ m: 4, p: 2 }), {}, rond({ m: 4, p: 5 })] },
  { id: 'miel', nom: 'Miel', cases: [rond({ p: 5 }), rond({ p: 5 }), {}, rond({ p: 8 })] },
  { id: 'essaim', nom: 'Essaim', cases: [rond({ p: 3 }), rond({ a: ['planter'] }), rond({ a: ['fruit', 'fruit', 'fruit'] }), rond({ a: ['jardin', 'jardin'] })] },
];

// Verger : quatre rangées de gauche à droite. « action » : l'action qui ne vaut que pour ce fruit (celles de l'hortensia).
export const FRUITS = [
  { id: 'pommes', nom: 'Pommes', action: 'pomme', cases: [{}, rond({ p: 3 }), {}, ...repete(5, () => rond({ p: 3 }))] },
  { id: 'peches', nom: 'Pêches', action: 'peche', cases: repete(8, (i) => (i % 2 ? rond({ a: ['arroser'] }) : {})) },
  { id: 'mures', nom: 'Mûres', action: 'mure', cases: repete(7, () => rond({ p: 2 })) },
  { id: 'framboises', nom: 'Framboises', action: 'framboise', cases: repete(9, (i) => rond({ m: 3, ...(i % 3 === 2 ? { p: (i + 1) / 3 } : {}) })) },
];
export const POINTS_COUPE = [0, 1, 4, 7, 10];

// Remise : quinze outils, trois par étagère. « cases » : le nombre de cases à cocher ; « points » : un nombre, ou la
// façon de compter (fruits : sortes de fruits récoltées ; haricots : 1 par 2 haricots ; courges : la plus longue suite).
export const OUTILS = [
  { id: 'bocaux', nom: 'Bocaux', cases: 1, points: 1 },
  { id: 'garde-manger', nom: 'Garde-manger', cases: 2, points: 3 },
  { id: 'pelle', nom: 'Pelle', cases: 2, points: 1 },
  { id: 'coupe', nom: 'Coupe de fruits', cases: 3, points: 'fruits' },
  { id: 'baril', nom: 'Baril de pluie', cases: 2, points: 2 },
  { id: 'cocotte', nom: 'Cocotte', cases: 2, points: 'haricots' },
  { id: 'etiquettes', nom: 'Étiquettes', cases: 3, points: 2 },
  { id: 'leve-cadres', nom: 'Lève-cadres', cases: 3, points: 2 },
  { id: 'fourche', nom: 'Fourche', cases: 1, points: 1 },
  { id: 'coupe-bordure', nom: 'Coupe-bordure', cases: 3, points: 6 },
  { id: 'brouette', nom: 'Brouette', cases: 2, points: 3 },
  { id: 'paillis', nom: 'Paillis', cases: 1, points: 1 },
  { id: 'tracteur', nom: 'Tracteur', cases: 6, points: 18 },
  { id: 'kit', nom: 'Kit à citrouilles', cases: 3, points: 'courges' },
  { id: 'semoir', nom: 'Semoir', cases: 4, points: 2 },
];
export const COMPOST_PELLE = 3;

export const MARCHANDISES_MAX = 120;
export const PAS_ETOILE = 5; // une étoile toutes les cinq marchandises
export const COMPOST_MAX = 40;
// Le marché : la plus haute ligne atteinte par ses marchandises.
export const MARCHE = [
  { seuil: 0, compost: 1, actions: [] },
  { seuil: 4, compost: 1, actions: ['vivace'] },
  { seuil: 20, compost: 0, actions: ['vivace', 'fruit'] },
  { seuil: 35, compost: 1, actions: ['vivace', 'vivace'] },
  { seuil: 50, compost: 0, actions: ['vivace', 'vivace', 'fruit'] },
  { seuil: 70, compost: 0, actions: ['vivace', 'vivace', 'bonus'] },
];
export const palierDuMarche = (marchandises) => MARCHE.findLast((p) => marchandises >= p.seuil);
// L'événement qui clôt chaque manche, lu sur le plateau.
export const MANCHES = ['remise', 'pluie', 'marche', 'pluie', 'marche', 'remise', 'marche', 'pluie'];

// Les actions qu'on peut noter au carnet : fruit (au choix), un fruit précis, vivace (au choix), une vivace précise,
// remise, rucher, planter (dans la zone qu'on veut), arroser (une zone), jardin (planter ou arroser), bonus (une étoile).
export const ACTIONS = ['fruit', ...FRUITS.map((x) => x.action), 'vivace', ...VIVACES.map((v) => v.id), 'remise', 'rucher', 'planter', 'arroser', 'jardin', 'bonus'];

const PISTES = { vivaces: VIVACES, rucher: RUCHER, fruits: FRUITS, outils: OUTILS };
const longueur = (piste) => (typeof piste.cases === 'number' ? piste.cases : piste.cases.length);
const pisteDe = (section, id) => PISTES[section]?.find((x) => x.id === id) ?? null;

// --- La feuille d'un joueur ---

const idsDe = (partie) => partie.participants.map((p) => p.id);
const entier = (x, max, min = 0) => (Number.isInteger(x) ? Math.max(min, Math.min(max, x)) : min);
const mancheDe = (detail) => entier(detail?.manche, MANCHES.length, 1);

// Feuille remise en forme : chaque niveau ramené dans les bornes de sa piste. C'est toujours une copie.
function feuilleDe(detail, idJoueur) {
  const f = detail?.feuilles?.[idJoueur] ?? {};
  const liste = (source, plafonds) => plafonds.map((max, i) => entier(Array.isArray(source) ? source[i] : 0, max));
  const niveaux = (source, pistes) => Object.fromEntries(pistes.map((x) => [x.id, entier(source?.[x.id], longueur(x))]));
  const compost = entier(f.compost, COMPOST_MAX, 1);
  return {
    mais: liste(f.mais, PIEDS.map(() => CASES_MAIS)),
    haricots: liste(f.haricots, PIEDS.map(() => CASES_HARICOT)),
    courges: liste(f.courges, COURGES.map((c) => c.cases)),
    vivaces: niveaux(f.vivaces, VIVACES),
    rucher: niveaux(f.rucher, RUCHER),
    fruits: niveaux(f.fruits, FRUITS),
    outils: niveaux(f.outils, OUTILS),
    marchandises: entier(f.marchandises, MARCHANDISES_MAX),
    compost,
    depense: entier(f.depense, compost),
    carnet: Array.isArray(f.carnet) ? f.carnet.filter((a) => ACTIONS.includes(a)) : [],
    semis: Number.isInteger(f.semis?.zone) && Number.isInteger(f.semis?.nb) ? { zone: f.semis.zone, nb: f.semis.nb } : null,
  };
}
const avec = (detail, idJoueur, f) => ({ ...detail, manche: mancheDe(detail), feuilles: { ...(detail?.feuilles ?? {}), [idJoueur]: f } });

const fini = (f, idOutil) => f.outils[idOutil] === pisteDe('outils', idOutil).cases;
const recoltee = (f, i) => f.courges[i] === COURGES[i].cases;
// Nombre de ronds cochés d'une piste : ses récoltes.
const ronds = (piste, niveau) => piste.cases.slice(0, niveau).filter((c) => c.rond).length;
const pointsDesCases = (piste, niveau) => piste.cases.slice(0, niveau).reduce((s, c) => s + (c.p ?? 0), 0);

// Les gestes qui changent une feuille (ils la modifient sur place : la feuille est une copie).
function gagner(f, n) {
  const avant = f.marchandises;
  f.marchandises = Math.min(MARCHANDISES_MAX, avant + n);
  for (let k = Math.floor(avant / PAS_ETOILE); k < Math.floor(f.marchandises / PAS_ETOILE); k++) f.carnet.push('bonus');
}
const composter = (f, n) => { f.compost = Math.min(COMPOST_MAX, f.compost + n); };
// Raye du carnet la première action de la liste qui s'y trouve : la plus précise d'abord.
function jouer(f, codes) {
  for (const code of codes) {
    const k = f.carnet.indexOf(code);
    if (k >= 0) { f.carnet.splice(k, 1); return; }
  }
}
function effet(f, c) {
  if (c.m) gagner(f, c.m);
  if (c.c) composter(f, c.c);
  if (c.a) f.carnet.push(...c.a);
}
function pousserCourge(f, i) {
  f.courges[i] += 1;
  if (!recoltee(f, i)) return;
  gagner(f, COURGES[i].marchandises);
  const avant = (i + COURGES.length - 1) % COURGES.length;
  const apres = (i + 1) % COURGES.length;
  if (recoltee(f, avant)) f.carnet.push(COURGES[avant].lien);
  if (recoltee(f, apres)) f.carnet.push(COURGES[i].lien);
}
// Arrose une zone ; dit si un plant au moins a poussé.
function arroserZone(f, zone) {
  let pousse = false;
  for (const i of courgesDe(zone)) {
    if (f.courges[i] > 0 && !recoltee(f, i)) { pousserCourge(f, i); pousse = true; }
  }
  for (const i of piedsDe(zone)) {
    if (f.mais[i] > 0 && f.mais[i] < CASES_MAIS) { f.mais[i] += 1; pousse = true; }
    if (f.haricots[i] > 0 && f.haricots[i] < CASES_HARICOT) { f.haricots[i] += 1; pousse = true; }
  }
  return pousse;
}
// Marchandises que les outils et la tulipe ajoutent à une récolte du verger.
function primeDeRecolte(f, idFruit) {
  const gardeManger = fini(f, 'garde-manger') ? 1 : 0;
  if (idFruit === 'pommes') return gardeManger;
  if (idFruit === 'peches') return gardeManger + VIVACES[0].cases.slice(0, f.vivaces.tulipe).reduce((prime, c) => c.peche ?? prime, 0);
  if (idFruit === 'mures') return fini(f, 'bocaux') ? 1 : 0;
  return 0;
}
// La plus longue suite de courges récoltées autour de la ronde.
function plusLongueSuite(recoltees) {
  const n = recoltees.length;
  if (recoltees.every(Boolean)) return n;
  let meilleure = 0;
  for (let i = 0; i < n; i++) {
    if (!recoltees[i] || recoltees[(i + n - 1) % n]) continue;
    let k = 0;
    while (recoltees[(i + k) % n]) k++;
    meilleure = Math.max(meilleure, k);
  }
  return meilleure;
}

export const threeSisters = {
  id: 'three-sisters',
  nom: 'Three Sisters',
  joueurs: [2, 4],

  depart: () => ({ manche: 1, feuilles: {} }),
  feuille: feuilleDe,
  compostDisponible(detail, idJoueur) { const f = feuilleDe(detail, idJoueur); return f.compost - f.depense; },
  outilFini(detail, idJoueur, idOutil) { return Boolean(pisteDe('outils', idOutil)) && fini(feuilleDe(detail, idJoueur), idOutil); },

  // --- Les manches ---
  manche: mancheDe,
  evenement: (detail) => MANCHES[mancheDe(detail) - 1],
  mancheSuivante(detail) { const m = mancheDe(detail); return m < MANCHES.length ? { ...detail, manche: m + 1 } : null; },
  manchePrecedente(detail) { const m = mancheDe(detail); return m > 1 ? { ...detail, manche: m - 1 } : null; },
  // La partie peut finir : on joue la huitième manche.
  fin(partie) { return mancheDe(partie.detail) >= MANCHES.length ? 'manches' : null; },
  blocage: () => null,

  // --- Le jardin ---
  // Pourquoi ce plant ne se plante pas : 'plant' (il n'existe pas), 'plante' (déjà planté), 'mais' (le haricot attend
  // que son maïs ait deux cases) ; null s'il se plante. « sorte » : 'mais', 'haricot' ou 'courge'.
  motifPlant(detail, idJoueur, sorte, i) {
    const f = feuilleDe(detail, idJoueur);
    const niveau = { mais: f.mais, haricot: f.haricots, courge: f.courges }[sorte]?.[i];
    if (niveau === undefined) return 'plant';
    if (niveau > 0) return 'plante';
    if (sorte === 'haricot' && f.mais[i] < MAIS_POUR_HARICOT) return 'mais';
    return null;
  },
  // Plante un plant : coche sa case du bas. Plusieurs plants à la suite dans la même zone font une seule action
  // (deux plants, trois avec le semoir) : seul le premier raye une action du carnet.
  planter(detail, idJoueur, sorte, i) {
    if (this.motifPlant(detail, idJoueur, sorte, i) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    const zone = (sorte === 'courge' ? COURGES : PIEDS)[i].zone;
    const suite = f.semis?.zone === zone && f.semis.nb < (fini(f, 'semoir') ? 3 : 2);
    if (!suite) jouer(f, ['planter', 'jardin']);
    if (sorte === 'mais') f.mais[i] = 1;
    else if (sorte === 'haricot') f.haricots[i] = 1;
    else pousserCourge(f, i);
    f.semis = { zone, nb: suite ? f.semis.nb + 1 : 1 };
    return avec(detail, idJoueur, f);
  },
  // Arrose une zone : tous ses plants en terre montent d'une case. Rend null si rien n'y pousse.
  arroser(detail, idJoueur, zone) {
    if (!PIEDS_PAR_ZONE[zone - 1]) return null;
    const f = feuilleDe(detail, idJoueur);
    if (!arroserZone(f, zone)) return null;
    jouer(f, ['arroser', 'jardin']);
    f.semis = null;
    return avec(detail, idJoueur, f);
  },
  // La pluie (un événement) : les six zones, de la première à la sixième ; le baril de pluie fini offre un arrosage.
  pluie(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const pousse = PIEDS_PAR_ZONE.map((_, z) => arroserZone(f, z + 1)).some(Boolean);
    const baril = fini(f, 'baril');
    if (!pousse && !baril) return null;
    if (baril) f.carnet.push('arroser');
    f.semis = null;
    return avec(detail, idJoueur, f);
  },

  // --- Les pistes : vivaces, rucher, fruits, outils ---
  niveau(detail, idJoueur, section, idPiste) { return feuilleDe(detail, idJoueur)[section]?.[idPiste] ?? 0; },
  // Pourquoi on ne peut pas cocher la case suivante : 'piste' (elle n'existe pas), 'pleine', 'ruche' (la cire, le miel
  // et l'essaim attendent que la ruche soit finie) ; null si on peut.
  motifPiste(detail, idJoueur, section, idPiste) {
    const piste = pisteDe(section, idPiste);
    if (!piste) return 'piste';
    const f = feuilleDe(detail, idJoueur);
    if (f[section][idPiste] >= longueur(piste)) return 'pleine';
    if (section === 'rucher' && idPiste !== 'ruche' && f.rucher.ruche < longueur(RUCHER[0])) return 'ruche';
    return null;
  },
  // Coche la case suivante d'une piste, et donne ce qu'elle rapporte. L'action jouée est rayée du carnet.
  avancer(detail, idJoueur, section, idPiste) {
    if (this.motifPiste(detail, idJoueur, section, idPiste) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    const piste = pisteDe(section, idPiste);
    const brouette = fini(f, 'brouette'); // elle ne profite pas à l'action qui la finit
    const rang = f[section][idPiste];
    f[section][idPiste] = rang + 1;
    f.semis = null;
    if (section === 'vivaces') {
      jouer(f, [idPiste, 'vivace', 'bonus']);
      effet(f, piste.cases[rang]);
      if (idPiste === 'hortensia' && fini(f, 'fourche')) composter(f, 1);
      if (idPiste === 'crocus' && fini(f, 'leve-cadres')) f.carnet.push('rucher');
    } else if (section === 'rucher') {
      jouer(f, ['rucher', 'bonus']);
      effet(f, piste.cases[rang]);
    } else if (section === 'fruits') {
      jouer(f, [piste.action, 'fruit', 'bonus']);
      effet(f, piste.cases[rang]);
      if (piste.cases[rang].rond) gagner(f, primeDeRecolte(f, idPiste));
    } else {
      jouer(f, ['remise', 'bonus']);
      if (brouette) gagner(f, 1);
    }
    return avec(detail, idJoueur, f);
  },

  // --- Les réserves et le plateau ---
  // Ajoute des marchandises (ou en retire, pour une correction : une étoile gagnée n'est pas reprise).
  marchandises(detail, idJoueur, n) {
    const f = feuilleDe(detail, idJoueur);
    if (!Number.isInteger(n) || n === 0 || f.marchandises + n < 0 || (n > 0 && f.marchandises >= MARCHANDISES_MAX)) return null;
    if (n > 0) gagner(f, n); else f.marchandises += n;
    f.semis = null;
    return avec(detail, idJoueur, f);
  },
  compost(detail, idJoueur, n) {
    const f = feuilleDe(detail, idJoueur);
    if (!Number.isInteger(n) || n < 1 || f.compost >= COMPOST_MAX) return null;
    composter(f, n);
    f.semis = null;
    return avec(detail, idJoueur, f);
  },
  // Dépense du compost (ou en rend, pour une correction).
  depenser(detail, idJoueur, n = 1) {
    const f = feuilleDe(detail, idJoueur);
    if (!Number.isInteger(n) || n === 0 || f.depense + n < 0 || f.depense + n > f.compost) return null;
    f.depense += n;
    f.semis = null;
    return avec(detail, idJoueur, f);
  },
  // La pelle finie : trois composts contre une action bonus.
  pelle(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    if (!fini(f, 'pelle') || f.compost - f.depense < COMPOST_PELLE) return null;
    f.depense += COMPOST_PELLE;
    f.carnet.push('bonus');
    f.semis = null;
    return avec(detail, idJoueur, f);
  },
  // L'action « 1 compost et 4 marchandises » du plateau.
  provisions(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    if (f.compost >= COMPOST_MAX && f.marchandises >= MARCHANDISES_MAX) return null;
    composter(f, 1);
    gagner(f, 4);
    f.semis = null;
    return avec(detail, idJoueur, f);
  },
  // Le marché : ce que paie la ligne atteinte, noté au carnet ; les étiquettes finies ajoutent une action Vivace.
  marche(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const palier = palierDuMarche(f.marchandises);
    composter(f, palier.compost);
    f.carnet.push(...palier.actions);
    if (fini(f, 'etiquettes')) f.carnet.push('vivace');
    f.semis = null;
    return avec(detail, idJoueur, f);
  },
  // Raye à la main une action du carnet (celle qu'on ne jouera pas).
  rayer(detail, idJoueur, k) {
    const f = feuilleDe(detail, idJoueur);
    if (!Number.isInteger(k) || k < 0 || k >= f.carnet.length) return null;
    f.carnet.splice(k, 1);
    return avec(detail, idJoueur, f);
  },

  // Ce qu'un coup a rapporté : { marchandises, compost, etoiles, actions } (les actions nouvelles du carnet, hors étoiles).
  effets(avant, apres, idJoueur) {
    const a = feuilleDe(avant, idJoueur);
    const b = feuilleDe(apres, idJoueur);
    const reste = [...a.carnet];
    const actions = b.carnet.filter((code) => {
      const k = reste.indexOf(code);
      if (k < 0) return true;
      reste.splice(k, 1);
      return false;
    }).filter((code) => code !== 'bonus');
    return {
      marchandises: b.marchandises - a.marchandises,
      compost: b.compost - a.compost,
      etoiles: Math.max(0, Math.floor(b.marchandises / PAS_ETOILE) - Math.floor(a.marchandises / PAS_ETOILE)),
      actions,
    };
  },

  // --- Le décompte ---
  // { mais, haricots, courges (récoltés), recoltes (fruits récoltés), sortes (de fruits), chaine (de courges),
  //   jardin, vivaces, rucher, fruits, remise, total, points: { vivaces: { id: points }, outils: { id: points } } }
  decompte(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const mais = f.mais.filter((n) => n === CASES_MAIS).length;
    const haricots = f.haricots.filter((n) => n === CASES_HARICOT).length;
    const recoltees = COURGES.map((_, i) => recoltee(f, i));
    const parFruit = FRUITS.map((x) => ronds(x, f.fruits[x.id]));
    const recoltes = parFruit.reduce((s, n) => s + n, 0);
    const sortes = parFruit.filter(Boolean).length;
    const chaine = plusLongueSuite(recoltees);
    const pointsVivaces = Object.fromEntries(VIVACES.map((v) => [v.id, f.vivaces[v.id] < v.cases.length ? 0 : v.points === 'fruits' ? Math.min(TULIPE_MAX, recoltes) : v.points]));
    const calcul = { fruits: POINTS_COUPE[sortes], haricots: Math.floor(haricots / 2), courges: chaine };
    const pointsOutils = Object.fromEntries(OUTILS.map((o) => [o.id, !fini(f, o.id) ? 0 : typeof o.points === 'number' ? o.points : calcul[o.points]]));
    const somme = (objet) => Object.values(objet).reduce((s, n) => s + n, 0);
    const d = {
      mais, haricots, courges: recoltees.filter(Boolean).length, recoltes, sortes, chaine,
      jardin: POINTS_MAIS * mais + POINTS_HARICOT * haricots,
      vivaces: somme(pointsVivaces),
      rucher: RUCHER.reduce((s, x) => s + pointsDesCases(x, f.rucher[x.id]), 0),
      fruits: FRUITS.reduce((s, x) => s + pointsDesCases(x, f.fruits[x.id]), 0),
      remise: somme(pointsOutils),
      points: { vivaces: pointsVivaces, outils: pointsOutils },
    };
    d.total = d.jardin + d.vivaces + d.rucher + d.fruits + d.remise;
    return d;
  },
  total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },

  resultat(partie) {
    const scores = this.totaux(partie);
    const jardins = Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.decompte(partie.detail, idJoueur).jardin]));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', jardins);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque joueur remplit sa propre feuille : le téléphone passe de main en main. Huit manches ; à son tour, une action de jardin dans la zone de son dé, puis l’action de sa case du plateau.',
    'Au jardin, planter coche la case du bas de deux plants de la zone ; arroser fait monter d’une case tous les plants de la zone. Un haricot attend que son maïs ait deux cases. Maïs récolté : 3 points ; haricot : 1 point ; les courges donnent des marchandises, et deux courges voisines une action sur la vivace dessinée entre elles.',
    'Vivaces, rucher, verger et remise se cochent case après case. L’app ajoute seule les marchandises et le compost gagnés, et note au carnet les actions à jouer : elles s’effacent quand on les joue.',
    'Une étoile toutes les cinq marchandises : une action bonus, partout sauf au jardin. Le marché paie selon le nombre de marchandises.',
    'Vivaces finies : hortensia 7, iris 12, jacinthe 10, crocus 6, jonquille 4, tulipe 1 par fruit récolté (15 au plus). Rucher : cire 2, 2 puis 5 ; miel 5, 5 puis 8 ; essaim 3. Verger : pomme 3, mûre 2, framboises 1, 2 puis 3 à la troisième, la sixième et la neuvième ; les pêches ne valent rien.',
    'Outils finis : leurs points ; coupe de fruits 1, 4, 7 ou 10 selon les sortes de fruits récoltées ; cocotte 1 par deux haricots ; kit à citrouilles 1 par courge de sa plus longue suite.',
    'Le plus grand total gagne. Égalité : le plus de points au jardin, sinon victoire partagée. Le solo contre la fermière Edith n’est pas dans l’app.',
  ],
};
