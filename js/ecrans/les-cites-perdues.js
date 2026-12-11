// Les Cités Perdues – écran de comptage (maquette « Carnet d'expédition », acceptée par Yanis le 11 décembre 2026)
// et détail d'une partie. La logique de score est dans js/jeux/les-cites-perdues.js. Pas de pavé : une colonne par
// expédition, on touche les cartes posées par le joueur choisi et son bouton « Paris » ; le score de chaque expédition
// s'affiche au-dessus de sa colonne.
import { app, jeuDe } from '../contexte.js';
import { h, pastilles, dire } from '../ui.js';
import { rangEcrit } from '../socle/classement.js';
import { citesPerdues, CARTES_EXPEDITION, PARIS_MAX } from '../jeux/les-cites-perdues.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, couleurDe, dessin, enteteComptage, pucesDeManches, conclure } from './lot-c-commun.js';
import { teteDeFeuille, signe, moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const NB_MANCHES = citesPerdues.nbManches;
const pointsEcrits = (n) => (n === 0 ? '0' : signe(n));
// Ornement : une piste en pointillés et la croix du trésor, derrière le titre.
const route = () => dessin('<svg class="cp-route" aria-hidden="true" viewBox="0 0 390 84" preserveAspectRatio="none"><path d="M-6 62C50 18 96 74 168 30S318 66 396 16" stroke-dasharray="1 8"/><path d="M352 8l12 12M364 8l-12 12"/></svg>');

export function pageComptageCites(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...citesPerdues.depart(), ...copie(depart.detail) };
  if (!detail.manches?.length) detail.manches = [{}];
  const couleurs = citesPerdues.couleurs(detail);
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const participant = (id) => depart.participants.find((p) => p.id === id);
  const nom = (id) => depot.nomParticipant(participant(id));
  const autre = (id) => ids.find((x) => x !== id);
  const enCours = () => detail.manches.length - 1;
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const premierASaisir = (m) => ids.find((id) => !citesPerdues.manche(detail.manches[m], ids, couleurs).saisis[id]) ?? ids[0];
  const vue = { m: enCours(), id: premierASaisir(enCours()) };
  let peindre = () => {};

  function choisir(m, id = premierASaisir(m)) { Object.assign(vue, { m, id }); peindre(); }
  const suivant = () => choisir(vue.m, autre(vue.id));

  async function toucher(couleur, carte) {
    if (!citesPerdues.poser(detail.manches[vue.m], ids, vue.id, couleur.id, carte)) { dire(`${nom(autre(vue.id))} a déjà le ${carte} ${couleur.nom.toLowerCase()}.`); return; }
    peindre();
    await enregistrer();
  }
  async function parier(couleur) {
    const manche = detail.manches[vue.m];
    const avant = citesPerdues.paris(manche[vue.id]?.[couleur.id]);
    const apres = citesPerdues.parier(manche, ids, vue.id, couleur.id);
    if (!avant && !apres) dire(`${nom(autre(vue.id))} a déjà les ${PARIS_MAX} cartes Pari de cette expédition.`);
    peindre();
    await enregistrer();
  }

  async function terminer() {
    const p = partie();
    const jouees = citesPerdues.jouees(p);
    const fautive = jouees.findIndex((manche, m) => citesPerdues.blocageManche(manche, ids, m, detail));
    if (!jouees.length || fautive >= 0) { dire(citesPerdues.blocage(p)); if (fautive >= 0) choisir(fautive); return; }
    const garde = { ...detail, manches: jouees };
    await conclure({ idPartie, detail: garde, resultat: citesPerdues.resultat({ ...p, detail: garde }), correction });
  }

  async function valider() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    if (correction) { await terminer(); return; }
    if (vue.m < enCours()) { choisir(enCours()); return; }
    const manque = citesPerdues.blocageManche(detail.manches[enCours()], ids, enCours(), detail);
    if (manque) {
      const sans = ids.filter((id) => !citesPerdues.manche(detail.manches[enCours()], ids, couleurs).saisis[id]);
      dire(sans.length === 1 ? `Il manque les expéditions de ${nom(sans[0])}.` : manque);
      if (sans.length) choisir(enCours(), sans[0]);
      return;
    }
    if (citesPerdues.jouees(partie()).length >= NB_MANCHES) { await terminer(); return; }
    detail.manches.push({});
    choisir(enCours(), ids[0]);
    await depot.enregistrerSaisie(idPartie, detail);
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const titreManche = h('span', { class: 'titre-jeu' });
      const puces = h('span', { class: 'cp-manches' });
      const onglets = h('div', { class: 'cp-onglets' });
      const consigne = h('div', { class: 'cp-consigne' });
      const colonnes = h('div', { class: `cp-colonnes${couleurs.length > 5 ? ' six' : ''}`, style: { '--colonnes': String(couleurs.length) } });
      const bouton = h('button', { class: 'bouton-plein grand', type: 'button', onclick: valider });

      peindre = () => {
        const p = partie();
        const manche = detail.manches[vue.m];
        const calcul = citesPerdues.manche(manche, ids, couleurs);
        const totaux = citesPerdues.totaux(p);
        const adverse = autre(vue.id);

        titreManche.replaceChildren('Manche ', h('span', { class: 'num' }, String(vue.m + 1)), ' sur ', h('span', { class: 'num' }, String(NB_MANCHES)));
        puces.replaceChildren(...pucesDeManches({ nb: NB_MANCHES, enCours: enCours(), vue: vue.m, correction, surChoix: (m) => choisir(m) }));

        onglets.replaceChildren(...depart.participants.map((x) => h('button', { class: 'cp-onglet', type: 'button', 'aria-pressed': String(x.id === vue.id), onclick: () => choisir(vue.m, x.id) },
          h('span', { class: 'cp-qui' },
            h('span', { class: 'cp-nom' }, pastilles(x, 22), h('span', { class: 'ell' }, depot.nomParticipant(x))),
            h('span', { class: 'cp-manche num' }, calcul.saisis[x.id] ? `Manche : ${pointsEcrits(calcul.points[x.id])}` : 'Manche à saisir')),
          h('span', { class: 'cp-total num' }, moins(totaux[x.id])))));

        consigne.textContent = `Expéditions de ${nom(vue.id)} : touche les cartes posées`;

        colonnes.replaceChildren(...couleurs.map((c) => {
          const e = manche[vue.id]?.[c.id];
          const score = citesPerdues.expedition(e);
          const paris = citesPerdues.paris(e);
          const miennes = citesPerdues.cartes(e);
          const autres = citesPerdues.cartes(manche[adverse]?.[c.id]);
          return h('div', { class: 'cp-colonne', 'data-couleur': c.id },
            h('span', { class: 'cp-couleur' }, c.nom),
            h('span', { class: `cp-score num${score.points < 0 ? ' moins' : ''}${score.commencee ? '' : ' rien'}` }, score.commencee ? pointsEcrits(score.points) : '·'),
            h('span', { class: 'cp-bonus num' }, score.bonus ? `bonus +${score.bonus}` : ''),
            h('button', { class: 'cp-pari', type: 'button', 'aria-label': `Paris sur l’expédition ${c.nom.toLowerCase()} : ${paris}`, onclick: () => parier(c) },
              paris ? h('span', { class: 'cp-fois num' }, `Pari ×${paris + 1}`) : h('span', { class: 'cp-lib' }, 'Paris'),
              h('span', { class: 'cp-pions', 'aria-hidden': 'true' }, Array.from({ length: PARIS_MAX }, (_, k) => h('span', { class: k < paris ? 'pose' : '' })))),
            CARTES_EXPEDITION.map((n) => {
              const posee = miennes.includes(n);
              const prise = autres.includes(n);
              return h('button', { class: `cp-carte num${posee ? ' posee' : ''}${prise ? ' prise' : ''}`, type: 'button', 'aria-pressed': String(posee), 'aria-label': `${n} ${c.nom.toLowerCase()}${prise ? `, à ${nom(adverse)}` : ''}`, onclick: () => toucher(c, n) },
                String(n), prise ? h('span', { class: 'cp-point', 'aria-hidden': 'true', style: { background: couleurDe(participant(adverse)) } }) : null);
            }));
        }));

        const n = enCours() + 1;
        bouton.textContent = correction ? 'Enregistrer la correction' : vue.m < enCours() ? `Revenir à la manche ${n}` : n >= NB_MANCHES ? 'Terminer la partie' : `Valider la manche ${n}`;
        bouton.classList.toggle('en-attente', correction ? citesPerdues.blocage(p) !== null : vue.m === enCours() && citesPerdues.blocageManche(manche, ids, vue.m, detail) !== null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-cites' },
        route(),
        enteteComptage(jeu, idPartie, correction, { terminer }),
        h('div', { class: 'sous-titre-jeu' }, titreManche, puces),
        onglets,
        h('main', { class: 'cp-corps' }, consigne, colonnes),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Suivant'),
          bouton));
    },
  };
}

