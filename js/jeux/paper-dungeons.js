// Paper Dungeons : logique de la feuille et du score. Fonctions pures, testées dans tests/paper-dungeons.test.js ;
// l'écran est js/ecrans/paper-dungeons.js.
//
// Feuille et cartes relues le 30 décembre 2026 sur les photos de la critique de whatsericplaying.com (feuille entière,
// 12 cartes Donjon, 12 Monstre, 16 Pouvoir, 16 Objectif, 16 Mission) ; règle lue sur rulespal.com. Quand les deux
// diffèrent (gloire de quelques pouvoirs), la carte imprimée fait foi.
// - Huit manches. On lance six dés ; chaque crâne blesse tout le monde ; puis chacun fait trois actions : monter un héros
//   d'un niveau, fabriquer la moitié d'un artefact, préparer deux potions, explorer (deux salles, trois avec les bottes).
// - Dans une salle : le sbire (dégâts : ce qui manque au niveau du héros qui le combat) ou le piège (1 dégât, à chaque
//   passage), puis le trésor, la première fois.
// - Fin des manches 3, 6 et 8 : le monstre. Qui l'a atteint et a la force du premier seuil se bat ; les autres fuient et
//   perdent des points. Le plus fort de ceux qui se battent prend la prime.
// - Dégâts : deux par potion préparée, puis les cœurs. Plus de cœurs remplis que de points de vie : on meurt et on
//   ressuscite aussitôt, une seule fois, pour 9 points.
// L'app ne connaît pas les dés : elle ne contrôle ni les symboles, ni le nombre d'actions ou de pas. Elle contrôle les
// murs et les rivières, donne ce que chaque salle rapporte, note au carnet les actions gagnées, mène les combats, suit
// les missions et l'objectif, et compte. Le mode campagne n'y est pas.
//
// Détail enregistré : { manche: 4, phase: 0 ou 1 (le monstre de la manche est combattu), cranes: 4 (dernière manche dont
//   les crânes sont comptés), disparition: false, donjon: 0 à 11, monstres: ['minotaure', null, null], missions: [...],
//   feuilles: { p1: { pouvoir, objectif, heros: { guerrier: 2... }, artefacts: { epee: 1 }, potions, amortis (dégâts pris
//   par les potions), coeurs, mort, chemin: ['A1', 'B1'], gemmes: { A: 3 (manche) }, gemmesBonus, sbires: ['A1'],
//   combats: [{ gloire, prime }, null, null], missions: { gemmes4: 3 (manche) }, autres (correction), carnet: ['niveau'] } } }.
import { classer } from '../socle/classement.js';

// --- La feuille ---

export const COLONNES = ['A', 'B', 'C', 'D', 'E', 'F'];
export const LIGNES = [7, 6, 5, 4, 3, 2, 1]; // de haut en bas, comme sur la feuille
export const MANCHES = 8;
export const MANCHES_MONSTRES = [3, 6, 8];
export const NIVEAU_MAX = 6;
export const POTIONS_MAX = 12;
export const GEMMES_MAX = 10;
export const COEURS_MAX = 24;
export const CRANES_MAX = 2; // à trois crânes ou plus, on relance les dés

// Une salle : « sbire » (le héros qui le combat) et « niveau », ou « piege » ; un trésor : « gemme », « potions »,
// « bonus » (une action : niveau ou artefact).
const sbire = (heros, niveau, tresor = {}) => ({ sbire: heros, niveau, ...tresor });
const piege = (tresor = {}) => ({ piege: true, ...tresor });
const potion = { potions: 1 };
const niveau = { bonus: 'niveau' };
const artefact = { bonus: 'artefact' };
const gemme = (lettre) => ({ gemme: lettre });
export const SALLES = {
  A7: potion, B7: piege(gemme('G')), C7: {}, D7: piege(niveau), E7: {}, F7: sbire('clerc', 5, gemme('H')),
  A6: {}, B6: piege(artefact), C6: piege(), D6: sbire('guerrier', 5, gemme('F')), E6: piege(artefact), F6: piege(),
  A5: sbire('mage', 5, gemme('D')), B5: piege(), C5: piege(), D5: piege(potion), E5: {}, F5: sbire('voleur', 5, gemme('E')),
  A4: {}, B4: artefact, C4: sbire('voleur', 4, gemme('C')), D4: {}, E4: sbire('mage', 4, potion), F4: piege(niveau),
  A3: piege(niveau), B3: piege(), C3: potion, D3: piege(niveau), E3: {}, F3: sbire('guerrier', 4, gemme('B')),
  A2: sbire('clerc', 4, gemme('A')), B2: {}, C2: piege(), D2: {}, E2: sbire('clerc', 3, niveau), F2: piege(artefact),
  A1: sbire('mage', 3, { potions: 2 }), B1: sbire('guerrier', 3, artefact), C1: potion, D1: sbire('voleur', 3, potion), E1: piege(artefact), F1: potion,
};
// Murs et rivières : « b:C4 », sous la salle C4 ; « d:D2 », à droite de la salle D2.
export const MURS = ['d:A7', 'd:B7', 'b:B7', 'b:F7', 'b:C4', 'b:D2'];
export const EAUX = ['b:A6', 'd:D6', 'd:E5', 'b:F5', 'b:A4', 'b:F3', 'b:A2'];
// Les arches marquées d'une double flèche relient les deux bords.
const ARCHES = [['A2', 'F2'], ['A4', 'F4']];

