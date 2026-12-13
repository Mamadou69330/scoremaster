// Skyjo - écran de comptage (maquette « B · Feuille de score », ambiance « Cartes sur table ») et détail d'une partie.
// La logique de score est dans js/jeux/skyjo.js ; cet écran ne fait qu'afficher et saisir.
import { app, jeuDe } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, pastilles, dire, nomAffiche } from '../ui.js';
import { appuyer, valeur, versSaisie } from '../socle/pave.js';
import { rangEcrit } from '../socle/classement.js';
import { skyjo, SEUIL } from '../jeux/skyjo.js';
import { themeDuJeu, palierSkyjo } from '../jeux/themes.js';
import { enteteJeu, paveNumerique, clavierDeSaisie, ouvrirMenuJeu } from './commun-jeu.js';
import { pageFin } from './partie.js';
import { preparerFete } from './fete.js';

const moins = (texte) => String(texte).replace('-', '−');
const colonnes = (n) => ({ '--colonnes': String(n) });

// Ornements : trois cartes en éventail derrière l'en-tête, et les cinq couleurs des cartes sous le titre.
const eventail = () => h('div', { class: 'eventail', 'aria-hidden': 'true' }, h('span', {}), h('span', {}), h('span', {}));
const tranche = () => h('div', { class: 'tranche', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4].map((i) => h('span', { class: `palier-${i}` })));

// Une carte de score : la couleur suit le score, « ×2 » si le score a été doublé, un point si le joueur a clos sans être doublé.
function carte({ texte, points, double, clos, actif }) {
  const vide = texte === '-';
  return h('span', { class: `carte-score num${vide ? ' vide' : ` palier-${palierSkyjo(points)}`}${actif ? ' actif' : ''}` },
    moins(texte),
    double ? h('span', { class: 'fois-deux' }, '×2') : clos && !vide ? h('span', { class: 'a-clos', role: 'img', 'aria-label': 'a clos la manche' }) : null);
}

function teteJoueurs(partie, gagnants = []) {
  return h('div', { class: 'fs-rang fs-tete' }, h('span', {}),
    partie.participants.map((p) => h('span', { class: `fs-joueur${gagnants.includes(p.id) ? ' gagne' : ''}` }, pastilles(p, 30), h('span', { class: 'ell' }, app.depot.nomParticipant(p)))));
}

