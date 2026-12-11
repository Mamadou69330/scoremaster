// Jeux de plis à paris (Skull King, Wizard) : ce que leurs deux règles ont en commun. Fonctions pures, sans affichage.
//
// À chaque manche, chacun parie un nombre de plis, puis on note les plis gagnés. La manche n se joue à n cartes :
// le total des plis gagnés est donc toujours le nombre de cartes de la manche, ce qui permet de contrôler la saisie.
//
// Détail enregistré : { manches: [{ paris: { p1: 2 }, plis: { p1: 2 }, bonus?: { p1: { … } } }, …] }.
// La dernière manche est celle en cours ; elle peut être vide.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
export const idsDe = (partie) => partie.participants.map((p) => p.id);
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// « regle » : { id, nom, joueurs, nbManches(nbParticipants), points({ pari, plis, cartes, bonus }), mancheVide(), rappel }.
export function jeuDePlis(regle) {
  const vide = (manche) => !Object.values(manche.paris ?? {}).some(saisi) && !Object.values(manche.plis ?? {}).some(saisi);
  return {
    ...regle,

    depart: () => ({ manches: [regle.mancheVide()] }),
    nouvelleManche: () => regle.mancheVide(),

    // Nombre de cartes (donc de plis) de la manche de rang m (0 pour la première).
    cartes: (m) => m + 1,
    nbManches: (partie) => regle.nbManches(partie.participants.length),

    // Ce qui manque à une manche : paris et plis non saisis, plis déjà notés, et écart au nombre de cartes
    // (null tant que tous les plis ne sont pas saisis).
    etatManche(manche, ids, cartes) {
      const paris = ids.filter((id) => !saisi(manche.paris?.[id])).length;
      const plis = ids.filter((id) => !saisi(manche.plis?.[id])).length;
      const pris = ids.reduce((n, id) => n + (saisi(manche.plis?.[id]) ? manche.plis[id] : 0), 0);
      return { paris, plis, pris, ecart: plis ? null : pris - cartes };
    },

    // Total des paris déjà annoncés (« Paris : 3 pour 6 plis »).
    annonces: (manche, ids) => ids.reduce((n, id) => n + (saisi(manche.paris?.[id]) ? manche.paris[id] : 0), 0),

    // Points de chaque joueur qui a son pari et ses plis ; « tenus » : son pari est-il tenu.
    manche(manche, ids, cartes) {
      const points = {};
      const tenus = {};
      for (const id of ids) {
        const pari = manche.paris?.[id];
        const plis = manche.plis?.[id];
        if (!saisi(pari) || !saisi(plis)) continue;
        points[id] = regle.points({ pari, plis, cartes, bonus: manche.bonus?.[id] });
        tenus[id] = pari === plis;
      }
      return { points, tenus, complet: ids.every((id) => id in points) };
    },

    totaux(partie) {
      const ids = idsDe(partie);
      const totaux = Object.fromEntries(ids.map((id) => [id, 0]));
      partie.detail.manches.forEach((manche, m) => {
        for (const [id, v] of Object.entries(this.manche(manche, ids, this.cartes(m)).points)) totaux[id] += v;
      });
      return totaux;
    },

    // Manches qui comptent : toutes, sauf une dernière manche encore vide.
    jouees(partie) {
      const manches = partie.detail.manches ?? [];
      return manches.length && vide(manches[manches.length - 1]) ? manches.slice(0, -1) : manches;
    },

    // Message si la manche de rang m n'est pas complète, sinon null.
    blocageManche(manche, ids, m) {
      const cartes = this.cartes(m);
      const e = this.etatManche(manche, ids, cartes);
      if (e.paris) return e.paris > 1 ? `Il manque ${e.paris} paris à la manche ${m + 1}.` : `Il manque un pari à la manche ${m + 1}.`;
      if (e.plis) return e.plis > 1 ? `Il manque ${e.plis} nombres de plis à la manche ${m + 1}.` : `Il manque les plis d’un joueur à la manche ${m + 1}.`;
      if (e.ecart) return `Manche ${m + 1} : ${pluriel(e.pris, 'pli')} ${e.pris > 1 ? 'saisis' : 'saisi'} pour ${pluriel(cartes, 'carte')}. Le total doit faire ${cartes}.`;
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

    // Vrai quand la dernière manche prévue est jouée et complète.
    finie(partie) {
      return this.blocage(partie) === null && this.jouees(partie).length >= this.nbManches(partie);
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = this.totaux({ ...partie, detail: { manches: this.jouees(partie) } });
      const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut');
      return { scores, rangs, vainqueurs };
    },
  };
}
