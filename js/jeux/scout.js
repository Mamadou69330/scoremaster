// SCOUT – logique de score. Fonctions pures, testées dans tests/lot-c.test.js ; l'écran est js/ecrans/scout.js.
//
// Règle (vérifiée, voir le journal de bord) : 2 à 5 joueurs, autant de manches que de joueurs.
// À la fin d'une manche : +1 par carte gagnée, +1 par jeton, -1 par carte restée en main. Le joueur qui a clos
// la manche (il a vidé sa main, ou personne n'a pu battre son spectacle) ne perd rien pour sa main.
// À deux joueurs : chacun a 3 jetons qu'il dépense pour recruter ; chaque jeton non dépensé vaut 1 point.
// Cartes en jeu : 36 à trois joueurs, 44 à quatre, 45 à cinq, 22 par manche à deux.
// Le plus grand total gagne. Égalité : victoire partagée.
//
// Détail enregistré : { manches: [{ gagnees: { p1: 6 }, jetons: { p1: 2 }, main: { p1: 0 }, clos: 'p1' | null }, …] }.
// La dernière manche est celle en cours ; elle peut être vide.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const CHAMPS_SCOUT = ['gagnees', 'jetons', 'main'];
const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const vide = (manche) => !manche.clos && !CHAMPS_SCOUT.some((c) => Object.values(manche[c] ?? {}).some(saisi));
const EN_JEU = { 2: 22, 3: 36, 4: 44, 5: 45 };
const JETONS_A_DEUX = 3;

export const scout = {
  id: 'scout',
  nom: 'SCOUT',
  joueurs: [2, 5],

  depart: () => ({ manches: [scout.nouvelleManche()] }),
  nouvelleManche: () => ({ gagnees: {}, jetons: {}, main: {}, clos: null }),
  nbManches: (partie) => partie.participants.length,
  cartesEnJeu: (nb) => EN_JEU[nb] ?? 45,

  // Une manche : points de chaque joueur dont les trois nombres sont saisis.
  manche(manche, ids) {
    const points = {};
    let complet = true;
    for (const id of ids) {
      const [gagnees, jetons, main] = CHAMPS_SCOUT.map((c) => manche[c]?.[id]);
      if (![gagnees, jetons, main].every(saisi)) { complet = false; continue; }
      points[id] = gagnees + jetons - (manche.clos === id ? 0 : main);
    }
    return { points, complet };
  },

  totaux(partie) {
    const ids = idsDe(partie);
    const totaux = Object.fromEntries(ids.map((id) => [id, 0]));
    for (const m of partie.detail.manches ?? []) for (const [id, v] of Object.entries(this.manche(m, ids).points)) totaux[id] += v;
    return totaux;
  },

  // Manches qui comptent : toutes, sauf une dernière manche encore vide.
  jouees(partie) {
    const manches = partie.detail.manches ?? [];
    return manches.length && vide(manches[manches.length - 1]) ? manches.slice(0, -1) : manches;
  },

  // Message si la manche de rang m n'est pas complète, sinon null.
  blocageManche(manche, ids, m) {
    const manque = ids.reduce((n, id) => n + CHAMPS_SCOUT.filter((c) => !saisi(manche[c]?.[id])).length, 0);
    if (manque) return manque > 1 ? `Il manque ${manque} nombres à la manche ${m + 1}.` : `Il manque un nombre à la manche ${m + 1}.`;
    if (!ids.includes(manche.clos)) return `Manche ${m + 1} : touche le joueur qui a clos la manche.`;
    if (ids.length === 2 && ids.some((id) => manche.jetons[id] > JETONS_A_DEUX)) return `Manche ${m + 1} : à deux, chacun garde ${JETONS_A_DEUX} jetons au plus.`;
    const cartes = ids.reduce((n, id) => n + manche.gagnees[id] + manche.main[id], 0);
    const max = this.cartesEnJeu(ids.length);
    if (cartes > max) return `Manche ${m + 1} : ${cartes} cartes comptées, ${max} en jeu à ${ids.length} joueurs.`;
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
  finie(partie) { return this.blocage(partie) === null && this.jouees(partie).length >= this.nbManches(partie); },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux({ ...partie, detail: { manches: this.jouees(partie) } });
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut');
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'On joue autant de manches qu’il y a de joueurs. Une manche finit quand un joueur vide sa main, ou quand personne n’a pu battre son spectacle : c’est lui qui clôt la manche.',
    'À la fin d’une manche : 1 point par carte gagnée, 1 point par jeton reçu, et 1 point en moins par carte restée en main.',
    'Le joueur qui a clos la manche ne perd rien pour les cartes qui lui restent.',
    'À deux joueurs, on joue deux manches : chacun a 3 jetons qu’il dépense pour recruter, et chaque jeton non dépensé vaut 1 point.',
    'Le plus grand total gagne. À égalité, la victoire est partagée.',
  ],
};
