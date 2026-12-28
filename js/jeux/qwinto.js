// Qwinto : logique de score. Fonctions pures, testées dans tests/feuilles.test.js ; l'écran est js/ecrans/qwinto.js.
//
// Règle lue le 28 décembre 2026 (texte sur rulespal.com, dessins de la feuille sur ultraboardgames.com).
// La feuille : trois rangées de neuf cases (orange, jaune, violette), décalées d'une colonne l'une par rapport à l'autre
// et trouées d'une case manquante chacune. Douze colonnes en tout ; cinq d'entre elles ont trois cases, et l'une de ces
// trois cases est un pentagone.
// - On lance un, deux ou trois dés (une relance de tous les dés permise) ; chacun peut inscrire la somme dans une case
//   d'une rangée de la couleur d'un des dés lancés. Le lanceur qui n'inscrit rien note un lancer raté.
// - Dans une rangée, les nombres montent de gauche à droite, sans doublon ; les cases se remplissent dans l'ordre qu'on veut.
// - Dans une colonne (de deux ou de trois cases), pas deux fois le même nombre.
// - Rangée incomplète : 1 point par nombre. Rangée pleine : son nombre de droite.
// - Colonne de trois cases pleine : le nombre de son pentagone. Lancer raté : 5 points de moins.
// - Fin : un joueur a deux rangées pleines, ou note son quatrième lancer raté. La règle ne donne pas de départage :
//   à égalité, la victoire est partagée.
// La feuille entière est dans l'app, comme à Qwixx et à Très Futé ! (décision de Yanis du 12 décembre 2026 pour ces deux jeux).
//
// Détail enregistré : { feuilles: { p1: { orange: { 4: 5, 8: 10 }, jaune: { 2: 2 }, violet: {}, rates: 1 } } } ;
// la clé d'un nombre est sa colonne, de 1 à 12.
import { classer } from '../socle/classement.js';

export const NB_COLONNES = 12;
export const RANGEES_QWINTO = [
  { id: 'orange', nom: 'Orange', feminin: 'orange', colonnes: [3, 4, 5, 7, 8, 9, 10, 11, 12] },
  { id: 'jaune', nom: 'Jaune', feminin: 'jaune', colonnes: [2, 3, 4, 5, 6, 8, 9, 10, 11] },
  { id: 'violet', nom: 'Violet', feminin: 'violette', colonnes: [1, 2, 3, 4, 6, 7, 8, 9, 10] },
];
// Les cinq colonnes de trois cases, de gauche à droite, et la rangée qui porte le pentagone de chacune.
export const COLONNES_BONUS = [
  { colonne: 3, rangee: 'violet' }, { colonne: 4, rangee: 'orange' }, { colonne: 8, rangee: 'orange' }, { colonne: 9, rangee: 'jaune' }, { colonne: 10, rangee: 'violet' },
];
export const RATES_MAX = 4;
export const SOMME_MAX = 18; // trois dés

const idsDe = (partie) => partie.participants.map((p) => p.id);
const rangeeDe = (idRangee) => RANGEES_QWINTO.find((r) => r.id === idRangee) ?? null;
const somme = (n) => Number.isInteger(n) && n >= 1 && n <= SOMME_MAX;

// Feuille remise en forme : pour chaque rangée, ses seuls nombres valables, rangés par colonne.
function feuilleDe(detail, idJoueur) {
  const f = detail?.feuilles?.[idJoueur] ?? {};
  const propre = { rates: Number.isInteger(f.rates) ? Math.max(0, Math.min(RATES_MAX, f.rates)) : 0 };
  for (const r of RANGEES_QWINTO) {
    const lue = f[r.id] && typeof f[r.id] === 'object' ? f[r.id] : {};
    propre[r.id] = Object.fromEntries(r.colonnes.filter((c) => somme(lue[c])).map((c) => [c, lue[c]]));
  }
  return propre;
}
const avec = (detail, idJoueur, f) => ({ ...detail, feuilles: { ...(detail?.feuilles ?? {}), [idJoueur]: f } });

