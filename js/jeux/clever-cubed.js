// Clever Cubed (Clever hoch drei) : logique de score. Fonctions pures, testées dans tests/clever-cubed.test.js ;
// l'écran est js/ecrans/clever-cubed.js, le cadre commun js/jeux/fute-commun.js.
//
// Feuille lue le 30 décembre 2026 sur le dessin de l'éditeur et sur une capture de la version en ligne de Schmidt
// Spiele (opinionatedgamers.com) ; règle : livret anglais et rulespal.com. 1 à 4 joueurs : 4 manches à 4, 5 à 3,
// 6 à 1 ou 2.
// - Jaune : trois rangs de 1 à 6 (I, II, III : le joueur actif coche au rang de son premier, deuxième ou troisième
//   dé ; les autres ne cochent que les six cases grises). Chaque rang vaut 2, 6, 12, 20, 30, 42 points de 1 à 6 croix.
//   Entre deux rangs, la prime d'une colonne vient quand la case du dessus et celle du dessous sont cochées.
// - Turquoise : cinq rangs de 1 à 6 ; chaque rang vaut 1, 3, 6, 10, 15, 21 points de 1 à 6 croix. La prime d'un rang
//   ou d'une colonne vient quand toutes ses cases teintées sont cochées (6, 5, 3, 2 et 1 cases teintées par rang).
// - Bleu : la somme du dé bleu et du dé blanc. On part du 7 du milieu : vers la gauche chaque nombre vaut 1 de moins
//   que le précédent, vers la droite 1 de plus ; un 7 peut toujours s'écrire et relance la suite. Points : l'étoile de
//   la case remplie la plus à gauche, celle de la plus à droite (3, 6, 9, 13, 17, 22), et 4 par nombre de 4 ou moins et
//   par nombre de 10 ou plus.
// - Brun : douze cases chiffrées ; on coche toujours à droite de sa dernière croix, une case sautée est perdue. La
//   prime entre deux cases vient quand les deux sont cochées. 2, 5, 9, 14, 20, 27, 35, 44, 54, 65, 77, 90 points.
// - Rose : douze cases de gauche à droite. Pour chaque dé, au choix : sa moitié (arrondie au-dessus) et la prime de la
//   case, ou le dé multiplié par l'étoile de la case, sans la prime. La première case est toujours la moitié. Points :
//   la somme des nombres écrits.
// - Chaque renard vaut le score de la zone la plus faible.
// Trois actions, sept ronds chacune : relance, joker (lire un dé comme un autre nombre : 3, 4, 5, 6, puis au choix), dé
// en plus ; le septième rond donne un renard, un « ? » rose, un « ? » brun. Manches 1 à 4 : relance, dé en plus,
// joker, « ? » noir.
//
// Détail enregistré : { manche: 2, feuilles: { p1: { jaune: [0, 9], turquoise: [3], bleu: { gauche: [6], droite: [8, 9] },
//   brun: [0, 2], rose: [{ de: 5, mode: 'prime' }], relances: 1, jokers: 0, plus: 0, primes: ['?bleu'] } } }.
//   « jaune » et « turquoise » : les cases cochées (rang × 6 + colonne) ; « brun » : les cases cochées, de 0 à 11 ;
//   « rose » : le dé et le choix de chaque case (« prime » : la moitié et la prime ; « points » : le dé fois l'étoile).
import { feuilleFutee, liste, face, somme } from './fute-commun.js';

