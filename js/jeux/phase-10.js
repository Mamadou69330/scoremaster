// Phase 10 – logique de score. Fonctions pures, testées dans tests/lot-c.test.js ; l'écran est js/ecrans/phase-10.js.
//
// Règle (règle Mattel, vérifiée, voir le journal de bord ; règle classique seule : décision de Yanis, 11 décembre 2026) :
// 2 à 6 joueurs. Chacun doit réussir dix phases, dans l'ordre. À chaque manche, qui réussit sa phase passe à la
// suivante ; les autres la refont. La manche finit quand un joueur pose toutes ses cartes : il marque 0.
// Les autres marquent les cartes restées en main : 5 points de 1 à 9, 10 points de 10 à 12, 15 pour un Passer,
// 25 pour un Joker. La partie finit à la manche où un joueur réussit la phase 10 ; s'ils sont plusieurs, le moins
// de points gagne. Encore à égalité : victoire partagée (choix accepté par Yanis, la règle faisant rejouer la phase).
// Terminée avant, la partie classe par phases réussies, puis par points.
//
// Détail enregistré : { manches: [{ reussies: { p1: true }, mains: { p2: { petites: 2, grandes: 0, passer: 0, joker: 1 } } }, …] }.
// La dernière manche est celle en cours ; elle peut être vide. Une main sans carte est une main vide.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const PHASES_10 = [
  '2 séries de 3', '1 série de 3 + 1 suite de 4', '1 série de 4 + 1 suite de 4', '1 suite de 7', '1 suite de 8',
  '1 suite de 9', '2 séries de 4', '7 cartes de la même couleur', '1 série de 5 + 1 série de 2', '1 série de 5 + 1 série de 3',
];
export const CARTES_PHASE10 = [
  { id: 'petites', nom: '1 à 9', points: 5 }, { id: 'grandes', nom: '10 à 12', points: 10 },
  { id: 'passer', nom: 'Passer', points: 15 }, { id: 'joker', nom: 'Joker', points: 25 },
];
export const MAIN_MAX_PHASE10 = 10; // une main compte dix cartes
const DERNIERE = PHASES_10.length;
const saisi = (x) => typeof x === 'number' && Number.isFinite(x) && x > 0;
const idsDe = (partie) => partie.participants.map((p) => p.id);

