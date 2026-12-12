// King of Tokyo et King of New York : écran de comptage (maquette « Kaiju », acceptée par Yanis le 12 décembre 2026)
// et détail d'une partie. La logique est dans js/jeux/king-of-tokyo.js. Une carte par monstre : une étoile pour les
// points de victoire, un cœur pour la vie, chacun entre ses boutons - et +. Pas de pavé, pas d'onglets.
import { app, jeuDe } from '../contexte.js';
import { h, icone, pastilles, dire } from '../ui.js';
import { boiteKing, POINTS_MAX, VIE_DEPART, VIE_MAX } from '../jeux/king-of-tokyo.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, terminerAvantLaFin } from './lot-b-commun.js';
import { preparerFete } from './fete.js';

// La ligne d'immeubles sous le titre : une silhouette et quelques fenêtres allumées, dessinées pour l'app.
const TOITS = [[14, 20], [10, 12], [8, 20], [16, 8], [10, 20], [12, 14], [8, 20], [6, 5], [4, 1], [6, 5], [10, 20], [14, 11], [8, 20], [18, 6], [10, 20], [10, 13], [8, 20], [14, 3], [10, 20],
  [12, 10], [8, 20], [6, 6], [4, 2], [6, 6], [10, 20], [16, 12], [8, 20], [12, 7], [10, 20], [14, 11], [8, 20], [16, 4], [10, 20], [12, 13], [8, 20], [14, 9], [8, 20], [10, 15]];
const FENETRES = [[38, 12], [44, 18], [93, 10], [151, 10], [158, 17], [183, 8], [189, 15], [262, 12], [268, 20], [301, 9], [346, 9], [352, 16], [372, 19]];
function ville() {
  let x = 0;
  const trace = TOITS.reduce((t, [largeur, y]) => { x += largeur; return `${t}V${y}H${x}`; }, 'M0 34');
  return dessin(`<svg aria-hidden="true" class="kg-ville" viewBox="0 0 390 34" preserveAspectRatio="none"><path class="kg-immeubles" d="${trace}V20H390V34z"/>${
    FENETRES.map(([fx, fy]) => `<rect class="kg-fenetre" x="${fx}" y="${fy}" width="3" height="3"/>`).join('')}</svg>`);
}
const ETOILE = 'M12 1.6l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.4 5.7 21l1.5-7.1L1.8 9l7.2-.8z';
const COEUR = 'M12 21.2C5.2 16.4 1.6 12.6 1.6 8.4A5.3 5.3 0 0 1 12 6.2a5.3 5.3 0 0 1 10.4 2.2c0 4.2-3.6 8-10.4 12.8z';
const forme = (classe, chemin) => dessin(`<svg aria-hidden="true" class="${classe}" viewBox="0 0 24 24"><path d="${chemin}"/></svg>`);