export const HEROS = [
  { id: 'guerrier', nom: 'Guerrier', sbire: 'orque', don: '+ 1 contre les monstres' },
  { id: 'mage', nom: 'Mage', sbire: 'fantôme', don: 'monte avec un dé de l’autre couleur' },
  { id: 'clerc', nom: 'Clerc', sbire: 'zombie', don: 'pas de dégâts des crânes' },
  { id: 'voleur', nom: 'Voleur', sbire: 'gobelin', don: 'une gemme' },
];
const NIVEAU_DU_DON = 4;
// Le bouclier sous chaque niveau, pour le héros le plus faible.
export const NIVEAU_BAS = [0, 3, 6, 8, 11, 14];
// « gloire » : ce que l'artefact fini ajoute à la fin, en plus de 1 point par case remplie.
export const ARTEFACTS = [
  { id: 'epee', nom: 'Épée flamboyante', heros: 'guerrier', effet: '+ 3 contre les monstres', gloire: 0 },
  { id: 'sceptre', nom: 'Sceptre de mort', heros: 'mage', effet: 'tue deux sbires', gloire: -1 },
  { id: 'medaillon', nom: 'Médaillon de Khar', heros: 'clerc', effet: 'passe les rivières', gloire: 1 },
  { id: 'cape', nom: 'Cape d’intangibilité', heros: 'voleur', effet: 'passe les murs', gloire: 0 },
  { id: 'couronne', nom: 'Couronne du roi juste', effet: '', gloire: 4 },
  { id: 'chaudron', nom: 'Chaudron d’alchimiste', effet: 'trois potions', gloire: 0 },
  { id: 'armure', nom: 'Armure des héros', effet: '+ 1 contre les sbires', gloire: 2 },
  { id: 'grimoire', nom: 'Livre de sagesse', effet: 'un niveau', gloire: 3 },
];
export const PISTE_SBIRES = [1, 3, 4, 6, 8, 10, 12, 14, 16, 19, 22, 25];
export const PISTE_GEMMES = [
  { vaut: 3 }, { vaut: 6, bonus: 'artefact' }, { vaut: 10 }, { vaut: 15, bonus: 'potion' }, { vaut: 20 }, { vaut: 25, bonus: 'niveau' },
  { vaut: 30 }, { vaut: 36, bonus: 'potion' }, { vaut: 42 }, { vaut: 48, bonus: 'artefact' },
];
// Les pénalités le long des cœurs : [cœurs remplis, points perdus] ; seule la plus forte atteinte compte.
export const PENALITES = [[3, 1], [6, 3], [9, 6], [12, 9], [15, 13], [18, 17], [21, 21], [24, 25]];
export const PRIX_RESURRECTION = 9;
const BONUS_POTIONS = { 4: 'niveau', 8: 'artefact', 12: 'gemme' };

// --- Les cartes ---

