// Citadelles : logique de score. Fonctions pures, testées dans tests/lot-d.test.js ; l'écran est js/ecrans/citadelles.js.
//
// Règle (vérifiée, voir le journal de bord) : chaque quartier vaut son coût ; +3 points pour une cité qui a des
// quartiers des cinq types (noble, religieux, marchand, militaire, merveille) ; +4 au premier joueur qui complète sa
// cité, +2 aux autres cités complètes. Une cité est complète à 8 quartiers dans l'édition classique, à 7 dans la
// 4e édition (8 à 2 ou 3 joueurs) : la taille se choisit au lancement (décision de Yanis, 11 décembre 2026).
// Les effets des merveilles (cartes violettes) changent d'une édition à l'autre et ne sont pas vérifiés carte par
// carte : un champ libre « bonus des merveilles » les reçoit. Égalité : victoire partagée.
// On saisit la cité quartier par quartier, sa couleur puis son coût (décision de Yanis).
//
// Détail enregistré : { taille: 7 | 8, cites: { p1: { quartiers: [['noble', 3], ['merveille', 6]], premiere: true, merveilles: 2 } } }.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const TYPES_QUARTIERS = [
  { id: 'noble', nom: 'Noble' }, { id: 'religieux', nom: 'Religieux' }, { id: 'marchand', nom: 'Marchand' },
  { id: 'militaire', nom: 'Militaire' }, { id: 'merveille', nom: 'Merveille' },
];
export const COUTS_QUARTIERS = [1, 2, 3, 4, 5, 6];
export const QUARTIERS_MAX = 14; // deux rangées de sept à l'écran : aucune cité n'en compte autant
const TYPES = TYPES_QUARTIERS.map((t) => t.id);
const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const tailleDe = (x) => (Number(x) === 8 ? 8 : 7);

export const citadelles = {
  id: 'citadelles',
  nom: 'Citadelles',
  joueurs: [2, 8],

  options: [{
    id: 'taille', nom: 'Cité complète', defaut: '7',
    choix: [{ valeur: '7', nom: '7 quartiers', precision: '4e édition' }, { valeur: '8', nom: '8 quartiers', precision: 'Classique, ou à 2 et 3' }],
  }],
  optionsDe: (detail) => ({ taille: String(tailleDe(detail?.taille)) }),
  depart: ({ taille } = {}) => ({ taille: tailleDe(taille), cites: {} }),
  taille: (detail) => tailleDe(detail?.taille),

  quartiers(detail, id) {
    const liste = detail.cites?.[id]?.quartiers;
    return (Array.isArray(liste) ? liste : []).filter((q) => Array.isArray(q) && TYPES.includes(q[0]) && saisi(q[1]));
  },
  estComplete(detail, id) { return this.quartiers(detail, id).length >= this.taille(detail); },

  // Désigne la première cité complète : une seule dans la partie.
  designerPremiere(detail, id) {
    for (const [autre, cite] of Object.entries(detail.cites ?? {})) cite.premiere = autre === id;
  },

  // { couts, couleurs, complete, merveilles, total, nb }
  decompte(detail, id) {
    const quartiers = this.quartiers(detail, id);
    const couts = quartiers.reduce((s, [, cout]) => s + cout, 0);
    const couleurs = TYPES.every((t) => quartiers.some(([type]) => type === t)) ? 3 : 0;
    const complete = this.estComplete(detail, id) ? (detail.cites[id].premiere === true ? 4 : 2) : 0;
    const merveilles = saisi(detail.cites?.[id]?.merveilles) ? detail.cites[id].merveilles : 0;
    return { couts, couleurs, complete, merveilles, total: couts + couleurs + complete + merveilles, nb: quartiers.length };
  },
  total(detail, id) { return this.decompte(detail, id).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((id) => [id, this.total(partie.detail, id)])); },
  sansQuartier(partie) { return idsDe(partie).filter((id) => this.quartiers(partie.detail, id).length === 0); },

  blocage(partie) {
    const ids = idsDe(partie);
    if (this.sansQuartier(partie).length === ids.length) return 'Aucun quartier n’est saisi.';
    const completes = ids.filter((id) => this.estComplete(partie.detail, id));
    if (completes.length && !completes.some((id) => partie.detail.cites[id].premiere === true)) return 'Indique qui a complété sa cité en premier.';
    return null;
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux(partie);
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut');
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque quartier vaut son coût de construction. Saisis la cité quartier par quartier : sa couleur, puis son coût.',
    'Une cité qui a des quartiers des cinq types (noble, religieux, marchand, militaire, merveille) gagne 3 points : l’app le voit seule.',
    'Le premier joueur à compléter sa cité gagne 4 points, les autres cités complètes 2 points. Une cité est complète à 7 ou à 8 quartiers selon ton édition : tu le choisis au lancement.',
    'Les merveilles changent le décompte selon l’édition (une merveille qui vaut plus que son coût, une autre qui remplace une couleur) : ajoute leurs points dans « Bonus des merveilles ».',
    'Le plus grand total gagne. À égalité, la victoire est partagée.',
  ],
};
