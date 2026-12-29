// Les Châteaux de Bourgogne : Le Jeu de Dés : le duché et la logique de score. Fonctions pures, testées dans
// tests/chateaux-de-bourgogne-des.test.js ; l'écran est js/ecrans/chateaux-de-bourgogne-des.js.
//
// Feuille relue le 29 décembre 2026 sur le dessin de la règle (alea / Ravensburger, règle anglaise, pages 2 et 3, regardé à
// quatre fois sa taille avec le navigateur) et sur une feuille A entière numérisée ; le texte de la règle recoupe le duché :
// - le duché A : 37 cases en sept rangs (4, 5, 6, 7, 6, 5 et 4), soit 3 fleuves de 2 cases, 2 mines de 2, 4 villes (4, 3, 1
//   et 1), 4 monastères (trois de 2, un de 1), 4 châteaux et 4 pâturages (trois de 2, un de 1) ; chaque château porte le
//   carré de son bonus (marchandise, argent, ouvrier, moine) ;
// - le barème des régions finies, par taille et par phase (1 case : 1, 1, 1 ; 2 : 4, 3, 2 ; 3 : 8, 6, 4 ; 4 : 13, 10, 7) ;
// - les primes de couleur, pour le premier puis le suivant (monastères 4 et 2, mines 3 et 1, fleuves 4 et 2, villes 6 et 3,
//   châteaux 3 et 1, pâturages 4 et 2) ;
// - trois colonnes de dix sabliers ; les cercles des bonus : 4 moines, 6 argents, 3 marchandises, 8 ouvriers, et un cercle
//   par château.
// Les duchés B, C et D du bloc ne sont pas dans l'app : aucun dessin lisible à plat n'a été trouvé (voir le journal).
//
// Règle (rulespal.com, livret de l'éditeur) :
// - chacun marque d'abord un de ses quatre châteaux : il en prend le bonus, et le 1 point imprimé dans la colonne I ;
// - une case se remplit à côté d'une case déjà marquée : monastère 1 ou 2, mine 3 ou 4, fleuve 5 ou 6 ; ville : un nombre
//   absent de cette ville ; pâturage : le même nombre dans tout le pâturage ; château : un nombre déjà inscrit dans une
//   case voisine (on coche son carré, il ne porte pas de nombre) ;
// - une région finie rapporte selon sa taille et la phase en cours, le double pour un pâturage, et son bonus : monastère
//   un moine, mine un argent, fleuve une marchandise, ville un ouvrier, château le bonus de son carré ;
// - le dé Sablier coche 1 ou 2 cases de la colonne de la phase ; au double, chacun vend ses marchandises : 2 points et un
//   argent chacune ; une colonne pleine finit la phase (s'il ne reste qu'une case, un double ne coche qu'elle) ;
// - le premier à marquer toutes les cases d'une couleur prend la grande prime (tous ceux de la même manche), le ou les
//   suivants la petite, puis plus personne ; en solo : huit manches par phase, grande prime en phases I et II, petite en III ;
// - qui ne peut rien remplir entoure un ouvrier ;
// - égalité : le plus de bonus entourés et non utilisés, sinon victoire partagée.
// L'app ne connaît pas les dés : elle contrôle la case et le nombre, pas la couleur lancée ni les bonus dépensés.
//
// Détail enregistré : { duche: 'A', tours: [1, 2, 1], feuilles: { p1: { depart: 10, coups: [[16, 5, 1], [-1, 0, 2]],
//   utilises: { moine: 0, argent: 1, ouvrier: 0 } } } } ; « tours » : un lancer du dé Sablier par manche (1, ou 2 pour le
//   double) ; un coup s'écrit [case, nombre, manche], ou [-1, 0, manche] pour un ouvrier pris faute de case à remplir.
import { classer } from '../socle/classement.js';

