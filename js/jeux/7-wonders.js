// 7 Wonders : logique de score. Fonctions pures, testées dans tests/lot-d.test.js ; l'écran est js/ecrans/7-wonders.js.
//
// Règle (édition de 2020, vérifiée, voir le journal de bord) : sept lignes sur le carnet.
// Militaire : somme des jetons de conflit (Défaite -1 ; Victoire +1, +3, +5 selon l'âge), qui peut être négative.
// Trésor : 1 point par lot complet de 3 pièces. Merveille, cartes bleues, jaunes et violettes : les points écrits.
// Science : pour chaque symbole (compas, tablette, rouage), le carré de son nombre ; plus 7 points par série de trois
// symboles différents. Un symbole au choix (guilde des Scientifiques, étape de Babylone) se place à la fin : l'app
// essaie tous les placements et garde le meilleur.
// Extensions, activées au lancement (décision de Yanis, 11 décembre 2026) : Leaders et Cities ajoutent une ligne,
// les dettes de Cities (-1 chacune) se comptent avec le trésor, Armada ajoute une ligne (qui peut être négative).
// Égalité : le plus de pièces, sinon victoire partagée.
//
// Détail enregistré : { leaders, cities, armada (booléens), feuilles: { p1: { militaire: 6, pieces: 14, dettes: 1,
// merveille: 10, civil: 13, commerce: 4, compas: 2, tablettes: 3, rouages: 1, choix: 1, guildes: 7, leaders: 5, cities: 3, armada: 6 } } }.
// Un champ jamais saisi vaut zéro ; un joueur est « saisi » dès qu'un de ses champs porte un nombre.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

// Les lignes du carnet. « champs » : ce qu'on saisit pour la ligne ; « signe » : la valeur peut être négative ;
// « extension » : la ligne n'existe que si l'extension est active.
export const LIGNES_7W = [
  { id: 'militaire', nom: 'Militaire', precision: 'Jetons de conflit', champs: ['militaire'], signe: true },
  { id: 'tresor', nom: 'Trésor', precision: 'Tes pièces', champs: ['pieces', 'dettes'] },
  { id: 'merveille', nom: 'Merveille', precision: 'Étapes bâties', champs: ['merveille'] },
  { id: 'civil', nom: 'Civil', precision: 'Cartes bleues', champs: ['civil'] },
  { id: 'commerce', nom: 'Commerce', precision: 'Cartes jaunes', champs: ['commerce'] },
  { id: 'science', nom: 'Science', precision: 'Cartes vertes', champs: ['compas', 'tablettes', 'rouages', 'choix'] },
  { id: 'guildes', nom: 'Guildes', precision: 'Cartes violettes', champs: ['guildes'] },
  { id: 'leaders', nom: 'Leaders', precision: 'Cartes blanches', champs: ['leaders'], extension: 'leaders' },
  { id: 'cities', nom: 'Cities', precision: 'Cartes noires', champs: ['cities'], extension: 'cities' },
  { id: 'armada', nom: 'Armada', precision: 'Flottes et îles', champs: ['armada'], signe: true, extension: 'armada' },
];
export const SYMBOLES_7W = [{ id: 'compas', nom: 'Compas' }, { id: 'tablettes', nom: 'Tablettes' }, { id: 'rouages', nom: 'Rouages' }];
export const EXTENSIONS_7W = ['leaders', 'cities', 'armada'];
const saisi = (x) => typeof x === 'number' && Number.isFinite(x);
const nb = (x) => (saisi(x) ? x : 0);
const idsDe = (partie) => partie.participants.map((p) => p.id);
const oui = (x) => x === true || x === 'oui';

