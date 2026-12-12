// Très Futé ! : logique de score. Fonctions pures, testées dans tests/lot-b.test.js ; l'écran est js/ecrans/tres-fute.js.
//
// Feuille vérifiée case par case sur la photo d'une feuille de la boîte de Yanis (12 décembre 2026) ; règles
// vérifiées, voir le journal de bord. 1 à 4 joueurs : 4 manches à 4, 5 à 3, 6 à 1 ou 2.
// - Jaune : grille de 4 × 4 (quatre cases déjà cochées à l'impression) ; chaque colonne complète vaut 10, 14, 16, 20.
// - Bleu : les sommes de 2 à 12 ; 1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56 points de 1 à 11 croix.
// - Vert : 11 cases de gauche à droite ; 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66 points.
// - Orange : 11 cases de gauche à droite, la somme des nombres ; ×2 aux cases 4, 7 et 9, ×3 à la case 11.
// - Violet : 11 cases de gauche à droite, la somme ; chaque nombre dépasse le précédent, sauf après un 6.
// - Chaque renard vaut le score de la zone la plus faible.
// Primes : une ligne, une colonne ou une case donne une relance, un dé en plus, un renard, ou une marque dans une
// autre zone. L'app donne seule les primes sans choix (nombre orange, 6 violet, croix verte) ; une croix jaune ou
// bleue, et la prime « croix ou 6 » de la manche 4, attendent que le joueur les place (feuille.primes).
// Égalité : le meilleur score sur une seule zone, sinon victoire partagée.
// Décision de Yanis (12 décembre 2026) : la feuille entière dans l'app, chaque joueur coche ses cases.
//
// Détail enregistré : { manche: 2, feuilles: { p1: { jaune: [0, 1], bleu: [6, 7], vert: 3, orange: [4, 3], violet: [2],
//   relances: 1, plus: 0, primes: ['xB'] } } }. « jaune » : les positions cochées (0 à 15, ligne par ligne) ;
// « relances » et « plus » : celles qui ont été utilisées ; « primes » : les marques gagnées qui restent à placer.
import { classer } from '../socle/classement.js';

export const ZONES = ['jaune', 'bleu', 'vert', 'orange', 'violet'];
// null : case déjà cochée à l'impression.
export const GRILLE_JAUNE = [3, 6, 5, null, 2, 1, null, 5, 1, null, 2, 4, null, 3, 4, 6];
export const COLONNES_JAUNE = [10, 14, 16, 20];
export const PRIMES_RANGS_JAUNE = ['xB', 'o4', 'xG', 'renard'];
export const DIAGONALE_JAUNE = [0, 5, 10, 15];
// null : l'emplacement du rappel « dé bleu + dé blanc ».
export const GRILLE_BLEUE = [null, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const BAREME_BLEU = [0, 1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56];
export const PRIMES_RANGS_BLEU = ['o5', 'xJ', 'renard'];
export const PRIMES_COLONNES_BLEU = ['relance', 'xG', 'v6', 'plus'];
export const SEUILS_VERTS = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 6];
export const BAREME_VERT = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66];
export const PRIMES_VERTES = { 4: 'plus', 6: 'xB', 7: 'renard', 9: 'v6', 10: 'relance' };
export const FOIS_ORANGE = { 4: 2, 7: 2, 9: 2, 11: 3 };
export const PRIMES_ORANGE = { 3: 'relance', 5: 'xJ', 6: 'plus', 8: 'renard', 10: 'v6' };
export const PRIMES_VIOLETTES = { 3: 'relance', 4: 'xB', 5: 'plus', 6: 'xJ', 7: 'renard', 8: 'relance', 9: 'xG', 10: 'o6', 11: 'plus' };
export const PRIMES_MANCHES = { 1: 'relance', 2: 'plus', 3: 'relance', 4: 'x6' };
export const CASES = 11;   // longueur des rangées verte, orange et violette
export const PISTE = 7;    // ronds des pistes de relances et de dés en plus
// Primes à placer par le joueur : croix jaune, croix bleue, croix ou 6 au choix.
export const A_PLACER = ['xJ', 'xB', 'x6'];
export const NOMS_PRIMES = {
  relance: 'une relance', plus: 'un dé en plus', renard: 'un renard', xJ: 'une croix jaune à placer', xB: 'une croix bleue à placer', xG: 'une croix verte',
  o4: 'un 4 orange', o5: 'un 5 orange', o6: 'un 6 orange', v6: 'un 6 violet', x6: 'une croix ou un 6, au choix',
};

