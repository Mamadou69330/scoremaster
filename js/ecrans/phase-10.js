// Phase 10 – écran de comptage (maquette « Dix phases », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/phase-10.js. Pas de pavé : un rang par joueur (sa phase, un bouton « Réussie »),
// puis un toucher par carte restée en main du joueur choisi. Une piste des dix phases porte les pions des joueurs.
import { app, jeuDe } from '../contexte.js';
import { h, icone, pastilles, dire } from '../ui.js';
import { rangEcrit } from '../socle/classement.js';
import { phase10, PHASES_10, CARTES_PHASE10, MAIN_MAX_PHASE10 } from '../jeux/phase-10.js';
import { themeDuJeu } from '../jeux/themes.js';
import { nombre, copie, enteteComptage, conclure } from './lot-c-commun.js';
import { teteDeFeuille, signe } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const NB_PHASES = PHASES_10.length;
const couleurDePhase = (n) => `p10-c${((n - 1) % 4) + 1}`;

export function pageComptagePhase10(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = copie(depart.detail?.manches?.length ? depart.detail : phase10.depart());
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const participant = (id) => depart.participants.find((p) => p.id === id);
  const nom = (id) => depot.nomParticipant(participant(id));
  const enCours = () => detail.manches.length - 1;
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const vue = { m: enCours(), id: ids[0] };
  const ajouts = []; // cartes touchées depuis l'ouverture de l'écran, pour « Retirer » : { m, id, carte }
  let peindre = () => {};

  function choisir(m, id = vue.id) { Object.assign(vue, { m, id }); peindre(); }
  const suivant = () => choisir(vue.m, ids[(ids.indexOf(vue.id) + 1) % ids.length]);
  const mainDe = (m, id) => ((detail.manches[m].mains ??= {})[id] ??= {});

  async function basculer(id) {
    const reussies = (detail.manches[vue.m].reussies ??= {});
    if (reussies[id]) delete reussies[id]; else reussies[id] = true;
    vue.id = id;
    peindre();
    await enregistrer();
  }
  async function ajouter(carte) {
    const main = mainDe(vue.m, vue.id);
    if (phase10.nbCartes(main) >= MAIN_MAX_PHASE10) { dire(`Une main compte ${MAIN_MAX_PHASE10} cartes au plus.`); return; }
    main[carte] = (nombre(main[carte]) ? main[carte] : 0) + 1;
    ajouts.push({ m: vue.m, id: vue.id, carte });
    peindre();
    await enregistrer();
  }
  // « Retirer » : la dernière carte touchée pour ce joueur ; à défaut, une carte de la sorte la plus chère qu'il a en main.
  async function retirer() {
    const main = mainDe(vue.m, vue.id);
    if (!phase10.nbCartes(main)) return;
    let k = -1;
    for (let i = ajouts.length - 1; i >= 0 && k < 0; i -= 1) if (ajouts[i].m === vue.m && ajouts[i].id === vue.id && main[ajouts[i].carte] > 0) k = i;
    const carte = k >= 0 ? ajouts.splice(k, 1)[0].carte : [...CARTES_PHASE10].reverse().find((c) => main[c.id] > 0).id;
    main[carte] -= 1;
    if (!main[carte]) delete main[carte];
    peindre();
    await enregistrer();
  }

  // La manche telle qu'elle sera validée : le joueur qui a vidé sa main a forcément réussi sa phase, l'app le coche pour lui.
  const avecCoche = (manche) => {
    const vide = phase10.videDe(manche, ids);
    return vide && !manche.reussies?.[vide] && !phase10.mancheVide(manche, ids) ? { ...manche, reussies: { ...manche.reussies, [vide]: true } } : manche;
  };

  async function terminer() {
    const p = partie();
    const jouees = phase10.jouees(p);
    const fautive = jouees.findIndex((manche, m) => phase10.blocageManche(manche, ids, m));
    if (!jouees.length || fautive >= 0) { dire(phase10.blocage(p)); if (fautive >= 0) choisir(fautive); return; }
    const garde = { ...detail, manches: jouees };
    await conclure({ idPartie, detail: garde, resultat: phase10.resultat({ ...p, detail: garde }), correction });
  }

  async function valider() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    if (correction) { await terminer(); return; }
    if (vue.m < enCours()) { choisir(enCours()); return; }
    detail.manches[enCours()] = avecCoche(detail.manches[enCours()]);
    const manche = detail.manches[enCours()];
    const manque = phase10.blocageManche(manche, ids, enCours());
    if (manque) { dire(manque); peindre(); await enregistrer(); return; }
    if (phase10.finie(partie())) { await terminer(); return; }
    detail.manches.push(phase10.nouvelleManche());
    choisir(enCours(), ids[0]);
    await depot.enregistrerSaisie(idPartie, detail);
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const titreManche = h('span', { class: 'titre-jeu' });
      const avant = h('button', { class: 'p10-fleche', type: 'button', 'aria-label': 'Manche précédente', onclick: () => choisir(vue.m - 1) }, icone('retour', 20, 2.4));
      const apres = h('button', { class: 'p10-fleche', type: 'button', 'aria-label': 'Manche suivante', onclick: () => choisir(vue.m + 1) }, icone('suite', 20, 2.4));
      const piste = h('div', { class: 'p10-piste' });
      const rangs = h('div', { class: 'p10-rangs' });
      const titreMain = h('span', { class: 'p10-titre' });
      const pointsMain = h('span', { class: 'p10-points num' });
      const cartes = h('div', { class: 'p10-cartes' });
      const bouton = h('button', { class: 'bouton-plein grand', type: 'button', onclick: valider });

      peindre = () => {
        const p = partie();
        const manche = detail.manches[vue.m];
        const calcul = phase10.manche(manche, ids);
        const phases = phase10.phases(p, vue.m);
        const totaux = phase10.totaux(p);
        const saisie = !phase10.mancheVide(manche, ids);

        titreManche.replaceChildren('Manche ', h('span', { class: 'num' }, String(vue.m + 1)));
        avant.disabled = vue.m <= 0;
        apres.disabled = vue.m >= enCours();

        piste.replaceChildren(...PHASES_10.map((texte, i) => {
          const ici = depart.participants.filter((x) => phases[x.id] === i + 1);
          return h('div', { class: `p10-etape${ici.length ? ' occupee' : ''}`, title: texte },
            h('span', { class: 'p10-pions', 'aria-hidden': 'true' }, ici.map((x) => pastilles(x, 14))),
            h('span', { class: 'p10-numero' }, String(i + 1)));
        }));

        rangs.replaceChildren(...ids.map((id) => {
          const reussie = Boolean(manche.reussies?.[id]);
          const points = calcul.points[id];
          const vide = saisie && calcul.vides.length === 1 && calcul.vides[0] === id;
          return h('div', { class: `p10-rang${vue.id === id ? ' choisi' : ''}` },
            h('button', { class: 'p10-joueur', type: 'button', 'aria-pressed': String(vue.id === id), 'aria-label': `Cartes en main de ${nom(id)}`, onclick: () => choisir(vue.m, id) },
              pastilles(participant(id), 32),
              h('span', { class: 'p10-nom' }, h('span', { class: 'ell' }, nom(id)), h('span', { class: 'ell p10-phase' }, `${PHASES_10[phases[id] - 1]}${vide ? ', main vide' : ''}`))),
            h('span', { class: `p10-badge ${couleurDePhase(phases[id])}`, 'aria-label': `Phase ${phases[id]}` }, String(phases[id])),
            h('button', { class: 'p10-reussie', type: 'button', 'aria-pressed': String(reussie), 'aria-label': `Phase réussie par ${nom(id)}`, onclick: () => basculer(id) }, reussie ? icone('coche', 24, 2.8) : null),
            h('span', { class: 'p10-total' }, h('span', { class: 'num' }, String(totaux[id])), h('span', { class: 'p10-gain num' }, !saisie ? '·' : points ? signe(points) : '0')));
        }));

        const main = manche.mains?.[vue.id] ?? {};
        titreMain.textContent = `Cartes restées en main de ${nom(vue.id)}`;
        pointsMain.textContent = phase10.pointsMain(main) ? signe(phase10.pointsMain(main)) : '0';
        cartes.replaceChildren(
          ...CARTES_PHASE10.map((c) => h('button', { class: `p10-carte p10-${c.id}`, type: 'button', 'aria-label': `${c.nom} : ${c.points} points. ${main[c.id] ?? 0} en main`, onclick: () => ajouter(c.id) },
            h('span', { class: 'p10-barre', 'aria-hidden': 'true' }),
            h('span', { class: 'p10-lib' }, c.nom),
            h('span', { class: 'p10-pts' }, `${c.points} pts`),
            main[c.id] ? h('span', { class: 'p10-compte num' }, `×${main[c.id]}`) : null)),
          h('button', { class: 'p10-carte p10-retirer', type: 'button', 'aria-label': 'Retirer la dernière carte', disabled: !phase10.nbCartes(main), onclick: retirer }, icone('effacer', 26, 1.8), h('span', { class: 'p10-pts' }, 'Retirer')));

        const n = enCours() + 1;
        bouton.textContent = correction ? 'Enregistrer la correction' : vue.m < enCours() ? `Revenir à la manche ${n}` : `Valider la manche ${n}`;
        bouton.classList.toggle('en-attente', correction ? phase10.blocage(p) !== null : vue.m === enCours() && phase10.blocageManche(avecCoche(manche), ids, vue.m) !== null);
        rangs.querySelector('.p10-rang.choisi')?.scrollIntoView({ block: 'nearest' });
      };
      peindre();

      return h('div', { class: `ecran-fixe jeu-phase10${ids.length > 4 ? ' serre' : ''}`, style: { '--nb': String(ids.length) } },
        h('div', { class: 'p10-decor', 'aria-hidden': 'true' }, h('span', {}), h('span', {})),
        enteteComptage(jeu, idPartie, correction, { terminer }),
        h('div', { class: 'sous-titre-jeu' }, h('span', { class: 'p10-manche' }, avant, titreManche, apres), h('span', {}, 'Jusqu’à la phase 10')),
        piste,
        h('main', { class: 'p10-table' },
          h('div', { class: 'p10-colonnes' }, h('span', {}), h('span', {}, 'Phase'), h('span', {}, 'Réussie'), h('span', {}, 'Total')),
          rangs),
        h('section', { class: 'p10-main' },
          h('div', { class: 'p10-tete' }, titreMain, pointsMain),
          cartes,
          h('p', { class: 'p10-note' }, 'Un toucher par carte restée en main. Main vide : 0 point.')),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Suivant'),
          bouton));
    },
  };
}