// Détail d'une partie passée : manche par manche, le score de chaque expédition des deux joueurs.
export function detailCites(partie) {
  const ids = partie.participants.map((p) => p.id);
  const detail = { ...citesPerdues.depart(), ...(partie.detail ?? {}) };
  const couleurs = citesPerdues.couleurs(detail);
  const manches = citesPerdues.jouees({ ...partie, detail });
  const sommes = citesPerdues.totaux({ ...partie, detail: { ...detail, manches } });
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const rangs = partie.resultat?.rangs ?? {};
  return h('div', { class: 'jeu-cites detail-cites', style: { '--colonnes': String(ids.length) } },
    teteDeFeuille(partie, gagnants),
    h('div', { class: 'fs-rangs' }, manches.map((manche, m) => {
      const calcul = citesPerdues.manche(manche, ids, couleurs);
      return h('div', { class: 'fs-rang' }, h('span', { class: 'fs-num num' }, String(m + 1)),
        ids.map((id) => h('span', { class: 'fs-case cp-detail' },
          h('span', { class: `cp-pts num${calcul.points[id] < 0 ? ' moins' : ''}` }, pointsEcrits(calcul.points[id])),
          h('span', { class: 'cp-pastilles' }, couleurs.map((c) => {
            const score = citesPerdues.expedition(manche[id]?.[c.id]);
            return score.commencee ? h('span', { class: 'cp-pastille num', 'data-couleur': c.id }, moins(score.points)) : null;
          })))));
    })),
    h('div', { class: 'fs-rang fs-totaux' }, h('span', { class: 'fs-libelle' }, 'Total'), ids.map((id) => h('span', { class: `num fs-total${gagnants.includes(id) ? ' gagne' : ''}` }, moins(sommes[id])))),
    Object.keys(rangs).length ? h('div', { class: 'fs-rang fs-places' }, h('span', {}), ids.map((id) => h('span', {}, rangEcrit(rangs[id])))) : null,
    h('p', { class: 'cp-note' }, 'Sous les points de chaque manche : le score de chaque expédition commencée, dans sa couleur. Une expédition coûte 20 points, les Paris multiplient, 8 cartes ou plus ajoutent 20 points.'));
}
