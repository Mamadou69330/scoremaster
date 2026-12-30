// Twilight Inscription : logique du décompte. Fonctions pures, testées dans tests/twilight-inscription.test.js ; l'écran
// est js/ecrans/twilight-inscription.js.
// Les 32 feuilles du jeu (huit par type) sont toutes différentes : on joue sur les siennes, et l'app tient ce qui leur est
// commun et ce qui se passe à la table. Par joueur : systèmes, reliques, population, piste d'industrie, marchandises,
// votes, unités, nœuds. Pour la table : cartes Objectif, arrivées sur Mecatol Rex, forces des guerres entre voisins.
import { classer } from '../socle/classement.js';

const idsDe = (partie) => partie.participants.map((p) => p.id);
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const entier = (x, min, max) => (Number.isInteger(x) ? Math.min(max, Math.max(min, x)) : min);
const somme = (liste) => liste.reduce((s, n) => s + n, 0);

export const FEUILLES = [{ id: 'navigation', nom: 'Navigation' }, { id: 'expansion', nom: 'Expansion' }, { id: 'industrie', nom: 'Industrie' }, { id: 'guerre', nom: 'Guerre' }];
export const PISTE_POPULATION = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4];
// « cases » : ce qu'il faut remplir pour gagner chaque cercle.
export const INDUSTRIE = [
  { id: 'conseil', nom: 'Conseillers', points: [3, 4, 6], cases: [4, 7, 10] },
  { id: 'rouge', nom: 'Produits rouges', points: [1, 3, 5], cases: [5, 8, 11] },
  { id: 'bleu', nom: 'Produits bleus', points: [1, 3, 5], cases: [4, 7, 10] },
  { id: 'jaune', nom: 'Produits jaunes', points: [1, 3, 5], cases: [3, 5, 8] },
];
export const UNITES = [{ id: 'croiseurs', nom: 'Croiseurs', max: 4, points: 1 }, { id: 'cuirasses', nom: 'Cuirassés', max: 4, points: 2 }, { id: 'soleils', nom: 'Soleils de guerre', max: 2, points: 4 }];
// Les compteurs d'une feuille et leur plafond (les cases imprimées ; un peu de marge pour les systèmes, qui changent
// d'une feuille à l'autre).
export const PLAFONDS = { systemes2: 7, systemes4: 5, population: 14, marchandises: 24, votes: 25, noeuds: 12, croiseurs: 4, cuirasses: 4, soleils: 2 };
export const RELIQUES_MAX = 4;
export const POINTS_RELIQUE_MAX = 9;

// Les douze cartes Objectif : les points du premier (et de ceux de la même étape), puis des suivants.
const carte = (id, nom, but, premier, ensuite) => ({ id, nom, but, premier, ensuite });
export const OBJECTIFS = {
  navigation: [
    carte('prospecteur', 'Prospecteur', 'cinq planètes prises sur Navigation', 5, 3),
    carte('mercantiliste', 'Mercantiliste', 'Mecatol Rex et les deux systèmes « + 1 voisin »', 7, 4),
    carte('collectionneur', 'Collectionneur', 'douze systèmes pris, reliés entre eux', 9, 5)],
  expansion: [
    carte('expansionniste', 'Expansionniste', 'un atout sur quatre planètes ou docks différents', 5, 3),
    carte('technocrate', 'Technocrate', 'un atout de chaque spécialité sur Expansion', 7, 4),
    carte('perceur', 'Perce-noyau', 'toutes les ressources de trois planètes barrées', 9, 5)],
  industrie: [
    carte('production', 'Production diversifiée', 'trois produits de chaque sorte', 5, 3),
    carte('approvisionnement', 'Expert en ressources', 'dix cases recyclées', 7, 4),
    carte('industrie9', 'La carte à 9 points', 'son but est écrit sur la carte', 9, 5)],
  guerre: [
    carte('atouts', 'Atouts sécurisés', 'six nœuds qui portent un atout', 5, 3),
    carte('armada', 'Armada', 'six unités construites, hors infanterie', 7, 4),
    carte('front', 'Front uni', 'les dix nœuds de deux rangées', 9, 5)],
};
export const MECATOL = [[7, 4], [5, 4], [3, 3], [2, 2], [2, 2], [2, 2], [2, 2], [2, 2]].map(([points, votes]) => ({ points, votes }));
export const MECATOL_IA = [[7, 3], [4, 2], [2, 1]].map(([points, votes]) => ({ points, votes }));
// La force de l'IA à chaque étape : les nombres imprimés au-dessus de sa piste.
export const PISTE_IA = { 2: [1, 2, 3, 4, 5, 6, 7], 3: [2, 3, 4, 5, 7], 4: [2, 4, 5, 7, 9], 5: [4, 6, 8, 10] };
export const ETAPES = [2, 3, 4, 5];
export const ROMAIN = { 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };
export const FORCE_MAX = 29;
const DERNIERE = 5;
const POINTS_DERNIERE = 3;

