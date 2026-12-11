// Dominion : logique de score. Fonctions pures, testées dans tests/lot-d.test.js ; l'écran est js/ecrans/dominion.js.
//
// Règle (2e édition, vérifiée, voir le journal de bord) : à la fin, chacun compte les cartes à points de tout son deck.
// Domaine 1, Duché 3, Province 6, Malédiction -1 ; un Jardins vaut 1 point par tranche complète de 10 cartes du deck.
// L'Intrigue : Duc (1 point par Duché), Harem 2, Nobles 2, Moulin 1 (2e édition), Grand Hall 1 (1re édition).
// Prospérité : Colonie 10, et les jetons de points (1 point chacun). Les deux boîtes s'activent au lancement
// (décision de Yanis, 11 décembre 2026).
// Piles : 8 cartes Victoire de chaque sorte à 2 joueurs, 12 au-delà (15 Provinces à 5 joueurs, 18 à 6) ;
// 10 Malédictions par adversaire.
// Égalité : le joueur qui a joué le moins de tours gagne ; l'app ne le demande que pour une égalité en tête.
//
// Détail enregistré : { intrigue, prosperite (booléens), decks: { p1: { domaine: 3, duche: 2, deck: 37 } }, departage: 'p2' | 'egal' }.
// « deck » : le nombre total de cartes du deck, utile seulement pour les Jardins.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

// « type » : la couleur du liseré de la tuile ; « boite » : l'extension qui apporte la carte.
export const CARTES_DOMINION = [
  { id: 'domaine', nom: 'Domaine', pluriel: 'Domaines', regle: '1 point', points: 1, type: ['victoire'] },
  { id: 'duche', nom: 'Duché', pluriel: 'Duchés', masculin: true, regle: '3 points', points: 3, type: ['victoire'] },
  { id: 'province', nom: 'Province', pluriel: 'Provinces', regle: '6 points', points: 6, type: ['victoire'] },
  { id: 'malediction', nom: 'Malédiction', pluriel: 'Malédictions', regle: '-1 point', points: -1, type: ['malediction'] },
  { id: 'jardins', nom: 'Jardins', pluriel: 'Jardins', regle: '1 par 10 cartes', type: ['victoire'] },
  { id: 'deck', nom: 'Deck', regle: 'Pour Jardins', type: ['deck'], compte: false },
  { id: 'duc', nom: 'Duc', pluriel: 'Ducs', regle: '1 par Duché', type: ['victoire'], boite: 'intrigue' },
  { id: 'harem', nom: 'Harem', pluriel: 'Harems', regle: '2 points', points: 2, type: ['tresor', 'victoire'], boite: 'intrigue' },
  { id: 'nobles', nom: 'Nobles', pluriel: 'Nobles', regle: '2 points', points: 2, type: ['action', 'victoire'], boite: 'intrigue' },
  { id: 'moulin', nom: 'Moulin', pluriel: 'Moulins', regle: '1 point', points: 1, type: ['action', 'victoire'], boite: 'intrigue' },
  { id: 'grandhall', nom: 'Grand Hall', pluriel: 'Grands Halls', regle: '1 point', points: 1, type: ['action', 'victoire'], boite: 'intrigue' },
  { id: 'colonie', nom: 'Colonie', pluriel: 'Colonies', regle: '10 points', points: 10, type: ['victoire'], boite: 'prosperite' },
  { id: 'jetons', nom: 'Jetons', regle: '1 point chacun', points: 1, type: ['jetons'], boite: 'prosperite', carte: false },
];
export const NOMBRE_MAX = 99;
const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const nb = (x) => (saisi(x) ? Math.max(0, x) : 0);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const oui = (x) => x === true || x === 'oui';
// Les piles limitées que l'app contrôle : cartes Victoire de base et Colonies, Malédictions.
const PILES = ['duche', 'province', 'colonie', 'malediction'];

