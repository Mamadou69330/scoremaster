// Château Combo – logique de score. Fonctions pures, testées dans tests/jeux.test.js ; l'écran est js/ecrans/chateau-combo.js.
//
// Règle (vérifiée, voir le journal de bord) : chacun finit avec 9 cartes en grille de 3 × 3 ; son score est la somme
// des points de ses 9 cartes, plus 1 point par clé restante (avec l'extension « Au Cachot ! », les clés encore posées
// sur des cartes comptent aussi). Le plus haut score gagne ; à égalité pour la victoire, le plus d'or restant
// l'emporte ; si l'égalité persiste, la victoire est partagée.
//
// Détail enregistré : { grilles: { p1: [6, 4, null, …9 cases] }, cles: { p1: 2 }, or: { p1: 3 } }.
// L'or n'est demandé qu'aux joueurs à égalité pour la première place.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const CASES = 9;

export const chateauCombo = {
  id: 'chateau-combo',
  nom: 'Château Combo',
  joueurs: [2, 5],

  depart: () => ({ grilles: {}, cles: {}, or: {} }),

  cases: (detail, id) => Array.from({ length: CASES }, (_, i) => (saisi(detail.grilles?.[id]?.[i]) ? detail.grilles[id][i] : null)),

  total(detail, id) {
    return this.cases(detail, id).reduce((somme, v) => somme + (v ?? 0), 0) + (saisi(detail.cles?.[id]) ? detail.cles[id] : 0);
  },

  totaux(partie) {
    return Object.fromEntries(partie.participants.map((p) => [p.id, this.total(partie.detail, p.id)]));
  },

  // Nombre de saisies manquantes : les cartes et les clés de chaque joueur.
  manquants(partie) {
    return partie.participants.reduce((n, p) => n + this.cases(partie.detail, p.id).filter((v) => v === null).length + (saisi(partie.detail.cles?.[p.id]) ? 0 : 1), 0);
  },

  // Joueurs à égalité pour la première place (vide s'il n'y en a pas, ou si la saisie n'est pas finie).
  aDepartager(partie) {
    if (this.manquants(partie)) return [];
    const totaux = this.totaux(partie);
    const max = Math.max(...Object.values(totaux));
    const premiers = partie.participants.map((p) => p.id).filter((id) => totaux[id] === max);
    return premiers.length > 1 ? premiers : [];
  },

  orManquant(partie) {
    return this.aDepartager(partie).filter((id) => !saisi(partie.detail.or?.[id]));
  },

  blocage(partie) {
    const manque = this.manquants(partie);
    if (manque) return manque > 1 ? `Il manque ${manque} saisies pour terminer.` : 'Il manque une saisie pour terminer.';
    if (this.orManquant(partie).length) return 'Égalité en tête : il reste à saisir l’or des joueurs à égalité.';
    return null;
  },

  resultat(partie) {
    if (this.manquants(partie)) throw new ErreurSocle('scores-manquants', this.blocage(partie));
    if (this.orManquant(partie).length) throw new ErreurSocle('or-manquant', this.blocage(partie));
    const scores = this.totaux(partie);
    const egaux = this.aDepartager(partie);
    if (!egaux.length) {
      const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut');
      return { scores, rangs, vainqueurs };
    }
    // Les premiers à égalité sont départagés par l'or ; les suivants gardent leur place.
    const or = partie.detail.or;
    const meilleur = Math.max(...egaux.map((id) => or[id]));
    const { rangs } = classer(partie.participants, scores, 'haut');
    for (const id of egaux) rangs[id] = 1 + egaux.filter((autre) => or[autre] > or[id]).length;
    return { scores, rangs, vainqueurs: egaux.filter((id) => or[id] === meilleur) };
  },

  rappel: [
    'À la fin des neuf tours, chacun a neuf cartes en grille de 3 × 3. Chaque carte rapporte les points de son parchemin de score : on saisit ces points, carte par carte.',
    'On ajoute 1 point par clé restante. Avec l’extension « Au Cachot ! », les clés encore posées sur des cartes comptent aussi.',
    'Le plus haut score gagne. À égalité pour la victoire, celui qui a le plus d’or restant l’emporte : l’app ne demande l’or que dans ce cas. Si l’égalité persiste, la victoire est partagée.',
  ],
};