const donjon = (monstres, ...murs) => ({ monstres, murs });
// Les douze cartes Donjon, dans l'ordre de la photo : salles des monstres 1, 2 et 3, puis les sept pans de mur ajoutés.
export const DONJONS = [
  donjon(['E3', 'E5', 'A6'], 'b:C5', 'b:D5', 'b:E4', 'd:E3', 'd:D2', 'd:D1', 'b:E2'),
  donjon(['D2', 'A4', 'A6'], 'b:A6', 'b:B6', 'b:A5', 'd:A4', 'd:D3', 'd:D2', 'b:D3'),
  donjon(['E3', 'A4', 'C7'], 'b:C7', 'b:D7', 'd:C6', 'b:A5', 'b:B5', 'd:D3', 'b:D3'),
  donjon(['B2', 'D4', 'C7'], 'd:C6', 'd:C5', 'b:C6', 'b:D4', 'b:E4', 'd:B2', 'b:B2'),
  donjon(['E3', 'E5', 'E7'], 'b:D7', 'b:E7', 'b:E5', 'd:E4', 'd:D3', 'b:D3', 'b:E3'),
  donjon(['D2', 'A4', 'E7'], 'b:D6', 'b:E6', 'd:D5', 'b:A5', 'b:B5', 'b:C3', 'd:C2'),
  donjon(['B2', 'E5', 'E7'], 'd:D6', 'b:E6', 'd:D4', 'd:D3', 'd:C2', 'd:C1', 'b:C2'),
  donjon(['E3', 'E5', 'C7'], 'd:D7', 'b:D7', 'b:D6', 'b:E6', 'b:D5', 'b:E5', 'd:D4'),
  donjon(['D2', 'E5', 'A6'], 'd:B5', 'd:B4', 'd:E5', 'd:E4', 'b:E5', 'd:A2', 'b:B2'),
  donjon(['E3', 'A4', 'C7'], 'b:B6', 'd:B5', 'd:E4', 'b:E4', 'b:F4', 'b:A3', 'b:B3'),
  donjon(['D2', 'D4', 'A6'], 'd:C6', 'b:D6', 'b:A5', 'b:B5', 'd:D3', 'b:D3', 'b:E3'),
  donjon(['B2', 'D4', 'C7'], 'b:C7', 'b:D7', 'b:D5', 'b:E5', 'd:D4', 'b:B3', 'd:B2'),
];
const RANGS = {
  1: { seuils: [9, 13, 17], gloires: [2, 4, 6], degats: [3, 2, 1], fuite: 3 },
  2: { seuils: [14, 18, 22], gloires: [3, 5, 7], degats: [4, 3, 2], fuite: 4 },
  3: { seuils: [18, 23, 28], gloires: [4, 6, 8], degats: [5, 4, 3], fuite: 5 },
};
const monstre = (lettre, id, nom, rang, faible, prime, disparaissent = null) => ({ lettre, id, nom, rang, faible, prime, disparaissent, ...RANGS[rang] });
// « faible » : le héros dont le niveau compte double ; « prime » : pour le plus fort ; « disparaissent » : les deux
// gemmes que la carte retire après le combat (variante, et toujours en solo).
export const MONSTRES = [
  monstre('A', 'minotaure', 'Minotaure', 1, 'guerrier', 'niveau', ['A', 'D']), monstre('B', 'gargouille', 'Gargouille', 1, 'mage', 'artefact', ['A', 'C']),
  monstre('C', 'golem', 'Golem', 1, 'voleur', 'potions', ['B', 'D']), monstre('D', 'momie', 'Momie', 1, 'clerc', 'gloire', ['B', 'C']),
  monstre('E', 'geant', 'Géant', 2, 'guerrier', 'niveau', ['E', 'F']), monstre('F', 'vampire', 'Vampire', 2, 'clerc', 'gloire', ['F', 'G']),
  monstre('G', 'chimere', 'Chimère', 2, 'voleur', 'artefact', ['E', 'H']), monstre('H', 'elementaire', 'Élémentaire', 2, 'mage', 'potions', ['G', 'H']),
  monstre('I', 'hydre', 'Hydre', 3, 'voleur', 'gloire'), monstre('J', 'liche', 'Liche', 3, 'clerc', 'gloire'),
  monstre('K', 'dragon', 'Dragon', 3, 'guerrier', 'gloire'), monstre('L', 'guetteur', 'Guetteur', 3, 'mage', 'gloire'),
];
const GLOIRE_DE_LA_PRIME = 2;
export const POUVOIRS = [
  { id: 'assassin', nom: 'Assassin', effet: 'Au départ : tue deux sbires.', gloire: 0 },
  { id: 'alchimiste', nom: 'Alchimiste', effet: 'Une potion de plus par dé.', gloire: -1 },
  { id: 'veteran', nom: 'Vétéran', effet: 'Au départ : deux héros différents au niveau 2.', gloire: -3 },
  { id: 'rodeur', nom: 'Rôdeur', effet: 'Un pas de plus après une rivière.', gloire: -1 },
  { id: 'guerisseur', nom: 'Guérisseur', effet: 'Au départ : deux potions.', gloire: 2 },
  { id: 'belluaire', nom: 'Belluaire', effet: 'Un artefact tous les trois sbires.', gloire: -2 },
  { id: 'barbare', nom: 'Barbare', effet: 'Pas de dégâts des monstres.', gloire: 0 },
  { id: 'berserker', nom: 'Berserker', effet: '+ 2 contre les monstres.', gloire: -2 },
  { id: 'chaman', nom: 'Chaman', effet: 'Une potion tous les trois sbires.', gloire: 3 },
  { id: 'artisan', nom: 'Artisan', effet: 'Au départ : une moitié de deux artefacts différents.', gloire: -3 },
  { id: 'voyante', nom: 'Voyante', effet: 'Un dégât de crâne en moins par manche.', gloire: 2 },
  { id: 'chasseur', nom: 'Chasseur de trésors', effet: 'Au départ : une gemme.', gloire: 0 },
  { id: 'noble', nom: 'Noble', effet: 'Un artefact par héros au niveau 5.', gloire: -1 },
  { id: 'eclaireur', nom: 'Éclaireur', effet: 'Pas de dégâts des pièges.', gloire: -2 },
  { id: 'marchand', nom: 'Marchand', effet: 'Une potion par gemme.', gloire: -1 },
  { id: 'psionique', nom: 'Psionique', effet: 'Un dé d’une couleur pris pour l’autre, une fois par manche.', gloire: 2 },
];
const objectif = (id, nom, paliers, mesure) => ({ id, nom, paliers, mesure });
// Un objectif vaut 2, 4 ou 6 points selon le palier atteint.
export const GLOIRES_OBJECTIF = [2, 4, 6];
export const OBJECTIFS = [
  objectif('passages', 'Pièges, murs et rivières franchis', [4, 7, 10], (x) => x.passages),
  objectif('lignes', 'Rangées entières explorées', [1, 2, 3], (x) => x.lignes),
  objectif('sbires', 'Sbires vaincus', [4, 7, 10], (x) => x.sbires),
  objectif('sbires3', 'Sbires de niveau 3 vaincus', [2, 3, 4], (x) => x.sbiresDe[3]),
  objectif('colonnes', 'Colonnes avec quatre salles explorées', [4, 5, 6], (x) => x.colonnes4),
  objectif('sbires4', 'Sbires de niveau 4 vaincus', [2, 3, 4], (x) => x.sbiresDe[4]),
  objectif('sante', 'Points de vie', [12, 16, 20], (x) => x.sante),
  objectif('gemmes', 'Gemmes', [2, 5, 7], (x) => x.gemmes),
  objectif('potions', 'Potions préparées', [6, 9, 12], (x) => x.potions),
  objectif('sbires5', 'Sbires de niveau 5 vaincus', [2, 3, 4], (x) => x.sbiresDe[5]),
  objectif('gloire', 'Points gagnés contre les monstres', [10, 15, 20], (x) => x.gloire),
  objectif('artefacts', 'Artefacts finis', [2, 4, 7], (x) => x.artefacts),
  objectif('bord', 'Salles du bord explorées', [10, 13, 16], (x) => x.bord),
  objectif('heros5', 'Héros au niveau 5', [2, 3, 4], (x) => x.herosA(5)),
  objectif('coins', 'Salles de coin explorées', [1, 2, 3], (x) => x.coins),
  objectif('salles', 'Salles explorées', [20, 25, 30], (x) => x.salles),
];
const mission = (id, nom, faite) => ({ id, nom, faite });
export const MISSIONS = [
  mission('colonne', 'Explorer une colonne entière', (x) => x.colonnes >= 1),
  mission('artefacts4', 'Finir 4 artefacts', (x) => x.artefacts >= 4),
  mission('potions8', 'Préparer 8 potions', (x) => x.potions >= 8),
  mission('monstres3', 'Atteindre les 3 monstres', (x) => x.monstres >= 3),
  mission('ligne', 'Explorer une rangée entière', (x) => x.lignes >= 1),
  mission('sbires6', 'Vaincre 6 sbires', (x) => x.sbires >= 6),
  mission('deux5', '2 héros au niveau 5', (x) => x.herosA(5) >= 2),
  mission('coins2', 'Explorer 2 salles de coin', (x) => x.coins >= 2),
  mission('trois4', '3 héros au niveau 4', (x) => x.herosA(4) >= 3),
  mission('sante12', '12 points de vie', (x) => x.sante >= 12),
  mission('pieges5', 'Déclencher 5 pièges', (x) => x.pieges >= 5),
  mission('quatre4', 'Tous les héros au niveau 4', (x) => x.herosA(4) === 4),
  mission('un6', '1 héros au niveau 6', (x) => x.herosA(6) >= 1),
  mission('niveaux3', 'Vaincre des sbires de 3 niveaux', (x) => [3, 4, 5].every((n) => x.sbiresDe[n] > 0)),
  mission('salles15', 'Explorer 15 salles', (x) => x.salles >= 15),
  mission('gemmes4', 'Prendre 4 gemmes', (x) => x.gemmes >= 4),
];
export const MISSIONS_MAX = 3;
const GLOIRE_MISSION = 4;
export const SOLO = [6, 5, 4, 4, 3, 3, 2, 1]; // en solo, une mission vaut selon la manche où elle est faite