// Le meilleur décompte des cartes vertes : { points, places: { compas, tablettes, rouages } (symboles au choix placés),
// series (séries de trois), carres: { compas, tablettes, rouages } (nombre de symboles après placement) }.
export function scienceAuMieux({ compas = 0, tablettes = 0, rouages = 0, choix = 0 } = {}) {
  const base = [nb(compas), nb(tablettes), nb(rouages)].map((n) => Math.max(0, n));
  const libres = Math.max(0, Math.min(9, nb(choix)));
  let meilleur = null;
  for (let a = 0; a <= libres; a += 1) {
    for (let b = 0; b <= libres - a; b += 1) {
      const ajout = [a, b, libres - a - b];
      const n = base.map((v, i) => v + ajout[i]);
      const series = Math.min(...n);
      const points = n.reduce((s, v) => s + v * v, 0) + 7 * series;
      if (!meilleur || points > meilleur.points) meilleur = { points, ajout, n, series };
    }
  }
  const [c, t, r] = meilleur.ajout;
  return { points: meilleur.points, places: { compas: c, tablettes: t, rouages: r }, series: meilleur.series, carres: { compas: meilleur.n[0], tablettes: meilleur.n[1], rouages: meilleur.n[2] } };
}

const option = (id, nom, precision) => ({ id, nom, defaut: 'non', choix: [{ valeur: 'non', nom: 'Sans' }, { valeur: 'oui', nom: 'Avec', precision }] });

export const septMerveilles = {
  id: '7-wonders',
  nom: '7 Wonders',
  joueurs: [2, 8], // 3 à 7 dans la boîte de 2020 ; 2 avec la variante de la première édition, 8 avec Cities

  options: [option('leaders', 'Leaders', 'Une ligne de plus'), option('cities', 'Cities', 'Cartes noires et dettes'), option('armada', 'Armada', 'Une ligne de plus')],
  optionsDe: (detail) => Object.fromEntries(EXTENSIONS_7W.map((e) => [e, oui(detail?.[e]) ? 'oui' : 'non'])),
  depart: (options = {}) => ({ ...Object.fromEntries(EXTENSIONS_7W.map((e) => [e, oui(options[e])])), feuilles: {} }),

  // Les lignes du carnet de cette partie.
  lignes: (detail) => LIGNES_7W.filter((l) => !l.extension || oui(detail?.[l.extension])),
  feuille: (detail, id) => detail.feuilles?.[id] ?? {},
  saisi(detail, id) { return Object.values(this.feuille(detail, id)).some(saisi); },

  // Trésor : 1 point par 3 pièces ; chaque dette de Cities retire 1 point.
  tresor: ({ pieces = 0, dettes = 0 } = {}) => Math.floor(Math.max(0, nb(pieces)) / 3) - Math.max(0, nb(dettes)),

  // Points de chaque ligne du carnet d'un joueur.
  points(detail, id) {
    const f = this.feuille(detail, id);
    return Object.fromEntries(this.lignes(detail).map((l) => {
      if (l.id === 'tresor') return [l.id, this.tresor({ pieces: f.pieces, dettes: oui(detail.cities) ? f.dettes : 0 })];
      if (l.id === 'science') return [l.id, scienceAuMieux(f).points];
      return [l.id, nb(f[l.id])];
    }));
  },
  total(detail, id) { return Object.values(this.points(detail, id)).reduce((s, v) => s + v, 0); },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((id) => [id, this.total(partie.detail, id)])); },
  sansSaisie(partie) { return idsDe(partie).filter((id) => !this.saisi(partie.detail, id)); },

  blocage(partie) {
    const sans = this.sansSaisie(partie).length;
    return sans ? (sans > 1 ? `Il manque le carnet de ${sans} joueurs.` : 'Il manque le carnet d’un joueur.') : null;
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux(partie);
    const pieces = Object.fromEntries(idsDe(partie).map((id) => [id, nb(this.feuille(partie.detail, id).pieces)]));
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut', pieces);
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Militaire : additionne tes jetons de conflit. Une défaite vaut -1 ; une victoire vaut 1, 3 ou 5 points selon l’âge.',
    'Trésor : 1 point par lot de 3 pièces. Avec Cities, chaque dette retire 1 point.',
    'Merveille, cartes bleues, jaunes et violettes : les points écrits sur les cartes et les étapes bâties.',
    'Science : pour chaque symbole (compas, tablette, rouage), le nombre de symboles multiplié par lui-même ; et 7 points de plus par série de trois symboles différents.',
    'Un symbole au choix se place à la fin : l’app essaie tous les placements et garde le meilleur.',
    'Leaders, Cities et Armada ajoutent chacune une ligne, si tu les as activées au lancement.',
    'Le plus grand total gagne. À égalité, le plus de pièces l’emporte ; sinon la victoire est partagée.',
  ],
};
