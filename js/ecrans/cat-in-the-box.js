// Cat in the Box – écran de comptage (maquette « Carnet d'expérience », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/cat-in-the-box.js. Un rang par joueur : son pari au toucher, ses plis et son groupe
// au pavé ; des puces pour dire qui a provoqué un paradoxe, sur le modèle de « Qui a clos » à Skyjo.
import { app, jeuDe } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, pastilles, dire, nomAffiche } from '../ui.js';
import { rangEcrit } from '../socle/classement.js';
import { catInTheBox } from '../jeux/cat-in-the-box.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteJeu, clavierDeSaisie, ouvrirMenuJeu } from './commun-jeu.js';
import { pavePlis, teteDeFeuille, signe, moins } from './plis-a-paris.js';
import { pageFin } from './partie.js';
import { preparerFete } from './fete.js';

const nombre = (x) => typeof x === 'number';
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
// Ornements : deux poignées de jetons aux quatre couleurs du plateau, et ces quatre couleurs sous le titre.
const jetons = () => [0, 1].map((cote) => h('div', { class: `cb-jetons${cote ? ' droite' : ''}`, 'aria-hidden': 'true' }, Array.from({ length: 8 }, () => h('span', {}))));
const tranche = () => h('div', { class: 'tranche cb-tranche', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(() => h('span', {})));

export function pageComptageCat(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = JSON.parse(JSON.stringify(depart.detail?.manches?.length ? depart.detail : catInTheBox.depart()));
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const participant = (id) => depart.participants.find((p) => p.id === id);
  const nom = (id) => depot.nomParticipant(participant(id));
  const nbManches = catInTheBox.nbManches(depart);
  const permis = catInTheBox.parisPermis(ids.length);
  const max = catInTheBox.plisMax(ids.length);
  const enCours = () => detail.manches.length - 1;
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));

  // Les cases du pavé, dans l'ordre : les plis de chacun, puis le groupe de ceux dont le pari est tenu.
  const cases = (m) => {
    const etats = catInTheBox.manche(detail.manches[m], ids).etats;
    return [...ids.map((id) => ({ id, champ: 'plis' })), ...ids.filter((id) => etats[id] === 'tenu').map((id) => ({ id, champ: 'groupes' }))];
  };
  const vide = (m, c) => !nombre(detail.manches[m][c.champ]?.[c.id]);
  const premiere = (m) => cases(m).find((c) => vide(m, c)) ?? cases(m)[0];
  const vue = { m: enCours(), ...premiere(enCours()) };
  let peindre = () => {};

  function choisir(m, id, champ) { Object.assign(vue, { m, id, champ }); peindre(); }
  const allerA = (m) => { const c = premiere(m); choisir(m, c.id, c.champ); };
  function avancer({ vides = true } = {}) {
    const liste = cases(vue.m);
    const i = liste.findIndex((c) => c.id === vue.id && c.champ === vue.champ);
    const apres = [...liste.slice(i + 1), ...liste.slice(0, Math.max(0, i))];
    const prochaine = vides ? apres.find((c) => vide(vue.m, c)) : apres[0];
    if (prochaine) Object.assign(vue, prochaine);
  }
  const suivant = () => { avancer({ vides: false }); peindre(); };

  async function taper(touche) {
    const table = (detail.manches[vue.m][vue.champ] ??= {});
    if (touche === 'effacer') delete table[vue.id];
    else if (!/^[0-9]$/.test(touche)) return;
    else if (Number(touche) > max) { dire(`À ${ids.length} joueurs, une manche compte ${max} plis au plus.`); return; }
    else { table[vue.id] = Number(touche); avancer(); }
    peindre();
    await enregistrer();
  }
  async function parier(id, pari) {
    const paris = (detail.manches[vue.m].paris ??= {});
    if (paris[id] === pari) delete paris[id]; else paris[id] = pari;
    peindre();
    await enregistrer();
  }
  async function paradoxe(id) {
    const manche = detail.manches[vue.m];
    manche.paradoxe = manche.paradoxe === id ? null : id;
    if (vue.champ === 'groupes' && !cases(vue.m).some((c) => c.id === vue.id && c.champ === 'groupes')) Object.assign(vue, premiere(vue.m));
    peindre();
    await enregistrer();
  }

  async function valider() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    if (!correction && vue.m < enCours()) { allerA(enCours()); return; }
    const p = partie();
    if (!correction) {
      const manque = catInTheBox.blocageManche(detail.manches[enCours()], ids, enCours());
      if (manque) { dire(manque); allerA(enCours()); return; }
    }
    const jouees = catInTheBox.jouees(p);
    const fautive = jouees.findIndex((manche, m) => catInTheBox.blocageManche(manche, ids, m));
    if (!jouees.length || fautive >= 0) { dire(catInTheBox.blocage(p)); if (fautive >= 0) allerA(fautive); return; }
    if (correction) {
      const garde = { ...detail, manches: jouees };
      await depot.corrigerPartie(idPartie, garde, catInTheBox.resultat({ ...p, detail: garde }));
      dire('Correction enregistrée : le classement et les statistiques sont à jour.');
      nav.fermer();
    } else if (jouees.length >= nbManches) {
      await depot.enregistrerSaisie(idPartie, detail);
      await depot.terminerPartie(idPartie, catInTheBox.resultat(p));
      nav.remplacer(pageFin(idPartie, { fete: true }));
    } else {
      detail.manches.push(catInTheBox.nouvelleManche());
      allerA(enCours()); // avant l'enregistrement : une touche tapée aussitôt ne doit pas tomber dans la manche validée
      await depot.enregistrerSaisie(idPartie, detail);
    }
  }

  const clavier = clavierDeSaisie(taper, suivant);
  const ETATS = permis.length
    ? { tenu: 'Pari tenu', manque: 'Pari manqué', paradoxe: 'Paradoxe' }
    : { tenu: 'Bonus acquis', manque: 'Pas de bonus', paradoxe: 'Paradoxe' };

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const titreManche = h('span', { class: 'titre-jeu' });
      const pisteManches = h('span', { class: 'cb-manches' });
      const rangs = h('div', { class: 'cb-rangs' });
      const puces = h('div', { class: 'puces-clos' });
      const bouton = h('button', { class: 'bouton-plein grand', type: 'button', onclick: valider });

      peindre = () => {
        const p = partie();
        const manche = detail.manches[vue.m];
        const calcul = catInTheBox.manche(manche, ids);
        const totaux = catInTheBox.totaux(p);
        titreManche.replaceChildren('Manche ', h('span', { class: 'num' }, String(vue.m + 1)), ' sur ', h('span', { class: 'num' }, String(nbManches)));
        pisteManches.replaceChildren(...Array.from({ length: nbManches }, (_, m) => h('button', {
          type: 'button', class: `cb-puce-manche${m < enCours() || (correction && m <= enCours()) ? ' jouee' : ''}${m === vue.m ? ' vue' : ''}`,
          disabled: m > enCours(), 'aria-label': `Manche ${m + 1}`, 'aria-current': m === vue.m ? 'true' : null, onclick: () => allerA(m),
        }, h('span', { class: 'num' }, String(m + 1)))));

        rangs.replaceChildren(...ids.map((id) => {
          const etat = calcul.etats[id];
          const points = calcul.points[id];
          const boite = (champ, libelle, inutile = false) => {
            const v = manche[champ]?.[id];
            const actif = vue.id === id && vue.champ === champ;
            return h('button', { type: 'button', class: `cb-boite${actif ? ' actif' : ''}${inutile ? ' inutile' : ''}`, disabled: inutile, 'aria-pressed': String(actif), 'aria-label': `${libelle} de ${nom(id)}`, onclick: () => choisir(vue.m, id, champ) },
              h('span', {}, nombre(v) && !inutile ? String(v) : ''));
          };
          return h('div', { class: `cb-rang${etat === 'paradoxe' ? ' paradoxe' : ''}` },
            h('span', { class: 'cb-joueur' }, pastilles(participant(id), 32),
              h('span', { class: 'cb-nom' }, h('span', { class: 'ell' }, nom(id)), etat ? h('span', { class: `cb-etat${etat === 'paradoxe' ? ' alerte' : ''}` }, ETATS[etat]) : null)),
            permis.length ? h('span', { class: 'cb-paris', role: 'group', 'aria-label': `Pari de ${nom(id)}` }, permis.map((pari) => h('button', { type: 'button', 'aria-pressed': String(manche.paris?.[id] === pari), 'aria-label': `Pari de ${pari} pour ${nom(id)}`, onclick: () => parier(id, pari) }, h('span', {}, String(pari))))) : null,
            boite('plis', 'Plis'),
            boite('groupes', 'Groupe', etat === 'manque' || etat === 'paradoxe'),
            h('span', { class: 'cb-total' }, h('span', { class: 'num' }, moins(totaux[id])), nombre(points) ? h('span', { class: `cb-gain num${points < 0 ? ' alerte' : ''}` }, signe(points)) : null));
        }));

        puces.replaceChildren(...depart.participants.map((x) => h('button', { type: 'button', class: 'puce-clos', 'aria-pressed': String(manche.paradoxe === x.id), onclick: () => paradoxe(x.id) },
          pastilles(x, 20), h('span', { class: 'ell' }, depot.nomParticipant(x)))));

        const n = enCours() + 1;
        bouton.textContent = correction ? 'Enregistrer la correction' : vue.m < enCours() ? `Revenir à la manche ${n}` : n >= nbManches ? 'Terminer la partie' : `Valider la manche ${n}`;
        bouton.classList.toggle('en-attente', correction ? catInTheBox.blocage(p) !== null : vue.m === enCours() && catInTheBox.blocageManche(detail.manches[enCours()], ids, enCours()) !== null);
        rangs.querySelector('.cb-boite.actif')?.scrollIntoView({ block: 'nearest' });
      };
      peindre();

      return h('div', { class: `ecran-fixe jeu-cat${permis.length ? '' : ' sans-pari'}${ids.length > 4 ? ' serre' : ''}` },
        jetons(),
        enteteJeu(correction
          ? { gauche: 'fermer', libelleGauche: 'Annuler la correction', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom) }
          : { gauche: 'retour', libelleGauche: 'Quitter : la partie reste en cours', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom), menu: () => ouvrirMenuJeu(idPartie) }),
        tranche(),
        h('div', { class: 'sous-titre-jeu' }, titreManche, pisteManches),
        h('main', { class: 'cb-table' },
          h('div', { class: 'cb-colonnes' }, h('span', {}), permis.length ? h('span', {}, 'Pari') : null, h('span', {}, 'Plis'), h('span', {}, 'Groupe'), h('span', {}, 'Total')),
          rangs,
          h('p', { class: 'cb-note' }, permis.length
            ? 'Groupe : le plus grand groupe de ses jetons qui se touchent sur le plateau. Il ne compte que si le pari est tenu.'
            : 'Groupe : le plus grand groupe de ses jetons qui se touchent sur le plateau. À deux, il compte pour qui gagne 4 plis ou moins.')),
        h('section', { class: 'zone-clos' }, h('span', { class: 'question-clos' }, 'Un paradoxe ? Touche le joueur qui l’a provoqué.'), puces),
        pavePlis(taper),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Suivant'),
          bouton));
    },
  };
}