export const TERRAINS = [
  { id: 'violet', lettre: 'V', nom: 'Monastères', un: 'monastère', bonus: 'moine' },
  { id: 'gris', lettre: 'G', nom: 'Mines', un: 'mine', bonus: 'argent' },
  { id: 'bleu', lettre: 'B', nom: 'Fleuves', un: 'fleuve', bonus: 'marchandise' },
  { id: 'orange', lettre: 'O', nom: 'Villes', un: 'ville', bonus: 'ouvrier' },
  { id: 'vert', lettre: 'C', nom: 'Châteaux', un: 'château', bonus: null },
  { id: 'jaune', lettre: 'J', nom: 'Pâturages', un: 'pâturage', bonus: null },
];
// Les quatre bonus, dans l'ordre de la feuille ; « cercles » : les cercles à entourer hors des châteaux.
export const BONUS = [
  { id: 'moine', nom: 'Moine', pluriel: 'Moines', terrain: 'violet', cercles: 4 },
  { id: 'argent', nom: 'Argent', pluriel: 'Argent', terrain: 'gris', cercles: 6 },
  { id: 'marchandise', nom: 'Marchandise', pluriel: 'Marchandises', terrain: 'bleu', cercles: 3 },
  { id: 'ouvrier', nom: 'Ouvrier', pluriel: 'Ouvriers', terrain: 'orange', cercles: 8 },
];
// De haut en bas : B fleuve, G mine, O ville, V monastère, C château, J pâturage. « chateaux » : le bonus de chaque
// château, dans l'ordre de lecture.
export const DUCHES = {
  A: { rangs: ['BBGG', 'OOVVO', 'OCJJCV', 'OBBVOOO', 'JCVBCJ', 'JGBVV', 'GOJJ'], chateaux: ['marchandise', 'argent', 'ouvrier', 'moine'] },
};
// Points d'une région finie, par taille puis par phase (I, II, III).
export const POINTS_REGION = { 1: [1, 1, 1], 2: [4, 3, 2], 3: [8, 6, 4], 4: [13, 10, 7] };
// Prime du premier, puis du suivant, à marquer toutes les cases d'une couleur.
export const PRIMES_COULEUR = { violet: [4, 2], gris: [3, 1], bleu: [4, 2], orange: [6, 3], vert: [3, 1], jaune: [4, 2] };
export const CASES_TEMPS = 10;
export const CASES_TEMPS_SOLO = 8;
export const POINTS_VENTE = 2;
const NB_PHASES = 3;
const DES = [1, 2, 3, 4, 5, 6];
const FIXES = { violet: [1, 2], gris: [3, 4], bleu: [5, 6] };

// Le plan d'un duché : cases (rang, colonne doublée « x » pour le voisinage et le dessin), voisines, régions.
function planDe(lettre) {
  const { rangs, chateaux } = DUCHES[lettre];
  const large = Math.max(...rangs.map((r) => r.length));
  const cases = [];
  let vus = 0;
  rangs.forEach((ligne, rang) => [...ligne].forEach((l, col) => {
    const terrain = TERRAINS.find((t) => t.lettre === l).id;
    cases.push({ i: cases.length, rang, col, x: 2 * col + (large - ligne.length), terrain, bonus: terrain === 'vert' ? chateaux[vus++] : null, region: -1 });
  }));
  const touche = (a, b) => (a.rang === b.rang ? Math.abs(a.x - b.x) === 2 : Math.abs(a.rang - b.rang) === 1 && Math.abs(a.x - b.x) === 1);
  const voisines = cases.map((a) => cases.filter((b) => b !== a && touche(a, b)).map((b) => b.i));
  const regions = [];
  for (const c of cases) {
    if (c.region >= 0) continue;
    const region = { id: regions.length, terrain: c.terrain, cases: [] };
    const file = [c.i];
    while (file.length) {
      const i = file.shift();
      if (cases[i].region >= 0) continue;
      cases[i].region = region.id;
      region.cases.push(i);
      file.push(...voisines[i].filter((v) => cases[v].terrain === c.terrain && cases[v].region < 0));
    }
    region.cases.sort((a, b) => a - b);
    regions.push(region);
  }
  return { lettre, large, cases, voisines, regions };
}
const PLANS = Object.fromEntries(Object.keys(DUCHES).map((l) => [l, planDe(l)]));
const lettreDe = (detail) => (Object.hasOwn(PLANS, detail?.duche ?? '') ? detail.duche : 'A');
const planDu = (detail) => PLANS[lettreDe(detail)];

