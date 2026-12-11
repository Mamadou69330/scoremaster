// Le Renard des Bois – logique de score. Fonctions pures, testées dans tests/lot-a.test.js ; l'écran est js/ecrans/renard-des-bois.js.
//
// Règle (vérifiée sur la règle française, voir le journal de bord) : 2 joueurs, 13 plis par manche.
// Points selon les plis gagnés : 0 à 3 plis, 6 points ; 4 plis, 1 ; 5 plis, 2 ; 6 plis, 3 ; 7 à 9 plis, 6 ; 10 plis et plus, 0.
// Plus 1 point par 7 ramassé dans ses plis (trois 7 dans le jeu ; un 7 resté dans la pioche ne rapporte rien).
// La partie s'arrête à la fin de la manche où un joueur atteint 21 points (16 en partie courte, 35 en partie longue).
// Égalité : gagne celui qui a marqué le plus à la dernière manche ; sinon la victoire est partagée.
//
// Détail enregistré : { seuil: 21, manches: [{ plis: 8 | null, sept: { cloche: 'p1' | 'p2' | null, cle: …, lune: … } }, …] }.
// « plis » est le nombre de plis du premier joueur de la table ; le second a le reste des 13.
// La dernière manche est celle en cours ; elle peut être vide.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const PLIS_RENARD = 13;
export const SEPT = ['cloche', 'cle', 'lune']; // les trois couleurs du jeu
export const SEUILS_RENARD = [16, 21, 35];
const SEUIL_DEFAUT = 21;

const idsDe = (partie) => partie.participants.map((p) => p.id);
const plisValides = (n) => Number.isInteger(n) && n >= 0 && n <= PLIS_RENARD;
const vide = (manche) => !plisValides(manche.plis) && !SEPT.some((c) => manche.sept?.[c]);

export const renard = {
  id: 'le-renard-des-bois',
  nom: 'Le Renard des Bois',
  joueurs: [2, 2],

  // Option proposée au lancement de la partie.
  options: [{
    id: 'seuil', nom: 'Longueur de la partie', defaut: SEUIL_DEFAUT,
    choix: [{ valeur: 16, nom: '16 points', precision: 'Courte' }, { valeur: 21, nom: '21 points', precision: 'Normale' }, { valeur: 35, nom: '35 points', precision: 'Longue' }],
  }],
  // Options d'une partie déjà jouée, pour « Rejouer avec les mêmes joueurs ».
  optionsDe: (detail) => ({ seuil: SEUILS_RENARD.includes(detail?.seuil) ? detail.seuil : SEUIL_DEFAUT }),

  depart: ({ seuil } = {}) => ({ seuil: SEUILS_RENARD.includes(seuil) ? seuil : SEUIL_DEFAUT, manches: [renard.nouvelleManche()] }),
  nouvelleManche: () => ({ plis: null, sept: { cloche: null, cle: null, lune: null } }),
  seuil: (partie) => (SEUILS_RENARD.includes(partie.detail?.seuil) ? partie.detail.seuil : SEUIL_DEFAUT),

  // Points d'un nombre de plis, et le nom de son palier (sans genre : l'app ne connaît pas celui des joueurs).
  pointsPlis(n) {
    if (n <= 3) return { points: 6, palier: 'humilite' };
    if (n <= 6) return { points: n - 3, palier: 'defaite' };
    if (n <= 9) return { points: 6, palier: 'victoire' };
    return { points: 0, palier: 'cupidite' };
  },

  // Une manche : plis de chacun, 7 ramassés par chacun, points de chacun.
  manche(manche, ids) {
    const [a, b] = ids;
    const sept = { [a]: 0, [b]: 0 };
    for (const couleur of SEPT) if (manche.sept?.[couleur] === a || manche.sept?.[couleur] === b) sept[manche.sept[couleur]] += 1;
    if (!plisValides(manche.plis)) return { plis: {}, sept, points: {}, complet: false };
    const plis = { [a]: manche.plis, [b]: PLIS_RENARD - manche.plis };
    const points = { [a]: this.pointsPlis(plis[a]).points + sept[a], [b]: this.pointsPlis(plis[b]).points + sept[b] };
    return { plis, sept, points, complet: true };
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
    const jouees = this.jouees(partie);
    if (!jouees.length) return 'Aucune manche n’est encore saisie.';
    const m = jouees.findIndex((manche) => !plisValides(manche.plis));
    return m < 0 ? null : `Partage les 13 plis de la manche ${m + 1}.`;
  },

  // Vrai dès que toutes les manches jouées sont complètes et qu'un total atteint le seuil de la partie.
  seuilAtteint(partie) {
    return this.blocage(partie) === null && Object.values(this.totaux(partie)).some((t) => t >= this.seuil(partie));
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
    'À chaque manche, les deux joueurs se partagent 13 plis. On note combien chacun en a gagné, et qui a ramassé chaque 7.',
    'De 0 à 3 plis : 6 points. 4 plis : 1 point. 5 plis : 2 points. 6 plis : 3 points. De 7 à 9 plis : 6 points. 10 plis ou plus : rien du tout.',
    'Chaque 7 ramassé dans ses plis vaut 1 point de plus. Un 7 resté dans la pioche ne rapporte rien.',
    'La partie s’arrête à la fin de la manche où un joueur atteint 21 points (16 en partie courte, 35 en partie longue). Le plus grand total gagne.',
    'À égalité, gagne celui qui a marqué le plus à la dernière manche ; sinon la victoire est partagée.',
  ],
};
