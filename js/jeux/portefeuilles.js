// Les dix jeux à portefeuille de l'étape 12 (famille 4), décrits pour le socle js/jeux/portefeuille.js.
// Tests : tests/portefeuilles.test.js. Écran commun : js/ecrans/portefeuille.js.
//
// Règles lues sur rulespal.com (étape 11, relues en séance 68, 30 décembre 2026). Ce qui n'a pas pu être vérifié
// (couleurs des compagnies, noms pris de mémoire) est listé dans le document du projet « non vérifié ».
//
// - 18xx (1830, 1846, Shikoku 1889, 1862, 18Chesapeake) : argent personnel, plus chaque action au cours final de sa
//   compagnie (une action = 10 % ; le certificat du président en vaut deux, celui du directeur trois à 1862), plus la
//   valeur nominale des compagnies privées encore en jeu. La caisse des compagnies ne compte pas.
// - Imperial et Imperial 2030 : intérêt de chaque obligation fois le facteur de puissance de sa nation, plus l'argent.
// - Skymines : parts de chaque compagnie fois les pièces visibles de sa station, liquidités, hélium-3, recherche.
// - Stockpile : majorités (10, ou 5 chacun), puis vente de chaque action au cours final (double si fractionnée), billets.
// - Chicago 1875 : argent, actions au cours final, 200 dollars par objectif public.
// - Panamax : argent, deux conseillers, primes de directeur, actions au cours du marché, 15 par renflouement.
import { portefeuille } from './portefeuille.js';

const ARGENT = { id: 'argent', nom: 'Argent', regle: 'Personnel', max: 99999 };
const BOURSE = { table: 'Bourse', titreTable: 'Cours finals', aideTable: 'Touche une compagnie, tape son cours', sansPrix: 'Sans cours', prix: (v) => `à ${v}` };
const ACTIONS = { nom: 'action', max: 10, total: 10 };
const privees = (jetons) => ({ id: 'privees', nom: 'Privées', regle: 'Valeur nominale', unique: true, jetons, titre: 'Compagnies privées' });

// --- 18xx ---

export const j1830 = portefeuille({
  id: '1830', nom: '1830 : Railways & Robber Barons', joueurs: [2, 7],
  cours: { nom: 'Cours', max: 350, manque: 'un cours' },
  parts: ACTIONS,
  titres: [
    { id: 'prr', court: 'PRR', nom: 'Pennsylvania', couleur: '#32763F' },
    { id: 'nyc', court: 'NYC', nom: 'New York Central', couleur: '#2B2B2E' },
    { id: 'cpr', court: 'CPR', nom: 'Canadian Pacific', couleur: '#D1232A' },
    { id: 'bo', court: 'B&O', nom: 'Baltimore & Ohio', couleur: '#025AAA' },
    { id: 'co', court: 'C&O', nom: 'Chesapeake & Ohio', couleur: '#8CCBE8' },
    { id: 'erie', court: 'Erie', nom: 'Erie', couleur: '#F2DC2E' },
    { id: 'nnh', court: 'NNH', nom: 'New York, New Haven & Hartford', couleur: '#D88E39' },
    { id: 'bm', court: 'B&M', nom: 'Boston & Maine', couleur: '#95C054' },
  ],
  lignes: [ARGENT, privees([
    { id: 'sv', nom: 'SV', long: 'Schuylkill Valley', valeur: 20 },
    { id: 'cs', nom: 'CS', long: 'Champlain & St. Lawrence', valeur: 40 },
    { id: 'dh', nom: 'DH', long: 'Delaware & Hudson', valeur: 70 },
    { id: 'mh', nom: 'MH', long: 'Mohawk & Hudson', valeur: 110 },
    { id: 'ca', nom: 'CA', long: 'Camden & Amboy', valeur: 160 },
    { id: 'bo', nom: 'BO', long: 'Baltimore & Ohio', valeur: 220 },
  ])],
  textes: { ...BOURSE, aideMain: 'Président : 2 actions' },
  rappel: [
    'La partie s’arrête quand la banque est vide (on finit alors la série d’opérations en cours, ou la bourse et une série d’opérations), ou aussitôt qu’un joueur fait faillite.',
    'Dans l’onglet Bourse, tape une fois le cours final de chaque compagnie. Puis, pour chaque joueur : son argent et son nombre d’actions (une action = 10 % ; le certificat du président en vaut deux).',
    'L’app ajoute la valeur nominale des compagnies privées qu’il possède encore : touche « Privées », puis les compagnies. Celles qui sont fermées ou vendues à une compagnie ne valent rien.',
    'La caisse et les trains des compagnies ne comptent pas. Un joueur en faillite garde la valeur des actions qu’il n’a pas pu vendre.',
    'La plus grande fortune gagne ; à égalité, la victoire est partagée.',
  ],
});

