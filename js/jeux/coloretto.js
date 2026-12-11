// Coloretto – logique de score. Fonctions pures, testées dans tests/lot-c.test.js ; l'écran est js/ecrans/coloretto.js.
//
// Règle (vérifiée, voir le journal de bord) : 2 à 5 joueurs, 7 couleurs de 9 cartes, 3 jokers, 10 cartes « +2 ».
// À la fin, chacun compte ses cartes par couleur, donne à chaque joker la couleur de son choix, choisit trois couleurs
// qui comptent en plus ; les autres comptent en moins. Chaque « +2 » vaut toujours 2 points.
// Barème de la face classique : 1, 3, 6, 10, 15, 21 pour 1 à 6 cartes et plus. Autre face (grise) : 1, 4, 8, 7, 6, 5.
// Le barème se choisit au lancement (décision de Yanis, 11 décembre 2026). Égalité : victoire partagée.
// L'app place les jokers et choisit les trois couleurs au mieux : elle essaie tous les placements.
//
// Détail enregistré : { bareme: 'classique' | 'gris', cartes: { p1: { orange: 5, bleu: 1, jokers: 2, plus2: 2 } } }.
// Un champ jamais saisi vaut zéro ; un joueur est « saisi » dès qu'un de ses champs porte un nombre.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const COULEURS_COLORETTO = [
  { id: 'orange', nom: 'Orange' }, { id: 'bleu', nom: 'Bleu' }, { id: 'marron', nom: 'Marron' }, { id: 'jaune', nom: 'Jaune' },
  { id: 'gris', nom: 'Gris' }, { id: 'vert', nom: 'Vert' }, { id: 'rose', nom: 'Rose' },
];
export const BAREMES_COLORETTO = { classique: [0, 1, 3, 6, 10, 15, 21], gris: [0, 1, 4, 8, 7, 6, 5] };
// Les champs à saisir, dans l'ordre, et le plus grand nombre que le jeu permet pour chacun.
export const CHAMPS_COLORETTO = [...COULEURS_COLORETTO.map((c) => ({ ...c, max: 9 })), { id: 'jokers', nom: 'Jokers', max: 3 }, { id: 'plus2', nom: 'Cartes « +2 »', max: 10 }];
const NB = COULEURS_COLORETTO.length;
const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const baremeDe = (cle) => (Object.hasOwn(BAREMES_COLORETTO, cle ?? '') ? cle : 'classique');

