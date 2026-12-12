// Qwixx : logique de score. Fonctions pures, testées dans tests/lot-b.test.js ; l'écran est js/ecrans/qwixx.js.
//
// Règle (vérifiée, voir le journal de bord) : quatre rangs, rouge et jaune de 2 à 12, vert et bleu de 12 à 2.
// On coche de gauche à droite : un nombre passé ne se coche plus. Le dernier nombre d'un rang (12, ou 2) demande au
// moins cinq croix dans ce rang ; on coche alors aussi le cadenas, qui compte pour une croix, et le rang est fermé
// pour tout le monde (un autre joueur peut encore cocher ce dernier nombre sur le même lancer).
// Points d'un rang selon ses croix : 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78. Chaque coup manqué : 5 points de moins.
// Fin : deux rangs fermés, ou un quatrième coup manqué chez un joueur. Égalité : victoire partagée.
// Décision de Yanis (12 décembre 2026) : la feuille entière dans l'app, chaque joueur coche ses cases.
//
// Détail enregistré : { feuilles: { p1: { rouge: [2, 3, 5], vert: [12, 11], cadenas: ['vert'], manques: 1 } } }.
import { classer } from '../socle/classement.js';

const croissant = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const RANGS_QWIXX = [
  { id: 'rouge', nom: 'Rouge', nombres: croissant },
  { id: 'jaune', nom: 'Jaune', nombres: croissant },
  { id: 'vert', nom: 'Vert', nombres: [...croissant].reverse() },
  { id: 'bleu', nom: 'Bleu', nombres: [...croissant].reverse() },
];
export const BAREME_QWIXX = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78];
export const MANQUES_MAX = 4;
export const CROIX_POUR_FERMER = 5;
const idsDe = (partie) => partie.participants.map((p) => p.id);
const rangDe = (idRang) => RANGS_QWIXX.find((r) => r.id === idRang);
const liste = (x) => (Array.isArray(x) ? x : []);