export const j1846 = portefeuille({
  id: '1846', nom: '1846 : The Race for the Midwest', joueurs: [3, 5],
  cours: { nom: 'Cours', max: 550, manque: 'un cours' },
  parts: ACTIONS,
  titres: [
    { id: 'bo', court: 'B&O', nom: 'Baltimore & Ohio', couleur: '#025AAA' },
    { id: 'co', court: 'C&O', nom: 'Chesapeake & Ohio', couleur: '#8CCBE8' },
    { id: 'erie', court: 'Erie', nom: 'Erie', couleur: '#F2DC2E' },
    { id: 'gt', court: 'GT', nom: 'Grand Trunk', couleur: '#F58121' },
    { id: 'ic', court: 'IC', nom: 'Illinois Central', couleur: '#32763F' },
    { id: 'nyc', court: 'NYC', nom: 'New York Central', couleur: '#2B2B2E' },
    { id: 'prr', court: 'PRR', nom: 'Pennsylvania', couleur: '#D1232A' },
  ],
  lignes: [ARGENT, { id: 'privees', nom: 'Privées', regle: 'Avant la phase III', max: 999 }],
  textes: { ...BOURSE, aideMain: 'Président : 2 actions' },
  rappel: [
    'La partie s’arrête à la fin de la série (une bourse, deux tours d’exploitation) où la banque se vide, ou s’il ne reste qu’un joueur sans faillite.',
    'Dans l’onglet Bourse, tape une fois le cours final de chaque compagnie. Puis, pour chaque joueur : son argent et son nombre d’actions (une action = 10 % ; le certificat du président en vaut deux).',
    'L’argent des compagnies ne compte pas. Les compagnies privées ne comptent, à leur prix affiché, que si la partie finit avant la phase III : tape alors leur total dans « Privées ».',
    'La plus grande fortune gagne ; à égalité, la victoire est partagée.',
  ],
});

export const shikoku1889 = portefeuille({
  id: 'shikoku-1889', nom: 'Shikoku 1889', joueurs: [2, 6],
  cours: { nom: 'Cours', max: 350, manque: 'un cours' },
  parts: ACTIONS,
  titres: [
    { id: 'ar', court: 'AR', nom: 'Awa Railway', couleur: '#37383A' },
    { id: 'ir', court: 'IR', nom: 'Iyo Railroad', couleur: '#F48221' },
    { id: 'sr', court: 'SR', nom: 'Sanuki Railway', couleur: '#76A042' },
    { id: 'ko', court: 'KO', nom: 'Takamatsu & Kotohira Electric Railway', couleur: '#D81E3E' },
    { id: 'tr', court: 'TR', nom: 'Tosa Electric Railway', couleur: '#00A993' },
    { id: 'ku', court: 'KU', nom: 'Tosa Kuroshio Railway', couleur: '#0189D1' },
    { id: 'ur', court: 'UR', nom: 'Uwajima Railroad', couleur: '#7B352A' },
  ],
  lignes: [ARGENT, privees([
    { id: 'a', nom: 'A', long: 'Takamatsu Electric Track', valeur: 20 },
    { id: 'b', nom: 'B', long: 'Mitsubishi Ferry', valeur: 30 },
    { id: 'c', nom: 'C', long: 'Ehime Railroad', valeur: 40 },
    { id: 'd', nom: 'D', long: 'Sumitomo Besshi Mine Railroad', valeur: 50 },
    { id: 'e', nom: 'E', long: 'Dôgo Railway', valeur: 60 },
    { id: 'f', nom: 'F', long: 'Pilgrimage Railway', valeur: 80 },
    { id: 'g', nom: 'G', long: 'Uno-Takamatsu Ferry', valeur: 150 },
  ])],
  textes: { ...BOURSE, aideMain: 'Président : 2 actions' },
  rappel: [
    'La partie s’arrête quand un joueur fait faillite, ou à la fin de la série de tours d’exploitation quand la banque saute : 7 000 yens réunis chez les joueurs et dans les compagnies (pendant une bourse, on la finit, puis on joue encore une série).',
    'Dans l’onglet Bourse, tape une fois le cours final de chaque compagnie. Puis, pour chaque joueur : son argent et son nombre d’actions (une action = 10 % ; le certificat du président en vaut deux).',
    'L’app ajoute la valeur nominale de ses compagnies privées : touche « Privées », puis les compagnies, de A à G. L’argent des compagnies ne compte pas.',
    'La plus grande fortune gagne ; la règle ne départage pas une égalité.',
  ],
});