export function pageComptageKing(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const regles = boiteKing(depart.module);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...regles.depart(), ...copie(depart.detail) };
  detail.monstres ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  let peindre = () => {};

  async function changer(id, quoi, delta, options = {}) {
    const suite = regles.changer(detail, id, quoi, delta, options);
    if (!suite) {
      if (quoi === 'vie' && delta > 0) dire(regles.monstre(detail, id).vie >= VIE_MAX ? `Pas plus de ${VIE_MAX} points de vie.` : `${VIE_DEPART} points de vie au plus. Avec une carte qui en donne plus, tiens le bouton +.`);
      else if (quoi === 'points' && delta > 0) dire(`${POINTS_MAX} points : c’est la victoire.`);
      return;
    }
    const avant = partie();
    coups.noter(detail);
    detail = suite;
    peindre();
    // Ce coup amène-t-il la fin de la partie ? On le dit une fois, sans rien imposer.
    const p = partie();
    if (!regles.finie(avant) && regles.finie(p)) {
      const debout = regles.enLice(p);
      if (debout.length === 1) dire(`Il ne reste que ${nom(debout[0])} debout.`);
      else dire(`${nom(id)} atteint ${POINTS_MAX} points : en vie à la fin de son tour, c’est gagné.`);
    } else if (quoi === 'vie' && regles.elimine(detail, id) && !regles.elimine(avant.detail, id)) dire(`${nom(id)} est K.-O.`);
    await enregistrer();
  }

  async function annuler() {
    const avant = coups.reprendre();
    if (!avant) { dire('Rien à annuler.'); return; }
    detail = avant;
    peindre();
    await enregistrer();
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    const manque = regles.blocage(p);
    if (manque) { dire(manque); return; }
    if (!correction && !regles.finie(p) && !await terminerAvantLaFin('Le monstre en vie qui a le plus de points gagne.')) return;
    await conclure({ idPartie, detail, resultat: regles.resultat(p), correction });
  }

  // Le bouton + du cœur : un toucher ajoute une vie jusqu'à 10 ; tenu, il dépasse 10 (carte qui le permet).
  function plusDeVie(bouton, id) {
    let delai = null;
    let tenu = false;
    const arreter = () => { clearTimeout(delai); delai = null; };
    bouton.addEventListener('pointerdown', () => { tenu = false; arreter(); delai = setTimeout(() => { tenu = true; changer(id, 'vie', 1, { auDela: true }); }, 520); });
    for (const fin of ['pointerup', 'pointerleave', 'pointercancel']) bouton.addEventListener(fin, arreter);
    bouton.addEventListener('click', () => { if (!tenu) changer(id, 'vie', 1); tenu = false; });
    bouton.addEventListener('contextmenu', (e) => e.preventDefault());
    return bouton;
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const pas = (libelle, trace, agir) => h('button', { class: 'kg-pas', type: 'button', 'aria-label': libelle, onclick: agir }, icone(trace, 22, 2.6));
      const lice = h('span', { class: 'kg-lice' });
      const cartes = depart.participants.map((p) => {
        const points = h('span', { class: 'num' });
        const vie = h('span', { class: 'num' });
        const puce = h('span', { class: 'kg-puce' });
        const plusVie = plusDeVie(h('button', { class: 'kg-pas', type: 'button', 'aria-label': `Un point de vie de plus pour ${nom(p.id)}` }, icone('plus', 22, 2.6)), p.id);
        const carte = h('section', { class: 'kg-carte', 'aria-label': nom(p.id) },
          h('span', { class: 'kg-lisere', 'aria-hidden': 'true', style: { background: depot.joueur(p.joueurs[0])?.couleur ?? '#8E99AE' } }),
          h('div', { class: 'kg-tete' }, pastilles(p, 26), h('span', { class: 'ell kg-nom' }, nom(p.id)), puce),
          h('div', { class: 'kg-compteurs' },
            h('div', { class: 'kg-compteur' },
              pas(`Un point de victoire de moins pour ${nom(p.id)}`, 'moins', () => changer(p.id, 'points', -1)),
              h('span', { class: 'kg-etoile' }, forme('kg-forme', ETOILE), points),
              pas(`Un point de victoire de plus pour ${nom(p.id)}`, 'plus', () => changer(p.id, 'points', 1))),
            h('div', { class: 'kg-compteur' },
              pas(`Un point de vie de moins pour ${nom(p.id)}`, 'moins', () => changer(p.id, 'vie', -1)),
              h('span', { class: 'kg-coeur' }, forme('kg-forme', COEUR), vie),
              plusVie)));
        return { id: p.id, carte, points, vie, puce };
      });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const debout = regles.enLice(p);
        const max = Math.max(0, ...debout.map((id) => regles.monstre(detail, id).points));
        for (const c of cartes) {
          const m = regles.monstre(detail, c.id);
          const ko = m.vie === 0;
          c.points.textContent = String(m.points);
          c.vie.textContent = String(m.vie);
          c.carte.classList.toggle('ko', ko);
          const etat = ko ? 'K.-O.' : debout.length > 1 && max > 0 && m.points === max ? 'En tête' : '';
          c.puce.textContent = etat;
          c.puce.hidden = !etat;
          c.puce.classList.toggle('tete', etat === 'En tête');
          c.carte.querySelector('.kg-etoile').setAttribute('aria-label', `${m.points} points de victoire`);
          c.carte.querySelector('.kg-coeur').setAttribute('aria-label', `${m.vie} points de vie`);
        }
        lice.textContent = `${debout.length} en lice`;
        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && !regles.finie(p));
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-king' },
        enteteComptage(jeu, idPartie, correction),
        ville(),
        h('div', { class: 'kg-regle' }, h('span', { class: 'ell' }, `Premier à ${POINTS_MAX} points, ou dernier debout`), lice),
        h('main', { class: `kg-cartes${ids.length > 4 ? ' serre' : ''}` }, cartes.map((c) => c.carte)),
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Détail d'une partie passée : les points de victoire et la vie de chaque monstre, du premier au dernier.
export function detailKing(partie) {
  const regles = boiteKing(partie.module);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-king detail-lc detail-kg' },
    duPremierAuDernier(partie).map((p) => {
      const m = regles.monstre(partie.detail ?? {}, p.id);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, m.points),
        h('p', { class: 'pied num' }, m.vie === 0 ? 'K.-O.' : `${m.vie} point${m.vie > 1 ? 's' : ''} de vie à la fin`));
    }),
    h('p', { class: 'aide petit' }, `Gagne le premier monstre à ${POINTS_MAX} points de victoire encore en vie, ou le dernier debout.`));
}
