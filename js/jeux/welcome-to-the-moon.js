// Welcome to the Moon : logique de score. Fonctions pures, testées dans tests/welcome-to-the-moon.test.js ;
// l'écran est la feuille à catégories de js/ecrans/gabarits.js, avec les lignes de l'aventure choisie au lancement.
//
// Règle (livret de l'éditeur, Blue Cocker, recoupé sur rulespal.com ; étape 12, 29 décembre 2026) : huit aventures,
// chacune avec sa feuille et sa zone de score. Les valeurs à lire sur la feuille (« la plus petite valeur encore
// visible » d'une piste) se saisissent telles quelles : l'app fait les produits, les majorités (20, 10 et 5 ; à
// égalité chacun prend la prime de la place, la suivante revient au joueur suivant), les pénalités et le total.
// Missions : la plus forte valeur de la carte aux premiers à la réussir dans le même tour, la plus faible ensuite ;
// au Décollage elles ne rapportent pas de points. Erreurs système : on retranche la première valeur visible de la
// piste ; au Décollage, 5 points par erreur entourée et non barrée.
// Égalité : le moins d'erreurs système barrées (au Décollage : le plus de fusées finales barrées), sinon la
// victoire est partagée.
//
// Ce que l'écran ne fait pas : les huit feuilles elles-mêmes ne sont pas dans l'app (on joue sur sa feuille, on
// reporte sa zone de score) ; le mode campagne et ses étoiles ; le solo contre ASTRA (on enregistre son propre score).
//
// Détail enregistré : celui de la feuille à catégories, plus l'aventure :
// { aventure: 3, regle: { lignes: [...] }, cases: { idLigne: { p1: 4 } } }.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';
import { categories } from '../gabarits/categories.js';
import { saisi, idsDe } from '../gabarits/regle.js';

const points = (id, nom) => ({ id, nom });
const moins = (id, nom) => ({ id, nom, moins: true });
const facteur = (id, nom, indice = 'valeur visible') => ({ id, nom, calcul: { type: 'facteur', indice } });
const produit = (id, nom, par, plus = {}) => ({ id, nom, calcul: { type: 'produit', par, indice: '× valeur' }, ...plus });
const majorite = (id, nom) => ({ id, nom, calcul: { type: 'majorite', points: [20, 10, 5], egalite: 'serre' } });

const MISSIONS = [points('missionA', 'Mission A'), points('missionB', 'Mission B'), points('missionC', 'Mission C')];
const ERREURS = [moins('erreurs', 'Erreurs système'), facteur('barrees', 'Erreurs barrées', 'départage')];
const DEPARTAGE = { ligne: 'barrees', sens: -1 };
const feuille = (n) => [
  points(`missions${n}`, `Feuille ${n} : missions`),
  points(`plantes${n}`, `Feuille ${n} : plantes et eau`),
  points(`planetes${n}`, `Feuille ${n} : planètes`),
  moins(`plannings${n}`, `Feuille ${n} : plannings`),
  moins(`erreurs${n}`, `Feuille ${n} : erreurs système`),
];