// --- Lire le détail ---

const entier = (x, min, max, defaut = min) => (Number.isInteger(x) ? Math.min(max, Math.max(min, x)) : defaut);
const liste = (x) => (Array.isArray(x) ? x : []);
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const existe = (table, id) => table.some((x) => x.id === id);
const mancheDe = (detail) => entier(detail?.manche, 1, MANCHES);
const phaseDe = (detail) => (detail?.phase === 1 ? 1 : 0);
const donjonDe = (detail) => (Number.isInteger(detail?.donjon) && DONJONS[detail.donjon] ? detail.donjon : null);
const monstreDe = (detail, k) => MONSTRES.find((m) => m.id === detail?.monstres?.[k] && m.rang === k + 1) ?? null;
const missionsDe = (detail) => liste(detail?.missions).filter((id) => existe(MISSIONS, id));
const CARNET = ['niveau', 'artefact', 'sbire'];

function feuilleDe(detail, idJoueur) {
  const f = objet(detail?.feuilles?.[idJoueur]);
  const nombres = (x, cles, min, max) => Object.fromEntries(cles.map((cle) => [cle, entier(objet(x)[cle], min, max)]));
  return {
    pouvoir: existe(POUVOIRS, f.pouvoir) ? f.pouvoir : null,
    objectif: existe(OBJECTIFS, f.objectif) ? f.objectif : null,
    heros: nombres(f.heros, HEROS.map((x) => x.id), 1, NIVEAU_MAX),
    artefacts: nombres(f.artefacts, ARTEFACTS.map((x) => x.id), 0, 2),
    potions: entier(f.potions, 0, POTIONS_MAX),
    amortis: entier(f.amortis, 0, 2 * POTIONS_MAX),
    coeurs: entier(f.coeurs, 0, COEURS_MAX),
    mort: f.mort === true,
    chemin: liste(f.chemin).filter((s) => Object.hasOwn(SALLES, s)),
    gemmes: Object.fromEntries(Object.entries(objet(f.gemmes)).filter(([lettre, m]) => /^[A-H]$/.test(lettre) && Number.isInteger(m))),
    gemmesBonus: entier(f.gemmesBonus, 0, GEMMES_MAX),
    sbires: liste(f.sbires).filter((s) => SALLES[s]?.sbire),
    combats: [0, 1, 2].map((k) => { const c = f.combats?.[k]; return Number.isFinite(c?.gloire) ? { gloire: c.gloire, prime: Number.isFinite(c.prime) ? c.prime : 0 } : null; }),
    missions: Object.fromEntries(Object.entries(objet(f.missions)).filter(([id, m]) => existe(MISSIONS, id) && Number.isInteger(m))),
    autres: Number.isInteger(f.autres) ? f.autres : 0,
    carnet: liste(f.carnet).filter((x) => CARNET.includes(x)),
  };
}
const santeDe = (f) => HEROS.reduce((s, { id }) => s + f.heros[id], 0);
const gemmesDe = (f) => Math.min(GEMMES_MAX, Object.keys(f.gemmes).length + f.gemmesBonus);
const fini = (f, id) => f.artefacts[id] === 2;
const idsDe = (partie) => partie.participants.map((p) => p.id);

// --- Le plan ---

const colonneDe = (s) => COLONNES.indexOf(s[0]);
const ligneDe = (s) => Number(s[1]);
// Le côté commun à deux salles voisines, écrit comme un mur ; null si elles ne se touchent pas.
function cote(a, b) {
  const [dc, dl] = [colonneDe(b) - colonneDe(a), ligneDe(b) - ligneDe(a)];
  if (dc === 0 && Math.abs(dl) === 1) return `b:${dl < 0 ? a : b}`;
  if (dl === 0 && Math.abs(dc) === 1) return `d:${dc > 0 ? a : b}`;
  return null;
}
// Le passage d'une salle à une autre dans un donjon : { mur, eau }, ou null si elles ne se touchent pas.
export function passage(idDonjon, a, b) {
  if (ARCHES.some((paire) => paire.includes(a) && paire.includes(b) && a !== b)) return { mur: false, eau: false };
  const c = cote(a, b);
  return c ? { mur: MURS.includes(c) || (DONJONS[idDonjon]?.murs.includes(c) ?? false), eau: EAUX.includes(c) } : null;
}