// Détail d'une partie passée : une case par joueur et par manche (points, plis, bonus du groupe), en lecture seule.
export function detailCat(partie) {
  const ids = partie.participants.map((p) => p.id);
  const manches = catInTheBox.jouees(partie);
  const sommes = catInTheBox.totaux({ ...partie, detail: { manches } });
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const rangs = partie.resultat?.rangs ?? {};
  return h('div', { class: `jeu-cat detail-cat${ids.length > 4 ? ' serre' : ''}`, style: { '--colonnes': String(ids.length) } },
    teteDeFeuille(partie, gagnants),
    h('div', { class: 'fs-rangs' }, manches.map((manche, m) => {
      const calcul = catInTheBox.manche(manche, ids);
      return h('div', { class: 'fs-rang' }, h('span', { class: 'fs-num num' }, String(m + 1)),
        ids.map((id) => {
          const points = calcul.points[id];
          const plis = manche.plis?.[id];
          const bonus = calcul.etats[id] === 'tenu' && nombre(manche.groupes?.[id]) ? manche.groupes[id] : 0;
          return h('span', { class: `fs-case cb-case${calcul.etats[id] === 'paradoxe' ? ' paradoxe' : ''}` },
            h('span', { class: `cb-pts num${points < 0 ? ' alerte' : ''}` }, nombre(points) ? signe(points) : '·'),
            h('span', { class: 'cb-precision' }, calcul.etats[id] === 'paradoxe' ? 'paradoxe' : nombre(plis) ? `${pluriel(plis, 'pli')}${bonus ? ` +${bonus}` : ''}` : ''));
        }));
    })),
    h('div', { class: 'fs-rang fs-totaux' }, h('span', { class: 'fs-libelle' }, 'Total'), ids.map((id) => h('span', { class: `num fs-total${gagnants.includes(id) ? ' gagne' : ''}` }, moins(sommes[id])))),
    Object.keys(rangs).length ? h('div', { class: 'fs-rang fs-places' }, h('span', {}), ids.map((id) => h('span', {}, rangEcrit(rangs[id])))) : null,
    h('p', { class: 'cb-note' }, 'Sous les points de chaque manche : les plis gagnés, puis le bonus du groupe quand le pari est tenu. Un paradoxe retourne les plis en points perdus.'));
}
