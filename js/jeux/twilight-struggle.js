// Twilight Struggle : logique du marqueur à bascule, sortie de la fabrique js/jeux/bascule.js (étape 12). Fonctions
// pures, testées dans tests/bascule.test.js ; l'écran est js/ecrans/twilight-struggle.js. Finition de l'étape 8 choisie par Yanis le 13 décembre 2026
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
import { bascule, USA_URSS } from './bascule.js';

export const VP_MAX = 20;
export const CAMPS = USA_URSS;
export const autreCamp = (camp) => (camp === 'usa' ? 'urss' : 'usa');

export const twilightStruggle = bascule({
  id: 'twilight-struggle', nom: 'Twilight Struggle', ordre: ['usa', 'urss'], camps: CAMPS,
  amplitude: VP_MAX, pas: 5, victoire: VP_MAX, immediat: true,
  fins: [
    { type: 'europe', issue: 'gagne', icone: 'couronne', libelle: (camp) => `${camp === 'usa' ? 'Les USA contrôlent' : 'L’URSS contrôle'} l’Europe`,
      suite: ', quand la carte de décompte de l’Europe est jouée', raison: () => 'contrôle de l’Europe' },
    { type: 'defcon', issue: 'perd', icone: 'fermer', libelle: (camp) => `DEFCON 1 par ${CAMPS[camp].le}`,
      raison: (gagnant, perdant) => `${CAMPS[perdant].le} ${perdant === 'usa' ? 'ont' : 'a'} fait tomber le DEFCON à 1` },
  ],
  mots: { finMarqueur: 'Décompte final après le dixième tour.', nulle: 'marqueur à 0 après le décompte final' },
  rappel: [
    'Un seul marqueur de points de victoire, qui penche vers un camp ou l’autre : de 20 côté USA à 20 côté URSS. Dix tours.',
    'Tape les points gagnés, puis le camp qui les gagne : le marqueur avance d’autant vers lui.',
    'Victoire immédiate quand le marqueur atteint 20, ou en contrôlant l’Europe quand sa carte de décompte est jouée. Le joueur qui fait tomber le DEFCON à 1 pendant son tour perd.',
    'Après le dixième tour, chaque région est décomptée une dernière fois : le camp vers qui penche le marqueur gagne. Marqueur à 0 : partie nulle.',
  ],
});