export const phase10 = {
  id: 'phase-10',
  nom: 'Phase 10',
  joueurs: [2, 6],

  depart: () => ({ manches: [phase10.nouvelleManche()] }),
  nouvelleManche: () => ({ reussies: {}, mains: {} }),

  nbCartes: (main) => CARTES_PHASE10.reduce((n, c) => n + (saisi(main?.[c.id]) ? main[c.id] : 0), 0),
  pointsMain: (main) => CARTES_PHASE10.reduce((n, c) => n + (saisi(main?.[c.id]) ? main[c.id] * c.points : 0), 0),

  // Une manche : points de chaque joueur, et les joueurs dont la main est vide.
  manche(manche, ids) {
    const points = Object.fromEntries(ids.map((id) => [id, this.pointsMain(manche.mains?.[id])]));
    return { points, vides: ids.filter((id) => this.nbCartes(manche.mains?.[id]) === 0) };
  },
  // Le joueur qui a vidé sa main, quand il est seul dans ce cas ; sinon null.
  videDe(manche, ids) {
    const vides = this.manche(manche, ids).vides;
    return vides.length === 1 ? vides[0] : null;
  },
  mancheVide(manche, ids) { return !ids.some((id) => manche.reussies?.[id] || this.nbCartes(manche.mains?.[id]) > 0); },

  // Manches qui comptent : toutes, sauf une dernière manche encore vide.
  jouees(partie) {
    const manches = partie.detail.manches ?? [];
    return manches.length && this.mancheVide(manches[manches.length - 1], idsDe(partie)) ? manches.slice(0, -1) : manches;
  },

  // Nombre de phases réussies par chacun dans les m premières manches (toutes les manches jouées par défaut).
  reussies(partie, m = this.jouees(partie).length) {
    const ids = idsDe(partie);
    const n = Object.fromEntries(ids.map((id) => [id, 0]));
    for (const manche of (partie.detail.manches ?? []).slice(0, m)) for (const id of ids) if (manche.reussies?.[id] && n[id] < DERNIERE) n[id] += 1;
    return n;
  },
  // Phase que chacun tente à la manche de rang m (par défaut : la manche en cours, la dernière du détail).
  phases(partie, m = Math.max(0, (partie.detail.manches ?? []).length - 1)) {
    const faites = this.reussies(partie, m);
    return Object.fromEntries(Object.entries(faites).map(([id, n]) => [id, Math.min(DERNIERE, n + 1)]));
  },

  totaux(partie) {
    const ids = idsDe(partie);
    const totaux = Object.fromEntries(ids.map((id) => [id, 0]));
    for (const m of partie.detail.manches ?? []) for (const [id, v] of Object.entries(this.manche(m, ids).points)) totaux[id] += v;
    return totaux;
  },

  // Message si la manche de rang m n'est pas complète, sinon null.
  blocageManche(manche, ids, m) {
    const vides = this.manche(manche, ids).vides;
    if (!vides.length) return `Manche ${m + 1} : personne n’a la main vide. La manche finit quand un joueur pose toutes ses cartes.`;
    if (vides.length > 1) {
      const manque = vides.length - 1;
      return manque > 1 ? `Manche ${m + 1} : il manque les cartes de ${manque} joueurs. Un seul joueur vide sa main.` : `Manche ${m + 1} : il manque les cartes d’un joueur. Un seul joueur vide sa main.`;
    }
    if (!manche.reussies?.[vides[0]]) return `Manche ${m + 1} : le joueur qui a vidé sa main a forcément réussi sa phase.`;
    return null;
  },

  // Message si la partie ne peut pas être terminée, sinon null.
  blocage(partie) {
    const ids = idsDe(partie);
    const jouees = this.jouees(partie);
    if (!jouees.length) return 'Aucune manche n’est encore saisie.';
    for (const [m, manche] of jouees.entries()) {
      const manque = this.blocageManche(manche, ids, m);
      if (manque) return manque;
    }
    return null;
  },

  // Vrai dès qu'un joueur a réussi la phase 10 et que toutes les manches jouées sont complètes.
  finie(partie) { return this.blocage(partie) === null && Object.values(this.reussies(partie)).some((n) => n >= DERNIERE); },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const jouees = { ...partie, detail: { manches: this.jouees(partie) } };
    const scores = this.totaux(jouees);
    const faites = this.reussies(jouees);
    // Le plus de phases réussies d'abord, puis le moins de points : un seul nombre pour le classement.
    const ordre = Object.fromEntries(Object.keys(scores).map((id) => [id, (DERNIERE - faites[id]) * 1_000_000 + scores[id]]));
    const { rangs, vainqueurs } = classer(partie.participants, ordre, 'bas');
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chacun doit réussir dix phases, dans l’ordre. Qui réussit sa phase dans une manche passe à la suivante ; les autres la refont.',
    'Les dix phases : 1) 2 séries de 3 ; 2) 1 série de 3 et 1 suite de 4 ; 3) 1 série de 4 et 1 suite de 4 ; 4) 1 suite de 7 ; 5) 1 suite de 8 ; 6) 1 suite de 9 ; 7) 2 séries de 4 ; 8) 7 cartes de la même couleur ; 9) 1 série de 5 et 1 série de 2 ; 10) 1 série de 5 et 1 série de 3.',
    'La manche finit quand un joueur pose toutes ses cartes : il marque 0. Les autres comptent les cartes restées en main : 5 points de 1 à 9, 10 points de 10 à 12, 15 points pour un Passer, 25 points pour un Joker.',
    'La partie finit à la manche où un joueur réussit la phase 10. S’ils sont plusieurs, celui qui a le moins de points gagne ; encore à égalité, la victoire est partagée.',
    'Si tu termines la partie avant, l’app classe par phases réussies, puis par points.',
  ],
};