export const SEUILS = { facile: [40, 60, 80], moyen: [60, 80, 100], difficile: [80, 100, 120] };
const TITRES = { 40: 'Note de bas de page', 60: 'Domaine naissant', 80: 'Puissance galactique', 100: 'Autorité ascendante', 120: 'Au-dessus des Lazax' };

const contreIA = (nb) => nb <= 2;
const estFeuille = (id) => FEUILLES.some((x) => x.id === id);

// La feuille d'un joueur, relue sans confiance.
function feuilleDe(detail, idJoueur) {
  const f = objet(objet(detail?.feuilles)[idJoueur]);
  const industrie = objet(f.industrie);
  const [objectifs, autres] = [objet(f.objectifs), objet(f.autres)];
  return {
    ...Object.fromEntries(Object.entries(PLAFONDS).map(([cle, max]) => [cle, entier(f[cle], 0, max)])),
    reliques: (Array.isArray(f.reliques) ? f.reliques : []).filter((n) => Number.isInteger(n) && n >= 0 && n <= POINTS_RELIQUE_MAX).slice(0, RELIQUES_MAX),
    industrie: Object.fromEntries(INDUSTRIE.map((r) => [r.id, r.points.map((_, k) => Array.isArray(industrie[r.id]) && industrie[r.id][k] === true)])),
    objectifs: Object.fromEntries(FEUILLES.map(({ id }) => [id, ['premier', 'ensuite'].includes(objectifs[id]) ? objectifs[id] : null])),
    autres: Object.fromEntries(FEUILLES.map(({ id }) => [id, Number.isInteger(autres[id]) ? autres[id] : 0])),
  };
}
const avec = (detail, idJoueur, f) => ({ ...detail, feuilles: { ...objet(detail?.feuilles), [idJoueur]: f } });
const carteDe = (detail, feuille) => OBJECTIFS[feuille]?.find((x) => x.id === objet(detail?.objectifs)[feuille]) ?? null;

// Les arrivées sur Mecatol Rex, dans l'ordre ; « avec » : à la même étape que celui d'avant.
function arriveesDe(detail) {
  const vus = new Set();
  const liste = (Array.isArray(detail?.mecatol) ? detail.mecatol : []).filter((x) => typeof x?.qui === 'string' && !vus.has(x.qui) && vus.add(x.qui));
  return liste.map((x, k) => ({ qui: x.qui, avec: k > 0 && x.avec === true }));
}

// Une guerre notée entre deux voisins : les deux forces, ou un résultat écrit à la main.
function noteDe(detail, etape, cle) {
  const g = objet(objet(objet(detail?.guerres)[etape])[cle]);
  const force = (n) => (Number.isInteger(n) && n >= 0 && n <= FORCE_MAX ? n : null);
  return { gauche: force(g.gauche), droite: force(g.droite), issue: ['gauche', 'droite', 'nulle'].includes(g.issue) ? g.issue : null };
}
const forceIA = (detail, etape) => { const n = objet(detail?.ia)[etape]; return PISTE_IA[etape]?.includes(n) ? n : null; };
const noter = (detail, etape, cle, note) => ({ ...detail, guerres: { ...objet(detail?.guerres), [etape]: { ...objet(objet(detail?.guerres)[etape]), [cle]: note } } });

