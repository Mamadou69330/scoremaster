// Étape 12, famille 6 : deux jeux où la valeur d'un titre se partage selon une règle à elle, décrits pour le socle des
// portefeuilles (js/jeux/portefeuille.js, réglage « partage ») et joués par l'écran js/ecrans/portefeuille.js.
// Tests : tests/partages.test.js. Règles relues sur rulespal.com le 31 décembre 2026 ; ce qui n'a pas pu être vérifié
// est listé dans le document du projet « non vérifié ».
//
// - Wyatt Earp : manche par manche, la prime de chaque hors-la-loi (en milliers de dollars) se partage entre ceux qui
//   ont réuni des points de capture contre lui. Fin après une manche où un joueur a 25 000 dollars.
// - Startups : une seule manche ; par entreprise, le seul plus gros porteur reçoit de chaque autre porteur un jeton par
//   carte, qui vaut 3 chez lui.
import { portefeuille, portefeuilleParManches } from './portefeuille.js';

const somme = (liste) => liste.reduce((s, v) => s + v, 0);

// --- Wyatt Earp ---
// La prime d'une affiche, en milliers de dollars, et les points de capture de chacun contre ce hors-la-loi.
// Moins de 8 points en tout : pas de capture, la prime reste. Un meneur à 5 points d'avance ou plus prend tout.
// Sinon partagent le meneur et ceux qui sont à 4 points de lui ou moins : 2 au meneur, 1 à chacun des suivants dans
// l'ordre des points, puis 1 à tour de rôle, jusqu'à épuisement ou jusqu'à ne plus pouvoir payer tous les ex æquo d'un
// même rang ; ce qui reste demeure sur l'affiche.
const CAPTURE = 8;
const AVANCE = 5;
export function partagePrime(prime, portes) {
  const points = portes.filter((p) => p.unites > 0).sort((a, b) => b.unites - a.unites);
  if (somme(points.map((p) => p.unites)) < CAPTURE) return { gains: {}, reste: prime, capture: false };
  const [premier, second] = points;
  if (!second || premier.unites - second.unites >= AVANCE) return { gains: { [premier.id]: prime }, reste: 0, capture: true };
  const ayants = points.filter((p) => premier.unites - p.unites < AVANCE);
  // Les ex æquo forment un rang : on les paie tous, ou l'on s'arrête.
  const rangs = [];
  for (const p of ayants) { const dernier = rangs.at(-1); if (dernier && dernier[0].unites === p.unites) dernier.push(p); else rangs.push([p]); }
  const gains = Object.fromEntries(ayants.map((p) => [p.id, 0]));
  let reste = prime;
  for (let tour = 0; reste > 0; tour += 1) {
    for (const [i, rang] of rangs.entries()) {
      const du = tour === 0 && i === 0 ? 2 : 1;
      if (rang.length > 1 && reste < du * rang.length) return { gains, reste, capture: true };
      const part = Math.min(du, reste);
      for (const p of rang) gains[p.id] += part;
      reste -= part * rang.length;
      if (reste <= 0) break;
    }
  }
  return { gains, reste, capture: true };
}

// Six noms sont lus dans la règle ; le septième, Bob Dalton, est de mémoire.
const HORS_LA_LOI = [
  { id: 'jesse', court: 'Jesse', nom: 'Jesse James' },
  { id: 'billy', court: 'Billy', nom: 'Billy the Kid' },
  { id: 'belle', court: 'Belle', nom: 'Belle Starr' },
  { id: 'wes', court: 'Wes', nom: 'Wes Hardin' },
  { id: 'butch', court: 'Butch', nom: 'Butch Cassidy' },
  { id: 'sundance', court: 'Sundance', nom: 'Sundance Kid' },
  { id: 'bob', court: 'Bob', nom: 'Bob Dalton' },
];