export const qwixx = {
  id: 'qwixx',
  nom: 'Qwixx',
  joueurs: [2, 5],

  depart: () => ({ feuilles: {} }),
  feuille: (detail, idJoueur) => detail?.feuilles?.[idJoueur] ?? {},
  coches(detail, idJoueur, idRang) { const r = rangDe(idRang); return liste(this.feuille(detail, idJoueur)[idRang]).filter((n) => r.nombres.includes(n)); },
  aLeCadenas(detail, idJoueur, idRang) { return liste(this.feuille(detail, idJoueur).cadenas).includes(idRang); },
  manques(detail, idJoueur) { const m = this.feuille(detail, idJoueur).manques; return Number.isInteger(m) ? Math.max(0, Math.min(MANQUES_MAX, m)) : 0; },

  // Position, dans le rang, de la dernière croix du joueur (-1 : aucune).
  derniere(detail, idJoueur, idRang) { const r = rangDe(idRang); return Math.max(-1, ...this.coches(detail, idJoueur, idRang).map((n) => r.nombres.indexOf(n))); },
  // Les rangs fermés : ceux dont un joueur au moins a coché le cadenas.
  fermes(detail) { return RANGS_QWIXX.map((r) => r.id).filter((idRang) => Object.keys(detail?.feuilles ?? {}).some((idJoueur) => this.aLeCadenas(detail, idJoueur, idRang))); },

  // État d'une case pour un joueur : 'cochee', 'passee' (à gauche de sa dernière croix), 'libre', ou la raison du refus.
  etat(detail, idJoueur, idRang, n) {
    const r = rangDe(idRang);
    const i = r.nombres.indexOf(n);
    const coches = this.coches(detail, idJoueur, idRang);
    if (coches.includes(n)) return 'cochee';
    if (i < this.derniere(detail, idJoueur, idRang)) return 'passee';
    const dernier = i === r.nombres.length - 1;
    if (dernier && coches.length < CROIX_POUR_FERMER) return 'trop-tot';
    if (!dernier && this.fermes(detail).includes(idRang)) return 'ferme';
    return 'libre';
  },

  // Coche un nombre. Rend le nouveau détail, ou null si la case ne peut pas être cochée.
  cocher(detail, idJoueur, idRang, n) {
    if (this.etat(detail, idJoueur, idRang, n) !== 'libre') return null;
    const r = rangDe(idRang);
    const f = this.feuille(detail, idJoueur);
    const feuille = { ...f, [idRang]: [...this.coches(detail, idJoueur, idRang), n] };
    if (n === r.nombres.at(-1)) feuille.cadenas = [...liste(f.cadenas).filter((x) => x !== idRang), idRang];
    return { ...detail, feuilles: { ...(detail.feuilles ?? {}), [idJoueur]: feuille } };
  },
  // Retire la dernière croix d'un rang (et son cadenas, si c'était le dernier nombre). Rend null si ce n'est pas elle.
  decocher(detail, idJoueur, idRang, n) {
    const r = rangDe(idRang);
    if (r.nombres.indexOf(n) !== this.derniere(detail, idJoueur, idRang) || this.derniere(detail, idJoueur, idRang) < 0) return null;
    const f = this.feuille(detail, idJoueur);
    const feuille = { ...f, [idRang]: this.coches(detail, idJoueur, idRang).filter((x) => x !== n), cadenas: liste(f.cadenas).filter((x) => x !== idRang || n !== r.nombres.at(-1)) };
    return { ...detail, feuilles: { ...(detail.feuilles ?? {}), [idJoueur]: feuille } };
  },
  // Fixe le nombre de coups manqués d'un joueur (0 à 4).
  manquer(detail, idJoueur, nb) {
    const manques = Math.max(0, Math.min(MANQUES_MAX, nb));
    return { ...detail, feuilles: { ...(detail.feuilles ?? {}), [idJoueur]: { ...this.feuille(detail, idJoueur), manques } } };
  },

  croix(detail, idJoueur, idRang) { return this.coches(detail, idJoueur, idRang).length + (this.aLeCadenas(detail, idJoueur, idRang) ? 1 : 0); },
  points(detail, idJoueur, idRang) { return BAREME_QWIXX[this.croix(detail, idJoueur, idRang)]; },
  // { rouge, jaune, vert, bleu, manques (points perdus), total }
  decompte(detail, idJoueur) {
    const d = Object.fromEntries(RANGS_QWIXX.map((r) => [r.id, this.points(detail, idJoueur, r.id)]));
    d.manques = 5 * this.manques(detail, idJoueur);
    d.total = RANGS_QWIXX.reduce((s, r) => s + d[r.id], 0) - d.manques;
    return d;
  },
  total(detail, idJoueur) { return this.decompte(detail, idJoueur).total; },
  totaux(partie) { return Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.total(partie.detail, idJoueur)])); },

  // Pourquoi la partie est finie : 'rangs' (deux rangs fermés), 'manques' (un quatrième coup manqué), ou null.
  fin(partie) {
    if (this.fermes(partie.detail).length >= 2) return 'rangs';
    if (idsDe(partie).some((idJoueur) => this.manques(partie.detail, idJoueur) >= MANQUES_MAX)) return 'manques';
    return null;
  },
  blocage: () => null,

  resultat(partie) {
    const scores = this.totaux(partie);
    const { rangs, vainqueurs } = classer(partie.participants, scores, 'haut');
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Chaque joueur coche sa propre feuille : le téléphone passe de main en main.',
    'On coche de gauche à droite : un nombre sauté ne se coche plus. Le dernier nombre d’un rang demande au moins cinq croix dans ce rang ; il ferme le rang pour tout le monde et le cadenas compte pour une croix de plus.',
    'Points d’un rang selon ses croix : 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78. Chaque coup manqué retire 5 points.',
    'La partie s’arrête quand deux rangs sont fermés, ou quand un joueur coche son quatrième coup manqué.',
    'Le plus grand total gagne. À égalité, la victoire est partagée.',
  ],
};