export const coloretto = {
  id: 'coloretto',
  nom: 'Coloretto',
  joueurs: [2, 5],

  options: [{
    id: 'bareme', nom: 'Barème', defaut: 'classique',
    choix: [{ valeur: 'classique', nom: 'Classique', precision: '1, 3, 6, 10, 15, 21' }, { valeur: 'gris', nom: 'Face grise', precision: '1, 4, 8, 7, 6, 5' }],
  }],
  optionsDe: (detail) => ({ bareme: baremeDe(detail?.bareme) }),
  depart: ({ bareme } = {}) => ({ bareme: baremeDe(bareme), cartes: {} }),
  bareme: (detail) => baremeDe(detail?.bareme),

  // Points d'une couleur selon son nombre de cartes : au-delà de 6, on compte comme 6.
  points: (n, bareme) => BAREMES_COLORETTO[baremeDe(bareme)][Math.max(0, Math.min(6, n))],

  // La main d'un joueur, chaque champ ramené à un nombre.
  main: (detail, id) => Object.fromEntries(CHAMPS_COLORETTO.map((c) => [c.id, saisi(detail.cartes?.[id]?.[c.id]) ? detail.cartes[id][c.id] : 0])),
  saisi: (detail, id) => CHAMPS_COLORETTO.some((c) => saisi(detail.cartes?.[id]?.[c.id])),

  // Le meilleur décompte d'une main : placement des jokers et choix des trois couleurs.
  // { total, plus, moins, plus2, jokers: [couleurs], positives: [couleurs], couleurs: { id: { cartes, jokers, points, positif } } }
  decompte(main, bareme) {
    const cartes = COULEURS_COLORETTO.map((c) => (saisi(main?.[c.id]) ? main[c.id] : 0));
    const nbJokers = Math.max(0, Math.min(3, saisi(main?.jokers) ? main.jokers : 0));
    const plus2 = 2 * (saisi(main?.plus2) ? main.plus2 : 0);
    let meilleur = null;
    // Tous les placements des jokers, couleurs dans l'ordre (un placement et ses permutations se valent).
    const essayer = (places) => {
      if (places.length < nbJokers) { for (let i = places.length ? places[places.length - 1] : 0; i < NB; i += 1) essayer([...places, i]); return; }
      const ajout = cartes.map((_, i) => places.filter((p) => p === i).length);
      const pts = cartes.map((n, i) => this.points(n + ajout[i], bareme));
      const ordre = pts.map((p, i) => [p, i]).filter(([p]) => p > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      const positives = ordre.slice(0, 3).map(([, i]) => i);
      const plus = positives.reduce((s, i) => s + pts[i], 0);
      const moins = pts.reduce((s, p) => s + p, 0) - plus;
      if (!meilleur || plus - moins > meilleur.plus - meilleur.moins) meilleur = { plus, moins, places, ajout, pts, positives };
    };
    essayer([]);
    return {
      total: meilleur.plus - meilleur.moins + plus2, plus: meilleur.plus, moins: meilleur.moins, plus2,
      jokers: meilleur.places.map((i) => COULEURS_COLORETTO[i].id),
      positives: meilleur.positives.map((i) => COULEURS_COLORETTO[i].id),
      couleurs: Object.fromEntries(COULEURS_COLORETTO.map((c, i) => [c.id, { cartes: cartes[i], jokers: meilleur.ajout[i], points: meilleur.pts[i], positif: meilleur.positives.includes(i) }])),
    };
  },

  total(detail, id) { return this.decompte(this.main(detail, id), this.bareme(detail)).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((id) => [id, this.total(partie.detail, id)])); },
  sansSaisie(partie) { return idsDe(partie).filter((id) => !this.saisi(partie.detail, id)); },

  // Message si la partie ne peut pas être terminée, sinon null.
  blocage(partie) {
    const sans = this.sansSaisie(partie).length;
    if (sans) return sans > 1 ? `Il manque les cartes de ${sans} joueurs.` : 'Il manque les cartes d’un joueur.';
    for (const champ of CHAMPS_COLORETTO) {
      const somme = idsDe(partie).reduce((n, id) => n + this.main(partie.detail, id)[champ.id], 0);
      if (somme <= champ.max) continue;
      if (champ.id === 'jokers') return `${somme} jokers saisis : le jeu n’en compte que ${champ.max}.`;
      if (champ.id === 'plus2') return `${somme} cartes « +2 » saisies : le jeu n’en compte que ${champ.max}.`;
      return `${champ.nom} : ${somme} cartes saisies, il n’y en a que ${champ.max}.`;
    }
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
    'À la fin, chacun compte ses cartes couleur par couleur. Chaque joker prend la couleur de son choix, et deux jokers peuvent aller dans des couleurs différentes.',
    'Trois couleurs comptent en plus, toutes les autres comptent en moins. L’app place les jokers et choisit les trois couleurs au mieux.',
    'Face classique : 1 carte vaut 1 point, 2 cartes 3, 3 cartes 6, 4 cartes 10, 5 cartes 15, 6 cartes et plus 21.',
    'Autre face, plus dure : 1 carte vaut 1 point, 2 cartes 4, 3 cartes 8, 4 cartes 7, 5 cartes 6, 6 cartes et plus 5.',
    'Chaque carte « +2 » vaut toujours 2 points.',
    'Le plus grand total gagne. À égalité, la victoire est partagée.',
  ],
};
