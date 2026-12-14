// Twilight Struggle : écran du marqueur à bascule (finition de l'étape 8, choisie par Yanis le 13 décembre 2026)
// et détail d'une partie. La logique est dans js/jeux/twilight-struggle.js. Un seul marqueur de points de victoire,
// de 20 côté USA (à gauche, à l'ouest comme sur la carte) à 20 côté URSS (à droite). On tape les points, puis on
// touche le camp qui les gagne : les deux boutons de camp encadrent le pavé, chacun de son côté de la piste.
import { app, jeuDe } from '../contexte.js';
import { h, icone, pastilles, dire, ouvrirFeuille, action } from '../ui.js';
import { twilightStruggle as regles, VP_MAX, CAMPS, autreCamp } from '../jeux/twilight-struggle.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { boutonAnnuler } from './lot-b-commun.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { preparerFete } from './fete.js';

const ORDRE = ['usa', 'urss']; // de gauche à droite
// Position du pion sur la piste, en pour cent de sa largeur : 20 côté USA à gauche (0 %), 20 côté URSS à droite.
export const gaucheDuPion = (x) => 50 - (x / VP_MAX) * 50;
const ECHANGE = '<svg aria-hidden="true" class="trace" width="20" height="20" viewBox="0 0 24 24" stroke-width="2"><path d="M4 8h15 M15 4l4 4-4 4 M20 16H5 M9 12l-4 4 4 4"/></svg>';
const ETOILE = '<svg aria-hidden="true" class="ts-etoile" viewBox="0 0 24 24"><path d="M12 2.6l2.7 6 6.5.6-4.9 4.4 1.4 6.5L12 16.8l-5.7 3.3 1.4-6.5-4.9-4.4 6.5-.6z"/></svg>';
const lecture = (x) => (x === 0 ? 'Égalité' : CAMPS[x > 0 ? 'usa' : 'urss'].vers);
const coupEcrit = (k) => `${CAMPS[k.c].nom} +${k.n}`;

// La piste : graduations de 5 en 5, deux moitiés aux couleurs des camps, le pion à sa place.
function piste() {
  const pion = h('span', { class: 'ts-pion' }, dessin(ETOILE));
  const valeur = h('span', { class: 'ts-valeur num' });
  const sens = h('span', { class: 'ts-sens' });
  const victoire = h('span', { class: 'ts-victoire', hidden: true }, 'Victoire');
  const crans = Array.from({ length: 9 }, (_, i) => h('span', { class: `ts-cran${i === 4 ? ' zero' : ''}`, style: { left: `${i * 12.5}%` } }));
  const graduations = h('div', { class: 'ts-graduations num', 'aria-hidden': 'true' }, [20, 15, 10, 5, 0, 5, 10, 15, 20].map((n, i) => h('span', { style: { left: `${i * 12.5}%` } }, String(n))));
  const bloc = h('div', { class: 'ts-piste', role: 'img' },
    h('div', { class: 'ts-lecture' }, valeur, sens, victoire),
    h('div', { class: 'ts-rail' }, h('span', { class: 'ts-moitie usa' }), h('span', { class: 'ts-moitie urss' }), crans, pion),
    graduations,
    h('div', { class: 'ts-bouts', 'aria-hidden': 'true' }, h('span', { class: 'usa' }, 'USA'), h('span', { class: 'urss' }, 'URSS')));
  return {
    bloc,
    peindre(x) {
      const camp = x > 0 ? 'usa' : x < 0 ? 'urss' : '';
      valeur.textContent = String(Math.abs(x));
      sens.textContent = lecture(x);
      victoire.hidden = Math.abs(x) < VP_MAX;
      bloc.dataset.camp = camp;
      pion.style.left = `${gaucheDuPion(x)}%`;
      bloc.setAttribute('aria-label', x === 0 ? 'Marqueur à 0 : égalité' : `Marqueur à ${Math.abs(x)} ${lecture(x)}${Math.abs(x) >= VP_MAX ? ' : victoire' : ''}`);
    },
  };
}