// Tout ce que les objectifs et les missions regardent.
function faits(detail, idJoueur) {
  const f = feuilleDe(detail, idJoueur);
  const vues = new Set(f.chemin);
  const nbVues = (salles) => salles.filter((s) => vues.has(s)).length;
  const colonnes = COLONNES.map((c) => nbVues(LIGNES.map((l) => `${c}${l}`)));
  const lignes = LIGNES.map((l) => nbVues(COLONNES.map((c) => `${c}${l}`)));
  const pieges = f.chemin.filter((s) => SALLES[s].piege).length;
  const franchis = f.chemin.slice(1).reduce((n, s, k) => { const p = passage(donjonDe(detail), f.chemin[k], s); return n + (p?.mur ? 1 : 0) + (p?.eau ? 1 : 0); }, 0);
  return {
    sante: santeDe(f), potions: f.potions, gemmes: gemmesDe(f), sbires: f.sbires.length,
    sbiresDe: Object.fromEntries([3, 4, 5].map((n) => [n, f.sbires.filter((s) => SALLES[s].niveau === n).length])),
    artefacts: ARTEFACTS.filter((a) => fini(f, a.id)).length,
    herosA: (n) => HEROS.filter(({ id }) => f.heros[id] >= n).length,
    salles: vues.size, colonnes: colonnes.filter((n) => n === LIGNES.length).length, colonnes4: colonnes.filter((n) => n >= 4).length, lignes: lignes.filter((n) => n === COLONNES.length).length,
    coins: nbVues(['A1', 'F1', 'A7', 'F7']), bord: [...vues].filter((s) => 'AF'.includes(s[0]) || '17'.includes(s[1])).length,
    pieges, passages: pieges + franchis,
    monstres: donjonDe(detail) === null ? 0 : nbVues(DONJONS[detail.donjon].monstres),
    gloire: f.combats.reduce((n, c) => n + (c ? Math.max(0, c.gloire) + c.prime : 0), 0),
  };
}

// --- Écrire le détail ---

// Rend le détail avec la feuille changée ; une mission de la table remplie par ce coup est datée de la manche.
function avec(detail, idJoueur, f) {
  const suite = { ...detail, feuilles: { ...(detail?.feuilles ?? {}), [idJoueur]: f } };
  const reste = missionsDe(suite).filter((id) => !(id in f.missions));
  if (reste.length) {
    const x = faits(suite, idJoueur);
    for (const id of reste) if (MISSIONS.find((m) => m.id === id).faite(x)) f.missions[id] = mancheDe(suite);
  }
  return suite;
}
// Raye du carnet l'action qu'un geste vient de jouer.
function jouer(f, action) { const k = f.carnet.indexOf(action); if (k >= 0) f.carnet.splice(k, 1); }
function brasser(f, n) {
  for (let i = 0; i < n && f.potions < POTIONS_MAX; i += 1) {
    f.potions += 1;
    const bonus = BONUS_POTIONS[f.potions];
    if (bonus === 'gemme') prendreGemme(f); else if (bonus) f.carnet.push(bonus);
  }
}
// Une gemme de plus : celle d'une salle (sa lettre) ou une gemme bonus.
function prendreGemme(f, lettre = null, manche = null) {
  if (gemmesDe(f) >= GEMMES_MAX) return;
  if (lettre) f.gemmes[lettre] = manche; else f.gemmesBonus += 1;
  const bonus = PISTE_GEMMES[gemmesDe(f) - 1].bonus;
  if (bonus === 'potion') brasser(f, 1); else if (bonus) f.carnet.push(bonus);
  if (f.pouvoir === 'marchand') brasser(f, 1);
}
function vaincre(f, salle) {
  f.sbires.push(salle);
  if (f.sbires.length % 3 !== 0) return;
  if (f.pouvoir === 'belluaire') f.carnet.push('artefact');
  if (f.pouvoir === 'chaman') brasser(f, 1);
}
// Les dégâts vont aux potions (deux chacune), puis aux cœurs.
function blesser(f, n) {
  for (let i = 0; i < n; i += 1) {
    if (f.amortis < 2 * f.potions) f.amortis += 1;
    else if (f.coeurs < COEURS_MAX) f.coeurs += 1;
  }
  if (f.coeurs > santeDe(f)) f.mort = true;
}
// Une feuille neuve, avec ce que son pouvoir donne au départ.
function neuve(pouvoir, idObjectif) {
  const f = feuilleDe({ feuilles: { x: { pouvoir, objectif: idObjectif } } }, 'x');
  if (pouvoir) prevoir(f);
  return f;
}
function prevoir(f) {
  const actions = { assassin: ['sbire', 'sbire'], veteran: ['niveau', 'niveau'], artisan: ['artefact', 'artefact'] }[f.pouvoir];
  if (actions) f.carnet.push(...actions);
  if (f.pouvoir === 'guerisseur') brasser(f, 2);
  if (f.pouvoir === 'chasseur') prendreGemme(f);
}
const intacte = (f) => JSON.stringify({ ...f, missions: {} }) === JSON.stringify(neuve(f.pouvoir, f.objectif));

const oui = (x) => x === true || x === 'oui';

