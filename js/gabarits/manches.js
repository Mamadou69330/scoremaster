// Gabarit « Manches cumulées » : un score par participant et par manche ; la partie se termine à un seuil,
// après un nombre de manches, ou quand les joueurs le décident. Le sens du jeu désigne le vainqueur.
// Logique pure, testée dans tests/gabarits-etape6.test.js ; l'écran est js/ecrans/gabarits.js.
//
// Détail enregistré : { regle: { seuil?, nbManches? }, manches: [{ scores: { p1: 12, … } }, …] }.
// La dernière manche est celle en cours ; elle peut être vide.
import { classer } from '../socle/classement.js';
import { ErreurSocle } from '../socle/sauvegarde.js';
import { saisi, idsDe } from './regle.js';

const vide = (manche) => !Object.values(manche.scores ?? {}).some(saisi);

export const manches = {
  id: 'manches',
  nom: 'Manches cumulées',

  depart: (regle = {}) => ({ regle, manches: [{ scores: {} }] }),

  // Manches qui comptent : toutes, sauf une dernière manche encore vide.
  jouees(partie) {
    const liste = partie.detail.manches ?? [];
    return liste.length && vide(liste[liste.length - 1]) ? liste.slice(0, -1) : liste;
  },

  totaux(partie) {
    const totaux = Object.fromEntries(idsDe(partie).map((id) => [id, 0]));
    for (const m of partie.detail.manches ?? []) for (const id of Object.keys(totaux)) if (saisi(m.scores?.[id])) totaux[id] += m.scores[id];
    return totaux;
  },

  // Plus petit nombre de manches qu'on peut encore fixer : les manches déjà jouées ou commencées, une au moins.
  minManches(partie) { return Math.max(1, this.jouees(partie).length); },

  // Message si la partie ne peut pas être terminée, sinon null.
  blocage(partie) {
    const ids = idsDe(partie);
    const jouees = this.jouees(partie);
    if (!jouees.length) return 'Aucune manche n’est encore saisie.';
    for (const [i, m] of jouees.entries()) {
      const manque = ids.filter((id) => !saisi(m.scores?.[id])).length;
      if (manque) return manque > 1 ? `Il manque ${manque} scores à la manche ${i + 1}.` : `Il manque un score à la manche ${i + 1}.`;
    }
    return null;
  },

  // Vrai quand la règle dit que la partie est finie : un total touche le seuil (ou le dépasse, si la règle
  // porte « depasse »), ou toutes les manches sont jouées.
  finAtteinte(partie) {
    if (this.blocage(partie) !== null) return false;
    const { seuil, nbManches, depasse } = partie.detail.regle ?? {};
    if (saisi(seuil) && Object.values(this.totaux(partie)).some((t) => (depasse ? t > seuil : t >= seuil))) return true;
    return saisi(nbManches) && this.jouees(partie).length >= nbManches;
  },

  // Participants en tête, selon le sens du jeu ; personne tant qu'aucune manche n'est jouée.
  enTete(partie) {
    if (!this.jouees(partie).length || partie.sens === 'commun') return [];
    return classer(partie.participants, this.totaux(partie), partie.sens).vainqueurs;
  },

  resultat(partie) {
    const manque = this.blocage(partie);
    if (manque) throw new ErreurSocle('scores-manquants', manque);
    const scores = this.totaux(partie);
    const { rangs, vainqueurs } = classer(partie.participants, scores, partie.sens);
    return { scores, rangs, vainqueurs };
  },
};