// « departage » : la ligne qui départage (elle ne rapporte rien) et son sens (-1 : le plus petit nombre passe devant).
export const AVENTURES_MOON = {
  1: {
    nom: 'Le Décollage', court: 'Décollage', departage: { ligne: 'finales', sens: 1 },
    lignes: [
      points('fusee', 'Score visible de la fusée'),
      { id: 'entourees', nom: 'Erreurs non barrées', moins: true, calcul: { type: 'fois', valeur: 5 } },
      facteur('finales', 'Fusées finales barrées', 'départage'),
    ],
  },
  2: {
    nom: 'Le Voyage', court: 'Voyage', departage: DEPARTAGE,
    lignes: [...MISSIONS, points('plantes', 'Plantes des stations'), points('eau', 'Réservoirs d’eau'), points('zone', 'Plus longue zone : cases'),
      majorite('zones', 'Zones complètes'), ...ERREURS],
  },
  3: {
    nom: 'La Colonie', court: 'Colonie', departage: DEPARTAGE,
    lignes: [...MISSIONS,
      facteur('vPlantes', 'Plantes'), produit('plantes', 'Plantes entourées', 'vPlantes'),
      facteur('vEau', 'Eau'), produit('eau', 'Réservoirs entourés', 'vEau'),
      facteur('vAntennes', 'Antennes'), produit('antennes', 'Antennes entourées', 'vAntennes'),
      points('quartiers', 'Quartiers complets'), majorite('astronautes', 'Astronautes barrés'), moins('plannings', 'Plannings'), ...ERREURS],
  },
  4: {
    nom: 'La Mine', court: 'Mine', departage: DEPARTAGE,
    lignes: [...MISSIONS, points('usines', 'Usines de ressources'), points('astronautes', 'Usine des astronautes'), moins('plannings', 'Usine des plannings'), ...ERREURS],
  },
  5: {
    nom: 'Le Dôme', court: 'Dôme', departage: DEPARTAGE,
    lignes: [...MISSIONS,
      facteur('v1', 'Tour, 1 symbole'), produit('n1', 'Niveaux à 1 symbole', 'v1'),
      facteur('v2', 'Tour, 2 symboles'), produit('n2', 'Niveaux à 2 symboles', 'v2'),
      facteur('v3', 'Tour, 3 symboles'), produit('n3', 'Niveaux à 3 symboles', 'v3'),
      points('gratteCiel', 'Gratte-ciel'), points('astronautes', 'Astronautes'),
      facteur('vDome', 'Dôme', 'valeur la plus haute'), produit('dome', 'Sections non bâties', 'vDome', { moins: true }), ...ERREURS],
  },
  6: {
    nom: 'Le Virus', court: 'Virus', departage: DEPARTAGE,
    lignes: [...MISSIONS, points('plantes', 'Plantes et eau'), points('quartiers', 'Quartiers évacués'),
      { id: 'infectees', nom: 'Cases infectées', moins: true, calcul: { type: 'fois', valeur: 1 } }, ...ERREURS],
  },
  7: {
    nom: 'La Fuite', court: 'Fuite', departage: DEPARTAGE,
    lignes: [...MISSIONS, points('serres', 'Serres'), points('modules', 'Modules'), moins('plannings', 'Plannings'), ...ERREURS],
  },
  8: {
    nom: 'L’Affrontement', court: 'Affrontement', departage: DEPARTAGE,
    lignes: [...feuille(1), ...feuille(2), facteur('barrees', 'Erreurs barrées', 'départage')],
  },
};

const aventureDe = (n) => (Object.hasOwn(AVENTURES_MOON, String(n)) ? Number(n) : 1);
// Une copie : la partie garde les lignes du jour où elle a été jouée.
export const lignesMoon = (n) => AVENTURES_MOON[aventureDe(n)].lignes.map((l) => ({ ...l, ...(l.calcul ? { calcul: { ...l.calcul } } : {}) }));

