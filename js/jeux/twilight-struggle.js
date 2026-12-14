// Twilight Struggle : logique du marqueur à bascule. Fonctions pures, testées dans tests/bascule.test.js ;
// l'écran est js/ecrans/twilight-struggle.js. Finition de l'étape 8 choisie par Yanis le 13 décembre 2026
// (« un seul marqueur d'écart entre deux camps ») ; avant, le jeu se comptait à la piste de score, un total par camp.
//
// Règle (ultraboardgames.com/twilight-struggle/game-rules.php, relue le 14 décembre 2026) : deux joueurs, l'un tient
// les USA, l'autre l'URSS. Un seul marqueur de points de victoire, qui va de 20 côté USA à 20 côté URSS : dès qu'il
// atteint 20, ce camp gagne. Un camp qui contrôle l'Europe quand sa carte de décompte est jouée gagne aussi ; le joueur
// en phase qui fait tomber le DEFCON à 1 perd. Après le dixième tour, chaque région est décomptée une dernière fois :
// marqueur côté USA, les USA gagnent ; côté URSS, l'URSS ; à 0, partie nulle.
//
// Détail enregistré : { camps?: { usa: 'p1', urss: 'p2' }, coups: [{ c: 'urss', n: 3 }, …], fin?: { type, camp? } }.
// Position du marqueur : positive côté USA, négative côté URSS. « fin » : 'marqueur' (le marqueur décide), 'europe'
// (camp : celui qui contrôle l'Europe) ou 'defcon' (camp : celui qui a fait tomber le DEFCON à 1).
// Sans camps enregistrés, le premier participant tient les USA.
import { classer } from '../socle/classement.js';

export const VP_MAX = 20;
export const CAMPS = {
  usa: { nom: 'USA', le: 'les USA', de: 'des USA', vers: 'vers les USA' },
  urss: { nom: 'URSS', le: 'l’URSS', de: 'de l’URSS', vers: 'vers l’URSS' },
};
export const autreCamp = (camp) => (camp === 'usa' ? 'urss' : 'usa');
const estCamp = (camp) => camp === 'usa' || camp === 'urss';
const coupsDe = (detail) => (Array.isArray(detail?.coups) ? detail.coups.filter((k) => estCamp(k?.c) && Number.isInteger(k?.n) && k.n > 0) : []);
const borne = (x) => Math.max(-VP_MAX, Math.min(VP_MAX, x));

export const twilightStruggle = {
  id: 'twilight-struggle',
  nom: 'Twilight Struggle',
  joueurs: [2, 2],

  depart: () => ({ coups: [] }),

  // Qui tient quel camp : { usa: id, urss: id }.
  camps(partie) {
    const ids = partie.participants.map((p) => p.id);
    const c = partie.detail?.camps;
    if (c && ids.includes(c.usa) && ids.includes(c.urss) && c.usa !== c.urss) return { usa: c.usa, urss: c.urss };
    return { usa: ids[0], urss: ids[1] };
  },
  campDe(partie, id) {
    const c = this.camps(partie);
    return c.usa === id ? 'usa' : c.urss === id ? 'urss' : null;
  },
  // Les joueurs changent de camp ; le marqueur reste où il est.
  echanger(detail, partie) {
    const c = this.camps({ ...partie, detail });
    return { ...detail, camps: { usa: c.urss, urss: c.usa } };
  },

  // Position du marqueur après tous les coups, arrêtée à 20 de chaque côté.
  position(detail) {
    let x = 0;
    for (const k of coupsDe(detail)) x = borne(x + (k.c === 'usa' ? k.n : -k.n));
    return x;
  },
  finie(detail) { return Math.abs(this.position(detail)) >= VP_MAX; },

  // « n » points pour un camp. Rend le nouveau détail, ou null si le coup n'est pas permis (partie finie à 20).
  ajouter(detail, camp, n) {
    if (!estCamp(camp) || !Number.isInteger(n) || n < 1 || n > 2 * VP_MAX || this.finie(detail)) return null;
    return { ...detail, coups: [...coupsDe(detail), { c: camp, n }] };
  },
  annuler(detail) {
    const coups = coupsDe(detail);
    return coups.length ? { ...detail, coups: coups.slice(0, -1) } : null;
  },

  // Camp gagnant (les deux pour une partie nulle) et raison : 'piste' (20 points), 'europe', 'defcon' ou 'marqueur'.
  issue(partie) {
    const x = this.position(partie.detail);
    if (Math.abs(x) >= VP_MAX) return { gagnants: [x > 0 ? 'usa' : 'urss'], raison: 'piste' };
    const fin = partie.detail?.fin;
    if (fin?.type === 'europe' && estCamp(fin.camp)) return { gagnants: [fin.camp], raison: 'europe' };
    if (fin?.type === 'defcon' && estCamp(fin.camp)) return { gagnants: [autreCamp(fin.camp)], raison: 'defcon' };
    return { gagnants: x > 0 ? ['usa'] : x < 0 ? ['urss'] : ['usa', 'urss'], raison: 'marqueur' };
  },

  blocage: () => null,

  // Chacun garde la position du marqueur vue de son camp (+4 pour le camp qui mène, −4 pour l'autre) ;
  // le classement suit l'issue de la partie, qui peut contredire le marqueur (Europe, DEFCON).
  resultat(partie) {
    const c = this.camps(partie);
    const x = this.position(partie.detail);
    const scores = { [c.usa]: x, [c.urss]: -x || 0 }; // jamais « -0 »
    const { gagnants } = this.issue(partie);
    const cle = { [c.usa]: gagnants.includes('usa') ? 1 : 0, [c.urss]: gagnants.includes('urss') ? 1 : 0 };
    const { rangs, vainqueurs } = classer(partie.participants, cle, 'haut');
    return { scores, rangs, vainqueurs };
  },

  rappel: [
    'Un seul marqueur de points de victoire, qui penche vers un camp ou l’autre : de 20 côté USA à 20 côté URSS. Dix tours.',
    'Tape les points gagnés, puis le camp qui les gagne : le marqueur avance d’autant vers lui.',
    'Victoire immédiate quand le marqueur atteint 20, ou en contrôlant l’Europe quand sa carte de décompte est jouée. Le joueur qui fait tomber le DEFCON à 1 pendant son tour perd.',
    'Après le dixième tour, chaque région est décomptée une dernière fois : le camp vers qui penche le marqueur gagne. Marqueur à 0 : partie nulle.',
  ],
};