const idsDe = (partie) => partie.participants.map((p) => p.id);
const liste = (x) => (Array.isArray(x) ? x : []);
const entier = (x, max) => (Number.isInteger(x) ? Math.max(0, Math.min(max, x)) : 0);
const de = (x) => Number.isInteger(x) && x >= 1 && x <= 6;
const colonneBleue = (c) => GRILLE_BLEUE.filter((s, i) => s !== null && i % 4 === c);
const rangBleu = (r) => GRILLE_BLEUE.slice(4 * r, 4 * r + 4).filter((s) => s !== null);

export const nbManches = (nbJoueurs) => (nbJoueurs >= 4 ? 4 : nbJoueurs === 3 ? 5 : 6);

// Feuille remise en forme : listes et nombres sûrs, quoi qu'on ait enregistré.
export function feuilleDe(detail, idJoueur) {
  const f = detail?.feuilles?.[idJoueur] ?? {};
  return {
    jaune: [...new Set(liste(f.jaune).filter((i) => Number.isInteger(i) && GRILLE_JAUNE[i] != null))],
    bleu: [...new Set(liste(f.bleu).filter((s) => GRILLE_BLEUE.includes(s) && s !== null))],
    vert: entier(f.vert, CASES),
    orange: liste(f.orange).filter(de).slice(0, CASES),
    violet: liste(f.violet).filter(de).slice(0, CASES),
    relances: entier(f.relances, PISTE),
    plus: entier(f.plus, PISTE),
    primes: liste(f.primes).filter((p) => A_PLACER.includes(p)),
  };
}

const jauneCochee = (f, i) => GRILLE_JAUNE[i] === null || f.jaune.includes(i);

// Toutes les primes gagnées par une feuille à la manche donnée : { 'jaune:rang:0': 'xB', 'manche:1': 'relance', … }.
export function primesGagnees(f, manche = 1) {
  const p = {};
  for (let r = 0; r < 4; r += 1) if ([0, 1, 2, 3].every((c) => jauneCochee(f, 4 * r + c))) p[`jaune:rang:${r}`] = PRIMES_RANGS_JAUNE[r];
  if (DIAGONALE_JAUNE.every((i) => jauneCochee(f, i))) p['jaune:diagonale'] = 'plus';
  for (let r = 0; r < 3; r += 1) if (rangBleu(r).every((s) => f.bleu.includes(s))) p[`bleu:rang:${r}`] = PRIMES_RANGS_BLEU[r];
  for (let c = 0; c < 4; c += 1) if (colonneBleue(c).every((s) => f.bleu.includes(s))) p[`bleu:colonne:${c}`] = PRIMES_COLONNES_BLEU[c];
  for (const [n, prime] of Object.entries(PRIMES_VERTES)) if (f.vert >= Number(n)) p[`vert:${n}`] = prime;
  for (const [n, prime] of Object.entries(PRIMES_ORANGE)) if (f.orange.length >= Number(n)) p[`orange:${n}`] = prime;
  for (const [n, prime] of Object.entries(PRIMES_VIOLETTES)) if (f.violet.length >= Number(n)) p[`violet:${n}`] = prime;
  for (const [n, prime] of Object.entries(PRIMES_MANCHES)) if (manche >= Number(n)) p[`manche:${n}`] = prime;
  return p;
}
const compte = (f, manche, genre) => Object.values(primesGagnees(f, manche)).filter((g) => g === genre).length;

// Un dé violet doit dépasser le précédent, sauf après un 6.
export const violetPermis = (f, valeur) => de(valeur) && f.violet.length < CASES && (!f.violet.length || f.violet.at(-1) === 6 || valeur > f.violet.at(-1));