export const paperDungeons = {
  id: 'paper-dungeons',
  nom: 'Paper Dungeons',
  joueurs: [1, 8],

  options: [{ id: 'disparition', nom: 'Gemmes qui disparaissent', defaut: 'non', choix: [{ valeur: 'non', nom: 'Sans' }, { valeur: 'oui', nom: 'Avec', precision: 'Variante' }] }],
  optionsDe: (detail) => ({ disparition: oui(detail?.disparition) ? 'oui' : 'non' }),
  depart: (options = {}) => ({ manche: 1, phase: 0, cranes: 0, disparition: oui(options?.disparition), donjon: null, monstres: [null, null, null], missions: [], feuilles: {} }),
  feuille: feuilleDe,
  manche: mancheDe,
  phase: phaseDe,
  donjon: donjonDe,
  monstre: monstreDe,
  missions: missionsDe,
  faits,
  // Ce que la feuille donne à lire.
  etat(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    return {
      sante: santeDe(f), gemmes: gemmesDe(f), position: f.chemin.at(-1) ?? null, salles: new Set(f.chemin).size,
      parDe: f.pouvoir === 'alchimiste' ? 3 : 2, abri: 2 * f.potions - f.amortis, pouvoirFixe: f.pouvoir !== null && !intacte(f),
    };
  },

  // --- Les cartes de la table ---
  // Le donjon se choisit tant que personne n'a exploré.
  choisirDonjon(detail, k) {
    if (!Number.isInteger(k) || !DONJONS[k]) return null;
    if (Object.keys(detail?.feuilles ?? {}).some((id) => feuilleDe(detail, id).chemin.length)) return null;
    return { ...detail, donjon: k };
  },
  choisirMonstre(detail, id) {
    const m = MONSTRES.find((x) => x.id === id);
    if (!m) return null;
    const monstres = [0, 1, 2].map((k) => monstreDe(detail, k)?.id ?? null);
    monstres[m.rang - 1] = id;
    return { ...detail, monstres };
  },
  // Pose une mission sur la table (trois au plus), ou la retire si elle y est.
  choisirMission(detail, id) {
    const missions = missionsDe(detail);
    if (!existe(MISSIONS, id)) return null;
    if (missions.includes(id)) return { ...detail, missions: missions.filter((x) => x !== id) };
    if (missions.length >= MISSIONS_MAX) return null;
    let suite = { ...detail, missions: [...missions, id] };
    for (const joueur of Object.keys(detail?.feuilles ?? {})) suite = avec(suite, joueur, feuilleDe(suite, joueur));
    return suite;
  },
  // Le pouvoir (ou aucun) : il se change tant que le joueur n'a rien joué ; sans pouvoir, il s'ajoute à tout moment.
  choisirPouvoir(detail, idJoueur, id) {
    if (id !== null && !existe(POUVOIRS, id)) return null;
    const f = feuilleDe(detail, idJoueur);
    if (intacte(f)) return avec(detail, idJoueur, neuve(id, f.objectif));
    if (f.pouvoir !== null || id === null) return null;
    f.pouvoir = id;
    prevoir(f);
    return avec(detail, idJoueur, f);
  },
  choisirObjectif(detail, idJoueur, id) {
    if (id !== null && !existe(OBJECTIFS, id)) return null;
    return avec(detail, idJoueur, { ...feuilleDe(detail, idJoueur), objectif: id });
  },

  // --- Les actions ---
  // Monte un héros d'un niveau (et la santé avec lui).
  monter(detail, idJoueur, heros) {
    const f = feuilleDe(detail, idJoueur);
    if (!existe(HEROS, heros) || f.heros[heros] >= NIVEAU_MAX) return null;
    jouer(f, 'niveau');
    f.heros[heros] += 1;
    if (heros === 'voleur' && f.heros[heros] === NIVEAU_DU_DON) prendreGemme(f);
    if (f.pouvoir === 'noble' && f.heros[heros] === 5) f.carnet.push('artefact');
    return avec(detail, idJoueur, f);
  },
  // Fabrique une moitié d'artefact ; fini, il agit.
  fabriquer(detail, idJoueur, id) {
    const f = feuilleDe(detail, idJoueur);
    if (!existe(ARTEFACTS, id) || f.artefacts[id] >= 2) return null;
    jouer(f, 'artefact');
    f.artefacts[id] += 1;
    if (fini(f, id)) {
      if (id === 'sceptre') f.carnet.push('sbire', 'sbire');
      if (id === 'chaudron') brasser(f, 3);
      if (id === 'grimoire') f.carnet.push('niveau');
    }
    return avec(detail, idJoueur, f);
  },
  // Un dé en potions : deux, trois pour l'alchimiste.
  brasser(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    if (f.potions >= POTIONS_MAX) return null;
    brasser(f, f.pouvoir === 'alchimiste' ? 3 : 2);
    return avec(detail, idJoueur, f);
  },
  // Tue un sbire à distance (assassin, sceptre de mort) : ni dégâts, ni trésor.
  motifTuer(detail, idJoueur, salle) {
    if (!SALLES[salle]?.sbire) return 'sbire';
    return feuilleDe(detail, idJoueur).sbires.includes(salle) ? 'faite' : null;
  },
  tuer(detail, idJoueur, salle) {
    if (this.motifTuer(detail, idJoueur, salle) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    jouer(f, 'sbire');
    vaincre(f, salle);
    return avec(detail, idJoueur, f);
  },

  // --- L'exploration ---
  // Pourquoi on ne peut pas entrer : 'donjon' (la carte n'est pas choisie), 'salle' (elle n'existe pas), 'entree' (on
  // entre par la rangée du bas), 'loin', 'mur' (sans la cape), 'eau' (sans le médaillon) ; null si on peut.
  motifPas(detail, idJoueur, salle) {
    if (donjonDe(detail) === null) return 'donjon';
    if (!Object.hasOwn(SALLES, salle)) return 'salle';
    const f = feuilleDe(detail, idJoueur);
    if (!f.chemin.length) return ligneDe(salle) === 1 ? null : 'entree';
    const p = passage(detail.donjon, f.chemin.at(-1), salle);
    if (!p) return 'loin';
    if (p.mur && !fini(f, 'cape')) return 'mur';
    return p.eau && !fini(f, 'medaillon') ? 'eau' : null;
  },
  // Les gemmes qui ne sont plus dans le donjon d'un joueur : prises par un autre à une manche passée, ou retirées par
  // la carte d'un monstre (variante, et toujours en solo).
  gemmesParties(detail, idJoueur, nbJoueurs = Object.keys(detail?.feuilles ?? {}).length) {
    const m = mancheDe(detail);
    const parties = new Set();
    for (const id of Object.keys(detail?.feuilles ?? {})) if (id !== idJoueur) for (const [lettre, quand] of Object.entries(feuilleDe(detail, id).gemmes)) if (quand < m) parties.add(lettre);
    if (oui(detail?.disparition) || nbJoueurs === 1) for (const k of [0, 1]) if (m > MANCHES_MONSTRES[k]) for (const lettre of monstreDe(detail, k)?.disparaissent ?? []) parties.add(lettre);
    return [...parties].sort();
  },
  // Entre dans une salle : le sbire ou le piège, puis le trésor la première fois.
  entrer(detail, idJoueur, salle, nbJoueurs) {
    if (this.motifPas(detail, idJoueur, salle) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    const s = SALLES[salle];
    const connue = f.chemin.includes(salle);
    f.chemin.push(salle);
    if (s.sbire && !f.sbires.includes(salle)) {
      blesser(f, Math.max(0, s.niveau - f.heros[s.sbire] - (fini(f, 'armure') ? 1 : 0)));
      vaincre(f, salle);
    }
    if (s.piege && f.pouvoir !== 'eclaireur') blesser(f, 1);
    if (!connue) {
      if (s.potions) brasser(f, s.potions);
      if (s.bonus) f.carnet.push(s.bonus);
      if (s.gemme && !this.gemmesParties(detail, idJoueur, nbJoueurs).includes(s.gemme)) prendreGemme(f, s.gemme, mancheDe(detail));
    }
    return avec(detail, idJoueur, f);
  },

  // --- Les dégâts, le carnet, les corrections ---
  blesser(detail, idJoueur, n) {
    if (!Number.isInteger(n) || n < 1) return null;
    const f = feuilleDe(detail, idJoueur);
    blesser(f, n);
    return avec(detail, idJoueur, f);
  },
  // Efface le dernier dégât (une erreur) : un cœur, sinon une potion entamée.
  soigner(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    if (f.coeurs > 0) f.coeurs -= 1; else if (f.amortis > 0) f.amortis -= 1; else return null;
    return avec(detail, idJoueur, f);
  },
  basculerMort(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    f.mort = !f.mort;
    return avec(detail, idJoueur, f);
  },
  rayer(detail, idJoueur, k) {
    const f = feuilleDe(detail, idJoueur);
    if (!Number.isInteger(k) || k < 0 || k >= f.carnet.length) return null;
    f.carnet.splice(k, 1);
    return avec(detail, idJoueur, f);
  },
  // Des points ajoutés ou retirés à la main.
  ajuster(detail, idJoueur, n) {
    if (!Number.isInteger(n) || n === 0) return null;
    const f = feuilleDe(detail, idJoueur);
    f.autres += n;
    return avec(detail, idJoueur, f);
  },
  // Ce qu'un coup a changé.
  effets(avant, apres, idJoueur) {
    const [a, b] = [feuilleDe(avant, idJoueur), feuilleDe(apres, idJoueur)];
    const reste = [...a.carnet];
    const bonus = b.carnet.filter((x) => { const k = reste.indexOf(x); if (k < 0) return true; reste.splice(k, 1); return false; });
    return {
      niveaux: santeDe(b) - santeDe(a), potions: b.potions - a.potions, amortis: b.amortis - a.amortis, coeurs: b.coeurs - a.coeurs, gemmes: gemmesDe(b) - gemmesDe(a),
      sbires: b.sbires.length - a.sbires.length, mort: b.mort && !a.mort, bonus, missions: Object.keys(b.missions).filter((id) => !(id in a.missions) && missionsDe(apres).includes(id)),
    };
  },

  // --- Les manches et les monstres ---
  cranesFaits: (detail) => detail?.cranes === mancheDe(detail),
  // Les crânes du lancer, comptés à toute la table : rien au clerc de niveau 4, un de moins à la voyante.
  cranes(detail, ids, n) {
    if (!Number.isInteger(n) || n < 0 || n > CRANES_MAX || this.cranesFaits(detail) || phaseDe(detail) === 1) return null;
    let suite = { ...detail, cranes: mancheDe(detail) };
    for (const id of ids) {
      const f = feuilleDe(suite, id);
      const degats = f.heros.clerc >= NIVEAU_DU_DON ? 0 : Math.max(0, n - (f.pouvoir === 'voyante' ? 1 : 0));
      if (degats) { blesser(f, degats); suite = avec(suite, id, f); }
    }
    return suite;
  },
  // Ce qui vient : 'combat' (le monstre de la manche), 'manche' (la suivante), null quand la partie est finie.
  prochaine(detail) {
    const m = mancheDe(detail);
    if (phaseDe(detail) === 0 && MANCHES_MONSTRES.includes(m)) return 'combat';
    return m < MANCHES ? 'manche' : null;
  },
  // La force d'un joueur devant le monstre k (0, 1, 2) ; null tant que sa carte n'est pas choisie.
  force(detail, idJoueur, k) {
    const m = monstreDe(detail, k);
    if (!m) return null;
    const f = feuilleDe(detail, idJoueur);
    return santeDe(f) + f.heros[m.faible] + (f.heros.guerrier >= NIVEAU_DU_DON ? 1 : 0) + (fini(f, 'epee') ? 3 : 0) + (f.pouvoir === 'berserker' ? 2 : 0);
  },
  atteint: (detail, idJoueur, k) => donjonDe(detail) !== null && feuilleDe(detail, idJoueur).chemin.includes(DONJONS[detail.donjon].monstres[k]),
  // Finit la manche : mène le combat des manches 3, 6 et 8 pour toute la table, ou passe à la manche suivante. Rend null
  // si la carte du monstre manque ou si la partie est finie.
  avancer(detail, ids) {
    const suite = this.prochaine(detail);
    const m = mancheDe(detail);
    if (suite === null) return null;
    if (suite === 'manche') return { ...detail, manche: m + 1, phase: 0 };
    const k = MANCHES_MONSTRES.indexOf(m);
    const carte = monstreDe(detail, k);
    if (!carte) return null;
    const forces = Object.fromEntries(ids.map((id) => [id, this.force(detail, id, k)]));
    const combattants = ids.filter((id) => this.atteint(detail, id, k) && forces[id] >= carte.seuils[0]);
    const plus = Math.max(...combattants.map((id) => forces[id]));
    const forts = combattants.filter((id) => forces[id] === plus);
    const champion = ids.length > 1 && forts.length === 1 ? forts[0] : null;
    let d = { ...detail, manche: m, phase: 1 };
    for (const id of ids) {
      const f = feuilleDe(d, id);
      if (!combattants.includes(id)) f.combats[k] = { gloire: -carte.fuite, prime: 0 };
      else {
        const palier = carte.seuils.filter((s) => forces[id] >= s).length - 1;
        f.combats[k] = { gloire: carte.gloires[palier], prime: 0 };
        if (f.pouvoir !== 'barbare') blesser(f, carte.degats[palier]);
        if (id === champion) {
          if (carte.prime === 'gloire') f.combats[k].prime = GLOIRE_DE_LA_PRIME;
          else if (carte.prime === 'potions') brasser(f, 2);
          else f.carnet.push(carte.prime);
        }
      }
      d = avec(d, id, f);
    }
    return d;
  },
  fin: (partie) => (mancheDe(partie.detail) === MANCHES && phaseDe(partie.detail) === 1 ? 'manches' : null),
  blocage: () => null,

  // --- Le décompte ---
  // Les points d'une mission pour un joueur : 4 aux premiers, 0 aux suivants ; en solo, selon la manche.
  pointsMission(detail, ids, idJoueur, idMission) {
    const quand = (id) => feuilleDe(detail, id).missions[idMission] ?? Infinity;
    const m = quand(idJoueur);
    if (m === Infinity) return 0;
    if (ids.length === 1) return SOLO[entier(m, 1, MANCHES) - 1];
    return ids.every((id) => quand(id) >= m) ? GLOIRE_MISSION : 0;
  },
  // Les boucliers du bas de la feuille. « ids » : toute la table, pour les missions (sinon elles ne comptent pas).
  decompte(detail, idJoueur, ids = null) {
    const f = feuilleDe(detail, idJoueur);
    const niveaux = HEROS.map(({ id }) => f.heros[id]);
    const but = OBJECTIFS.find((x) => x.id === f.objectif);
    const atteints = but ? but.paliers.filter((p) => but.mesure(faits(detail, idJoueur)) >= p).length : 0;
    const penalite = PENALITES.filter(([n]) => f.coeurs >= n).at(-1)?.[1] ?? 0;
    const d = {
      monstres: f.combats.map((c) => (c ? c.gloire + c.prime : null)),
      heros: NIVEAU_BAS[Math.min(...niveaux) - 1] + niveaux.filter((n) => n === NIVEAU_MAX).length,
      artefacts: ARTEFACTS.reduce((s, a) => s + f.artefacts[a.id] + (fini(f, a.id) ? a.gloire : 0), 0),
      gemmes: gemmesDe(f) ? PISTE_GEMMES[gemmesDe(f) - 1].vaut : 0,
      sbires: f.sbires.length ? PISTE_SBIRES[f.sbires.length - 1] : 0,
      degats: penalite ? -penalite : 0,
      resurrection: f.mort ? -PRIX_RESURRECTION : 0,
      objectif: atteints ? GLOIRES_OBJECTIF[atteints - 1] : 0,
      pouvoir: POUVOIRS.find((x) => x.id === f.pouvoir)?.gloire ?? 0,
      missions: ids ? missionsDe(detail).reduce((s, id) => s + this.pointsMission(detail, ids, idJoueur, id), 0) : 0,
      autres: f.autres,
    };
    d.total = d.monstres.reduce((s, n) => s + (n ?? 0), 0) + d.heros + d.artefacts + d.gemmes + d.sbires + d.degats + d.resurrection + d.objectif + d.pouvoir + d.missions + d.autres;
    return d;
  },
  decomptes(partie) { const ids = idsDe(partie); return Object.fromEntries(ids.map((id) => [id, this.decompte(partie.detail, id, ids)])); },
  total(detail, idJoueur, ids = null) { return this.decompte(detail, idJoueur, ids).total; },
  totaux(partie) { return Object.fromEntries(Object.entries(this.decomptes(partie)).map(([id, d]) => [id, d.total])); },

  // Égalité : le plus de salles visitées, sinon victoire partagée.
  resultat(partie) {
    const scores = this.totaux(partie);
    const departage = Object.fromEntries(idsDe(partie).map((id) => [id, this.etat(partie.detail, id).salles]));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', departage);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque joueur remplit sa propre feuille : le téléphone passe de main en main. Dans le volet Cartes, on choisit d’abord la carte Donjon (la petite carte qui ressemble à la sienne), les trois monstres, les missions, puis le pouvoir et l’objectif de chacun.',
    'Huit manches : on lance les six dés, chaque crâne blesse tout le monde, puis chacun fait trois actions avec trois dés : monter un héros d’un niveau, fabriquer une moitié d’artefact, préparer deux potions, ou explorer de deux salles (trois avec les bottes).',
    'Dans une salle, le sbire fait autant de dégâts qu’il manque de niveaux au héros qui le combat, un piège 1 à chaque passage ; puis le trésor, une seule fois. L’app arrête aux murs et aux rivières, donne les potions et les gemmes, et note au carnet les niveaux et les artefacts gagnés.',
    'Une potion encaisse deux dégâts, puis ce sont les cœurs. Avec plus de cœurs remplis que de points de vie, on meurt et on ressuscite aussitôt, une seule fois : 9 points de moins.',
    'Fin des manches 3, 6 et 8 : le monstre. Force : tous les niveaux, celui du héros que la carte montre compté deux fois, plus les bonus. Qui ne l’a pas atteint, ou n’a pas la force du premier seuil, fuit et perd 3, 4 puis 5 points. Seul le plus fort de ceux qui se battent prend la prime ; à égalité, personne. Variante au lancement (et toujours en solo) : les cartes des deux premiers monstres retirent chacune deux gemmes du donjon après leur combat.',
    'Fin : monstres, héros le plus faible (3 à 14 points, 1 de plus par héros au niveau 6), artefacts (1 par case, plus leur gloire), gemmes, sbires, objectif, pouvoir, missions (4 points aux premiers), moins les dégâts et la résurrection. Égalité : le plus de salles visitées, sinon victoire partagée.',
  ],
};
