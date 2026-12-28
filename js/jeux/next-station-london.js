// Next Station : London : le plan et la logique de score. Fonctions pures, testées dans tests/next-station.test.js ;
// l'écran est js/ecrans/next-station-london.js.
//
// Plan relu sur le dessin de la règle de l'éditeur (Blue Orange, règle française, page 6 : la feuille entière de John),
// le 28 décembre 2026, avec le navigateur, à cinq fois sa taille :
// - 53 stations sur une grille de dix sur dix : treize pentagones, treize triangles, treize carrés, treize cercles et la
//   station centrale (« ? »), qui vaut tous les symboles ;
// - 13 quartiers : neuf principaux (colonnes A à C, D à G, H à J ; rangs 1 à 3, 4 à 7, 8 à 10) et quatre coins d'une station ;
// - cinq sites touristiques (G2, A4, F4, J7, E10) et une station de départ par crayon (vert D3, rose H4, violet C6, bleu F8) ;
// - la Tamise, d'ouest en est, entre les rangs 4 et 5, puis 6 et 7, puis 5 et 6.
// Liaisons : la règle dit qu'une section suit un pointillé droit, horizontal, vertical ou en diagonale, entre deux stations,
// sans passer par une autre. Le plan relie donc chaque station à la plus proche dans chacune des huit directions
// (contrôlé sur le dessin pour les liaisons longues, B9-G9 ou D3-D7, et sur toutes les sections de la feuille de John).
// Décompte (texte de la même règle) :
// - une ligne : quartiers traversés × plus grand nombre de stations de la ligne dans un même quartier, + 2 par section
//   qui passe sous la Tamise ;
// - sites touristiques : chaque passage d'une ligne par un site coche un symbole de l'échelle ; le premier symbole non
//   coché donne les points (dix symboles cochés au plus, 25 points) ;
// - correspondances : 2, 5 ou 9 points par station où passent 2, 3 ou 4 lignes ;
// - mode avancé : deux objectifs communs tirés parmi cinq, 10 points chacun ; pouvoir « station double » (une station de
//   la ligne compte pour deux dans son quartier). Les trois autres pouvoirs ne changent que le tracé.
// - égalité : la meilleure ligne, sinon victoire partagée.
// L'app ne connaît pas les cartes retournées : elle contrôle le tracé (départ, liaison, croisement, retour), pas le symbole.
//
// Détail enregistré : { objectifs: ['sites', 'tamise'] ou null, pouvoirs: false,
//   feuilles: { p1: { lignes: [{ couleur: 'vert', sections: [[23, 20], [20, 30]], double: null }] } } } ;
// une station porte le numéro 10 × (rang - 1) + (colonne - 1), de 0 (A1) à 99 (J10) ; les lignes sont dans l'ordre où
// le joueur les a commencées, une section s'écrit [d'où elle part, où elle arrive].
import { classer } from '../socle/classement.js';

// De haut en bas ; P pentagone, T triangle, C carré, O cercle, ? station centrale, . pas de station.
export const PLAN_LONDRES = [
  'PTC.TO.T.O',
  '.P.C..P.CP',
  'O..T..C..T',
  'C.P.T?OO.C',
  '.TC.PC..P.',
  'P.C.O..O..',
  '...PT.CT.T',
  'O.CO.P..OP',
  '.O....P.T.',
  'TC.POT.O.C',
];
const FORMES = { P: 'pentagone', T: 'triangle', C: 'carre', O: 'cercle', '?': 'joker' };
const COTE = 10;
const LETTRES = 'ABCDEFGHIJ';
// « D3 » : la station de la colonne D au troisième rang.
export const stationDe = (nom) => COTE * (Number(nom.slice(1)) - 1) + LETTRES.indexOf(nom[0]);
export const nomDe = (i) => `${LETTRES[i % COTE]}${Math.floor(i / COTE) + 1}`;
const col = (i) => i % COTE;
const rang = (i) => Math.floor(i / COTE);
const formeDe = (i) => (Number.isInteger(i) && i >= 0 && i < COTE * COTE ? FORMES[PLAN_LONDRES[rang(i)][col(i)]] ?? null : null);
const STATIONS = Array.from({ length: COTE * COTE }, (_, i) => i).filter((i) => formeDe(i));