const C1862 = [
  ['E&H', 'Ely & Huntingdon'], ['ECR', 'Eastern Counties Railway'], ['ENR', 'East Norfolk Railway'], ['ESR', 'East Suffolk Railway'],
  ['EUR', 'Eastern Union Railway'], ['FDR', 'Felixstowe Dock & Railway'], ['I&B', 'Ipswich & Bury Railway'], ['L&D', 'Lynn & Dereham Railway'],
  ['L&E', 'Lynn & Ely Railway'], ['L&H', 'Lynn & Hunstanton Railway'], ['N&B', 'Norwich & Brandon Railway'], ['N&E', 'Northern & Eastern Railway'],
  ['N&S', 'Norfolk & Suffolk Joint Railway'], ['Y&N', 'Yarmouth & Norwich Railway'], ['NGC', 'Newmarket & Great Chesterford Railway'],
  ['SVR', 'Colchester, Stour Valley, Sudbury & Halstead'], ['WNR', 'West Norfolk Railway'], ['W&F', 'Wells & Fakenham Railway'],
  ['WVR', 'Waveney Valley Railway'], ['WStI', 'Wisbech, St Ives & Cambridge Junction'],
];
export const j1862 = portefeuille({
  id: '1862', nom: '1862 : Railway Mania in the Eastern Counties', joueurs: [2, 8],
  cours: { nom: 'Cours', max: 9999, manque: 'un cours' },
  parts: ACTIONS,
  filtre: true,
  titres: C1862.map(([court, nom]) => ({ id: court.toLowerCase().replace('&', ''), court, nom })),
  lignes: [ARGENT],
  textes: { ...BOURSE, aideTable: 'Seulement les compagnies en jeu', aideMain: 'Directeur : 3 actions' },
  rappel: [
    'La partie s’arrête à la fin du tour d’exploitation en cours si une compagnie atteint le sommet de la bourse, à la fin de la série si la banque se vide, ou après la nationalisation qui suit l’achat du premier train H.',
    'À la nationalisation, chaque compagnie exploite encore trois fois et ajuste son cours à chaque fois ; on compte ensuite.',
    'Dans l’onglet Bourse, tape le cours final des compagnies encore en jeu : elles seules apparaissent ensuite dans les portefeuilles. Pour chaque joueur : son argent et son nombre d’actions (une action = 10 % ; le certificat du directeur en vaut trois).',
    'L’argent des compagnies ne compte pas. La plus grande fortune gagne ; la règle lue ne donne pas de départage.',
  ],
});

