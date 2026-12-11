// SCOUT – écran de comptage (maquette « Chapiteau », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/scout.js. Un rang par joueur : cartes gagnées, jetons, cartes en main, au pavé ;
// des puces pour dire qui a clos la manche, sur le modèle de « Qui a clos » à Skyjo. Une guirlande de fanions
// numérotés sert à revenir sur une manche passée.
import { app, jeuDe } from '../contexte.js';
import { h, pastilles, dire } from '../ui.js';
import { rangEcrit } from '../socle/classement.js';
import { scout, CHAMPS_SCOUT } from '../jeux/scout.js';
import { themeDuJeu } from '../jeux/themes.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { nombre, copie, enteteComptage, paveDizaine, pucesDeManches, conclure } from './lot-c-commun.js';
import { teteDeFeuille, signe, moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const LIBELLES = { gagnees: 'Cartes gagnées', jetons: 'Jetons', main: 'Cartes en main' };
const NOMBRE_MAX = 45; // toutes les cartes du jeu

export function pageComptageScout(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = copie(depart.detail?.manches?.length ? depart.detail : scout.depart());
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const participant = (id) => depart.participants.find((p) => p.id === id);
  const nom = (id) => depot.nomParticipant(participant(id));
  const nbManches = scout.nbManches(depart);
  const enCours = () => detail.manches.length - 1;
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));

  // Les cases du pavé, joueur après joueur : cartes gagnées, jetons, cartes en main.
  const CASES = ids.flatMap((id) => CHAMPS_SCOUT.map((champ) => ({ id, champ })));
  const vide = (m, c) => !nombre(detail.manches[m][c.champ]?.[c.id]);
  const premiere = (m) => CASES.find((c) => vide(m, c)) ?? CASES[0];
  const vue = { m: enCours(), ...premiere(enCours()) };
  let dizaines = 0; // touche « +10 » : les dizaines du nombre à venir
  let peindre = () => {};

  function choisir(m, id, champ) { Object.assign(vue, { m, id, champ }); dizaines = 0; peindre(); }
  const allerA = (m) => { const c = premiere(m); choisir(m, c.id, c.champ); };
  function avancer({ vides = true } = {}) {
    const i = CASES.findIndex((c) => c.id === vue.id && c.champ === vue.champ);
    const apres = [...CASES.slice(i + 1), ...CASES.slice(0, Math.max(0, i))];
    const prochaine = vides ? apres.find((c) => vide(vue.m, c)) : apres[0];
    if (prochaine) Object.assign(vue, prochaine);
    dizaines = 0;
  }
  const suivant = () => { avancer({ vides: false }); peindre(); };

  async function taper(touche) {
    const table = (detail.manches[vue.m][vue.champ] ??= {});
    if (touche === '+') { dizaines = dizaines >= 4 ? 0 : dizaines + 1; peindre(); return; }
    if (touche === 'effacer') { if (dizaines) dizaines = 0; else delete table[vue.id]; }
    else if (!/^[0-9]$/.test(touche)) return;
    else {
      const n = dizaines * 10 + Number(touche);
      if (n > NOMBRE_MAX) { dire(`Le jeu ne compte que ${NOMBRE_MAX} cartes.`); dizaines = 0; peindre(); return; }
      table[vue.id] = n;
      avancer();
    }
    peindre();
    await enregistrer();
  }
  async function clore(id) {
    const manche = detail.manches[vue.m];
    manche.clos = manche.clos === id ? null : id;
    peindre();
    await enregistrer();
  }

  async function valider() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    if (!correction && vue.m < enCours()) { allerA(enCours()); return; }
    const p = partie();
    if (!correction) {
      const manque = scout.blocageManche(detail.manches[enCours()], ids, enCours());
      if (manque) { dire(manque); allerA(enCours()); return; }
    }
    const jouees = scout.jouees(p);
    const fautive = jouees.findIndex((manche, m) => scout.blocageManche(manche, ids, m));
    if (!jouees.length || fautive >= 0) { dire(scout.blocage(p)); if (fautive >= 0) allerA(fautive); return; }
    if (correction || jouees.length >= nbManches) {
      const garde = { ...detail, manches: jouees };
      await conclure({ idPartie, detail: garde, resultat: scout.resultat({ ...p, detail: garde }), correction });
    } else {
      detail.manches.push(scout.nouvelleManche());
      allerA(enCours()); // avant l'enregistrement : une touche tapée aussitôt ne doit pas tomber dans la manche validée
      await depot.enregistrerSaisie(idPartie, detail);
    }
  }

  const clavier = clavierDeSaisie(taper, suivant, { touches: '+' });

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const titreManche = h('span', { class: 'titre-jeu' });
      const fanions = h('div', { class: 'sc-fanions' });
      const rangs = h('div', { class: 'sc-rangs' });
      const puces = h('div', { class: 'puces-clos' });
      const bouton = h('button', { class: 'bouton-plein grand', type: 'button', onclick: valider });

      peindre = () => {
        const p = partie();
        const manche = detail.manches[vue.m];
        const calcul = scout.manche(manche, ids);
        const totaux = scout.totaux(p);
        titreManche.replaceChildren('Manche ', h('span', { class: 'num' }, String(vue.m + 1)), ' sur ', h('span', { class: 'num' }, String(nbManches)));
        fanions.replaceChildren(...pucesDeManches({ nb: nbManches, enCours: enCours(), vue: vue.m, correction, surChoix: allerA, classe: 'sc-fanion' }));

        rangs.replaceChildren(...ids.map((id) => {
          const points = calcul.points[id];
          const boite = (champ) => {
            const v = manche[champ]?.[id];
            const actif = vue.id === id && vue.champ === champ;
            const horsCompte = champ === 'main' && manche.clos === id && nombre(v) && v > 0;
            const contenu = actif && dizaines ? [String(dizaines), h('span', { class: 'sc-attente' }, '_')] : nombre(v) ? String(v) : '';
            return h('button', { type: 'button', class: `sc-case sc-${champ}${actif ? ' actif' : ''}${horsCompte ? ' hors-compte' : ''}`, 'aria-pressed': String(actif), 'aria-label': `${LIBELLES[champ]} de ${nom(id)}`, onclick: () => choisir(vue.m, id, champ) },
              h('span', { class: 'num' }, contenu));
          };
          return h('div', { class: 'sc-rang' },
            h('span', { class: 'sc-joueur' }, pastilles(participant(id), 30),
              h('span', { class: 'sc-nom' }, h('span', { class: 'ell' }, nom(id)), manche.clos === id ? h('span', { class: 'sc-etat' }, 'a clos') : null)),
            boite('gagnees'), boite('jetons'), boite('main'),
            h('span', { class: 'sc-total' }, h('span', { class: 'num' }, moins(totaux[id])),
              h('span', { class: `sc-gain num${points < 0 ? ' moins' : points > 0 ? ' plus' : ''}` }, nombre(points) ? (points === 0 ? '0' : signe(points)) : '·')));
        }));

        puces.replaceChildren(...depart.participants.map((x) => h('button', { type: 'button', class: 'puce-clos', 'aria-pressed': String(manche.clos === x.id), onclick: () => clore(x.id) },
          pastilles(x, 20), h('span', { class: 'ell' }, depot.nomParticipant(x)))));

        const n = enCours() + 1;
        bouton.textContent = correction ? 'Enregistrer la correction' : vue.m < enCours() ? `Revenir à la manche ${n}` : n >= nbManches ? 'Terminer la partie' : `Valider la manche ${n}`;
        bouton.classList.toggle('en-attente', correction ? scout.blocage(p) !== null : vue.m === enCours() && scout.blocageManche(detail.manches[enCours()], ids, enCours()) !== null);
        rangs.querySelector('.sc-case.actif')?.scrollIntoView({ block: 'nearest' });
      };
      peindre();

      return h('div', { class: `ecran-fixe jeu-scout${ids.length > 4 ? ' serre' : ''}`, style: { '--nb': String(ids.length) } },
        h('div', { class: 'sc-bandeau', 'aria-hidden': 'true' }),
        enteteComptage(jeu, idPartie, correction),
        fanions,
        h('div', { class: 'sous-titre-jeu' }, titreManche, h('span', {}, ids.length === 2 ? 'Deux manches à deux' : 'Une manche par joueur')),
        h('main', { class: 'sc-table' },
          h('div', { class: 'sc-colonnes' }, h('span', {}), h('span', {}, 'Gagnées'), h('span', {}, 'Jetons'), h('span', {}, 'En main'), h('span', {}, 'Total')),
          rangs),
        h('section', { class: 'zone-clos' }, h('span', { class: 'question-clos' }, 'Qui a clos la manche ? Sa main ne compte pas.'), puces),
        paveDizaine(taper),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Suivant'),
          bouton));
    },
  };
}

