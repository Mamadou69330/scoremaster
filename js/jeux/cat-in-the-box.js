// Cat in the Box – logique de score. Fonctions pures, testées dans tests/lot-a.test.js ; l'écran est js/ecrans/cat-in-the-box.js.
//
// Règle (édition Deluxe, vérifiée sur la règle de l'éditeur, voir le journal de bord) : 2 à 5 joueurs, autant de manches
// que de joueurs. Chacun parie son nombre de plis : 1, 2 ou 3 à quatre et cinq joueurs ; 1, 3 ou 4 à trois joueurs.
// 1 point par pli gagné. Pari tenu : en bonus, la taille du plus grand groupe de ses jetons qui se touchent sur le plateau.
// Le joueur qui provoque un paradoxe perd 1 point par pli gagné et n'a pas de bonus ; les autres comptent normalement.
// À deux joueurs : pas de pari, le bonus va à qui gagne 4 plis ou moins.
// Égalité : gagne celui qui a marqué le plus à la dernière manche ; sinon la victoire est partagée.
//
// Détail enregistré : { manches: [{ paris: { p1: 2 }, plis: { p1: 2 }, groupes: { p1: 4 }, paradoxe: 'p2' | null }, …] }.
// La dernière manche est celle en cours ; elle peut être vide.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const PLIS_SANS_PARI = 4; // à deux joueurs : bonus pour 4 plis ou moins
const vide = (manche) => !manche.paradoxe && ![manche.paris, manche.plis, manche.groupes].some((t) => Object.values(t ?? {}).some(saisi));

export const catInTheBox = {
  id: 'cat-in-the-box',
  nom: 'Cat in the Box',
  joueurs: [2, 5],

  depart: () => ({ manches: [catInTheBox.nouvelleManche()] }),
  nouvelleManche: () => ({ paris: {}, plis: {}, groupes: {}, paradoxe: null }),
  nbManches: (partie) => partie.participants.length,

  // Paris que le plateau de joueur propose, selon la tablée. À deux joueurs, on ne parie pas.
  parisPermis: (nb) => (nb <= 2 ? [] : nb === 3 ? [1, 3, 4] : [1, 2, 3]),
  // Borne large du total des plis d'une manche (les cartes d'une main, moins celle qu'on garde) : sert à repérer une faute de frappe.
  plisMax: (nb) => (nb >= 5 ? 8 : 9),

  // Une manche : points de chaque joueur dont les plis sont saisis ; son état (« tenu », « manque », « paradoxe ») ;
  // « attendus » : joueurs qui ont droit au bonus et dont le groupe n'est pas encore saisi.
  manche(manche, ids) {
    const permis = this.parisPermis(ids.length);
    const points = {};
    const etats = {};
    const attendus = [];
    let complet = true;
    for (const id of ids) {
      const plis = manche.plis?.[id];
      const pari = manche.paris?.[id];
      if (!saisi(plis) || (permis.length && !saisi(pari))) { complet = false; continue; }
      if (manche.paradoxe === id) { points[id] = -plis; etats[id] = 'paradoxe'; continue; }
      const tenu = permis.length ? pari === plis : plis <= PLIS_SANS_PARI;
      etats[id] = tenu ? 'tenu' : 'manque';
      const groupe = manche.groupes?.[id];
      if (tenu && !saisi(groupe)) { attendus.push(id); complet = false; }
      points[id] = plis + (tenu && saisi(groupe) ? groupe : 0);
    }
    return { points, etats, attendus, complet };
  },

  totaux(partie) {
    const ids = idsDe(partie);
    const totaux = Object.fromEntries(ids.map((id) => [id, 0]));
    for (const m of partie.detail.manches) for (const [id, v] of Object.entries(this.manche(m, ids).points)) totaux[id] += v;
    return totaux;
  },

  // Manches qui comptent : toutes, sauf une dernière manche encore vide.
  jouees(partie) {
    const manches = partie.detail.manches ?? [];
    return manches.length && vide(manches[manches.length - 1]) ? manches.slice(0, -1) : manches;
  },

  // Message si la manche de rang m n'est pas complète, sinon null.
  blocageManche(manche, ids, m) {
    const permis = this.parisPermis(ids.length);
    if (permis.length) {
      const sans = ids.filter((id) => !saisi(manche.paris?.[id])).length;
      if (sans) return sans > 1 ? `Il manque ${sans} paris à la manche ${m + 1}.` : `Il manque un pari à la manche ${m + 1}.`;
      const faux = ids.map((id) => manche.paris[id]).find((pari) => !permis.includes(pari));
      if (faux !== undefined) return `À ${ids.length} joueurs, le pari de ${faux} n’existe pas (manche ${m + 1}).`;
    }
    const sansPlis = ids.filter((id) => !saisi(manche.plis?.[id])).length;
    if (sansPlis) return sansPlis > 1 ? `Il manque ${sansPlis} nombres de plis à la manche ${m + 1}.` : `Il manque les plis d’un joueur à la manche ${m + 1}.`;
    const pris = ids.reduce((n, id) => n + manche.plis[id], 0);
    const max = this.plisMax(ids.length);
    if (pris > max) return `Manche ${m + 1} : ${pris} plis saisis, ${max} au plus à ${ids.length} joueurs.`;
    const attendus = this.manche(manche, ids).attendus.length;
    if (attendus) return attendus > 1 ? `Il manque ${attendus} groupes à la manche ${m + 1} : le bonus des paris tenus.` : `Il manque un groupe à la manche ${m + 1} : le bonus du pari tenu.`;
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

  // Vrai quand la dernière manche prévue (une par joueur) est jouée et complète.
  finie(partie) {
    return this.blocage(partie) === null && this.jouees(partie).length >= this.nbManches(partie);
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const jouees = this.jouees(partie);
    const scores = this.totaux({ ...partie, detail: { manches: jouees } });
    const derniere = this.manche(jouees[jouees.length - 1], idsDe(partie)).points;
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', derniere);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'On joue autant de manches qu’il y a de joueurs. Avant chaque manche, chacun parie son nombre de plis : 1, 2 ou 3 à quatre et cinq joueurs ; 1, 3 ou 4 à trois joueurs.',
    'Chaque pli gagné vaut 1 point.',
    'Pari tenu : on ajoute la taille de son plus grand groupe de jetons qui se touchent par un côté sur le plateau. En diagonale, ça ne compte pas.',
    'Le joueur qui provoque un paradoxe arrête la manche : il perd 1 point par pli gagné et n’a pas de bonus. Les autres comptent normalement.',
    'À deux joueurs, on ne parie pas : le bonus du groupe va à qui gagne 4 plis ou moins.',
    'Le plus grand total gagne. À égalité, gagne celui qui a marqué le plus à la dernière manche ; sinon la victoire est partagée.',
  ],
};
