// Yam's (Yahtzee) : logique de score. Fonctions pures, testées dans tests/lot-b.test.js ; l'écran est js/ecrans/yams.js.
//
// Règle (vérifiée, voir le journal de bord) : 13 cases, une par tour. Partie haute : As à Six, la somme des dés de la
// face ; 35 points de bonus si elle atteint 63. Partie basse : Brelan et Carré (somme des cinq dés), Full 25,
// Petite suite 30 (quatre dés qui se suivent), Grande suite 40 (cinq dés), Yam 50, Chance (somme des cinq dés).
// Une combinaison ratée se barre : zéro dans la case.
// Variante « Plus et Moins » (décisions de Yanis, 12 décembre 2026) : deux cases de plus, chacune reçoit la somme
// des cinq dés ; si le Plus n'est pas supérieur au Moins, les deux valent zéro. Tant qu'une seule est remplie, elle compte.
// Saisie (décision de Yanis) : on touche la case, l'app propose les scores possibles.
// Égalité : victoire partagée.
//
// Détail enregistré : { plusMoins: false, feuilles: { p1: { as: 3, deux: 6, brelan: 22, carre: 0 } } }.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

const SOMMES = Array.from({ length: 26 }, (_, i) => i + 5); // 5 à 30 : la somme de cinq dés
const face = (id, nom, f) => ({ id, nom, partie: 'haut', face: f, regle: `somme des ${f}`, choix: [0, 1, 2, 3, 4, 5].map((n) => n * f) });
export const CASES_YAMS = [
  face('as', 'As', 1), face('deux', 'Deux', 2), face('trois', 'Trois', 3), face('quatre', 'Quatre', 4), face('cinq', 'Cinq', 5), face('six', 'Six', 6),
  { id: 'brelan', nom: 'Brelan', partie: 'bas', regle: 'somme des dés', somme: true, choix: [0, ...SOMMES] },
  { id: 'carre', nom: 'Carré', partie: 'bas', regle: 'somme des dés', somme: true, choix: [0, ...SOMMES] },
  { id: 'full', nom: 'Full', partie: 'bas', regle: '25 points', choix: [0, 25] },
  { id: 'petite', nom: 'Petite suite', partie: 'bas', regle: '30 points', choix: [0, 30] },
  { id: 'grande', nom: 'Grande suite', partie: 'bas', regle: '40 points', choix: [0, 40] },
  { id: 'yam', nom: 'Yam', partie: 'bas', regle: '50 points', choix: [0, 50] },
  { id: 'chance', nom: 'Chance', partie: 'bas', regle: 'somme des dés', somme: true, choix: SOMMES },
  { id: 'plus', nom: 'Plus', partie: 'milieu', regle: 'somme des dés', somme: true, choix: SOMMES },
  { id: 'moins', nom: 'Moins', partie: 'milieu', regle: 'somme des dés', somme: true, choix: SOMMES },
];
export const SEUIL_BONUS = 63;
export const BONUS = 35;
const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const oui = (x) => x === true || x === 'oui';