export const ZONES = ['jaune', 'turquoise', 'bleu', 'brun', 'rose'];
export const BAREME_JAUNE = [0, 2, 6, 12, 20, 30, 42];
export const GRISES_JAUNES = [4, 5, 8, 9, 12, 13];
// Primes entre les rangs I et II, puis entre les rangs II et III, colonne par colonne.
export const PRIMES_JAUNES_HAUT = ['relance', 'joker', '?rose', 'plus', '?turquoise', 'renard'];
export const PRIMES_JAUNES_BAS = ['joker', '?turquoise', '?bleu', '?brun', '?jaune', 'plus'];
export const BAREME_TURQUOISE = [0, 1, 3, 6, 10, 15, 21];
export const TEINTES_TURQUOISE = [6, 5, 3, 2, 1];
export const PRIMES_RANGS_TURQUOISE = ['renard', 'plus', '?brun', '?turquoise'];
export const PRIMES_COLONNES_TURQUOISE = ['?brun', '?rose', '?jaune', 'joker', '?bleu', 'relance'];
// Les six cases de chaque côté du 7, de la plus proche à la plus éloignée.
export const ETOILES_BLEUES = [3, 6, 9, 13, 17, 22];
export const PRIMES_BLEUES = { gauche: { 2: 'joker', 3: '?jaune', 5: '?rose', 6: 'plus' }, droite: { 2: 'relance', 3: '?brun', 5: '?turquoise', 6: 'renard' } };
export const CASES_BRUNES = [1, 5, 3, 4, 2, 6, 4, 5, 2, 1, 6, 3];
// La prime entre la case n et la case n + 1.
export const PRIMES_BRUNES = { 1: 'joker', 2: '?rose', 4: 'relance', 5: '?turquoise', 7: 'plus', 8: '?bleu', 10: '?jaune', 11: 'renard' };
export const BAREME_BRUN = [0, 2, 5, 9, 14, 20, 27, 35, 44, 54, 65, 77, 90];
// L'étoile au-dessus de chaque case rose (0 : la première case n'en a pas).
export const ETOILES_ROSES = [0, 1, 2, 2, 1, 2, 2, 1, 3, 2, 2, 3];
export const PRIMES_ROSES = { 2: 'relance', 3: '?bleu', 4: 'plus', 5: 'joker', 6: '?jaune', 7: '?brun', 8: 'relance', 9: 'renard', 10: '?bleu', 11: '?turquoise', 12: '?noir' };
export const PRIMES_MANCHES = { 1: 'relance', 2: 'plus', 3: 'joker', 4: '?noir' };
export const PISTES = { relances: { genre: 'relance', ronds: 7, fin: 'renard' }, jokers: { genre: 'joker', ronds: 7, fin: '?rose' }, plus: { genre: 'plus', ronds: 7, fin: '?brun' } };
// Le nombre que chaque joker fait lire sur le dé (null : au choix).
export const JOKERS = [3, 4, 5, 6, null, null, null];
export const COTES = ['gauche', 'droite'];
export const CASES = 12;   // longueur des rangées brune et rose
export const NOMS_PRIMES = {
  relance: 'une relance', joker: 'un joker', plus: 'un dé en plus', renard: 'un renard', '?jaune': 'une croix jaune', '?turquoise': 'une croix turquoise',
  '?bleu': 'un nombre bleu', '?brun': 'une croix brune', '?rose': 'un nombre rose', '?noir': 'une marque au choix',
};

const cases = (x, nb) => [...new Set(liste(x).filter((i) => Number.isInteger(i) && i >= 0 && i < nb))];
const dansLeRang = (croix, r) => croix.filter((i) => Math.floor(i / 6) === r).length;
export const teintee = (i) => i % 6 < TEINTES_TURQUOISE[Math.floor(i / 6)];
// Le nombre qui continue un côté du bleu : 1 de moins à gauche, 1 de plus à droite, à partir du 7 du milieu.
export const suiteBleue = (f, cote) => (f.bleu[cote].at(-1) ?? 7) + (cote === 'gauche' ? -1 : 1);
export const bleuPermis = (f, cote, v) => COTES.includes(cote) && f.bleu[cote].length < 6 && Number.isInteger(v) && v >= 2 && v <= 12 && (v === 7 || v === suiteBleue(f, cote));
// Ce qu'on écrit dans une case rose : la moitié du dé, arrondie au-dessus, ou le dé multiplié par l'étoile.
export const ecritRose = (de, mode, position) => (mode === 'prime' ? Math.ceil(de / 2) : de * ETOILES_ROSES[position]);

function zonesDe(brut) {
  const bleu = { gauche: [], droite: [] };
  for (const cote of COTES) for (const v of liste(brut.bleu?.[cote])) { if (!bleuPermis({ bleu }, cote, v)) break; bleu[cote].push(v); }
  return {
    jaune: cases(brut.jaune, 18),
    turquoise: cases(brut.turquoise, 30),
    bleu,
    brun: cases(brut.brun, CASES).sort((a, b) => a - b),
    rose: liste(brut.rose).filter((e) => face(e?.de) && ['prime', 'points'].includes(e.mode)).slice(0, CASES).map((e, i) => ({ de: e.de, mode: i === 0 ? 'prime' : e.mode })),
  };
}

function primes(f) {
  const p = {};
  PRIMES_JAUNES_HAUT.forEach((genre, c) => { if (f.jaune.includes(c) && f.jaune.includes(6 + c)) p[`jaune:haut:${c}`] = genre; });
  PRIMES_JAUNES_BAS.forEach((genre, c) => { if (f.jaune.includes(6 + c) && f.jaune.includes(12 + c)) p[`jaune:bas:${c}`] = genre; });
  const teintees = Array.from({ length: 30 }, (_, i) => i).filter(teintee);
  PRIMES_RANGS_TURQUOISE.forEach((genre, r) => { if (teintees.filter((i) => Math.floor(i / 6) === r).every((i) => f.turquoise.includes(i))) p[`turquoise:rang:${r}`] = genre; });
  PRIMES_COLONNES_TURQUOISE.forEach((genre, c) => { if (teintees.filter((i) => i % 6 === c).every((i) => f.turquoise.includes(i))) p[`turquoise:colonne:${c}`] = genre; });
  for (const cote of COTES) for (const [n, genre] of Object.entries(PRIMES_BLEUES[cote])) if (f.bleu[cote].length >= Number(n)) p[`bleu:${cote}:${n}`] = genre;
  for (const [n, genre] of Object.entries(PRIMES_BRUNES)) if (f.brun.includes(n - 1) && f.brun.includes(Number(n))) p[`brun:${n}`] = genre;
  for (const [n, genre] of Object.entries(PRIMES_ROSES)) if (f.rose[n - 1]?.mode === 'prime') p[`rose:${n}`] = genre;
  return p;
}