// Détail d'une partie passée : une case par joueur et par manche (points, phase tentée, cochée si elle est réussie).
export function detailPhase10(partie) {
  const ids = partie.participants.map((p) => p.id);
  const manches = phase10.jouees(partie);
  const jouee = { ...partie, detail: { manches } };
  const sommes = phase10.totaux(jouee);
  const faites = phase10.reussies(jouee);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const rangs = partie.resultat?.rangs ?? {};
  return h('div', { class: `jeu-phase10 detail-p10${ids.length > 4 ? ' serre' : ''}`, style: { '--colonnes': String(ids.length) } },
    teteDeFeuille(partie, gagnants),
    h('div', { class: 'fs-rangs' }, manches.map((manche, m) => {
      const calcul = phase10.manche(manche, ids);
      const phases = phase10.phases(jouee, m);
      return h('div', { class: 'fs-rang' }, h('span', { class: 'fs-num num' }, String(m + 1)),
        ids.map((id) => h('span', { class: `fs-case p10-detail${manche.reussies?.[id] ? ' reussie' : ''}` },
          h('span', { class: 'p10-pts-detail num' }, calcul.points[id] ? signe(calcul.points[id]) : '0'),
          h('span', { class: 'p10-precision' }, `phase ${phases[id]}`, manche.reussies?.[id] ? icone('coche', 11, 3.2) : null))));
    })),
    h('div', { class: 'fs-rang fs-totaux' }, h('span', { class: 'fs-libelle' }, 'Total'), ids.map((id) => h('span', { class: `num fs-total${gagnants.includes(id) ? ' gagne' : ''}` }, String(sommes[id])))),
    h('div', { class: 'fs-rang fs-places' }, h('span', {}), ids.map((id) => h('span', {}, `${faites[id]} phase${faites[id] > 1 ? 's' : ''}`))),
    Object.keys(rangs).length ? h('div', { class: 'fs-rang fs-places' }, h('span', {}), ids.map((id) => h('span', {}, rangEcrit(rangs[id])))) : null,
    h('p', { class: 'p10-note' }, `Sous les points de chaque manche : la phase tentée, cochée quand elle est réussie. Gagne qui réussit la phase ${NB_PHASES} ; à plusieurs, le moins de points.`));
}