const idsDe = (partie) => partie.participants.map((p) => p.id);
const entier = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
const toursDe = (detail) => (Array.isArray(detail?.tours) ? detail.tours.filter((t) => t === 1 || t === 2) : []);

// Les colonnes du temps : { taille, colonnes, phase (en cours, de 0 à 2), manche, fini, phases (celle de chaque manche) }.
function horloge(detail, solo) {
  const taille = solo ? CASES_TEMPS_SOLO : CASES_TEMPS;
  const colonnes = Array(NB_PHASES).fill(0);
  const phases = [];
  let col = 0;
  for (const t of toursDe(detail)) {
    if (col >= NB_PHASES) break;
    phases.push(col);
    colonnes[col] += solo ? 1 : Math.min(t, taille - colonnes[col]);
    if (colonnes[col] >= taille) col += 1;
  }
  return { taille, colonnes, phase: Math.min(col, NB_PHASES - 1), manche: phases.length, fini: col >= NB_PHASES, phases };
}
// Phase où s'est jouée la manche « m » ; avant le premier lancer, c'est la phase I.
const phaseDans = (h, m) => h.phases[Math.min(m, h.phases.length) - 1] ?? 0;

// Ce que dit la feuille après ses coups : nombres inscrits, cases marquées.
function etatDe(plan, f) {
  const nombres = new Map(f.coups.filter(([i]) => i >= 0).map(([i, v]) => [i, v]));
  const marquees = new Set(nombres.keys());
  if (f.depart !== null) marquees.add(f.depart);
  return { nombres, marquees };
}
// Nombres qui entrent dans une case ; aucun si elle ne peut pas être remplie.
function valeursDans(plan, f, i) {
  const c = plan.cases[i];
  if (!c || f.depart === null) return [];
  const { nombres, marquees } = etatDe(plan, f);
  if (marquees.has(i) || !plan.voisines[i].some((v) => marquees.has(v))) return [];
  if (FIXES[c.terrain]) return FIXES[c.terrain];
  const region = plan.regions[c.region].cases.filter((x) => nombres.has(x)).map((x) => nombres.get(x));
  if (c.terrain === 'orange') return DES.filter((n) => !region.includes(n));
  if (c.terrain === 'jaune') return region.length ? [region[0]] : DES;
  // Château : un nombre inscrit dans une case voisine (un autre château n'en porte pas).
  return [...new Set(plan.voisines[i].filter((v) => nombres.has(v) && plan.cases[v].terrain !== 'vert').map((v) => nombres.get(v)))].sort((a, b) => a - b);
}
function motifDans(plan, f, i, v) {
  if (!plan.cases[i]) return 'case';
  if (f.depart === null) return 'depart';
  const { marquees } = etatDe(plan, f);
  if (marquees.has(i)) return 'prise';
  if (!plan.voisines[i].some((x) => marquees.has(x))) return 'voisin';
  return valeursDans(plan, f, i).includes(v) ? null : 'valeur';
}
const villes = (plan) => plan.regions.filter((r) => r.terrain === 'orange').length;
const ouvriersPris = (f) => f.coups.filter(([i]) => i < 0).length;
// Cercles d'ouvrier restés libres une fois ceux des villes mis de côté.
const ouvriersLibres = (plan, f) => BONUS.find((b) => b.id === 'ouvrier').cercles - villes(plan) - ouvriersPris(f);