// Détail d'une partie passée : une case par joueur et par manche (points, puis cartes gagnées, jetons et cartes en main).
export function detailScout(partie) {
  const ids = partie.participants.map((p) => p.id);
  const manches = scout.jouees(partie);
  const sommes = scout.totaux({ ...partie, detail: { manches } });
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const rangs = partie.resultat?.rangs ?? {};
  return h('div', { class: `jeu-scout detail-scout${ids.length > 4 ? ' serre' : ''}`, style: { '--colonnes': String(ids.length) } },
    teteDeFeuille(partie, gagnants),
    h('div', { class: 'fs-rangs' }, manches.map((manche, m) => {
      const calcul = scout.manche(manche, ids);
      return h('div', { class: 'fs-rang' }, h('span', { class: 'fs-num num' }, String(m + 1)),
        ids.map((id) => {
          const points = calcul.points[id];
          const [g, j, c] = CHAMPS_SCOUT.map((champ) => manche[champ]?.[id]);
          return h('span', { class: `fs-case sc-detail${manche.clos === id ? ' clos' : ''}` },
            h('span', { class: `sc-pts num${points < 0 ? ' moins' : ''}` }, nombre(points) ? (points === 0 ? '0' : signe(points)) : '·'),
            h('span', { class: 'sc-precision num' }, [g, j, c].every(nombre) ? `${g} · ${j} · ${c}` : ''));
        }));
    })),
    h('div', { class: 'fs-rang fs-totaux' }, h('span', { class: 'fs-libelle' }, 'Total'), ids.map((id) => h('span', { class: `num fs-total${gagnants.includes(id) ? ' gagne' : ''}` }, moins(sommes[id])))),
    Object.keys(rangs).length ? h('div', { class: 'fs-rang fs-places' }, h('span', {}), ids.map((id) => h('span', {}, rangEcrit(rangs[id])))) : null,
    h('p', { class: 'sc-note' }, 'Sous les points de chaque manche : cartes gagnées, jetons, cartes en main. La case encadrée est celle du joueur qui a clos la manche : sa main ne compte pas.'));
}