export const qwinto = {
  id: 'qwinto',
  nom: 'Qwinto',
  joueurs: [2, 6],

  depart: () => ({ feuilles: {} }),
  feuille: feuilleDe,
  nombre(detail, idJoueur, idRangee, colonne) { return feuilleDe(detail, idJoueur)[idRangee]?.[colonne] ?? null; },
  rates(detail, idJoueur) { return feuilleDe(detail, idJoueur).rates; },
  // La case est-elle le pentagone de sa colonne ?
  bonusDe: (idRangee, colonne) => COLONNES_BONUS.some((b) => b.rangee === idRangee && b.colonne === colonne),

  // Pourquoi ce nombre n'entre pas dans cette case : 'case' (pas de case ici), 'nombre' (hors de 1 à 18),
  // 'rangee' (l'ordre de la rangée), 'colonne' (déjà dans la colonne) ; null s'il entre.
  // Le nombre déjà inscrit dans la case ne compte pas : on peut le corriger.
  motif(detail, idJoueur, idRangee, colonne, n) {
    const r = rangeeDe(idRangee);
    if (!r || !r.colonnes.includes(colonne)) return 'case';
    if (!somme(n)) return 'nombre';
    const f = feuilleDe(detail, idJoueur);
    for (const [c, v] of Object.entries(f[r.id])) {
      const autre = Number(c);
      if (autre < colonne && v >= n) return 'rangee';
      if (autre > colonne && v <= n) return 'rangee';
    }
    if (RANGEES_QWINTO.some((x) => x.id !== r.id && f[x.id][colonne] === n)) return 'colonne';
    return null;
  },
  // Les nombres qui entrent dans cette case.
  permis(detail, idJoueur, idRangee, colonne) {
    return Array.from({ length: SOMME_MAX }, (_, i) => i + 1).filter((n) => this.motif(detail, idJoueur, idRangee, colonne, n) === null);
  },
  // Une case vide où plus aucun nombre n'entre : elle restera vide.
  perdue(detail, idJoueur, idRangee, colonne) {
    return Boolean(rangeeDe(idRangee)?.colonnes.includes(colonne)) && this.nombre(detail, idJoueur, idRangee, colonne) === null && !this.permis(detail, idJoueur, idRangee, colonne).length;
  },

  // Inscrit (ou corrige) un nombre. Rend le nouveau détail, ou null si le nombre n'entre pas.
  inscrire(detail, idJoueur, idRangee, colonne, n) {
    if (this.motif(detail, idJoueur, idRangee, colonne, n) !== null) return null;
    const f = feuilleDe(detail, idJoueur);
    return avec(detail, idJoueur, { ...f, [idRangee]: { ...f[idRangee], [colonne]: n } });
  },
  // Efface un nombre. Rend null si la case est vide.
  effacer(detail, idJoueur, idRangee, colonne) {
    const f = feuilleDe(detail, idJoueur);
    if (f[idRangee]?.[colonne] == null) return null;
    const reste = { ...f[idRangee] };
    delete reste[colonne];
    return avec(detail, idJoueur, { ...f, [idRangee]: reste });
  },
  // Fixe le nombre de lancers ratés d'un joueur (0 à 4).
  rater(detail, idJoueur, nb) {
    return avec(detail, idJoueur, { ...feuilleDe(detail, idJoueur), rates: Math.max(0, Math.min(RATES_MAX, Number.isInteger(nb) ? nb : 0)) });
  },

  complete(detail, idJoueur, idRangee) {
    const r = rangeeDe(idRangee);
    return Boolean(r) && Object.keys(feuilleDe(detail, idJoueur)[r.id]).length === r.colonnes.length;
  },
  // { orange, jaune, violet, bonus (les cinq colonnes, de gauche à droite), primes (leur somme), rates (points perdus), total }
  decompte(detail, idJoueur) {
    const f = feuilleDe(detail, idJoueur);
    const d = {};
    for (const r of RANGEES_QWINTO) {
      const nb = Object.keys(f[r.id]).length;
      d[r.id] = nb === r.colonnes.length ? f[r.id][r.colonnes.at(-1)] : nb;
    }
    d.bonus = COLONNES_BONUS.map((b) => (RANGEES_QWINTO.every((r) => f[r.id][b.colonne] != null) ? f[b.rangee][b.colonne] : 0));
    d.primes = d.bonus.reduce((s, v) => s + v, 0);
    d.rates = 5 * f.rates;
    d.total = RANGEES_QWINTO.reduce((s, r) => s + d[r.id], 0) + d.primes - d.rates;
    return d;
  },
  total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },

  // Pourquoi la partie est finie : 'rangees' (deux rangées pleines chez un joueur), 'rates' (un quatrième lancer raté), ou null.
  fin(partie) {
    const ids = idsDe(partie);
    if (ids.some((idJoueur) => RANGEES_QWINTO.filter((r) => this.complete(partie.detail, idJoueur, r.id)).length >= 2)) return 'rangees';
    if (ids.some((idJoueur) => this.rates(partie.detail, idJoueur) >= RATES_MAX)) return 'rates';
    return null;
  },
  blocage: () => null,

  resultat(partie) {
    const scores = this.totaux(partie);
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut');
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque joueur remplit sa propre feuille : le téléphone passe de main en main. On touche une case, puis la somme des dés.',
    'La somme va dans une rangée de la couleur d’un des dés lancés. Dans une rangée, les nombres montent de gauche à droite, sans doublon ; dans une colonne, jamais deux fois le même nombre.',
    'Le lanceur qui n’inscrit rien coche un lancer raté : 5 points de moins. Les autres joueurs n’en cochent jamais.',
    'Rangée incomplète : 1 point par nombre inscrit. Rangée pleine : son nombre de droite, le plus grand.',
    'Colonne de trois cases pleine : le nombre inscrit dans son pentagone.',
    'La partie s’arrête quand un joueur a deux rangées pleines, ou coche son quatrième lancer raté. Le plus grand total gagne ; la règle ne prévoit pas de départage, la victoire est partagée.',
  ],
};