export const chesapeake18 = portefeuille({
  id: '18chesapeake', nom: '18Chesapeake', joueurs: [2, 6],
  cours: { nom: 'Cours', max: 999, manque: 'un cours' },
  parts: ACTIONS,
  titres: [
    { id: 'bo', court: 'B&O', nom: 'Baltimore and Ohio Railroad', couleur: '#0189D1' },
    { id: 'ca', court: 'C&A', nom: 'Camden & Amboy Railroad', couleur: '#F48221' },
    { id: 'co', court: 'C&O', nom: 'Chesapeake and Ohio Railroad', couleur: '#A2DCED' },
    { id: 'lv', court: 'LV', nom: 'Lehigh Valley Railroad', couleur: '#F2DC2E' },
    { id: 'nw', court: 'N&W', nom: 'Norfolk and Western Railway', couleur: '#7B352A' },
    { id: 'prr', court: 'PRR', nom: 'Pennsylvania Railroad', couleur: '#32763F' },
    { id: 'ple', court: 'P&LE', nom: 'Pittsburgh and Lake Erie Railroad', couleur: '#2B2B2E' },
    { id: 'srr', court: 'SRR', nom: 'Strasburg Rail Road', couleur: '#D81E3E' },
  ],
  lignes: [ARGENT, { ...privees([
    { id: 'p1', nom: 'P1', long: 'Delaware and Raritan Canal', valeur: 20 },
    { id: 'p2', nom: 'P2', long: 'Columbia-Philadelphia Railroad', valeur: 40 },
    { id: 'p3', nom: 'P3', long: 'Baltimore and Susquehanna Railroad', valeur: 50 },
    { id: 'p4', nom: 'P4', long: 'Chesapeake and Ohio Canal', valeur: 80 },
    { id: 'p5', nom: 'P5', long: 'Baltimore and Ohio Railroad', valeur: 100 },
    { id: 'p6', nom: 'P6', long: 'Cornelius Vanderbilt', valeur: 200 },
  ]), regle: 'Avant la phase 5' }],
  textes: { ...BOURSE, aideMain: 'Président : 2 actions' },
  rappel: [
    'Si la banque se vide pendant une phase d’exploitation, on finit la série en cours ; pendant une phase de bourse, on la termine puis on joue une dernière série. Une faillite arrête tout aussitôt.',
    'Dans l’onglet Bourse, tape une fois le cours final de chaque compagnie. Puis, pour chaque joueur : son argent et son nombre d’actions (une action = 10 % ; le certificat du président en vaut deux).',
    'Compagnies privées : leur valeur nominale, seulement si la partie finit avant la phase 5 ; touche alors « Privées », puis les compagnies.',
    'La caisse et les trains des compagnies ne comptent pas. Un joueur en faillite garde la valeur des actions qu’il ne pouvait pas vendre.',
    'La plus grande fortune gagne ; la règle lue ne donne pas de départage.',
  ],
});

// --- Imperial et Imperial 2030 ---

// Neuf obligations par nation : le crédit prêté (en millions) et l'intérêt qu'il rapporte.
export const OBLIGATIONS_IMPERIAL = [[2, 1], [4, 2], [6, 3], [9, 4], [12, 5], [16, 6], [20, 7], [25, 8], [30, 9]]
  .map(([credit, valeur]) => ({ id: `o${credit}`, nom: String(credit), valeur, credit }));
// Le facteur se lit au-dessus des points de puissance : une tranche de cinq points par facteur, 5 à 25 points.
export const facteurImperial = (points) => Math.max(0, Math.min(5, Math.floor(points / 5)));