export const twilightInscription = {
  id: 'twilight-inscription',
  nom: 'Twilight Inscription',
  joueurs: [1, 8],

  options: [{ id: 'difficulte', nom: 'L’IA, à un ou deux joueurs', defaut: 'facile', choix: [{ valeur: 'facile', nom: 'Facile' }, { valeur: 'moyen', nom: 'Moyenne' }, { valeur: 'difficile', nom: 'Difficile' }] }],
  optionsDe: (detail) => ({ difficulte: SEUILS[detail?.difficulte] ? detail.difficulte : 'facile' }),
  depart: (options = {}) => ({ difficulte: SEUILS[options?.difficulte] ? options.difficulte : 'facile', objectifs: {}, mecatol: [], guerres: {}, ia: {}, cote: 'gauche', feuilles: {} }),
  feuille: feuilleDe,
  carte: carteDe,
  arrivees: arriveesDe,
  forceIA,
  avecIA: contreIA,

  // --- Ce qu'un joueur a entouré ---
  compter(detail, idJoueur, quoi, n) {
    if (!Object.hasOwn(PLAFONDS, quoi) || !Number.isInteger(n) || n < 0 || n > PLAFONDS[quoi]) return null;
    return avec(detail, idJoueur, { ...feuilleDe(detail, idJoueur), [quoi]: n });
  },
  // Entoure un cercle de la piste d'industrie, ou l'efface (une loi peut barrer des points déjà gagnés).
  cercle(detail, idJoueur, rang, k) {
    const f = feuilleDe(detail, idJoueur);
    if (f.industrie[rang]?.[k] === undefined) return null;
    f.industrie[rang][k] = !f.industrie[rang][k];
    return avec(detail, idJoueur, f);
  },
  // La valeur de la relique k ; la suivante s'ajoute au bout, null l'efface.
  relique(detail, idJoueur, k, n) {
    const f = feuilleDe(detail, idJoueur);
    if (!Number.isInteger(k) || k < 0 || k > f.reliques.length || k >= RELIQUES_MAX) return null;
    if (n === null) { if (k === f.reliques.length) return null; f.reliques.splice(k, 1); return avec(detail, idJoueur, f); }
    if (!Number.isInteger(n) || n < 0 || n > POINTS_RELIQUE_MAX) return null;
    f.reliques[k] = n;
    return avec(detail, idJoueur, f);
  },
  ajuster(detail, idJoueur, feuille, n) {
    if (!estFeuille(feuille) || !Number.isInteger(n) || n === 0) return null;
    const f = feuilleDe(detail, idJoueur);
    f.autres[feuille] += n;
    return avec(detail, idJoueur, f);
  },

  // --- Les cartes Objectif ---
  choisirObjectif(detail, feuille, id) {
    if (!estFeuille(feuille) || (id !== null && !OBJECTIFS[feuille].some((x) => x.id === id))) return null;
    return { ...detail, objectifs: { ...objet(detail?.objectifs), [feuille]: id } };
  },
  atteindre(detail, idJoueur, feuille, quand) {
    if (!carteDe(detail, feuille) || ![null, 'premier', 'ensuite'].includes(quand)) return null;
    const f = feuilleDe(detail, idJoueur);
    f.objectifs[feuille] = quand;
    return avec(detail, idJoueur, f);
  },

  // --- Mecatol Rex ---
  casesMecatol: (nb) => (contreIA(nb) ? MECATOL_IA : MECATOL),
  // « qui » : un joueur, ou « ia » ; « avecAvant » : à la même étape que le dernier arrivé.
  conquerir(detail, qui, avecAvant, nb) {
    const liste = arriveesDe(detail);
    if (liste.some((x) => x.qui === qui) || liste.length >= this.casesMecatol(nb).length || (avecAvant && !liste.length) || (qui === 'ia' && !contreIA(nb))) return null;
    return { ...detail, mecatol: [...liste, { qui, avec: Boolean(avecAvant) }] };
  },
  quitterMecatol(detail, qui) {
    const liste = arriveesDe(detail);
    const k = liste.findIndex((x) => x.qui === qui);
    if (k < 0) return null;
    // Celui qui le suivait à la même étape ouvre maintenant la case.
    if (!liste[k].avec && liste[k + 1]?.avec) liste[k + 1].avec = false;
    return { ...detail, mecatol: liste.filter((_, i) => i !== k) };
  },
  // La case qui récompense un joueur : la plus haute de celles remplies à son étape.
  placeMecatol(detail, qui, nb) {
    const liste = arriveesDe(detail);
    let k = liste.findIndex((x) => x.qui === qui);
    if (k < 0) return null;
    while (liste[k].avec) k -= 1;
    return { rang: k + 1, ...(this.casesMecatol(nb)[k] ?? { points: 0, votes: 0 }) };
  },

  // --- Les guerres ---
  changerCote: (detail) => ({ ...detail, cote: detail?.cote === 'droite' ? 'gauche' : 'droite' }),
  // Les paires de voisins : « gauche » joue sa section de gauche contre la section de droite de « droite ». L'ordre des
  // joueurs suit la table dans le sens des aiguilles d'une montre : le suivant est à gauche. À un ou deux, l'IA ferme le tour.
  frontieres(detail, ids) {
    const tour = ids.length === 2 && detail?.cote === 'droite' ? [ids[0], 'ia', ids[1]] : contreIA(ids.length) ? [...ids, 'ia'] : ids;
    return tour.map((id, k) => ({ cle: id, gauche: id, droite: tour[(k + 1) % tour.length] }));
  },
  noterForce(detail, etape, cle, cote, n) {
    if (!ETAPES.includes(etape) || !['gauche', 'droite'].includes(cote) || (n !== null && (!Number.isInteger(n) || n < 0 || n > FORCE_MAX))) return null;
    return noter(detail, etape, cle, { ...noteDe(detail, etape, cle), [cote]: n, issue: null });
  },
  noterForceIA(detail, etape, n) {
    if (!ETAPES.includes(etape) || (n !== null && !PISTE_IA[etape].includes(n))) return null;
    return { ...detail, ia: { ...objet(detail?.ia), [etape]: n } };
  },
  // Un résultat écrit à la main, sans les forces ou contre elles (pouvoir d'une faction) : 'gauche', 'droite', 'nulle'.
  noterIssue(detail, etape, cle, issue) {
    if (!ETAPES.includes(etape) || ![null, 'gauche', 'droite', 'nulle'].includes(issue)) return null;
    return noter(detail, etape, cle, { ...noteDe(detail, etape, cle), issue });
  },
  // Une guerre d'une frontière : les deux forces et le vainqueur (null tant qu'il en manque une).
  guerre(detail, etape, frontiere) {
    const note = noteDe(detail, etape, frontiere.cle);
    const force = (cote) => (frontiere[cote] === 'ia' ? forceIA(detail, etape) : note[cote]);
    const [gauche, droite] = [force('gauche'), force('droite')];
    const calculee = gauche === null || droite === null ? null : gauche > droite ? 'gauche' : gauche < droite ? 'droite' : 'nulle';
    return { gauche, droite, issue: note.issue ?? calculee };
  },
  // Les guerres vues par un joueur, étape par étape, contre son voisin de gauche et celui de droite.
  guerresDe(detail, ids, idJoueur) {
    const paires = this.frontieres(detail, ids);
    return ETAPES.map((etape) => ({
      etape,
      ...Object.fromEntries(['gauche', 'droite'].map((cote) => {
        const autre = cote === 'gauche' ? 'droite' : 'gauche';
        const f = paires.find((x) => x[cote] === idJoueur);
        if (!f) return [cote, { contre: null, moi: null, lui: null, issue: null }];
        const g = this.guerre(detail, etape, f);
        return [cote, { contre: f[autre], moi: g[cote], lui: g[autre], issue: g.issue === null ? null : g.issue === 'nulle' ? 'nulle' : g.issue === cote ? 'gagnee' : 'perdue' }];
      })),
    }));
  },
  prochaineGuerre(detail, ids) {
    const paires = this.frontieres(detail, ids);
    return ETAPES.find((e) => paires.some((f) => this.guerre(detail, e, f).issue === null)) ?? null;
  },
  fin(partie) { return this.prochaineGuerre(partie.detail, idsDe(partie)) === null ? 'guerres' : null; },
  blocage: () => null,

  // --- Le décompte ---
  pointsGuerres(detail, ids, idJoueur) {
    return somme(this.guerresDe(detail, ids, idJoueur).flatMap((g) => [g.gauche, g.droite].map((x) => (x.issue === 'perdue' ? -1 : x.issue === 'gagnee' && g.etape === DERNIERE ? POINTS_DERNIERE : 0))));
  },
  // Pour chaque feuille : objectif + feuille = total, comme dans ses trois cases.
  decompte(detail, idJoueur, ids) {
    const f = feuilleDe(detail, idJoueur);
    const cercles = (rang) => somme(rang.points.filter((_, k) => f.industrie[rang.id][k]));
    const feuilles = {
      navigation: 2 * f.systemes2 + 4 * f.systemes4 + somme(f.reliques) + (this.placeMecatol(detail, idJoueur, ids.length)?.points ?? 0),
      expansion: somme(PISTE_POPULATION.slice(0, f.population)),
      industrie: somme(INDUSTRIE.map(cercles)) + Math.floor(f.marchandises / 2),
      guerre: somme(UNITES.map((u) => u.points * f[u.id])) + f.noeuds + this.pointsGuerres(detail, ids, idJoueur),
    };
    const d = {};
    for (const { id } of FEUILLES) {
      const objectif = f.objectifs[id] ? carteDe(detail, id)?.[f.objectifs[id]] ?? 0 : 0;
      d[id] = { objectif, feuille: feuilles[id] + f.autres[id], total: objectif + feuilles[id] + f.autres[id] };
    }
    d.total = somme(FEUILLES.map(({ id }) => d[id].total));
    return d;
  },
  decomptes(partie) { const ids = idsDe(partie); return Object.fromEntries(ids.map((id) => [id, this.decompte(partie.detail, id, ids)])); },
  total(detail, idJoueur, ids) { return this.decompte(detail, idJoueur, ids).total; },
  totaux(partie) { return Object.fromEntries(Object.entries(this.decomptes(partie)).map(([id, d]) => [id, d.total])); },
  // À un ou deux joueurs : le titre gagné contre l'IA, ou la défaite. null à trois et plus.
  niveau(detail, nb, score) {
    if (!contreIA(nb)) return null;
    const atteint = SEUILS[this.optionsDe(detail).difficulte].filter((s) => score >= s).at(-1);
    return atteint ? { titre: TITRES[atteint], defaite: false } : { titre: 'Défaite', defaite: true };
  },

  // Égalité : le plus de votes non dépensés, sinon victoire partagée. Contre l'IA, il faut aussi passer le premier seuil.
  resultat(partie) {
    const scores = this.totaux(partie);
    const departage = Object.fromEntries(idsDe(partie).map((id) => [id, feuilleDe(partie.detail, id).votes]));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', departage);
    return { scores, rangs, vainqueurs: vainqueurs.filter((id) => !this.niveau(partie.detail, partie.participants.length, scores[id])?.defaite) };
  },

  rappel: [
    'Chacun joue sur ses quatre feuilles ; l’app tient la table et le décompte. L’ordre des joueurs compte : le suivant est le voisin de gauche.',
    'Objectifs : une carte par feuille. Le premier à la remplir, et tous ceux de la même étape, prennent la plus grande valeur (5, 7 ou 9) ; les suivants la plus petite (3, 4 ou 5).',
    'Navigation : les systèmes à 2 et 4 points, les reliques, et Mecatol Rex : 7, 5, 3, puis 2 points selon la case (contre l’IA : 7, 4, 2). Arrivés à la même étape, tous prennent la case la plus haute.',
    'Expansion : la piste de population, de bas en haut : quatre cases à 1 point, quatre à 2, quatre à 3, deux à 4.',
    'Industrie : les cercles des conseillers (3, 4, 6) et des trois produits (1, 3, 5), puis 1 point par deux marchandises non dépensées.',
    'Guerre : croiseurs 1 point, cuirassés 2, soleils de guerre 4, nœuds étoilés 1. À chaque guerre, on compare sa section de gauche à la section de droite du voisin de gauche, et l’inverse à droite : perdre coûte 1 point, gagner entoure le gain imprimé (3 points à l’étape V). Égalité : rien.',
    'Le plus de points gagne ; à égalité, le plus de votes non dépensés, sinon victoire partagée. À un ou deux joueurs, il faut aussi battre l’IA : 40 points en facile, 60 en moyenne, 80 en difficile.',
  ],
};
