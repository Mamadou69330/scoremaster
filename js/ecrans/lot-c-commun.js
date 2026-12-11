// Ce que partagent les écrans du lot C de l'étape 7 (Non Merci !, Coloretto, SCOUT, Phase 10, Les Cités Perdues) :
// onglets de joueurs avec leur total, pavé à touche « +10 », bouton qu'on peut tenir, en-tête, fin de partie et correction.
import { app } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, pastilles, dire, nomAffiche } from '../ui.js';
import { enteteJeu, ouvrirMenuJeu } from './commun-jeu.js';
import { pageFin } from './partie.js';

export const nombre = (x) => typeof x === 'number' && Number.isFinite(x);
export const copie = (x) => JSON.parse(JSON.stringify(x ?? {}));
// Couleur de profil d'un participant (celle de son premier joueur pour une équipe).
export const couleurDe = (participant) => app.depot.joueur(participant?.joueurs?.[0])?.couleur ?? '#8E99AE';

// Petit dessin fixe, écrit en SVG dans le code de l'écran (jamais de texte venu d'une saisie).
export function dessin(svg) {
  const gabarit = document.createElement('template');
  gabarit.innerHTML = svg.trim();
  return gabarit.content.firstElementChild;
}

// En-tête d'un écran de comptage : retour et menu pendant la partie, croix pendant une correction.
export const enteteComptage = (jeu, idPartie, correction, options = {}) => enteteJeu(correction
  ? { gauche: 'fermer', libelleGauche: 'Annuler la correction', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom) }
  : { gauche: 'retour', libelleGauche: 'Quitter : la partie reste en cours', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom), menu: () => ouvrirMenuJeu(idPartie, options) });

// Onglets des joueurs : pastille, nom, et un texte dessous (le total). « enTete » : le joueur qui mène.
export function ongletsJoueurs({ participants, choisi, texte, enTete = () => false, surChoix }) {
  return participants.map((p) => {
    const nom = app.depot.nomParticipant(p);
    return h('button', { class: `lc-onglet${enTete(p.id) ? ' en-tete' : ''}`, type: 'button', 'aria-pressed': String(p.id === choisi), 'aria-label': `${nom} : ${texte(p.id)}`, onclick: () => surChoix(p.id) },
      h('span', { class: 'lc-qui' }, pastilles(p, 20), h('span', { class: 'ell' }, nom)),
      h('span', { class: 'lc-total num' }, texte(p.id)));
  });
}

// Pavé sans signe, avec une touche « +10 » : elle se tape avant le chiffre des unités (« +10 » puis « 3 » font 13).
export function paveDizaine(taper) {
  const touche = (t, contenu = t, classe = '', libelle = null) => h('button', { type: 'button', class: classe, 'aria-label': libelle, onclick: () => taper(t) }, contenu);
  return h('div', { class: 'pave pave-plis' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => touche(c)),
    touche('+', '+10', 'lc-dizaine', 'Dix de plus'), touche('0'),
    touche('effacer', icone('effacer', 26, 1.8), 'outil-pave', 'Effacer'));
}

// Un bouton qu'on peut tenir : un toucher agit une fois, un appui long répète l'action.
export function maintien(bouton, agir) {
  let delai = null;
  let rythme = null;
  let tenu = false;
  const arreter = () => { clearTimeout(delai); clearInterval(rythme); delai = null; rythme = null; };
  bouton.addEventListener('pointerdown', () => { tenu = false; arreter(); delai = setTimeout(() => { tenu = true; rythme = setInterval(agir, 90); }, 420); });
  for (const fin of ['pointerup', 'pointerleave', 'pointercancel']) bouton.addEventListener(fin, arreter);
  bouton.addEventListener('click', () => { if (!tenu) agir(); tenu = false; });
  return bouton;
}

// Fin d'une saisie : la correction d'une partie passée s'enregistre et l'on revient ; sinon la partie se termine
// et le classement s'affiche, avec la fête.
export async function conclure({ idPartie, detail, resultat, correction }) {
  const depot = app.depot;
  if (correction) {
    await depot.corrigerPartie(idPartie, detail, resultat);
    dire('Correction enregistrée : le classement et les statistiques sont à jour.');
    nav.fermer();
  } else {
    await depot.enregistrerSaisie(idPartie, detail);
    await depot.terminerPartie(idPartie, resultat);
    nav.remplacer(pageFin(idPartie, { fete: true }));
  }
}

// Puces numérotées des manches : elles servent à revenir sur une manche passée.
export function pucesDeManches({ nb, enCours, vue, correction = false, surChoix, classe = 'lc-puce-manche' }) {
  return Array.from({ length: nb }, (_, m) => h('button', {
    type: 'button', class: `${classe}${m < enCours || (correction && m <= enCours) ? ' jouee' : ''}${m === vue ? ' vue' : ''}`,
    disabled: m > enCours, 'aria-label': `Manche ${m + 1}`, 'aria-current': m === vue ? 'true' : null, onclick: () => surChoix(m),
  }, h('span', { class: 'num' }, String(m + 1))));
}

// Tête d'un joueur dans le détail d'une partie : pastille, nom, rang, total.
export function teteDeJoueur(partie, p, total) {
  const rang = partie.resultat?.rangs?.[p.id];
  return h('div', { class: 'tete' }, pastilles(p, 22), h('span', { class: 'ell nom' }, app.depot.nomParticipant(p)),
    rang ? h('span', { class: 'rang' }, rang === 1 ? '1er' : `${rang}e`) : null,
    h('span', { class: 'num total' }, String(total).replace('-', '−')));
}
// Participants du premier au dernier (ordre de table tant que la partie n'est pas classée).
export const duPremierAuDernier = (partie) => [...partie.participants].sort((a, b) => (partie.resultat?.rangs?.[a.id] ?? 0) - (partie.resultat?.rangs?.[b.id] ?? 0));