export const imperial = portefeuille({
  id: 'imperial', nom: 'Imperial', joueurs: [2, 6],
  cours: { nom: 'Points', max: 25, manque: 'les points de puissance', facteur: facteurImperial },
  obligations: OBLIGATIONS_IMPERIAL,
  colonnes: 3,
  variantes: { id: 'edition', nom: 'Édition', defaut: 'imperial', choix: [
    { valeur: 'imperial', nom: 'Imperial', precision: 'Europe 1914', titres: [
      { id: 'autriche', court: 'Autriche-H.', nom: 'Autriche-Hongrie', couleur: '#E3C53A' },
      { id: 'italie', court: 'Italie', nom: 'Italie', couleur: '#3F8F4A' },
      { id: 'france', court: 'France', nom: 'France', couleur: '#2F6FB5' },
      { id: 'bretagne', court: 'G.-Bretagne', nom: 'Grande-Bretagne', couleur: '#C8322E' },
      { id: 'allemagne', court: 'Allemagne', nom: 'Allemagne', couleur: '#3A3A3E' },
      { id: 'russie', court: 'Russie', nom: 'Russie', couleur: '#7A4FA0' },
    ] },
    { valeur: '2030', nom: 'Imperial 2030', precision: 'Monde 2030', titres: [
      { id: 'russie', court: 'Russie', nom: 'Russie', couleur: '#7A4FA0' },
      { id: 'chine', court: 'Chine', nom: 'Chine', couleur: '#E3C53A' },
      { id: 'inde', court: 'Inde', nom: 'Inde', couleur: '#E08A2E' },
      { id: 'bresil', court: 'Brésil', nom: 'Brésil', couleur: '#3F8F4A' },
      { id: 'usa', court: 'États-Unis', nom: 'États-Unis', couleur: '#C8322E' },
      { id: 'europe', court: 'Europe', nom: 'Europe', couleur: '#2F6FB5' },
    ] },
  ] },
  lignes: [{ id: 'argent', nom: 'Argent', regle: 'En millions', max: 999 }],
  departage: { par: 'credits' },
  textes: {
    table: 'Nations', titreTable: 'Puissance', aideTable: 'Touche une nation, tape ses points', aideMain: 'Une nation, puis ses obligations',
    sansPrix: 'Sans points', prix: (v, f) => `Facteur ${f}`, facteur: (v, f) => `×${f}`,
    jeton: (o) => `${o.credit} M`, sousJeton: (o) => `intérêt ${o.valeur}`, titreJetons: (t) => `Obligations : ${t.nom}`,
  },
  rappel: [
    'La partie s’arrête dès qu’une nation atteint 25 points de puissance.',
    'Dans l’onglet Nations, tape une fois les points de puissance de chaque nation : l’app en tire son facteur, de 0 à 5 (une tranche de cinq points par facteur).',
    'Pour chaque joueur : son argent en millions, puis ses obligations nation par nation. L’intérêt de chaque obligation (de 1 pour l’obligation de 2 millions à 9 pour celle de 30) est multiplié par le facteur de sa nation.',
    'Chaque obligation n’existe qu’une fois par nation : la toucher chez un joueur la retire à celui qui l’avait.',
    'Égalité : la plus grosse somme prêtée à la nation la plus puissante, puis à la suivante ; l’app le calcule.',
  ],
});

// --- Skymines ---

export const skymines = portefeuille({
  id: 'skymines', nom: 'Skymines', joueurs: [1, 4],
  cours: { nom: 'Pièces', max: 99, manque: 'les pièces visibles' },
  parts: { nom: 'part', max: 99 },
  titres: [
    { id: 'astrogo', court: 'Astrogo', nom: 'Astrogo', couleur: '#E06A9A' },
    { id: 'tawac', court: 'Tawac', nom: 'Tawac', couleur: '#3F7FD0' },
    { id: 'skymine', court: 'Skymine', nom: 'Skymine', couleur: '#E3C53A' },
    { id: 'minerva', court: 'Minerva', nom: 'Minerva', couleur: '#8A5FBF' },
  ],
  lignes: [
    { id: 'liquidites', nom: 'Liquidités', regle: 'CrypCoins', max: 9999 },
    { id: 'helium', nom: 'Hélium-3', regle: 'Dernière case', max: 999 },
    { id: 'recherche', nom: 'Recherche', regle: 'Piste et plans', max: 999 },
  ],
  textes: { table: 'Stations', titreTable: 'Pièces visibles', aideTable: 'Touche une compagnie, tape ses pièces', aideMain: 'Piste et cartes réunies', parts: 'Parts',
    sansPrix: 'Sans pièces', prix: (v) => `${v} pièce${v > 1 ? 's' : ''}` },
  rappel: [
    'Pas de points : les CrypCoins font le score. On reprend ses cartes et on pose devant soi celles qui portent une part en plus.',
    'Dans l’onglet Stations, tape une fois le nombre de pièces encore visibles sur la station de chaque compagnie. Puis, pour chaque joueur, ses parts de chaque compagnie : l’icône la plus avancée sur la piste, plus les parts des cartes. L’app multiplie.',
    'Liquidités : les CrypCoins en réserve. Hélium-3 : dernière case franchie sur la piste du réservoir. Recherche : dernière case franchie, plus les plans spéciaux atteints.',
    'Le plus riche gagne ; à égalité, la victoire est partagée.',
  ],
});