// Dans l'ordre de la feuille de John ; la boîte les nomme violet, bleu, rose et vert.
export const CRAYONS = [{ id: 'vert', nom: 'Vert' }, { id: 'rose', nom: 'Rose' }, { id: 'bleu', nom: 'Bleu' }, { id: 'violet', nom: 'Violet' }];
const COULEURS = CRAYONS.map((c) => c.id);
export const DEPARTS = { vert: stationDe('D3'), rose: stationDe('H4'), violet: stationDe('C6'), bleu: stationDe('F8') };
export const SITES = ['G2', 'A4', 'F4', 'J7', 'E10'].map(stationDe);
// Points du premier symbole non coché de l'échelle touristique, pour 0 à 10 symboles cochés.
export const ECHELLE_TOURISME = [0, 1, 2, 4, 6, 8, 11, 14, 17, 21, 25];
export const POINTS_CORRESPONDANCES = { 2: 2, 3: 5, 4: 9 };
export const POINTS_OBJECTIF = 10;
export const OBJECTIFS_LONDRES = [
  { id: 'correspondances', nom: '8 correspondances', texte: 'Huit correspondances où passent au moins deux de ses lignes' },
  { id: 'quartiers', nom: '13 quartiers', texte: 'Au moins une station dans chacun des 13 quartiers' },
  { id: 'sites', nom: '5 sites', texte: 'Les cinq sites touristiques' },
  { id: 'centre', nom: 'Quartier central', texte: 'Les neuf stations du quartier central' },
  { id: 'tamise', nom: '6 traversées', texte: 'Au moins six passages sous la Tamise' },
];
const NB_QUARTIERS = 13;
const CENTRE = 4;

// Quartier d'une station : de 0 à 8 pour les neuf principaux (de gauche à droite, de haut en bas), de 9 à 12 pour les coins.
const bande = (x) => (x <= 2 ? 0 : x <= 6 ? 1 : 2);
function quartierDe(i) {
  const [c, r] = [col(i), rang(i)];
  if ((c === 0 || c === COTE - 1) && (r === 0 || r === COTE - 1)) return 9 + (r === 0 ? 0 : 2) + (c === 0 ? 0 : 1);
  return 3 * bande(r) + bande(c);
}

// Liaisons : la station la plus proche dans chacune des huit directions.
const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
const VOISINES = new Map(STATIONS.map((s) => {
  const proches = [];
  for (const [dc, dr] of DIRECTIONS) {
    let [c, r] = [col(s) + dc, rang(s) + dr];
    while (c >= 0 && c < COTE && r >= 0 && r < COTE && !formeDe(COTE * r + c)) { c += dc; r += dr; }
    if (c >= 0 && c < COTE && r >= 0 && r < COTE) proches.push(COTE * r + c);
  }
  return [s, proches.sort((a, b) => a - b)];
}));
const LIAISONS = STATIONS.flatMap((a) => VOISINES.get(a).filter((b) => b > a).map((b) => [a, b]));
const liee = (a, b) => VOISINES.get(a)?.includes(b) ?? false;

// La Tamise, en colonnes et en rangs comptés de 1 à 10 (avec décimales) : elle sert au dessin et au décompte.
export const TAMISE = [[0.4, 4.5], [3.1, 4.5], [4.75, 6.4], [6, 6.4], [7, 5.4], [10.6, 5.4]];
// Rang où passe la Tamise dans une colonne.
function lit(c) {
  for (let k = 1; k < TAMISE.length; k += 1) {
    const [[c1, r1], [c2, r2]] = [TAMISE[k - 1], TAMISE[k]];
    if (c <= c2) return r1 + ((r2 - r1) * (c - c1)) / (c2 - c1);
  }
  return TAMISE.at(-1)[1];
}
const auNord = (i) => rang(i) + 1 < lit(col(i) + 1);
// Aucune liaison ne traverse la Tamise deux fois : une section passe dessous quand ses deux stations sont sur deux rives.
const sousLaTamise = (a, b) => formeDe(a) !== null && formeDe(b) !== null && auNord(a) !== auNord(b);