export function pageComptageSkyjo(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = JSON.parse(JSON.stringify(depart.detail?.manches?.length ? depart.detail : skyjo.depart()));
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const derniere = () => detail.manches.length - 1;
  const premiereVide = (m) => ids.find((id) => typeof detail.manches[m].scores[id] !== 'number') ?? ids[0];

  let choix = { m: derniere(), id: premiereVide(derniere()) };
  let saisie = versSaisie(detail.manches[choix.m].scores[choix.id]);
  let frais = true; // le premier chiffre tapé remplace le score affiché
  let peindre = () => {};
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));

  function choisir(m, id) {
    choix = { m, id };
    saisie = versSaisie(detail.manches[m].scores[id]);
    frais = true;
    peindre();
  }

  async function taper(touche) {
    saisie = frais && /^[0-9]$/.test(touche) ? appuyer('', touche) : appuyer(saisie, touche);
    frais = false;
    const v = valeur(saisie);
    const scores = detail.manches[choix.m].scores;
    if (v === null) delete scores[choix.id]; else scores[choix.id] = v;
    peindre();
    await enregistrer();
  }

  async function clore(id) {
    const manche = detail.manches[choix.m];
    manche.clos = manche.clos === id ? null : id;
    peindre();
    await enregistrer();
  }

  const suivant = () => choisir(choix.m, ids[(ids.indexOf(choix.id) + 1) % ids.length]);

  async function valider() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const n = derniere() + 1;
    const etat = skyjo.etatManche(detail.manches[derniere()], ids);
    if (!correction && etat.scores === ids.length && etat.clos) { dire(`Saisis d’abord les scores de la manche ${n}.`); return; }
    const manque = skyjo.blocage(partie());
    if (manque) { dire(manque); return; }
    if (correction) {
      const garde = { manches: skyjo.jouees(partie()) };
      await depot.corrigerPartie(idPartie, garde, skyjo.resultat({ ...partie(), detail: garde }));
      dire('Correction enregistrée : le classement et les statistiques sont à jour.');
      nav.fermer();
    } else if (skyjo.seuilAtteint(partie())) {
      await depot.enregistrerSaisie(idPartie, detail);
      await depot.terminerPartie(idPartie, skyjo.resultat(partie()));
      nav.remplacer(pageFin(idPartie, { fete: true }));
    } else {
      // La manche suivante s'affiche d'abord : une touche tapée aussitôt ne tombe pas dans la manche validée.
      detail.manches.push({ scores: {}, clos: null });
      choisir(derniere(), ids[0]);
      await depot.enregistrerSaisie(idPartie, detail);
    }
  }

  const clavier = clavierDeSaisie(taper, suivant);

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const tableau = h('div', { class: 'fs-rangs' });
      const totaux = h('div', { class: 'fs-rang fs-totaux' });
      const question = h('span', { class: 'question-clos' });
      const puces = h('div', { class: 'puces-clos' });
      const titreManche = h('span', { class: 'titre-jeu' });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: valider });

      peindre = () => {
        const p = partie();
        const enCours = derniere();
        tableau.replaceChildren(...detail.manches.map((manche, m) => {
          const calcul = skyjo.manche(manche, ids);
          return h('div', { class: `fs-rang${m === enCours && !correction ? ' manche-en-cours' : ''}` },
            h('span', { class: 'fs-num num' }, String(m + 1)),
            ids.map((id) => {
              const actif = m === choix.m && id === choix.id;
              const points = calcul.points[id];
              const texte = actif && !frais ? (saisie === '' ? '-' : saisie) : typeof points === 'number' ? String(points) : '-';
              return h('button', { class: 'fs-case', type: 'button', 'aria-pressed': String(actif), 'aria-label': `Manche ${m + 1}, ${depot.nomParticipant(depart.participants.find((x) => x.id === id))}`, onclick: () => choisir(m, id) },
                carte({ texte, points: actif && !frais ? valeur(saisie) ?? 0 : points ?? 0, double: calcul.double && manche.clos === id && !(actif && !frais), clos: manche.clos === id, actif }));
            }));
        }));
        const sommes = skyjo.totaux(p);
        totaux.replaceChildren(h('span', { class: 'fs-libelle' }, 'Total'), ...ids.map((id) => h('span', { class: `num fs-total${sommes[id] >= SEUIL ? ' seuil' : ''}` }, moins(sommes[id]))));
        titreManche.textContent = correction ? 'Correction' : `Manche ${enCours + 1}`;
        question.textContent = `Qui a clos la manche ${choix.m + 1} ?`;
        const clos = detail.manches[choix.m].clos;
        puces.replaceChildren(...depart.participants.map((x) => h('button', { type: 'button', class: 'puce-clos', 'aria-pressed': String(clos === x.id), onclick: () => clore(x.id) },
          pastilles(x, 20), h('span', { class: 'ell' }, depot.nomParticipant(x)))));
        const bloque = skyjo.blocage(p) !== null;
        principal.textContent = correction ? 'Enregistrer la correction' : !bloque && skyjo.seuilAtteint(p) ? 'Terminer la partie' : `Valider la manche ${enCours + 1}`;
        principal.classList.toggle('en-attente', bloque);
        tableau.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
      };
      peindre();

      return h('div', { class: `ecran-fixe jeu-skyjo${ids.length > 5 ? ' serre' : ''}`, style: colonnes(ids.length) },
        eventail(),
        enteteJeu(correction
          ? { gauche: 'fermer', libelleGauche: 'Annuler la correction', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom) }
          : { gauche: 'retour', libelleGauche: 'Quitter : la partie reste en cours', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom), menu: () => ouvrirMenuJeu(idPartie) }),
        tranche(),
        h('div', { class: 'sous-titre-jeu' }, titreManche, h('span', {}, `Fin à ${SEUIL} points`)),
        h('main', { class: 'feuille-score' }, teteJoueurs(depart), tableau, totaux),
        h('div', { class: 'zone-clos' }, question, puces),
        paveNumerique(taper),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : le tableau des manches, en lecture seule.
export function detailSkyjo(partie) {
  const ids = partie.participants.map((p) => p.id);
  const manches = skyjo.jouees(partie);
  const sommes = skyjo.totaux({ ...partie, detail: { manches } });
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const rangs = partie.resultat?.rangs ?? {};
  return h('div', { class: `jeu-skyjo detail-skyjo${ids.length > 5 ? ' serre' : ''}`, style: colonnes(ids.length) },
    teteJoueurs(partie, gagnants),
    h('div', { class: 'fs-rangs' }, manches.map((manche, m) => {
      const calcul = skyjo.manche(manche, ids);
      return h('div', { class: 'fs-rang' }, h('span', { class: 'fs-num num' }, String(m + 1)),
        ids.map((id) => h('span', { class: 'fs-case' }, carte({ texte: typeof calcul.points[id] === 'number' ? String(calcul.points[id]) : '-', points: calcul.points[id] ?? 0, double: calcul.double && manche.clos === id, clos: manche.clos === id }))));
    })),
    h('div', { class: 'fs-rang fs-totaux' }, h('span', { class: 'fs-libelle' }, 'Total'), ids.map((id) => h('span', { class: `num fs-total${gagnants.includes(id) ? ' gagne' : ''}` }, moins(sommes[id])))),
    Object.keys(rangs).length ? h('div', { class: 'fs-rang fs-places' }, h('span', {}), ids.map((id) => h('span', {}, rangEcrit(rangs[id])))) : null,
    h('p', { class: 'legende-skyjo' },
      h('span', {}, h('span', { class: 'a-clos', 'aria-hidden': 'true' }), 'a clos la manche'),
      h('span', {}, h('span', { class: 'fois-deux' }, '×2'), 'a clos, score doublé')));
}