// Feuille remise en forme : les coups sont rejoués un à un, ceux que la règle refuse sont écartés.
function feuilleDe(detail, idJoueur) {
  const plan = planDu(detail);
  const brut = detail?.feuilles?.[idJoueur];
  const depart = plan.cases[brut?.depart]?.terrain === 'vert' ? brut.depart : null;
  const f = { depart, coups: [], utilises: { moine: entier(brut?.utilises?.moine), argent: entier(brut?.utilises?.argent), ouvrier: entier(brut?.utilises?.ouvrier) } };
  if (depart === null) return f;
  for (const coup of Array.isArray(brut?.coups) ? brut.coups : []) {
    if (!Array.isArray(coup) || coup.length !== 3) continue;
    const [i, v, m] = coup;
    const manche = Number.isInteger(m) && m >= 0 ? m : 0;
    if (i === -1) { if (ouvriersLibres(plan, f) > 0) f.coups.push([-1, 0, manche]); continue; }
    if (motifDans(plan, f, i, v) === null) f.coups.push([i, v, manche]);
  }
  return f;
}
const avec = (detail, idJoueur, f) => ({ ...detail, duche: lettreDe(detail), tours: toursDe(detail), feuilles: { ...(detail?.feuilles ?? {}), [idJoueur]: f } });

// Régions finies du joueur : [{ region, terrain, cases, taille, manche (celle de la dernière case) }], dans l'ordre où
// elles ont été finies ; le château de départ n'en est pas une (son point est imprimé sur la feuille).
function regionsFinies(plan, f) {
  const quand = new Map(f.coups.filter(([i]) => i >= 0).map(([i, , m], k) => [i, { m, k }]));
  return plan.regions
    .filter((r) => r.cases.every((i) => quand.has(i)))
    .map((r) => {
      const derniere = r.cases.map((i) => quand.get(i)).sort((a, b) => b.k - a.k)[0];
      return { region: r.id, terrain: r.terrain, cases: r.cases, taille: r.cases.length, manche: derniere.m, ordre: derniere.k };
    })
    .sort((a, b) => a.ordre - b.ordre);
}
// Bonus gagnés sur le duché : [{ bonus, manche }] (château de départ : manche 0).
function bonusDuDuche(plan, f) {
  const gains = [];
  if (f.depart !== null) gains.push({ bonus: plan.cases[f.depart].bonus, manche: 0 });
  for (const r of regionsFinies(plan, f)) {
    const bonus = r.terrain === 'vert' ? plan.cases[r.cases[0]].bonus : TERRAINS.find((t) => t.id === r.terrain).bonus;
    if (bonus) gains.push({ bonus, manche: r.manche });
  }
  for (const [i, , m] of f.coups) if (i < 0) gains.push({ bonus: 'ouvrier', manche: m });
  return gains;
}
// Ventes : une marchandise part au premier double lancé après la manche où elle a été gagnée. [{ manche, nb }]
function ventesDe(detail, plan, f, h) {
  const doubles = toursDe(detail).slice(0, h.manche).map((t, k) => (t === 2 ? k + 1 : 0)).filter(Boolean);
  const parManche = new Map();
  for (const g of bonusDuDuche(plan, f)) {
    if (g.bonus !== 'marchandise') continue;
    const vente = doubles.find((k) => k > g.manche);
    if (vente) parManche.set(vente, (parManche.get(vente) ?? 0) + 1);
  }
  return [...parManche].sort((a, b) => a[0] - b[0]).map(([manche, nb]) => ({ manche, nb }));
}
// Manche où le joueur a marqué la dernière case d'une couleur ; null s'il en reste.
function mancheDeCouleur(plan, f, terrain) {
  const cases = plan.cases.filter((c) => c.terrain === terrain && c.i !== f.depart).map((c) => c.i);
  const coups = f.coups.filter(([i]) => cases.includes(i));
  return f.depart !== null && coups.length === cases.length ? coups.at(-1)[2] : null;
}

