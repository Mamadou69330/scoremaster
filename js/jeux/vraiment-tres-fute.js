// Vraiment Très Futé ! (Doppelt so clever, Twice as Clever!) : logique de score. Fonctions pures, testées dans
// tests/vraiment-tres-fute.test.js ; l'écran est js/ecrans/vraiment-tres-fute.js, le cadre commun js/jeux/fute-commun.js.
//
// Feuille lue le 30 décembre 2026 sur les photos de theboardgamefamily.com (une feuille vierge et trois feuilles en
// cours), recoupée sur celles d'opinionatedgamers.com ; règle : livret anglais et rulespal.com. 1 à 4 joueurs :
// 4 manches à 4, 5 à 3, 6 à 1 ou 2.
// - Argent : quatre rangs de 1 à 6 (jaune, bleu, vert, rose) ; chaque rang vaut 2, 4, 7, 11, 16, 22 points de 1 à 6
//   croix ; une colonne complète donne sa prime.
// - Jaune : dix nombres sur cinq rangs décalés ; on entoure un nombre, puis on le barre. Les primes viennent d'un rang
//   ou d'une colonne entièrement entourés ; les points, du nombre de croix : 3, 10, 21, 36, 55, 75, 96, 118, 141, 165.
// - Bleu : douze cases de gauche à droite, la somme du dé bleu et du dé blanc, jamais plus grande que la précédente ;
//   1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78 points selon le nombre de cases.
// - Vert : douze cases par paires ; on écrit le dé multiplié par la case, et chaque paire vaut la première case moins
//   la seconde (une paire inachevée ne compte pas).
// - Rose : douze cases, la somme des dés ; la prime d'une case ne vient que si le dé atteint le seuil de la case.
// - Chaque renard vaut le score de la zone la plus faible.
// Trois actions, six ronds chacune : relance, retour (reprendre un dé du plateau d'argent), dé en plus ; le sixième rond
// donne un renard, un « ? » rose, un « ? » argent. Manches 1 à 4 : relance, dé en plus, retour, « ? » noir.
//
// Détail enregistré : { manche: 2, feuilles: { p1: { argent: [0, 14], jaune: [0, 1, 2, 0, …], bleu: [9, 7], vert: [5, 1],
//   rose: [4], relances: 1, retours: 0, plus: 0, primes: ['?bleu'] } } }. « argent » : les cases cochées (rang × 6 +
//   colonne) ; « jaune » : pour chacun des dix nombres, 0 (rien), 1 (entouré) ou 2 (barré) ; « vert » et « rose » : les dés.
import { feuilleFutee, liste, face, somme } from './fute-commun.js';