// --- Stockpile ---

export const stockpile = portefeuille({
  id: 'stockpile', nom: 'Stockpile', joueurs: [2, 5],
  cours: { nom: 'Cours', max: 99, manque: 'un cours' },
  parts: { nom: 'action', max: 99 },
  sortes: [{ id: 'simples', nom: 'Actions', poids: 1 }, { id: 'doubles', nom: 'Actions fractionnées', court: 'fractionnées', precision: 'comptent double', poids: 2 }],
  colonnes: 6,
  colonnesTable: 3,
  majorite: { seul: 10, partage: 5 },
  titres: [
    { id: 'aa', court: 'AA', nom: 'American Automotive', couleur: '#C8322E' },
    { id: 'bb', court: 'BB', nom: 'Bottomline Bank', couleur: '#3F8F4A' },
    { id: 'cc', court: 'CC', nom: 'Cosmic Computers', couleur: '#2F6FB5' },
    { id: 'ee', court: 'EE', nom: 'Epic Electric', couleur: '#E3C53A' },
    { id: 'll', court: 'LL', nom: 'Leading Laboratories', couleur: '#8A5FBF' },
    { id: 'ss', court: 'SS', nom: 'Stanford Steel', couleur: '#9AA0A8' },
  ],
  lignes: [{ id: 'argent', nom: 'Argent', regle: 'En milliers', max: 999 }],
  textes: { ...BOURSE, aideMain: 'En milliers de dollars' },
  rappel: [
    'Tout se compte en milliers de dollars. Dans l’onglet Bourse, tape une fois le cours final de chaque compagnie.',
    'Pour chaque joueur : ses billets, puis ses actions de chaque compagnie, les actions fractionnées à part (elles comptent double).',
    'L’app attribue les majorités : 10 au plus gros actionnaire de chaque compagnie, 5 à chacun en cas d’égalité. Puis chaque action se vend à son cours final.',
    'Le plus riche gagne ; les dividendes de la partie sont déjà dans les billets. La règle lue ne départage pas une égalité.',
  ],
});

// --- Chicago 1875 ---

const CHICAGO = [
  ['anglo', 'Anglo-Am.', 'Anglo-American Provision Co.'], ['armour', 'Armour', 'Armour and Company'], ['brunswick', 'Brunswick', 'Brunswick-Balke-Collender'],
  ['henderson', 'Henderson', 'C. M. Henderson & Co.'], ['crackerjack', 'Cracker J.', 'Cracker Jack'], ['elgin', 'Elgin', 'Elgin National Watch Co.'],
  ['fairbank', 'Fairbank', 'N. K. Fairbank & Co.'], ['libby', 'Libby', 'Libby, McNeill & Libby'], ['spalding', 'Spalding', 'A. G. Spalding & Bros.'],
  ['swift', 'Swift', 'Swift and Company'],
  ['flyer', 'Am. Flyer', 'American Flyer'], ['quaker', 'Quaker', 'Quaker Oats Company'], ['mayer', 'O. Mayer', 'Oscar F. Mayer & Bros.'],
  ['schwinn', 'Schwinn', 'Arnold, Schwinn & Co.'], ['florsheim', 'Florsheim', 'Florsheim Shoes'],
  ['autre-a', 'Autre A', 'Autre compagnie A'], ['autre-b', 'Autre B', 'Autre compagnie B'],
];
export const chicago1875 = portefeuille({
  id: 'chicago-1875', nom: 'Chicago 1875 : City of the Big Shoulders', joueurs: [2, 4],
  cours: { nom: 'Cours', max: 400, manque: 'un cours' },
  parts: { nom: 'action', max: 6, total: 10 },
  filtre: true,
  colonnes: 3,
  titres: CHICAGO.map(([id, court, nom]) => ({ id, court, nom })),
  lignes: [ARGENT, { id: 'objectifs', nom: 'Objectifs', regle: '200 chacun', fois: 200, max: 5 }],
  departage: { par: 'ligne', ligne: 'objectifs' },
  textes: { ...BOURSE, aideTable: 'Seulement les compagnies en jeu', aideMain: 'Directeur 3, préférentiel 2' },
  rappel: [
    'Cinq décennies. La partie s’arrête après la phase d’exploitation de la cinquième, quand toutes les compagnies ont opéré.',
    'Dans l’onglet Bourse, tape le cours final des compagnies en jeu : elles seules apparaissent ensuite dans les portefeuilles. Pour chaque joueur : son argent personnel et son nombre d’actions (une action = 10 % ; le certificat du directeur en vaut trois, le certificat préférentiel deux).',
    'La trésorerie des compagnies ne compte pas. Avec les objectifs publics, chaque objectif gagné rapporte 200 dollars, à chacun en cas d’égalité : tape le nombre d’objectifs gagnés.',
    'Égalité finale : le plus d’objectifs publics, sinon victoire partagée.',
  ],
});