// Deux sections se croisent-elles ailleurs qu'à une station commune ?
function croisent([a, b], [c, d]) {
  if (a === c || a === d || b === c || b === d) return false;
  const p = (i) => [col(i), rang(i)];
  const sens = (u, v, w) => Math.sign((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]));
  const [pa, pb, pc, pd] = [a, b, c, d].map(p);
  return sens(pa, pb, pc) !== sens(pa, pb, pd) && sens(pc, pd, pa) !== sens(pc, pd, pb);
}
const memes = ([a, b], [c, d]) => (a === c && b === d) || (a === d && b === c);

const idsDe = (partie) => partie.participants.map((p) => p.id);
const oui = (x) => x === true || x === 'oui';
const objectifsDe = (detail) => (Array.isArray(detail?.objectifs)
  ? [...new Set(detail.objectifs.filter((id) => OBJECTIFS_LONDRES.some((o) => o.id === id)))].slice(0, 2) : null);

// Feuille remise en forme : lignes connues, sections qui suivent une liaison, quoi qu'on ait enregistré.
function feuilleDe(detail, idJoueur) {
  const brut = detail?.feuilles?.[idJoueur]?.lignes;
  const lignes = [];
  for (const l of Array.isArray(brut) ? brut : []) {
    if (!l || !COULEURS.includes(l.couleur) || lignes.some((x) => x.couleur === l.couleur)) continue;
    const sections = [];
    for (const s of Array.isArray(l.sections) ? l.sections : []) {
      if (!Array.isArray(s) || s.length !== 2 || !liee(s[0], s[1]) || sections.some((x) => memes(x, s))) continue;
      sections.push([s[0], s[1]]);
    }
    if (!sections.length) continue;
    lignes.push({ couleur: l.couleur, sections, double: sections.flat().includes(l.double) ? l.double : null });
  }
  return { lignes };
}
const avec = (detail, idJoueur, f) => ({ ...detail, feuilles: { ...(detail?.feuilles ?? {}), [idJoueur]: f } });
const stationsDeLigne = (l) => [...new Set(l.sections.flat())].sort((a, b) => a - b);

function decompteDeLigne(l) {
  const stations = stationsDeLigne(l);
  const parQuartier = new Map();
  for (const s of stations) parQuartier.set(quartierDe(s), (parQuartier.get(quartierDe(s)) ?? 0) + (s === l.double ? 2 : 1));
  const traversees = l.sections.filter(([a, b]) => sousLaTamise(a, b)).length;
  const d = { couleur: l.couleur, quartiers: parQuartier.size, stations: Math.max(...parQuartier.values()), traversees, tamise: 2 * traversees, sites: stations.filter((s) => SITES.includes(s)).length };
  d.total = d.quartiers * d.stations + d.tamise;
  return d;
}