export function pageComptageTwilight(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  let detail = { ...regles.depart(), ...copie(depart.detail) };
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  let saisie = '';
  let peindre = () => {};

  function taper(touche) {
    if (touche === 'effacer') saisie = saisie.slice(0, -1);
    else if (/^[0-9]$/.test(touche)) saisie = saisie === '0' ? touche : saisie.length >= 2 ? saisie : saisie + touche;
    else return;
    peindre();
  }

  async function marquer(camp) {
    const n = saisie === '' ? null : Number(saisie);
    if (!n) { dire('Tape d’abord le nombre de points, puis le camp qui les gagne.'); return; }
    if (regles.finie(detail)) { dire('La partie est finie : 20 points. Termine-la, ou annule le dernier coup.'); saisie = ''; peindre(); return; }
    if (n > 2 * VP_MAX) { dire(`${2 * VP_MAX} points au plus d’un coup.`); return; }
    detail = regles.ajouter(detail, camp, n);
    saisie = '';
    peindre();
    if (regles.finie(detail)) dire(`20 points : ${CAMPS[camp].le} ${camp === 'usa' ? 'gagnent' : 'gagne'}.`);
    await enregistrer();
  }

  async function annuler() {
    const avant = regles.annuler(detail);
    if (!avant) { dire('Rien à annuler.'); return; }
    detail = avant;
    peindre();
    await enregistrer();
  }

  async function echanger() {
    detail = regles.echanger(detail, partie());
    const c = regles.camps(partie());
    dire(`${nom(c.usa)} tient maintenant les USA, ${nom(c.urss)} l’URSS.`);
    peindre();
    await enregistrer();
  }

  async function finir(fin) {
    detail = { ...detail, fin };
    await conclure({ idPartie, detail, resultat: regles.resultat(partie()), correction });
  }

  // « Terminer » : à 20 points la partie est jouée ; sinon on dit comment elle finit, ce qui désigne le gagnant.
  function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    if (regles.finie(detail)) { finir({ type: 'marqueur' }); return; }
    const c = regles.camps(partie());
    const x = regles.position(detail);
    const gagne = (camp) => `${nom(c[camp])} gagne`;
    const auMarqueur = x === 0 ? 'Marqueur à 0 : partie nulle' : `${gagne(x > 0 ? 'usa' : 'urss')} : ${Math.abs(x)} ${lecture(x)}`;
    const choix = (icone_, libelle, precision, fin) => action(icone_, libelle, { precision, onclick: () => { feuille.fermer(); finir(fin); } });
    const feuille = ouvrirFeuille({
      titre: 'Comment finit la partie ?', fermer: 'Annuler',
      contenu: [
        choix('drapeau', 'Fin au marqueur', `${auMarqueur}. Décompte final après le dixième tour.`, { type: 'marqueur' }),
        ...ORDRE.map((camp) => choix('couronne', `${camp === 'usa' ? 'Les USA contrôlent' : 'L’URSS contrôle'} l’Europe`, `${gagne(camp)}, quand la carte de décompte de l’Europe est jouée`, { type: 'europe', camp })),
        ...ORDRE.map((camp) => choix('fermer', `DEFCON 1 par ${CAMPS[camp].le}`, `${nom(c[camp])} perd : ${gagne(autreCamp(camp))}`, { type: 'defcon', camp })),
      ],
    });
  }

  const clavier = clavierDeSaisie(taper, () => dire('Touche le camp qui gagne ces points.'));

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const cartes = Object.fromEntries(ORDRE.map((camp) => [camp, {
        nom: h('span', { class: 'ell ts-nom' }),
        pastille: h('span', { class: 'ts-pastille' }),
      }]));
      const camps = h('div', { class: 'ts-camps' },
        ORDRE.map((camp, i) => h('div', { class: `ts-camp ts-camp-${camp}` },
          i === 0 ? cartes[camp].pastille : null,
          h('span', { class: 'ts-qui' }, h('span', { class: 'ts-etiquette' }, CAMPS[camp].nom), cartes[camp].nom),
          i === 1 ? cartes[camp].pastille : null)),
        h('button', { class: 'ts-echanger', type: 'button', 'aria-label': 'Échanger les camps', onclick: echanger }, dessin(ECHANGE)));
      const laPiste = piste();
      const liste = h('div', { class: 'ts-coups', 'aria-label': 'Coups marqués' });
      const ecran = h('span', { class: 'ts-saisie num', 'aria-live': 'polite' });
      const pour = Object.fromEntries(ORDRE.map((camp) => {
        const plus = h('span', { class: 'ts-plus num' });
        const bouton = h('button', { class: `ts-pour ts-pour-${camp}`, type: 'button', onclick: () => marquer(camp) },
          h('span', { class: 'ts-fleche', 'aria-hidden': 'true' }, camp === 'usa' ? '←' : '→'),
          h('span', { class: 'ts-pour-nom' }, CAMPS[camp].nom), plus);
        return [camp, { bouton, plus }];
      }));
      const touche = (t) => h('button', { type: 'button', class: 'ts-chiffre', onclick: () => taper(t) }, t);
      const pave = h('div', { class: 'pave ts-pave' },
        pour.usa.bouton,
        ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(touche),
        h('span', { class: 'ts-ecran' }, ecran),
        touche('0'),
        h('button', { type: 'button', class: 'outil-pave', 'aria-label': 'Effacer le dernier chiffre', onclick: () => taper('effacer') }, icone('effacer', 26, 1.8)),
        pour.urss.bouton);
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const c = regles.camps(p);
        const x = regles.position(detail);
        for (const camp of ORDRE) {
          const participant = depart.participants.find((q) => q.id === c[camp]);
          cartes[camp].nom.textContent = nom(c[camp]);
          cartes[camp].pastille.replaceChildren(pastilles(participant, 30));
          pour[camp].plus.textContent = saisie ? `+${saisie}` : '';
          pour[camp].bouton.setAttribute('aria-label', saisie ? `${saisie} point${Number(saisie) > 1 ? 's' : ''} pour ${CAMPS[camp].le}` : `Points pour ${CAMPS[camp].le}`);
        }
        laPiste.peindre(x);
        const coups = detail.coups ?? [];
        liste.replaceChildren(...(coups.length ? coups.map((k) => h('span', { class: `ts-coup ${k.c}` }, coupEcrit(k))) : [h('span', { class: 'ts-aucun' }, 'Aucun point marqué')]));
        liste.scrollLeft = liste.scrollWidth;
        ecran.textContent = saisie;
        annulerB.classList.toggle('en-attente', !coups.length);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-twilight' },
        enteteComptage(jeu, idPartie, correction),
        h('main', { class: 'ts-corps' }, camps, laPiste.bloc, liste),
        pave,
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Phrase de l'issue d'une partie : qui gagne, et comment.
export function issueEcrite(partie, nom) {
  const c = regles.camps(partie);
  const x = regles.position(partie.detail);
  const { gagnants, raison } = regles.issue(partie);
  if (gagnants.length > 1) return 'Partie nulle : marqueur à 0 après le décompte final.';
  const [camp] = gagnants;
  const qui = `${nom(c[camp])} (${CAMPS[camp].nom}) gagne`;
  if (raison === 'piste') return `${qui} : le marqueur atteint 20.`;
  if (raison === 'europe') return `${qui} : contrôle de l’Europe.`;
  if (raison === 'defcon') return `${qui} : ${CAMPS[autreCamp(camp)].le} ${autreCamp(camp) === 'usa' ? 'ont' : 'a'} fait tomber le DEFCON à 1.`;
  return `${qui} au marqueur : ${Math.abs(x)} ${lecture(x)}.`;
}

// Détail d'une partie passée : la piste avec le marqueur final, les camps, l'issue, puis les coups dans l'ordre.
export function detailTwilight(partie) {
  const nom = (id) => app.depot.nomParticipant(partie.participants.find((p) => p.id === id));
  const laPiste = piste();
  laPiste.peindre(regles.position(partie.detail));
  const coups = partie.detail?.coups ?? [];
  return h('div', { class: 'jeu-twilight detail-lc detail-ts' },
    duPremierAuDernier(partie).map((p) => h('div', { class: `lc-fiche${partie.resultat?.vainqueurs?.includes(p.id) ? ' gagne' : ''}` },
      teteDeJoueur(partie, p, partie.resultat?.scores?.[p.id] ?? 0),
      h('p', { class: 'pied' }, `Tenait ${CAMPS[regles.campDe(partie, p.id) ?? 'usa'].le}`))),
    laPiste.bloc,
    h('p', { class: 'ts-issue' }, issueEcrite(partie, nom)),
    h('p', { class: 'aide petit' }, coups.length ? `${coups.length} coup${coups.length > 1 ? 's' : ''} : ${coups.map(coupEcrit).join(', ')}` : 'Aucun point marqué.'));
}