export const chateauxDeBourgogneDes = {
  id: 'les-chateaux-de-bourgogne-le-jeu-de-des',
  nom: 'Les Châteaux de Bourgogne : Le Jeu de Dés',
  joueurs: [1, 5],

  depart: () => ({ duche: 'A', tours: [], feuilles: {} }),

  duche: lettreDe,
  plan: (lettre) => PLANS[lettre] ?? PLANS.A,
  cases: (lettre) => (PLANS[lettre] ?? PLANS.A).cases,
  regions: (lettre) => (PLANS[lettre] ?? PLANS.A).regions,
  voisines: (lettre, i) => (PLANS[lettre] ?? PLANS.A).voisines[i] ?? [],

  // { taille, colonnes, phase (en cours, de 0 à 2), manche (nombre de lancers), fini }
  temps(detail, solo = false) { const { taille, colonnes, phase, manche, fini } = horloge(detail, solo); return { taille, colonnes, phase, manche, fini }; },
  phaseDe(detail, m, solo = false) { return phaseDans(horloge(detail, solo), m); },
  // Lance le dé Sablier : 1 sablier, ou 2 pour le double. Rend null quand les trois colonnes sont pleines.
  lancer(detail, n, solo = false) {
    if (horloge(detail, solo).fini) return null;
    return { ...detail, duche: lettreDe(detail), tours: [...toursDe(detail), n === 2 ? 2 : 1], feuilles: detail?.feuilles ?? {} };
  },
  // Retire le dernier lancer (un sablier touché par erreur) : sa vente est défaite, les cases remplies depuis comptent
  // dans la manche en cours. Rend null sans lancer.
  retirerLancer(detail) {
    const tours = toursDe(detail);
    return tours.length ? { ...detail, duche: lettreDe(detail), tours: tours.slice(0, -1), feuilles: detail?.feuilles ?? {} } : null;
  },

  feuille: feuilleDe,
  nombres(detail, idJoueur) { return etatDe(planDu(detail), feuilleDe(detail, idJoueur)).nombres; },
  marquees(detail, idJoueur) { return etatDe(planDu(detail), feuilleDe(detail, idJoueur)).marquees; },
  // Marque le château de départ ; on peut en changer tant qu'aucun coup n'est joué. Rend null sinon.
  choisirDepart(detail, idJoueur, i) {
    const plan = planDu(detail);
    const f = feuilleDe(detail, idJoueur);
    if (plan.cases[i]?.terrain !== 'vert' || f.coups.length) return null;
    return avec(detail, idJoueur, { ...f, depart: i });
  },
  valeurs(detail, idJoueur, i) { return valeursDans(planDu(detail), feuilleDe(detail, idJoueur), i); },
  // Pourquoi ce nombre n'entre pas dans cette case : 'case' (inconnue), 'depart' (pas encore de château de départ),
  // 'prise', 'voisin' (aucune case marquée à côté), 'valeur' (nombre refusé par le terrain) ; sinon null.
  motif(detail, idJoueur, i, v) { return motifDans(planDu(detail), feuilleDe(detail, idJoueur), i, v); },
  // Inscrit un nombre (ou coche un château) pendant la manche en cours ; rend null si la règle le refuse.
  remplir(detail, idJoueur, i, v) {
    const f = feuilleDe(detail, idJoueur);
    if (motifDans(planDu(detail), f, i, v) !== null) return null;
    return avec(detail, idJoueur, { ...f, coups: [...f.coups, [i, v, toursDe(detail).length]] });
  },
  // Rien à remplir : on entoure un ouvrier. Rend null sans château de départ ou sans cercle libre.
  ouvrier(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    if (f.depart === null || ouvriersLibres(planDu(detail), f) <= 0) return null;
    return avec(detail, idJoueur, { ...f, coups: [...f.coups, [-1, 0, toursDe(detail).length]] });
  },
  // La gomme : retire le dernier coup, puis le château de départ. Rend null sur une feuille vierge.
  effacer(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    if (f.coups.length) return avec(detail, idJoueur, { ...f, coups: f.coups.slice(0, -1) });
    return f.depart === null ? null : avec(detail, idJoueur, { ...f, depart: null });
  },
  // Barre un moine, un argent ou un ouvrier ; rend null s'il n'en reste pas (une marchandise se vend au double).
  utiliser(detail, idJoueur, quoi) {
    if (!['moine', 'argent', 'ouvrier'].includes(quoi) || this.bonus(detail, idJoueur)[quoi].restants <= 0) return null;
    const f = feuilleDe(detail, idJoueur);
    return avec(detail, idJoueur, { ...f, utilises: { ...f.utilises, [quoi]: f.utilises[quoi] + 1 } });
  },

  // { moine, argent, ouvrier: { gagnes, utilises, restants }, marchandise: { gagnes, vendues, restants } }
  bonus(detail, idJoueur, solo = false) {
    const plan = planDu(detail);
    const f = feuilleDe(detail, idJoueur);
    const gains = bonusDuDuche(plan, f);
    const nb = (quoi) => gains.filter((g) => g.bonus === quoi).length;
    const vendues = ventesDe(detail, plan, f, horloge(detail, solo)).reduce((s, v) => s + v.nb, 0);
    const compte = (quoi, gagnes) => { const utilises = Math.min(f.utilises[quoi], gagnes); return { gagnes, utilises, restants: gagnes - utilises }; };
    return {
      moine: compte('moine', nb('moine')),
      argent: compte('argent', nb('argent') + vendues),
      marchandise: { gagnes: nb('marchandise'), vendues, restants: nb('marchandise') - vendues },
      ouvrier: compte('ouvrier', nb('ouvrier')),
    };
  },
  ouvriersLibres(detail, idJoueur) { const f = feuilleDe(detail, idJoueur); return f.depart === null ? 0 : ouvriersLibres(planDu(detail), f); },

  // Primes de couleur de la table : { violet: { p1: 1, p2: 2 }, ... } (1 : la grande prime, 2 : la petite).
  primes(detail, ids) {
    const plan = planDu(detail);
    const solo = ids.length === 1;
    const h = horloge(detail, solo);
    return Object.fromEntries(TERRAINS.map((t) => {
      const manches = ids.map((id) => [id, mancheDeCouleur(plan, feuilleDe(detail, id), t.id)]).filter(([, m]) => m !== null);
      if (solo) return [t.id, Object.fromEntries(manches.map(([id, m]) => [id, phaseDans(h, m) < NB_PHASES - 1 ? 1 : 2]))];
      const ordre = [...new Set(manches.map(([, m]) => m))].sort((a, b) => a - b).slice(0, 2);
      return [t.id, Object.fromEntries(manches.filter(([, m]) => ordre.includes(m)).map(([id, m]) => [id, ordre.indexOf(m) + 1]))];
    }));
  },

  // { depart (0 ou 1), regions: [{ region, terrain, cases, taille, phase, points }], ventes: [{ phase, nb, points }],
  //   couleurs: [{ terrain, rang, points, phase }], sommeRegions, sommeVentes, sommeCouleurs, phases: [I, II, III], total }
  decompte(detail, idJoueur, ids = [idJoueur]) {
    const plan = planDu(detail);
    const h = horloge(detail, ids.length === 1);
    const f = feuilleDe(detail, idJoueur);
    const d = { depart: f.depart === null ? 0 : 1 };
    d.regions = regionsFinies(plan, f).map(({ region, terrain, cases, taille, manche }) => {
      const phase = phaseDans(h, manche);
      return { region, terrain, cases, taille, phase, points: POINTS_REGION[taille][phase] * (terrain === 'jaune' ? 2 : 1) };
    });
    d.ventes = ventesDe(detail, plan, f, h).map(({ manche, nb }) => ({ phase: phaseDans(h, manche), nb, points: POINTS_VENTE * nb }));
    const primes = this.primes(detail, ids);
    d.couleurs = TERRAINS.filter((t) => primes[t.id][idJoueur]).map((t) => {
      const rang = primes[t.id][idJoueur];
      return { terrain: t.id, rang, points: PRIMES_COULEUR[t.id][rang - 1], phase: phaseDans(h, mancheDeCouleur(plan, f, t.id)) };
    });
    const somme = (liste) => liste.reduce((s, x) => s + x.points, 0);
    [d.sommeRegions, d.sommeVentes, d.sommeCouleurs] = [somme(d.regions), somme(d.ventes), somme(d.couleurs)];
    d.phases = Array.from({ length: NB_PHASES }, (_, p) => (p === 0 ? d.depart : 0) + somme([...d.regions, ...d.ventes, ...d.couleurs].filter((x) => x.phase === p)));
    d.total = d.depart + d.sommeRegions + d.sommeVentes + d.sommeCouleurs;
    return d;
  },
  total(detail, idJoueur, ids = [idJoueur]) { return this.decompte(detail, idJoueur, ids).total; },
  totaux(partie) { const ids = idsDe(partie); return Object.fromEntries(ids.map((id) => [id, this.total(partie.detail, id, ids)])); },

  // 'temps' quand les trois colonnes de sabliers sont pleines, sinon null.
  fin(partie) { return horloge(partie.detail, partie.participants.length === 1).fini ? 'temps' : null; },
  blocage: () => null,

  resultat(partie) {
    const ids = idsDe(partie);
    const solo = ids.length === 1;
    const scores = this.totaux(partie);
    // Égalité : le plus de bonus entourés et non utilisés.
    const restants = Object.fromEntries(ids.map((id) => {
      const b = this.bonus(partie.detail, id, solo);
      return [id, b.moine.restants + b.argent.restants + b.marchandise.restants + b.ouvrier.restants];
    }));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', restants);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chacun remplit son propre duché (le duché A du bloc) : le téléphone passe de main en main. On marque d’abord un de ses quatre châteaux : il donne son bonus et 1 point. Ensuite on touche une case, puis le nombre à y inscrire.',
    'À chaque manche, toucher d’abord le dé Sablier lancé : un sablier, ou le double. L’app coche les colonnes du temps, sait dans quelle phase on joue et, au double, vend les marchandises de chacun (2 points et un argent chacune). Un sablier touché par erreur : toucher les colonnes du temps le retire.',
    'Une case se remplit à côté d’une case déjà marquée : monastère 1 ou 2, mine 3 ou 4, fleuve 5 ou 6 ; ville : un nombre encore absent de la ville ; pâturage : le même nombre partout ; château : un nombre déjà inscrit dans une case voisine. L’app ne connaît pas les dés : à chacun de respecter la couleur lancée.',
    'Région finie : 1 point pour une case ; 4, 3 ou 2 pour deux cases selon la phase ; 8, 6 ou 4 pour trois ; 13, 10 ou 7 pour quatre. Un pâturage compte double. Monastère : un moine ; mine : un argent ; fleuve : une marchandise ; ville : un ouvrier ; château : le bonus de son carré.',
    'Couleur entièrement marquée : la grande prime au premier (à tous ceux de la même manche), la petite au suivant : monastères 4 et 2, mines 3 et 1, fleuves 4 et 2, villes 6 et 3, châteaux 3 et 1, pâturages 4 et 2. Rien à remplir : on prend un ouvrier.',
    'Le plus haut total gagne ; à égalité, le plus de bonus non utilisés, sinon la victoire est partagée. En solo : huit manches par phase, grande prime en phases I et II, petite en phase III ; repères à 50, 60 et 70 points.',
  ],
};