export const ZONES = ['argent', 'jaune', 'bleu', 'vert', 'rose'];
export const RANGS_ARGENT = ['jaune', 'bleu', 'vert', 'rose'];
export const PRIMES_COLONNES_ARGENT = ['plus', '?jaune', 'renard', '?bleu', '?vert', '?rose'];
export const BAREME_ARGENT = [0, 2, 4, 7, 11, 16, 22];
// Dix nombres, de haut en bas : chaque rang en porte deux, sur les colonnes 2 et 4 ou 1 et 3.
export const GRILLE_JAUNE = [
  { rang: 0, colonne: 1, valeur: 3 }, { rang: 0, colonne: 3, valeur: 6 }, { rang: 1, colonne: 0, valeur: 1 }, { rang: 1, colonne: 2, valeur: 2 },
  { rang: 2, colonne: 1, valeur: 4 }, { rang: 2, colonne: 3, valeur: 3 }, { rang: 3, colonne: 0, valeur: 2 }, { rang: 3, colonne: 2, valeur: 5 },
  { rang: 4, colonne: 1, valeur: 5 }, { rang: 4, colonne: 3, valeur: 4 },
];
export const PRIMES_RANGS_JAUNE = ['?bleu', 'retour', '?jaune', '?vert', '?rose'];
export const PRIMES_COLONNES_JAUNE = ['relance', 'plus', '?argent', 'renard'];
export const BAREME_JAUNE = [0, 3, 10, 21, 36, 55, 75, 96, 118, 141, 165];
export const BAREME_BLEU = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78];
export const PRIMES_BLEUES = { 2: 'retour', 3: '?jaune', 5: 'plus', 6: 'relance', 7: '?rose', 9: 'renard', 10: 'retour', 12: '?vert' };
export const FOIS_VERT = [2, 2, 2, 1, 3, 3, 3, 2, 3, 1, 4, 1];
export const PRIMES_VERTES = { 2: 'relance', 4: '?bleu', 5: 'retour', 7: 'renard', 8: '?argent', 9: 'plus', 11: '?rose', 12: '?jaune' };
// Le dé qu'il faut au moins pour gagner la prime de la case (0 : pas de prime, pas de seuil).
export const SEUILS_ROSES = [0, 0, 2, 3, 4, 5, 6, 2, 3, 4, 5, 6];
export const PRIMES_ROSES = { 3: 'relance', 4: 'retour', 5: 'plus', 6: '?vert', 7: '?jaune', 8: 'renard', 9: '?argent', 10: 'relance', 11: '?bleu', 12: '?jaune' };
export const PRIMES_MANCHES = { 1: 'relance', 2: 'plus', 3: 'retour', 4: '?noir' };
export const PISTES = { relances: { genre: 'relance', ronds: 6, fin: 'renard' }, retours: { genre: 'retour', ronds: 6, fin: '?rose' }, plus: { genre: 'plus', ronds: 6, fin: '?argent' } };
export const CASES = 12;   // longueur des rangées bleue, verte et rose
export const NOMS_PRIMES = {
  relance: 'une relance', retour: 'un retour', plus: 'un dé en plus', renard: 'un renard', '?argent': 'une marque argent', '?jaune': 'une marque jaune',
  '?bleu': 'un nombre bleu', '?vert': 'un nombre vert', '?rose': 'un nombre rose', '?noir': 'une marque au choix',
};

const jauneDuRang = (r) => GRILLE_JAUNE.flatMap((c, i) => (c.rang === r ? [i] : []));
const jauneDeLaColonne = (k) => GRILLE_JAUNE.flatMap((c, i) => (c.colonne === k ? [i] : []));
const sommeBleue = (x) => Number.isInteger(x) && x >= 2 && x <= 12;

function zonesDe(brut) {
  const bleu = [];
  for (const s of liste(brut.bleu)) { if (!sommeBleue(s) || (bleu.length && s > bleu.at(-1)) || bleu.length >= CASES) break; bleu.push(s); }
  return {
    argent: [...new Set(liste(brut.argent).filter((i) => Number.isInteger(i) && i >= 0 && i < 24))],
    jaune: GRILLE_JAUNE.map((_, i) => ([1, 2].includes(liste(brut.jaune)[i]) ? brut.jaune[i] : 0)),
    bleu,
    vert: liste(brut.vert).filter(face).slice(0, CASES),
    rose: liste(brut.rose).filter(face).slice(0, CASES),
  };
}

function primes(f) {
  const p = {};
  for (let c = 0; c < 6; c += 1) if ([0, 1, 2, 3].every((r) => f.argent.includes(6 * r + c))) p[`argent:colonne:${c}`] = PRIMES_COLONNES_ARGENT[c];
  PRIMES_RANGS_JAUNE.forEach((genre, r) => { if (jauneDuRang(r).every((i) => f.jaune[i] > 0)) p[`jaune:rang:${r}`] = genre; });
  PRIMES_COLONNES_JAUNE.forEach((genre, k) => { if (jauneDeLaColonne(k).every((i) => f.jaune[i] > 0)) p[`jaune:colonne:${k}`] = genre; });
  for (const [n, genre] of Object.entries(PRIMES_BLEUES)) if (f.bleu.length >= Number(n)) p[`bleu:${n}`] = genre;
  for (const [n, genre] of Object.entries(PRIMES_VERTES)) if (f.vert.length >= Number(n)) p[`vert:${n}`] = genre;
  for (const [n, genre] of Object.entries(PRIMES_ROSES)) if (f.rose.length >= Number(n) && f.rose[n - 1] >= SEUILS_ROSES[n - 1]) p[`rose:${n}`] = genre;
  return p;
}

