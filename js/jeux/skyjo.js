// Skyjo – logique de score. Fonctions pures, testées dans tests/jeux.test.js ; l'écran est js/ecrans/skyjo.js.
//
// Règle (vérifiée sur la règle de l'éditeur, voir le journal de bord) : plusieurs manches ; à chaque manche,
// chacun annonce le total de ses cartes ; celui qui a clos la manche voit son score doublé s'il est positif
// et qu'il n'est pas strictement le plus petit ; la partie s'arrête dès qu'un joueur atteint 100 points ;
// le plus petit total gagne. Égalité au total final : victoire partagée (la règle n'en dit rien).
//
// Détail enregistré : { manches: [{ scores: { p1: 12, … }, clos: 'p3' | null }, …] }.
// Les scores sont ceux que les joueurs annoncent, AVANT doublement : le doublement se recalcule.
// La dernière manche est celle en cours ; elle peut être vide.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const SEUIL = 100;
const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const vide = (manche) => !manche.clos && !Object.values(manche.scores ?? {}).some(saisi);

export const skyjo = {
  id: 'skyjo',
  nom: 'Skyjo',
  joueurs: [2, 8],

  depart: () => ({ manches: [{ scores: {}, clos: null }] }),

  // Points d'une manche une fois la règle de celui qui clôt appliquée.
  manche(manche, ids) {
    const s = manche.scores ?? {};
    const points = {};
    for (const id of ids) if (saisi(s[id])) points[id] = s[id];
    const complet = ids.every((id) => saisi(s[id]));
    let double = false;
    if (complet && ids.includes(manche.clos)) {
      const sien = s[manche.clos];
      const strictementPlusBas = ids.every((id) => id === manche.clos || s[id] > sien);
      if (sien > 0 && !strictementPlusBas) { points[manche.clos] = sien * 2; double = true; }
    }
    return { points, double, complet };
  },

  // Ce qui manque à une manche : nombre de scores, et « qui a clos ».
  etatManche(manche, ids) {
    return { scores: ids.filter((id) => !saisi(manche.scores?.[id])).length, clos: !ids.includes(manche.clos) };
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

  // Message si la partie ne peut pas être terminée, sinon null.
  blocage(partie) {
    const ids = idsDe(partie);
    const jouees = this.jouees(partie);
    if (!jouees.length) return 'Aucune manche n’est encore saisie.';
    for (const [i, m] of jouees.entries()) {
      const e = this.etatManche(m, ids);
      if (e.scores) return e.scores > 1 ? `Il manque ${e.scores} scores à la manche ${i + 1}.` : `Il manque un score à la manche ${i + 1}.`;
      if (e.clos) return `Indique qui a clos la manche ${i + 1}.`;
    }
    return null;
  },

  // Vrai dès que toutes les manches jouées sont complètes et qu'un total atteint 100.
  seuilAtteint(partie) {
    return this.blocage(partie) === null && Object.values(this.totaux(partie)).some((t) => t >= SEUIL);
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux({ ...partie, detail: { manches: this.jouees(partie) } });
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'bas');
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'À la fin de chaque manche, chacun additionne les cartes qui lui restent : c’est ce total qu’on saisit. Il peut être négatif.',
    'Une colonne de trois cartes identiques a été retirée pendant la manche : elle ne compte pas.',
    'Celui qui a clos la manche prend un risque : si son score est positif et qu’un autre joueur a fait aussi bien ou mieux, son score est doublé. L’app s’en charge.',
    'La partie s’arrête à la fin de la manche où un joueur atteint 100 points. Le plus petit total gagne ; à égalité, la victoire est partagée.',
  ],
};