export const yams = {
  id: 'yam-s-yahtzee',
  nom: 'Yam’s',
  joueurs: [1, 8],

  options: [
    { id: 'plusMoins', nom: 'Plus et Moins', defaut: 'non', choix: [{ valeur: 'non', nom: 'Sans', precision: '13 cases' }, { valeur: 'oui', nom: 'Avec', precision: '15 cases' }] },
  ],
  optionsDe: (detail) => ({ plusMoins: oui(detail?.plusMoins) ? 'oui' : 'non' }),
  depart: ({ plusMoins } = {}) => ({ plusMoins: oui(plusMoins), feuilles: {} }),

  // Les cases de cette partie, dans l'ordre de la feuille.
  cases: (detail) => CASES_YAMS.filter((c) => c.partie !== 'milieu' || oui(detail?.plusMoins)),
  feuille: (detail, idJoueur) => detail?.feuilles?.[idJoueur] ?? {},
  valeur(detail, idJoueur, idCase) { const v = this.feuille(detail, idJoueur)[idCase]; return saisi(v) ? v : null; },

  // Écrit un score dans une case (null : la vide). Rend le nouveau détail, ou null si le score n'est pas possible.
  ecrire(detail, idJoueur, idCase, valeur) {
    const c = this.cases(detail).find((x) => x.id === idCase);
    if (!c || (valeur !== null && !c.choix.includes(valeur))) return null;
    const feuille = { ...this.feuille(detail, idJoueur) };
    if (valeur === null) delete feuille[idCase]; else feuille[idCase] = valeur;
    return { ...detail, feuilles: { ...(detail.feuilles ?? {}), [idJoueur]: feuille } };
  },

  somme(detail, idJoueur, partie) { return this.cases(detail).filter((c) => c.partie === partie).reduce((s, c) => s + (this.valeur(detail, idJoueur, c.id) ?? 0), 0); },
  haut(detail, idJoueur) { return this.somme(detail, idJoueur, 'haut'); },
  bonus(detail, idJoueur) { return this.haut(detail, idJoueur) >= SEUIL_BONUS ? BONUS : 0; },
  bas(detail, idJoueur) { return this.somme(detail, idJoueur, 'bas'); },
  // Plus et Moins : les deux comptent si le Plus dépasse le Moins ; une case seule compte en attendant l'autre.
  milieu(detail, idJoueur) {
    if (!oui(detail?.plusMoins)) return 0;
    const plus = this.valeur(detail, idJoueur, 'plus');
    const moins = this.valeur(detail, idJoueur, 'moins');
    if (plus === null || moins === null) return (plus ?? 0) + (moins ?? 0);
    return plus > moins ? plus + moins : 0;
  },
  plusMoinsAnnules(detail, idJoueur) {
    const plus = this.valeur(detail, idJoueur, 'plus');
    const moins = this.valeur(detail, idJoueur, 'moins');
    return plus !== null && moins !== null && plus <= moins;
  },
  total(detail, idJoueur) { return this.haut(detail, idJoueur) + this.bonus(detail, idJoueur) + this.bas(detail, idJoueur) + this.milieu(detail, idJoueur); },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },

  remplies(detail, idJoueur) { return this.cases(detail).filter((c) => this.valeur(detail, idJoueur, c.id) !== null).length; },
  nbTours(detail) { return this.cases(detail).length; },
  // Cases encore vides, tous joueurs confondus.
  manquantes(partie) { return idsDe(partie).reduce((n, idJoueur) => n + this.nbTours(partie.detail) - this.remplies(partie.detail, idJoueur), 0); },
  incomplets(partie) { return idsDe(partie).filter((idJoueur) => this.remplies(partie.detail, idJoueur) < this.nbTours(partie.detail)); },

  blocage(partie) {
    const n = this.manquantes(partie);
    return n ? (n > 1 ? `Il reste ${n} cases à remplir.` : 'Il reste une case à remplir.') : null;
  },

  // « incomplet » : la partie est arrêtée avant la fin, les cases vides valent zéro.
  resultat(partie, { incomplet = false } = {}) {
    const manque = incomplet ? null : this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const { rangs, vainqueurs } = classer(partie.participants, this.totaux(partie), 'haut');
    return { scores: this.totaux(partie), rangs, vainqueurs };
  },

  rappel: [
    'Une case par tour : touche la case, puis le score obtenu. Une combinaison ratée se barre (zéro).',
    'Partie haute, As à Six : la somme des dés de la face. Si elle atteint 63, le bonus vaut 35 points.',
    'Brelan et Carré : la somme des cinq dés. Full 25, Petite suite 30 (quatre dés qui se suivent), Grande suite 40 (cinq dés), Yam 50. Chance : la somme des cinq dés.',
    'Avec Plus et Moins : chaque case reçoit la somme des cinq dés. Si le Plus ne dépasse pas le Moins, les deux valent zéro.',
    'Le plus grand total gagne. À égalité, la victoire est partagée.',
  ],
};