export const wyattEarp = portefeuilleParManches({
  id: 'wyatt-earp', nom: 'Wyatt Earp', joueurs: [2, 4],
  seuil: 25,
  duel: { titre: 'Égalité en tête', question: 'Les ex æquo se départagent par un duel à la pioche : chacun retourne une carte, une carte sans impact de balle élimine. Qui reste le dernier ?',
    gagne: 'Gagne le duel', manque: 'Égalité en tête : indique qui gagne le duel.' },
  cours: { nom: 'Prime', max: 99, manque: 'la prime d’une affiche' },
  parts: { nom: 'point de capture', max: 99 },
  main: { titre: 'Captures', manque: 'les points de capture' },
  colonnes: 4,
  titres: HORS_LA_LOI,
  partage: partagePrime,
  lignes: [],
  textes: { table: 'Affiches', titreTable: 'Prime de chaque affiche', aideTable: 'En milliers de dollars', aideMain: 'Ses points de capture', parts: 'Points de capture',
    sansPrix: 'Prime ?', prix: (v) => `Prime ${v}`, seuil: 'Fin à 25 000 dollars',
    surTable: (v, bilan) => (!bilan.capture ? 'Libre' : bilan.reste ? `Reste ${bilan.reste}` : 'Payée') },
  rappel: [
    'Tout se compte en milliers de dollars. À la fin de chaque manche, tape dans l’onglet Affiches la prime de chaque hors-la-loi ; puis, pour chaque joueur, ses points de capture contre chacun (le nombre en haut à gauche de ses cartes) : l’app partage les primes et additionne les manches.',
    'Un hors-la-loi n’est capturé que si les joueurs réunissent contre lui 8 points de capture ou plus ; sinon sa prime reste sur l’affiche pour la manche suivante.',
    'Qui mène de 5 points ou plus prend toute la prime. Sinon le meneur et ceux qui sont à 4 points de lui ou moins la partagent : 2 au meneur, 1 à chacun des suivants dans l’ordre des points, puis 1 à tour de rôle. On s’arrête quand il ne reste plus de quoi payer tous les ex æquo d’un même rang : ce reste demeure sur l’affiche, l’onglet Affiches le dit.',
    'Exemples : 9, 5 et 4 points pour 8 donnent 5 et 3, rien au troisième ; 4, 4 et 2 points pour 6 donnent 2, 2 et 1, et 1 reste sur l’affiche.',
    'La partie s’arrête après une manche où un joueur a 25 (25 000 dollars) ou plus ; le plus riche gagne. Égalité : un duel à la pioche, où une carte sans impact de balle élimine ; l’app demande qui l’emporte.',
  ],
});

// --- Startups ---
// Six entreprises, de 5 à 10 cartes. Chacun compte ses cartes de chaque entreprise, main comprise, et ses jetons (côté 1).
// Le seul plus gros porteur d'une entreprise reçoit de chaque autre porteur un jeton par carte ; chez lui ce jeton
// vaut 3. À égalité en tête, personne ne paie. Qui n'a plus de jetons passe en négatif.
export function majoriteStartups(valeur, portes) {
  const max = Math.max(0, ...portes.map((p) => p.unites));
  const premiers = portes.filter((p) => p.unites === max);
  if (max <= 0 || premiers.length !== 1) return { gains: {}, reste: 0, recus: {} };
  const [premier] = premiers;
  const payeurs = portes.filter((p) => p.id !== premier.id && p.unites > 0);
  const recus = somme(payeurs.map((p) => p.unites));
  return { gains: { ...Object.fromEntries(payeurs.map((p) => [p.id, -p.unites])), [premier.id]: 3 * recus }, reste: 0, recus: { [premier.id]: recus } };
}

const ENTREPRISES = [5, 6, 7, 8, 9, 10].map((n) => ({ id: `e${n}`, court: `Les ${n}`, nom: `Les ${n}`, cartes: n }));

export const startups = portefeuille({
  id: 'startups', nom: 'Startups', joueurs: [3, 7],
  cours: { fixe: 1 },
  parts: { nom: 'carte', max: 10 },
  main: { titre: 'Cartes', manque: 'les cartes et les jetons' },
  colonnes: 3,
  colonnesLignes: 1,
  titres: ENTREPRISES,
  partage: majoriteStartups,
  lignes: [{ id: 'jetons', nom: 'Jetons côté 1', regle: 'Avant les paiements', max: 70, exige: true, manque: 'les jetons' }],
  // Égalité : le plus de jetons côté 3 (ceux que l'on a reçus), puis le dernier à avoir joué.
  departage: { par: 'calcul', critere: (partie, id, jeu) => somme(jeu.titres(partie.detail).map((t) => jeu.bilan(partie, t.id).recus?.[id] ?? 0)),
    puis: { titre: 'Égalité en tête', question: 'Même total et autant de jetons côté 3 : lequel a joué le dernier ?', gagne: 'A joué le dernier : gagne', manque: 'Égalité en tête : indique qui a joué le dernier.' } },
  textes: { aideMain: 'Ses jetons, puis ses cartes', parts: 'Cartes par entreprise, main comprise', sansPrix: '', prix: (v, facteur, titre) => `${titre.cartes} en tout` },
  rappel: [
    'La manche s’arrête quand un joueur pioche la dernière carte. Chacun pose alors les cartes de sa main devant lui : elles comptent. Les jetons restés au marché ne comptent pas.',
    'Pour chaque joueur, tape ses jetons (côté 1, avant tout paiement), puis ses cartes de chaque entreprise, de 5 à 10 : l’app fait les paiements.',
    'Entreprise par entreprise : le seul joueur qui a le plus de cartes reçoit, de chaque autre joueur qui en possède, un jeton par carte ; chez lui ce jeton passe côté 3 et vaut 3 points. À égalité en tête, personne ne paie. On ne paie pas avec les jetons côté 3 que l’on vient de recevoir : qui n’a plus de jetons côté 1 compte en négatif.',
    'Score : 1 point par jeton côté 1 restant, 3 par jeton côté 3. Égalité : le plus de jetons côté 3, puis le dernier à avoir joué ; l’app ne pose la question que s’il le faut.',
    'La variante en quatre manches (2 points au premier, 1 au deuxième, -1 au dernier de chaque manche) n’est pas dans l’app : on enregistre une partie par manche.',
  ],
});

export const PARTAGES = [wyattEarp, startups];