export const welcomeToTheMoon = {
  ...categories,
  id: 'welcome-to-the-moon',
  nom: 'Welcome to the Moon',
  joueurs: [1, 6],

  options: [{
    id: 'aventure', nom: 'Aventure', defaut: 1,
    choix: Object.entries(AVENTURES_MOON).map(([n, a]) => ({ valeur: Number(n), nom: n, precision: a.court })),
  }],
  optionsDe: (detail) => ({ aventure: aventureDe(detail?.aventure) }),

  depart(options = {}) {
    const aventure = aventureDe(options.aventure);
    return { aventure, regle: { lignes: lignesMoon(aventure) }, cases: {} };
  },

  // Au-dessus du détail d'une partie, et en plus court sous le titre de l'écran de comptage (la police du thème est large).
  titre: (detail) => `Aventure ${aventureDe(detail?.aventure)} · ${AVENTURES_MOON[aventureDe(detail?.aventure)].nom}`,
  sousTitre: (detail) => `${aventureDe(detail?.aventure)} · ${AVENTURES_MOON[aventureDe(detail?.aventure)].nom}`,

  // Un nombre saisi sur une ligne qui ne rapporte rien seule (valeur visible, départage) ne fait pas un score.
  blocage(partie) {
    const { regle, cases = {} } = partie.detail;
    const comptent = (regle?.lignes ?? []).filter((l) => l.calcul?.type !== 'facteur');
    const sans = idsDe(partie).filter((id) => !comptent.some((l) => saisi(cases[l.id]?.[id]))).length;
    if (!sans) return null;
    return sans > 1 ? `${sans} joueurs n’ont encore aucun point saisi.` : 'Un joueur n’a encore aucun point saisi.';
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux(partie);
    const { ligne, sens } = AVENTURES_MOON[aventureDe(partie.detail.aventure)].departage;
    const second = Object.fromEntries(idsDe(partie).map((id) => [id, sens * (partie.detail.cases?.[ligne]?.[id] ?? 0)]));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', second);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Choisis l’aventure au lancement, joue sur ta feuille, puis reporte ici sa zone de score : l’app fait les produits, les majorités et le total.',
    'Missions : les premiers à en réussir une dans le même tour inscrivent sa plus forte valeur, les suivants la plus faible. Erreurs système : on retranche la première valeur encore visible de la piste.',
    '1. Le Décollage : le plus petit score encore visible de la fusée, moins 5 par erreur système entourée et non barrée. Les missions n’y rapportent pas de points.',
    '2. Le Voyage : pour chaque station dont tous les robots sont entourés, plantes entourées × son multiplicateur ; la somme des réservoirs d’eau entourés ; 1 point par case de ta plus longue zone complète ; 20, 10 et 5 points aux joueurs qui ont le plus de zones complètes.',
    '3. La Colonie : plantes, réservoirs et antennes entourés, chacun × la plus petite valeur visible de sa piste ; bonus des quartiers complets (15 au premier, 5 ensuite) ; 20, 10 et 5 points au plus d’astronautes barrés ; moins la plus petite valeur visible des plannings.',
    '4. La Mine : pour chaque usine de ressources, ressources entourées × la valeur active (celle du bas si l’usine est améliorée), plus son bonus de remplissage ; astronautes × la valeur active (3 si l’usine est améliorée) ; chaque planning barré coûte 3, sauf usine améliorée.',
    '5. Le Dôme : chaque mission vaut la plus petite valeur visible de sa piste. Tour des plantes et de l’eau : nombre de niveaux à 1, 2 et 3 symboles entourés, chacun × la valeur visible de sa colonne. Gratte-ciel : les bonus du plus haut et du plus bas niveau atteints. Astronautes : la valeur de la première colonne pour qui en a le plus, de la seconde pour les autres, rien sans astronaute. Dôme : sections non bâties × la plus haute valeur visible, en moins.',
    '6. Le Virus : la plus petite valeur visible de la case des plantes et de l’eau ; pour chaque quartier évacué (tous le sont à la fin), cases numérotées × énergies entourées ; 1 point de moins par case infectée.',
    '7. La Fuite : une serre numérotée vaut 2, 4 ou 7 points pour 1, 2 ou 3 plantes entourées, le double avec son bonus ×2. Un module entièrement numéroté vaut 2, 4 ou 7 points pour 1, 2 ou 3 réacteurs entourés, le double si son réservoir est entouré. Moins la plus petite valeur visible des plannings.',
    '8. L’Affrontement : pour chacune de tes deux feuilles, missions, plantes et eau, planètes contrôlées de chaque type × la valeur visible de ce type, moins les plannings et les erreurs système ; les deux feuilles s’additionnent.',
    'Dans une majorité, les joueurs à égalité prennent tous la prime de leur place, et le suivant celle de la place d’après ; qui n’a rien ne prend rien.',
    'Le plus grand total gagne. À égalité, le moins d’erreurs système barrées (au Décollage : le plus de fusées finales barrées) ; sinon la victoire est partagée.',
  ],
};
