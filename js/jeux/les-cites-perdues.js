// Les Cités Perdues – logique de score. Fonctions pures, testées dans tests/lot-c.test.js ; l'écran est js/ecrans/les-cites-perdues.js.
//
// Règle (vérifiée, voir le journal de bord) : 2 joueurs, 3 manches cumulées. 5 expéditions ; l'édition récente en
// ajoute une sixième, pourpre (choix au lancement : décision de Yanis, 11 décembre 2026).
// Par couleur : 9 cartes de 2 à 10 et 3 cartes Pari. Score d'une expédition commencée :
// (somme des cartes - 20) × (1 + nombre de Paris), puis 20 points de plus, non multipliés, si elle compte
// 8 cartes ou plus, Paris compris. Une expédition sans carte vaut 0. Le plus grand total gagne. Égalité : victoire partagée.
//
// Détail enregistré : { expeditions: 5 | 6, manches: [{ p1: { jaune: { paris: 1, cartes: [4, 6, 7] } }, p2: { … } }, …] }.
// La dernière manche est celle en cours ; elle peut être vide.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const EXPEDITIONS = [
  { id: 'jaune', nom: 'Jaune' }, { id: 'bleu', nom: 'Bleu' }, { id: 'blanc', nom: 'Blanc' },
  { id: 'vert', nom: 'Vert' }, { id: 'rouge', nom: 'Rouge' }, { id: 'pourpre', nom: 'Pourpre' },
];
export const CARTES_EXPEDITION = [2, 3, 4, 5, 6, 7, 8, 9, 10];
export const PARIS_MAX = 3;
const COUT = 20;
const BONUS = 20;
const SEUIL_BONUS = 8;
const idsDe = (partie) => partie.participants.map((p) => p.id);
const nbExpeditions = (n) => (n === 6 ? 6 : 5);
const valable = (c) => CARTES_EXPEDITION.includes(c);
const cartesDe = (e) => [...new Set((e?.cartes ?? []).filter(valable))].sort((a, b) => a - b);
const parisDe = (e) => Math.max(0, Math.min(PARIS_MAX, Number.isInteger(e?.paris) ? e.paris : 0));