// Applique les primes nouvellement gagnées, en chaîne : celles sans choix sont inscrites, les autres mises en attente.
// « connues » : les primes déjà gagnées avant le coup. Rend la liste des genres gagnés, pour l'annoncer.
function enchainer(f, manche, connues) {
  const gagnees = [];
  const vues = new Set(Object.keys(connues));
  for (let tour = 0; tour < 40; tour += 1) {
    const nouvelles = Object.entries(primesGagnees(f, manche)).filter(([cle]) => !vues.has(cle));
    if (!nouvelles.length) break;
    for (const [cle, genre] of nouvelles) {
      vues.add(cle);
      gagnees.push(genre);
      if (genre === 'xG') { if (f.vert < CASES) f.vert += 1; }
      else if (genre === 'v6') { if (f.violet.length < CASES) f.violet.push(6); }
      else if (/^o[456]$/.test(genre)) { if (f.orange.length < CASES) f.orange.push(Number(genre[1])); }
      else if (A_PLACER.includes(genre)) f.primes.push(genre);
    }
  }
  return gagnees;
}

export const tresFute = {
  id: 'tres-fute',
  nom: 'Très Futé !',
  joueurs: [1, 4],

  depart: () => ({ manche: 1, feuilles: {} }),
  manche: (detail) => (Number.isInteger(detail?.manche) && detail.manche >= 1 ? Math.min(6, detail.manche) : 1),
  feuille: feuilleDe,

  // Inscrit une marque : { zone: 'jaune', i } | { zone: 'bleu', somme } | { zone: 'vert' } | { zone: 'orange' | 'violet', de }.
  // Rend { detail, primes } (les genres de primes gagnées par ce coup), ou null si la marque est impossible.
  marquer(detail, idJoueur, coup) {
    const manche = this.manche(detail);
    const f = feuilleDe(detail, idJoueur);
    const connues = primesGagnees(f, manche);
    if (coup.zone === 'jaune') { if (GRILLE_JAUNE[coup.i] == null || f.jaune.includes(coup.i)) return null; f.jaune.push(coup.i); }
    else if (coup.zone === 'bleu') { if (coup.somme == null || !GRILLE_BLEUE.includes(coup.somme) || f.bleu.includes(coup.somme)) return null; f.bleu.push(coup.somme); }
    else if (coup.zone === 'vert') { if (f.vert >= CASES) return null; f.vert += 1; }
    else if (coup.zone === 'orange') { if (!de(coup.de) || f.orange.length >= CASES) return null; f.orange.push(coup.de); }
    else if (coup.zone === 'violet') { if (!violetPermis(f, coup.de)) return null; f.violet.push(coup.de); }
    else return null;
    // La marque honore une prime en attente : celle de sa zone d'abord, sinon « croix ou 6 ».
    const propre = { jaune: 'xJ', bleu: 'xB' }[coup.zone];
    const libre = coup.zone === 'jaune' || coup.zone === 'bleu' || coup.zone === 'vert' || coup.de === 6;
    const i = f.primes.includes(propre) ? f.primes.indexOf(propre) : libre ? f.primes.indexOf('x6') : -1;
    if (i >= 0) f.primes.splice(i, 1);
    const primes = enchainer(f, manche, connues);
    return { detail: { ...detail, manche, feuilles: { ...(detail.feuilles ?? {}), [idJoueur]: f } }, primes };
  },

  // Retire une marque : une case jaune ou bleue, ou la dernière case d'une rangée. Les primes déjà inscrites restent.
  retirer(detail, idJoueur, coup) {
    const f = feuilleDe(detail, idJoueur);
    if (coup.zone === 'jaune') { if (!f.jaune.includes(coup.i)) return null; f.jaune = f.jaune.filter((i) => i !== coup.i); }
    else if (coup.zone === 'bleu') { if (!f.bleu.includes(coup.somme)) return null; f.bleu = f.bleu.filter((s) => s !== coup.somme); }
    else if (coup.zone === 'vert') { if (!f.vert) return null; f.vert -= 1; }
    else if (coup.zone === 'orange' || coup.zone === 'violet') { if (!f[coup.zone].length) return null; f[coup.zone].pop(); }
    else return null;
    return { ...detail, feuilles: { ...(detail.feuilles ?? {}), [idJoueur]: f } };
  },
  // Abandonne une prime en attente (le joueur l'a placée autrement, ou n'en veut pas).
  oublierPrime(detail, idJoueur, position) {
    const f = feuilleDe(detail, idJoueur);
    if (position < 0 || position >= f.primes.length) return null;
    f.primes.splice(position, 1);
    return { ...detail, feuilles: { ...(detail.feuilles ?? {}), [idJoueur]: f } };
  },

  // Relances et dés en plus : { gagnes, utilises, restants }.
  piste(detail, idJoueur, genre) {
    const f = feuilleDe(detail, idJoueur);
    const gagnes = Math.min(PISTE, compte(f, this.manche(detail), genre === 'relances' ? 'relance' : 'plus'));
    const utilises = Math.min(gagnes, f[genre]);
    return { gagnes, utilises, restants: gagnes - utilises };
  },
  // Utilise une relance ou un dé en plus (delta = 1), ou en rend un (delta = -1). Rend null si c'est impossible.
  utiliser(detail, idJoueur, genre, delta = 1) {
    const { gagnes, utilises } = this.piste(detail, idJoueur, genre);
    const n = utilises + delta;
    if (n < 0 || n > gagnes) return null;
    return { ...detail, feuilles: { ...(detail.feuilles ?? {}), [idJoueur]: { ...feuilleDe(detail, idJoueur), [genre]: n } } };
  },

  nbManches: (partie) => nbManches(partie.participants.length),
  derniereManche(partie) { return this.manche(partie.detail) >= this.nbManches(partie); },
  // Passe à la manche suivante : chaque joueur reçoit la prime de début de manche. Rend { detail, prime }, ou null à la dernière.
  mancheSuivante(partie) {
    if (this.derniereManche(partie)) return null;
    const avant = this.manche(partie.detail);
    const manche = avant + 1;
    const feuilles = { ...(partie.detail.feuilles ?? {}) };
    for (const idJoueur of idsDe(partie)) {
      const f = feuilleDe(partie.detail, idJoueur);
      enchainer(f, manche, primesGagnees(f, avant));
      feuilles[idJoueur] = f;
    }
    return { detail: { ...partie.detail, manche, feuilles }, prime: PRIMES_MANCHES[manche] ?? null };
  },

  // { jaune, bleu, vert, orange, violet, renards (nombre), renard (points des renards), total }
  decompte(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const d = {
      jaune: COLONNES_JAUNE.reduce((s, pts, c) => s + ([0, 1, 2, 3].every((r) => jauneCochee(f, 4 * r + c)) ? pts : 0), 0),
      bleu: BAREME_BLEU[f.bleu.length],
      vert: BAREME_VERT[f.vert],
      orange: f.orange.reduce((s, v, i) => s + v * (FOIS_ORANGE[i + 1] ?? 1), 0),
      violet: f.violet.reduce((s, v) => s + v, 0),
    };
    d.renards = compte(f, this.manche(detail), 'renard');
    d.renard = d.renards * Math.min(...ZONES.map((z) => d[z]));
    d.total = ZONES.reduce((s, z) => s + d[z], 0) + d.renard;
    return d;
  },
  total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },
  blocage: () => null,

  resultat(partie) {
    const scores = this.totaux(partie);
    // Égalité : le meilleur score sur une seule zone.
    const meilleure = Object.fromEntries(idsDe(partie).map((idJoueur) => { const d = this.decompte(partie.detail, idJoueur); return [idJoueur, Math.max(...ZONES.map((z) => d[z]))]; }));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', meilleure);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque joueur coche sa propre feuille : le téléphone passe de main en main. 4 manches à 4 joueurs, 5 à 3, 6 à 1 ou 2.',
    'Jaune : chaque colonne complète vaut 10, 14, 16 ou 20 points. Bleu : 1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56 points de 1 à 11 croix.',
    'Vert : 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66 points selon le nombre de cases. Orange : la somme des nombres, doublés ou triplés sur les cases ×2 et ×3. Violet : la somme des nombres, chacun plus grand que le précédent, sauf après un 6.',
    'Chaque renard vaut le score de ta zone la plus faible.',
    'L’app inscrit seule les primes sans choix (nombre orange, 6 violet, croix verte, relance, dé en plus, renard). Une croix jaune ou bleue gagnée reste affichée tant que tu ne l’as pas placée.',
    'Le plus grand total gagne. À égalité, le meilleur score sur une seule zone départage ; sinon la victoire est partagée.',
  ],
};
