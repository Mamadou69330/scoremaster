// Ligne d'une partie dans une liste (historique, fiche d'un joueur, page d'un jeu) et classement d'une partie.
import { app, jeuDe } from '../contexte.js';
import { h, icone, vignette, pastilles, nomAffiche } from '../ui.js';
import { jourCourt } from '../socle/dates.js';
import { rangEcrit, scoreEcrit } from '../socle/classement.js';

// Participants d'une partie terminée, du premier au dernier (à égalité : ordre de table).
export function participantsClasses(partie) {
  const rangs = partie.resultat?.rangs ?? {};
  return [...partie.participants].sort((a, b) => (rangs[a.id] ?? 0) - (rangs[b.id] ?? 0));
}

// « Camille 41 · Hugo 58 · Inès 67 », le ou les vainqueurs en gras.
function resume(partie) {
  const depot = app.depot;
  if (partie.etat !== 'terminee') {
    return h('span', { class: 'resume' }, h('span', { class: 'ell' }, `Abandonnée · ${partie.participants.map((p) => depot.nomParticipant(p)).join(', ')}`));
  }
  const { scores, vainqueurs } = partie.resultat;
  if (partie.sens === 'commun') {
    return h('span', { class: 'resume' }, h('span', { class: 'ell num' }, h('b', {}, `Score commun ${scores[partie.participants[0].id]}`), ` · ${partie.participants.map((p) => depot.nomParticipant(p)).join(', ')}`));
  }
  const morceaux = [];
  participantsClasses(partie).forEach((p, i) => {
    const texte = `${depot.nomParticipant(p)} ${scoreEcrit(scores[p.id])}`;
    if (i) morceaux.push(' · ');
    morceaux.push(vainqueurs.includes(p.id) ? h('b', {}, texte) : texte);
  });
  return h('span', { class: 'resume' }, h('span', { class: 'trophee' }, icone('trophee', 15)), h('span', { class: 'ell num' }, morceaux));
}

export function lignePartie(partie, surToucher) {
  return h('button', { class: 'ligne-partie', type: 'button', onclick: () => surToucher(partie) },
    vignette(partie.jeu, 44),
    h('span', { class: 'corps' },
      h('span', { class: 'haut' },
        h('span', { class: 'ell nom' }, nomAffiche(jeuDe(partie.jeu).nom)),
        h('span', { class: 'date' }, jourCourt(partie.fin ?? partie.debut))),
      resume(partie)));
}

// Classement en lignes : rang, pastille, nom, score. Sert à la fin de partie (repli du podium) et à la consultation.
export function classementEnLignes(partie, scores = partie.resultat?.scores ?? {}) {
  const rangs = partie.resultat?.rangs ?? {};
  const vainqueurs = partie.resultat?.vainqueurs ?? [];
  const liste = partie.etat === 'terminee' ? participantsClasses(partie) : partie.participants;
  return h('div', { class: 'classement' }, liste.map((p) => h('div', { class: `rang-ligne${vainqueurs.includes(p.id) ? ' gagne' : ''}` },
    h('span', { class: 'rang num' }, rangs[p.id] ? rangEcrit(rangs[p.id]) : ''),
    pastilles(p, 36),
    h('span', { class: 'ell nom' }, app.depot.nomParticipant(p)),
    typeof scores[p.id] === 'number' ? h('span', { class: 'score num' }, scoreEcrit(scores[p.id])) : h('span', { class: 'score vide' }, '-'))));
}
