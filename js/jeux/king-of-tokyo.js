// King of Tokyo et King of New York : logique de score. Fonctions pures, testées dans tests/lot-b.test.js ;
// l'écran, commun aux deux jeux, est js/ecrans/king-of-tokyo.js.
//
// Règle (vérifiée, voir le journal de bord) : chaque monstre commence à 10 points de vie et 0 point de victoire.
// La vie ne dépasse pas 10, sauf avec une carte qui le permet (12 au plus). À 0 point de vie, un monstre est éliminé.
// Gagne le premier monstre à 20 points de victoire, s'il est encore en vie à la fin de son tour, ou le dernier
// monstre debout. Si tous sont éliminés en même temps, personne ne gagne.
// Décision de Yanis (12 décembre 2026) : l'app suit les points de victoire et la vie seulement, ni l'énergie,
// ni Tokyo ou Manhattan.
//
// Détail enregistré : { monstres: { p1: { points: 14, vie: 6 } } }. Un monstre sans saisie est à 0 point et 10 de vie.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';

export const POINTS_MAX = 20;
export const VIE_DEPART = 10;
export const VIE_MAX = 12;
const idsDe = (partie) => partie.participants.map((p) => p.id);
const borne = (x, min, max, defaut) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(min, Math.min(max, Math.round(x))) : defaut);

function boite({ id, nom, ville }) {
  return {
    id, nom, joueurs: [2, 6],

    depart: () => ({ monstres: {} }),
    monstre(detail, idJoueur) {
      const m = detail?.monstres?.[idJoueur] ?? {};
      return { points: borne(m.points, 0, POINTS_MAX, 0), vie: borne(m.vie, 0, VIE_MAX, VIE_DEPART) };
    },
    // Ajoute « delta » aux points ou à la vie d'un monstre. Rend le nouveau détail, ou null si rien ne change.
    // « auDela » : la vie peut dépasser 10 (carte qui le permet), jusqu'à 12.
    changer(detail, idJoueur, quoi, delta, { auDela = false } = {}) {
      const m = this.monstre(detail, idJoueur);
      const plafond = quoi === 'vie' ? (auDela ? VIE_MAX : Math.max(VIE_DEPART, m.vie)) : POINTS_MAX;
      const valeur = Math.max(0, Math.min(plafond, m[quoi] + delta));
      if (valeur === m[quoi]) return null;
      return { ...detail, monstres: { ...(detail.monstres ?? {}), [idJoueur]: { ...m, [quoi]: valeur } } };
    },
    elimine(detail, idJoueur) { return this.monstre(detail, idJoueur).vie === 0; },
    enLice(partie) { return idsDe(partie).filter((idJoueur) => !this.elimine(partie.detail, idJoueur)); },

    // Les gagnants : les monstres en vie à 20 points ; sinon le dernier debout ; sinon (partie arrêtée avant la fin)
    // les monstres en vie qui ont le plus de points.
    gagnants(partie) {
      const debout = this.enLice(partie);
      const points = (idJoueur) => this.monstre(partie.detail, idJoueur).points;
      const max = Math.max(0, ...debout.map(points));
      return debout.filter((idJoueur) => points(idJoueur) === max);
    },
    // La partie est-elle arrivée à sa fin ? (20 points pour un monstre en vie, ou un seul monstre debout)
    finie(partie) {
      const debout = this.enLice(partie);
      return debout.length === 1 || debout.some((idJoueur) => this.monstre(partie.detail, idJoueur).points >= POINTS_MAX);
    },

    blocage(partie) {
      return this.enLice(partie).length ? null : 'Tous les monstres sont K.-O. : personne ne gagne. Remonte une vie, ou abandonne la partie depuis le menu.';
    },

    resultat(partie) {
      const manque = this.blocage(partie);
      if (manque) throw new ErreurSocle('scores-manquants', manque);
      const scores = Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur, this.monstre(partie.detail, idJoueur).points]));
      const gagnants = this.gagnants(partie);
      // Classement : les gagnants, puis les monstres encore debout, puis les éliminés ; à chaque fois selon les points.
      const cle = Object.fromEntries(idsDe(partie).map((idJoueur) => [idJoueur,
        gagnants.includes(idJoueur) ? 3000 : (this.elimine(partie.detail, idJoueur) ? 0 : 1000) + scores[idJoueur]]));
      const { rangs, vainqueurs } = classer(partie.participants, cle, 'haut');
      return { scores, rangs, vainqueurs };
    },

    rappel: [
      'Chaque monstre commence avec 10 points de vie et 0 point de victoire.',
      `Le premier monstre à 20 points de victoire gagne, s’il est encore en vie à la fin de son tour. Le dernier monstre debout gagne aussi, quel que soit son score.`,
      'La vie ne dépasse pas 10, sauf avec une carte qui le permet : tiens alors le bouton + du cœur (12 au plus). À 0 point de vie, le monstre est éliminé.',
      `L’app suit seulement les points de victoire et la vie : l’énergie, les cartes et ${ville} restent sur la table.`,
      'Si tu termines la partie avant la fin, le monstre en vie qui a le plus de points gagne.',
    ],
  };
}

export const kingOfTokyo = boite({ id: 'king-of-tokyo', nom: 'King of Tokyo', ville: 'Tokyo' });
export const kingOfNewYork = boite({ id: 'king-of-new-york', nom: 'King of New York', ville: 'Manhattan' });
export const BOITES_KING = [kingOfTokyo, kingOfNewYork];
export const boiteKing = (idModule) => BOITES_KING.find((b) => b.id === idModule) ?? kingOfTokyo;