export const citesPerdues = {
  id: 'les-cites-perdues',
  nom: 'Les Cités Perdues',
  joueurs: [2, 2],
  nbManches: 3,

  options: [{
    id: 'expeditions', nom: 'Expéditions', defaut: 5,
    choix: [{ valeur: 5, nom: '5 expéditions', precision: 'Jeu classique' }, { valeur: 6, nom: '6 expéditions', precision: 'Avec la pourpre' }],
  }],
  optionsDe: (detail) => ({ expeditions: nbExpeditions(detail?.expeditions) }),
  depart: ({ expeditions } = {}) => ({ expeditions: nbExpeditions(expeditions), manches: [{}] }),
  couleurs: (detail) => EXPEDITIONS.slice(0, nbExpeditions(detail?.expeditions)),

  cartes: cartesDe,
  paris: parisDe,

  // Une expédition : { points, bonus (20 ou 0, déjà compris dans les points), commencee, nb (cartes, Paris compris) }.
  expedition(e) {
    const cartes = cartesDe(e);
    const paris = parisDe(e);
    const nb = cartes.length + paris;
    if (!nb) return { points: 0, bonus: 0, commencee: false, nb: 0 };
    const bonus = nb >= SEUIL_BONUS ? BONUS : 0;
    return { points: (cartes.reduce((s, c) => s + c, 0) - COUT) * (1 + paris) + bonus, bonus, commencee: true, nb };
  },

  // Une manche : points de chacun, et s'il a posé quelque chose.
  manche(manche, ids, couleurs) {
    const points = {};
    const saisis = {};
    for (const id of ids) {
      const calculs = couleurs.map((c) => this.expedition(manche?.[id]?.[c.id]));
      points[id] = calculs.reduce((s, c) => s + c.points, 0);
      saisis[id] = calculs.some((c) => c.commencee);
    }
    return { points, saisis };
  },
  mancheVide(manche, ids, couleurs) { return !Object.values(this.manche(manche, ids, couleurs).saisis).some(Boolean); },

  totaux(partie) {
    const ids = idsDe(partie);
    const couleurs = this.couleurs(partie.detail);
    const totaux = Object.fromEntries(ids.map((id) => [id, 0]));
    for (const m of partie.detail.manches ?? []) for (const [id, v] of Object.entries(this.manche(m, ids, couleurs).points)) totaux[id] += v;
    return totaux;
  },

  // Manches qui comptent : toutes, sauf une dernière manche encore vide.
  jouees(partie) {
    const manches = partie.detail.manches ?? [];
    return manches.length && this.mancheVide(manches[manches.length - 1], idsDe(partie), this.couleurs(partie.detail)) ? manches.slice(0, -1) : manches;
  },

  // Un toucher sur une carte : posée, ou reprise. Refusé (false) si l'autre joueur a déjà cette carte.
  poser(manche, ids, id, couleur, carte) {
    if (!valable(carte)) return false;
    if (ids.some((autre) => autre !== id && cartesDe(manche[autre]?.[couleur]).includes(carte))) return false;
    const e = ((manche[id] ??= {})[couleur] ??= { paris: 0, cartes: [] });
    e.cartes = cartesDe(e).includes(carte) ? cartesDe(e).filter((c) => c !== carte) : [...cartesDe(e), carte].sort((a, b) => a - b);
    return true;
  },
  // Un toucher sur « Paris » : un pari de plus ; au-delà de ce qui reste des trois cartes Pari, on revient à zéro.
  parier(manche, ids, id, couleur) {
    const pris = ids.filter((autre) => autre !== id).reduce((n, autre) => n + parisDe(manche[autre]?.[couleur]), 0);
    const e = ((manche[id] ??= {})[couleur] ??= { paris: 0, cartes: [] });
    e.paris = parisDe(e) + 1 > PARIS_MAX - pris ? 0 : parisDe(e) + 1;
    return e.paris;
  },

  // Message si la manche de rang m n'est pas complète, sinon null.
  blocageManche(manche, ids, m, detail) {
    const couleurs = this.couleurs(detail);
    const sans = ids.filter((id) => !this.manche(manche, ids, couleurs).saisis[id]).length;
    if (sans) return sans > 1 ? `Manche ${m + 1} : il manque les expéditions des deux joueurs.` : `Manche ${m + 1} : il manque les expéditions d’un joueur.`;
    for (const c of couleurs) {
      const double = CARTES_EXPEDITION.find((carte) => ids.every((id) => cartesDe(manche[id]?.[c.id]).includes(carte)));
      if (double) return `Manche ${m + 1} : le ${double} ${c.nom.toLowerCase()} est chez les deux joueurs.`;
      const paris = ids.reduce((n, id) => n + parisDe(manche[id]?.[c.id]), 0);
      if (paris > PARIS_MAX) return `Manche ${m + 1} : ${paris} paris sur l’expédition ${c.nom.toLowerCase()}, il n’y a que ${PARIS_MAX} cartes Pari.`;
    }
    return null;
  },

  // Message si la partie ne peut pas être terminée, sinon null.
  blocage(partie) {
    const ids = idsDe(partie);
    const jouees = this.jouees(partie);
    if (!jouees.length) return 'Aucune manche n’est encore saisie.';
    for (const [m, manche] of jouees.entries()) {
      const manque = this.blocageManche(manche, ids, m, partie.detail);
      if (manque) return manque;
    }
    return null;
  },

  // Vrai quand la troisième manche est jouée et complète.
  finie(partie) { return this.blocage(partie) === null && this.jouees(partie).length >= this.nbManches; },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux({ ...partie, detail: { ...partie.detail, manches: this.jouees(partie) } });
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut');
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'La partie se joue en trois manches, dont on additionne les points.',
    'Une expédition commencée coûte 20 points : on additionne ses cartes, puis on retire 20. Une expédition sans aucune carte ne rapporte rien et ne coûte rien.',
    'Les cartes Pari multiplient ce résultat, en plus comme en moins : par 2 avec un Pari, par 3 avec deux, par 4 avec trois.',
    'Une expédition de 8 cartes ou plus, Paris compris, rapporte 20 points de plus, qui ne sont pas multipliés.',
    'Avec l’édition récente, on peut jouer une sixième expédition, la pourpre : elle se choisit au lancement de la partie.',
    'Le plus grand total gagne. À égalité, la victoire est partagée.',
  ],
};
