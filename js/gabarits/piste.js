// Gabarit « Piste de score » : on ajoute des points au fil de la partie, l'app tient le total ;
// à la fin, un décompte final ajoute les lignes de la règle (bonus, pénalités).
// Sert aussi aux courses à un grand seuil (500, 10 000…) : la règle porte alors un seuil.
// Logique pure, testée dans tests/gabarits-etape6.test.js ; l'écran est js/ecrans/gabarits.js.
//
// Détail enregistré : { regle: { lignes?, seuil? }, ajouts: [{ p: 'p1', n: 8 }, …], final: { idLigne: { p1: 3 } } }.
// Une case vide du décompte final compte zéro.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';
import { saisi, idsDe, sommeLignes } from './regle.js';

export const piste = {
  id: 'piste',
  nom: 'Piste de score',

  depart: (regle = {}) => ({ regle, ajouts: [], final: {} }),

  // Points marqués pendant la partie.
  courant(partie) {
    const courant = Object.fromEntries(idsDe(partie).map((id) => [id, 0]));
    for (const a of partie.detail.ajouts ?? []) if (a.p in courant && saisi(a.n)) courant[a.p] += a.n;
    return courant;
  },

  // Dernier ajout d'un participant, ou null.
  dernier(partie, id) {
    const ajouts = partie.detail.ajouts ?? [];
    for (let i = ajouts.length - 1; i >= 0; i -= 1) if (ajouts[i].p === id) return ajouts[i].n;
    return null;
  },

  totaux(partie) {
    const { regle, final } = partie.detail;
    const courant = this.courant(partie);
    return Object.fromEntries(Object.entries(courant).map(([id, c]) => [id, c + sommeLignes(regle?.lignes, final, id)]));
  },

  // Participants dont les points de la partie ont atteint le seuil de la règle.
  auSeuil(partie) {
    const seuil = partie.detail.regle?.seuil;
    if (!saisi(seuil)) return [];
    const courant = this.courant(partie);
    return idsDe(partie).filter((id) => courant[id] >= seuil);
  },

  blocage(partie) {
    const { ajouts, final } = partie.detail;
    const rempli = (ajouts ?? []).length || Object.values(final ?? {}).some((ligne) => Object.values(ligne).some(saisi));
    return rempli ? null : 'Aucun point n’est encore marqué.';
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux(partie);
    const { rangs, vainqueurs } = classer(partie.participants, scores, partie.sens);
    return { scores, rangs, vainqueurs };
  },
};