function marquer(f, coup) {
  if (coup.zone === 'jaune' || coup.zone === 'turquoise') {
    if (!Number.isInteger(coup.i) || coup.i < 0 || coup.i >= (coup.zone === 'jaune' ? 18 : 30) || f[coup.zone].includes(coup.i)) return false;
    f[coup.zone].push(coup.i);
    return true;
  }
  if (coup.zone === 'bleu') { if (!bleuPermis(f, coup.cote, coup.valeur)) return false; f.bleu[coup.cote].push(coup.valeur); return true; }
  if (coup.zone === 'brun') { if (!Number.isInteger(coup.i) || coup.i >= CASES || coup.i <= (f.brun.at(-1) ?? -1)) return false; f.brun.push(coup.i); return true; }
  if (!face(coup.de) || !['prime', 'points'].includes(coup.mode) || f.rose.length >= CASES) return false;
  f.rose.push({ de: coup.de, mode: f.rose.length ? coup.mode : 'prime' });
  return true;
}

function retirer(f, coup) {
  if (coup.zone === 'jaune' || coup.zone === 'turquoise') { if (!f[coup.zone].includes(coup.i)) return false; f[coup.zone] = f[coup.zone].filter((i) => i !== coup.i); return true; }
  if (coup.zone === 'bleu') { if (!COTES.includes(coup.cote) || !f.bleu[coup.cote].length) return false; f.bleu[coup.cote].pop(); return true; }
  // Seule la dernière croix brune se retire : les autres commandent ce qu'on a pu cocher ensuite.
  if (coup.zone === 'brun') { if (!f.brun.length || (coup.i != null && coup.i !== f.brun.at(-1))) return false; f.brun.pop(); return true; }
  if (!f.rose.length) return false;
  f.rose.pop();
  return true;
}

const ecritsRoses = (f) => f.rose.map((e, i) => ecritRose(e.de, e.mode, i));

function points(f) {
  const nombres = [...f.bleu.gauche, ...f.bleu.droite];
  return {
    jaune: somme([0, 1, 2].map((r) => BAREME_JAUNE[dansLeRang(f.jaune, r)])),
    turquoise: somme([0, 1, 2, 3, 4].map((r) => BAREME_TURQUOISE[dansLeRang(f.turquoise, r)])),
    bleu: somme(COTES.map((cote) => ETOILES_BLEUES[f.bleu[cote].length - 1] ?? 0)) + 4 * nombres.filter((v) => v <= 4 || v >= 10).length,
    brun: BAREME_BRUN[f.brun.length],
    rose: somme(ecritsRoses(f)),
  };
}

export const cleverCubed = feuilleFutee({
  id: 'clever-cubed',
  nom: 'Clever Cubed',
  zones: ZONES,
  pistes: PISTES,
  primesManches: PRIMES_MANCHES,
  zonesDe, primes, marquer, retirer, points,
  ecrits: (f, zone) => (zone === 'rose' ? ecritsRoses(f) : zone === 'bleu' ? [...f.bleu.gauche].reverse().concat(7, f.bleu.droite) : [...f[zone]]),
  rappel: [
    'Chaque joueur coche sa propre feuille : le téléphone passe de main en main. 4 manches à 4 joueurs, 5 à 3, 6 à 1 ou 2.',
    'Jaune : le joueur actif coche au rang de son premier, deuxième ou troisième dé, les autres seulement dans les cases grises ; chaque rang vaut 2, 6, 12, 20, 30 ou 42 points de 1 à 6 croix. Turquoise : chaque rang vaut 1, 3, 6, 10, 15 ou 21 points ; la prime d’un rang ou d’une colonne vient quand ses cases teintées sont cochées.',
    'Bleu : à gauche du 7 chaque nombre vaut 1 de moins que le précédent, à droite 1 de plus ; un 7 relance la suite. Points : l’étoile de la case la plus à gauche, celle de la plus à droite, et 4 par nombre de 4 ou moins et de 10 ou plus.',
    'Brun : on coche toujours à droite de sa dernière croix ; 2, 5, 9, 14, 20, 27, 35, 44, 54, 65, 77, 90 points selon le nombre de croix. Rose : la moitié du dé (arrondie au-dessus) avec la prime de la case, ou le dé multiplié par l’étoile, sans la prime ; la somme des nombres écrits.',
    'Chaque renard vaut le score de ta zone la plus faible.',
    'L’app compte seule les relances, les jokers, les dés en plus et les renards. Une prime « ? » reste affichée en bas tant que tu ne l’as pas placée : touche la zone où tu la joues.',
    'Le plus grand total gagne. À égalité, le meilleur score sur une seule zone départage ; sinon la victoire est partagée. Seul, en six manches : au-delà de 450 points, c’est « Clever Cubed ».',
  ],
});

export const feuilleDe = cleverCubed.feuille;
export const primesGagnees = cleverCubed.primesGagnees;