export const dominion = {
  id: 'dominion',
  nom: 'Dominion',
  joueurs: [2, 6],

  options: [
    { id: 'intrigue', nom: 'L’Intrigue', defaut: 'non', choix: [{ valeur: 'non', nom: 'Sans' }, { valeur: 'oui', nom: 'Avec', precision: 'Duc, Harem, Nobles…' }] },
    { id: 'prosperite', nom: 'Prospérité', defaut: 'non', choix: [{ valeur: 'non', nom: 'Sans' }, { valeur: 'oui', nom: 'Avec', precision: 'Colonies et jetons' }] },
  ],
  optionsDe: (detail) => ({ intrigue: oui(detail?.intrigue) ? 'oui' : 'non', prosperite: oui(detail?.prosperite) ? 'oui' : 'non' }),
  depart: ({ intrigue, prosperite } = {}) => ({ intrigue: oui(intrigue), prosperite: oui(prosperite), decks: {} }),

  // Les tuiles de cette partie, dans l'ordre de l'écran.
  cartes: (detail) => CARTES_DOMINION.filter((c) => !c.boite || oui(detail?.[c.boite])),
  deck: (detail, id) => detail.decks?.[id] ?? {},
  saisi(detail, id) { return this.cartes(detail).some((c) => saisi(this.deck(detail, id)[c.id])); },

  // Nombre de cartes d'une pile selon la tablée.
  pile(idCarte, nbJoueurs) {
    if (idCarte === 'malediction') return 10 * Math.max(1, nbJoueurs - 1);
    if (idCarte === 'province' && nbJoueurs >= 5) return nbJoueurs === 5 ? 15 : 18;
    return nbJoueurs <= 2 ? 8 : 12;
  },

  // Points de chaque sorte de carte d'un deck (le nombre de cartes du deck n'est pas une ligne de points).
  points(detail, id) {
    const d = this.deck(detail, id);
    return Object.fromEntries(this.cartes(detail).filter((c) => c.compte !== false).map((c) => {
      if (c.id === 'jardins') return [c.id, nb(d.jardins) * Math.floor(nb(d.deck) / 10)];
      if (c.id === 'duc') return [c.id, nb(d.duc) * nb(d.duche)];
      return [c.id, nb(d[c.id]) * c.points];
    }));
  },
  total(detail, id) { return Object.values(this.points(detail, id)).reduce((s, v) => s + v, 0); },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((id) => [id, this.total(partie.detail, id)])); },
  sansSaisie(partie) { return idsDe(partie).filter((id) => !this.saisi(partie.detail, id)); },
  // Cartes à points saisies pour un deck (les jetons ne sont pas des cartes).
  cartesComptees(detail, id) { const d = this.deck(detail, id); return this.cartes(detail).filter((c) => c.compte !== false && c.carte !== false).reduce((s, c) => s + nb(d[c.id]), 0); },
  jardinsSansDeck(partie) { return idsDe(partie).filter((id) => nb(this.deck(partie.detail, id).jardins) > 0 && !saisi(this.deck(partie.detail, id).deck)); },
  deckTropPetit(partie) { return idsDe(partie).filter((id) => saisi(this.deck(partie.detail, id).deck) && this.deck(partie.detail, id).deck < this.cartesComptees(partie.detail, id)); },

  // Joueurs à égalité pour la première place, s'ils sont plusieurs.
  aDepartager(partie) {
    if (this.sansSaisie(partie).length) return [];
    const scores = this.totaux(partie);
    const max = Math.max(...Object.values(scores));
    const premiers = idsDe(partie).filter((id) => scores[id] === max);
    return premiers.length > 1 ? premiers : [];
  },
  // La réponse donnée au départage vaut-elle encore ? ('egal', ou l'un des joueurs à égalité)
  departageValable(partie) { const d = partie.detail.departage; return d === 'egal' || this.aDepartager(partie).includes(d); },

  blocage(partie) {
    const n = partie.participants.length;
    const sans = this.sansSaisie(partie).length;
    if (sans) return sans > 1 ? `Il manque le deck de ${sans} joueurs.` : 'Il manque le deck d’un joueur.';
    for (const idCarte of PILES) {
      const carte = this.cartes(partie.detail).find((c) => c.id === idCarte);
      if (!carte) continue;
      const somme = idsDe(partie).reduce((s, id) => s + nb(this.deck(partie.detail, id)[idCarte]), 0);
      const max = this.pile(idCarte, n);
      if (somme > max) return `${somme} ${carte.pluriel} ${carte.masculin ? 'saisis' : 'saisies'} : à ${n} joueurs, la pile n’en compte que ${max}.`;
    }
    if (this.jardinsSansDeck(partie).length) return 'Jardins : il manque le nombre de cartes d’un deck.';
    if (this.deckTropPetit(partie).length) return 'Un deck compte moins de cartes que ses cartes à points.';
    if (this.aDepartager(partie).length && !this.departageValable(partie)) return 'Égalité en tête : indique qui a joué le moins de tours.';
    return null;
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux(partie);
    const egaux = this.aDepartager(partie);
    const gagnant = egaux.includes(partie.detail.departage) ? partie.detail.departage : null;
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', gagnant ? { [gagnant]: 1 } : null);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'À la fin, rassemble tout ton deck (main, pioche, défausse) et compte tes cartes à points.',
    'Domaine 1 point, Duché 3, Province 6, Malédiction -1. Un Jardins vaut 1 point par tranche complète de 10 cartes dans ton deck : tape aussi le nombre de cartes du deck.',
    'L’Intrigue : un Duc vaut 1 point par Duché de ton deck ; Harem et Nobles valent 2 points, Moulin et Grand Hall 1 point.',
    'Prospérité : une Colonie vaut 10 points, et chaque jeton de points 1 point.',
    'Le plus grand total gagne. À égalité, le joueur qui a joué le moins de tours l’emporte : l’app le demande dans ce cas. Sinon la victoire est partagée.',
  ],
};