// Une somme bleue ne dépasse jamais la précédente.
export const bleuPermis = (f, s) => sommeBleue(s) && f.bleu.length < CASES && (!f.bleu.length || s <= f.bleu.at(-1));

function marquer(f, coup) {
  if (coup.zone === 'argent') { if (!Number.isInteger(coup.i) || coup.i < 0 || coup.i >= 24 || f.argent.includes(coup.i)) return false; f.argent.push(coup.i); return true; }
  if (coup.zone === 'jaune') { if (!(coup.i in GRILLE_JAUNE) || f.jaune[coup.i] >= 2) return false; f.jaune[coup.i] += 1; return true; }
  if (coup.zone === 'bleu') { if (!bleuPermis(f, coup.somme)) return false; f.bleu.push(coup.somme); return true; }
  if (!face(coup.de) || f[coup.zone].length >= CASES) return false;
  f[coup.zone].push(coup.de);
  return true;
}

function retirer(f, coup) {
  if (coup.zone === 'argent') { if (!f.argent.includes(coup.i)) return false; f.argent = f.argent.filter((i) => i !== coup.i); return true; }
  if (coup.zone === 'jaune') { if (!(coup.i in GRILLE_JAUNE) || f.jaune[coup.i] <= 0) return false; f.jaune[coup.i] -= 1; return true; }
  if (!f[coup.zone].length) return false;
  f[coup.zone].pop();
  return true;
}

// Ce qu'on lit dans les cases vertes : le dé multiplié par la case.
const ecritsVerts = (f) => f.vert.map((v, i) => v * FOIS_VERT[i]);
// Les étoiles vertes : la première case de chaque paire moins la seconde (null tant que la paire n'est pas finie).
export function etoilesVertes(f) {
  const e = ecritsVerts(f);
  return Array.from({ length: CASES / 2 }, (_, k) => (e.length >= 2 * k + 2 ? e[2 * k] - e[2 * k + 1] : null));
}

function points(f) {
  return {
    argent: somme([0, 1, 2, 3].map((r) => BAREME_ARGENT[f.argent.filter((i) => Math.floor(i / 6) === r).length])),
    jaune: BAREME_JAUNE[f.jaune.filter((e) => e === 2).length],
    bleu: BAREME_BLEU[f.bleu.length],
    vert: somme(etoilesVertes(f).map((v) => v ?? 0)),
    rose: somme(f.rose),
  };
}

export const vraimentTresFute = feuilleFutee({
  id: 'vraiment-tres-fute',
  nom: 'Vraiment Très Futé !',
  zones: ZONES,
  pistes: PISTES,
  primesManches: PRIMES_MANCHES,
  zonesDe, primes, marquer, retirer, points,
  ecrits: (f, zone) => (zone === 'vert' ? ecritsVerts(f) : [...f[zone]]),
  rappel: [
    'Chaque joueur coche sa propre feuille : le téléphone passe de main en main. 4 manches à 4 joueurs, 5 à 3, 6 à 1 ou 2.',
    'Argent : chaque rang vaut 2, 4, 7, 11, 16 ou 22 points de 1 à 6 croix. Jaune : on entoure un nombre, puis on le barre ; 3, 10, 21, 36, 55, 75, 96, 118, 141, 165 points de 1 à 10 croix. Un rang ou une colonne entièrement entourés donne sa prime.',
    'Bleu : 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78 points selon le nombre de cases ; une somme ne dépasse jamais la précédente. Vert : le dé multiplié par la case ; chaque paire vaut la première case moins la seconde. Rose : la somme des dés ; la prime d’une case ne vient que si le dé atteint son seuil.',
    'Chaque renard vaut le score de ta zone la plus faible.',
    'L’app compte seule les relances, les retours, les dés en plus et les renards. Une prime « ? » reste affichée en bas tant que tu ne l’as pas placée : touche la zone où tu la joues.',
    'Le plus grand total gagne. À égalité, le meilleur score sur une seule zone départage ; sinon la victoire est partagée. Seul, en six manches : au-delà de 320 points, c’est « deux fois plus futé ».',
  ],
});

export const feuilleDe = vraimentTresFute.feuille;
export const primesGagnees = vraimentTresFute.primesGagnees;