// --- Panamax ---

export const panamax = portefeuille({
  id: 'panamax', nom: 'Panamax', joueurs: [2, 4],
  cours: { nom: 'Cours', max: 99, manque: 'un cours' },
  parts: { nom: 'action', max: 5, total: 5 },
  colonnesLignes: 2,
  titres: [
    { id: 'rouge', court: 'Rouge', nom: 'Société rouge', couleur: '#C8322E' },
    { id: 'verte', court: 'Verte', nom: 'Société verte', couleur: '#3F8F4A' },
    { id: 'jaune', court: 'Jaune', nom: 'Société jaune', couleur: '#E3C53A' },
    { id: 'noire', court: 'Noire', nom: 'Société noire', couleur: '#2B2B2E' },
  ],
  lignes: [
    { id: 'argent', nom: 'Argent', regle: 'Personnel', max: 999 },
    { id: 'conseillers', nom: 'Conseillers', regle: 'Les 2 meilleurs', max: 999 },
    { id: 'primes', nom: 'Primes', regle: 'De directeur', unique: true, titre: 'Primes de directeur', jetons: [
      { id: 'm1', nom: 'Manche 1', valeur: 3 }, { id: 'm2', nom: 'Manche 2', valeur: 5 }, { id: 'm3', nom: 'Manche 3', valeur: 7 }] },
    { id: 'renflouements', nom: 'Renflouements', regle: '15 de moins chacun', fois: -15, max: 99 },
  ],
  departage: { par: 'question', titre: 'Égalité en tête', question: 'Qui vient le premier dans l’ordre du tour final ?', gagne: 'Joue avant les autres : gagne la partie',
    manque: 'Égalité en tête : indique qui vient le premier dans l’ordre du tour final.' },
  textes: { table: 'Marché', titreTable: 'Cours du marché', aideTable: 'Touche une société, tape son cours', aideMain: 'Une tuile, puis le nombre', sansPrix: 'Sans cours', prix: (v) => `à ${v}` },
  rappel: [
    'Trois manches. Tout se compte en dollars ; l’argent des sociétés ne compte pas.',
    'Dans l’onglet Marché, tape une fois le cours de chaque société. Puis, pour chaque joueur : son argent personnel, le total de ses deux meilleures cartes Conseiller financier (objectif secret compris), ses primes de directeur (3, 5 et 7 dollars pour les manches 1, 2 et 3) et ses actions.',
    'Toutes les actions se vendent au cours du marché. Chaque jeton de renflouement de 10 dollars en coûte 15.',
    'Égalité : l’ordre du tour à la fin de la partie ; l’app le demande dans ce cas.',
  ],
});

export const PORTEFEUILLES = [j1830, j1846, shikoku1889, j1862, chesapeake18, imperial, skymines, stockpile, chicago1875, panamax];