export const nextStationLondon = {
  id: 'next-station-london',
  nom: 'Next Station : London',
  joueurs: [1, 4],

  options: [
    { id: 'objectifs', nom: 'Objectifs communs', defaut: 'non', choix: [{ valeur: 'non', nom: 'Sans' }, { valeur: 'oui', nom: 'Avec', precision: '10 points chacun' }] },
    { id: 'pouvoirs', nom: 'Pouvoirs de crayon', defaut: 'non', choix: [{ valeur: 'non', nom: 'Sans' }, { valeur: 'oui', nom: 'Avec', precision: 'Station double' }] },
  ],
  optionsDe: (detail) => ({ objectifs: objectifsDe(detail) ? 'oui' : 'non', pouvoirs: oui(detail?.pouvoirs) ? 'oui' : 'non' }),
  depart: ({ objectifs, pouvoirs } = {}) => ({ objectifs: oui(objectifs) ? [] : null, pouvoirs: oui(pouvoirs), feuilles: {} }),

  stations: STATIONS,
  liaisons: LIAISONS,
  forme: formeDe,
  site: (i) => SITES.includes(i),
  quartier: quartierDe,
  voisines: (i) => VOISINES.get(i) ?? [],
  liee,
  tamise: sousLaTamise,
  tourisme: (n) => ECHELLE_TOURISME[Math.max(0, Math.min(ECHELLE_TOURISME.length - 1, n))],
  avecObjectifs: (detail) => objectifsDe(detail) !== null,
  avecPouvoirs: (detail) => oui(detail?.pouvoirs),
  cartes: (detail) => objectifsDe(detail) ?? [],

  feuille: feuilleDe,
  ligne(detail, idJoueur, couleur) { return feuilleDe(detail, idJoueur).lignes.find((l) => l.couleur === couleur) ?? null; },
  // Stations d'une ligne ; sans section, il n'y a pas encore de ligne.
  stationsDe(detail, idJoueur, couleur) { const l = this.ligne(detail, idJoueur, couleur); return l ? stationsDeLigne(l) : []; },

  // Pourquoi cette section ne peut pas être tracée : 'crayon', 'depart' (la première section part de la station de départ),
  // 'origine' (on repart d'une station de sa ligne), 'retour' (on ne repasse pas par une station de sa ligne),
  // 'liaison' (pas de pointillé direct), 'prise' (liaison déjà tracée), 'croise' (elle croiserait une section) ; sinon null.
  motif(detail, idJoueur, couleur, de, vers) {
    if (!COULEURS.includes(couleur)) return 'crayon';
    const f = feuilleDe(detail, idJoueur);
    const ligne = f.lignes.find((l) => l.couleur === couleur);
    if (!ligne && de !== DEPARTS[couleur]) return 'depart';
    const stations = ligne ? ligne.sections.flat() : [DEPARTS[couleur]];
    if (!stations.includes(de)) return 'origine';
    if (stations.includes(vers)) return 'retour';
    if (!liee(de, vers)) return 'liaison';
    const tracees = f.lignes.flatMap((l) => l.sections);
    if (tracees.some((s) => memes(s, [de, vers]))) return 'prise';
    if (tracees.some((s) => croisent(s, [de, vers]))) return 'croise';
    return null;
  },
  // Stations que la ligne peut atteindre depuis « de ».
  possibles(detail, idJoueur, couleur, de) { return this.voisines(de).filter((vers) => this.motif(detail, idJoueur, couleur, de, vers) === null); },
  // Trace une section ; rend null si elle n'est pas permise.
  tracer(detail, idJoueur, couleur, de, vers) {
    if (this.motif(detail, idJoueur, couleur, de, vers) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    const ligne = f.lignes.find((l) => l.couleur === couleur);
    if (ligne) ligne.sections.push([de, vers]);
    else f.lignes.push({ couleur, sections: [[de, vers]], double: null });
    return avec(detail, idJoueur, f);
  },
  // La gomme : retire la dernière section tracée de la ligne (une ligne sans section disparaît). Rend null sans ligne.
  effacer(detail, idJoueur, couleur) {
    const f = feuilleDe(detail, idJoueur);
    const ligne = f.lignes.find((l) => l.couleur === couleur);
    if (!ligne) return null;
    ligne.sections.pop();
    if (!ligne.sections.length) f.lignes = f.lignes.filter((l) => l !== ligne);
    else if (!ligne.sections.flat().includes(ligne.double)) ligne.double = null;
    return avec(detail, idJoueur, f);
  },
  // Pouvoir « station double » : désigne la station de la ligne qui compte pour deux (la désigner de nouveau la retire).
  doubler(detail, idJoueur, couleur, station) {
    if (!oui(detail?.pouvoirs)) return null;
    const f = feuilleDe(detail, idJoueur);
    const ligne = f.lignes.find((l) => l.couleur === couleur);
    if (!ligne || !ligne.sections.flat().includes(station)) return null;
    ligne.double = ligne.double === station ? null : station;
    return avec(detail, idJoueur, f);
  },
  // Pose ou retire une des deux cartes Objectif commun de la partie. Rend null sans le mode avancé, ou pour une troisième carte.
  objectif(detail, id) {
    const cartes = objectifsDe(detail);
    if (!cartes || !OBJECTIFS_LONDRES.some((o) => o.id === id)) return null;
    if (cartes.includes(id)) return { ...detail, objectifs: cartes.filter((x) => x !== id) };
    return cartes.length >= 2 ? null : { ...detail, objectifs: [...cartes, id] };
  },

  // Stations où passent au moins deux lignes du joueur : Map(station → nombre de lignes).
  correspondancesDe(detail, idJoueur) {
    const passages = new Map();
    for (const l of feuilleDe(detail, idJoueur).lignes) for (const s of stationsDeLigne(l)) passages.set(s, (passages.get(s) ?? 0) + 1);
    return new Map([...passages].filter(([, n]) => n >= 2));
  },
  // Les cinq objectifs communs, atteints ou non par ce joueur.
  atteints(detail, idJoueur) {
    const lignes = feuilleDe(detail, idJoueur).lignes;
    const stations = new Set(lignes.flatMap(stationsDeLigne));
    return {
      correspondances: this.correspondancesDe(detail, idJoueur).size >= 8,
      quartiers: new Set([...stations].map(quartierDe)).size === NB_QUARTIERS,
      sites: SITES.every((s) => stations.has(s)),
      centre: STATIONS.filter((s) => quartierDe(s) === CENTRE).every((s) => stations.has(s)),
      tamise: lignes.reduce((n, l) => n + decompteDeLigne(l).traversees, 0) >= 6,
    };
  },

  // { couleur, quartiers, stations, traversees, tamise (points), sites, total } ; null sans ligne de cette couleur.
  decompteLigne(detail, idJoueur, couleur) { const l = this.ligne(detail, idJoueur, couleur); return l ? decompteDeLigne(l) : null; },
  // { lignes, somme, sites (passages), tourisme (points), correspondances: { 2, 3, 4 }, echanges (points), objectifs, bonus, total }
  decompte(detail, idJoueur) {
    const lignes = feuilleDe(detail, idJoueur).lignes.map(decompteDeLigne);
    const d = { lignes, somme: lignes.reduce((s, l) => s + l.total, 0), sites: lignes.reduce((s, l) => s + l.sites, 0) };
    d.tourisme = this.tourisme(d.sites);
    d.correspondances = { 2: 0, 3: 0, 4: 0 };
    for (const n of this.correspondancesDe(detail, idJoueur).values()) d.correspondances[n] += 1;
    d.echanges = [2, 3, 4].reduce((s, n) => s + POINTS_CORRESPONDANCES[n] * d.correspondances[n], 0);
    const atteints = this.atteints(detail, idJoueur);
    d.objectifs = this.cartes(detail).map((id) => ({ id, fait: atteints[id] }));
    d.bonus = POINTS_OBJECTIF * d.objectifs.filter((o) => o.fait).length;
    d.total = d.somme + d.tourisme + d.echanges + d.bonus;
    return d;
  },
  total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },

  // 'lignes' quand chaque joueur a tracé ses quatre lignes, sinon null.
  fin(partie) { return idsDe(partie).every((idJoueur) => feuilleDe(partie.detail, idJoueur).lignes.length === COULEURS.length) ? 'lignes' : null; },
  blocage: () => null,

  resultat(partie) {
    const scores = this.totaux(partie);
    // Égalité : le meilleur total pour une seule ligne.
    const meilleure = Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, Math.max(0, ...this.decompte(partie.detail, idJoueur).lignes.map((l) => l.total))]));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', meilleure);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque joueur trace ses lignes sur son propre plan : le téléphone passe de main en main. On prend son crayon, puis on touche la station à relier ; pour repartir d’un autre endroit de sa ligne, on touche d’abord cette station.',
    'Quatre manches, une ligne par crayon. Une section relie deux stations voisines en ligne droite, sans croiser une section déjà tracée ni repasser par une station de la même ligne. L’app ne connaît pas les cartes : à chacun de viser le symbole retourné.',
    'Une ligne vaut ses quartiers traversés × le plus grand nombre de ses stations dans un même quartier, plus 2 points par passage sous la Tamise.',
    'Sites touristiques : chaque passage d’une ligne par un site coche un symbole de l’échelle (0, 1, 2, 4, 6, 8, 11, 14, 17, 21, 25) ; le premier symbole non coché donne les points.',
    'Correspondances : 2, 5 ou 9 points par station où passent 2, 3 ou 4 de ses lignes. Objectifs communs, si on joue avec : 10 points chacun.',
    'Le plus haut total gagne ; à égalité, la meilleure ligne, sinon la victoire est partagée.',
  ],
};
