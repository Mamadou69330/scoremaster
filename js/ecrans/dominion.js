// Dominion : écran de comptage (maquette « Cartes Victoire », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/dominion.js. Une tuile par carte à points : on la touche, on tape le nombre
// de cartes. Les tuiles de L'Intrigue et de Prospérité n'apparaissent que si la boîte a été activée au lancement.
import { app, jeuDe } from '../contexte.js';
import { h, dire, ouvrirFeuille, action } from '../ui.js';
import { dominion, NOMBRE_MAX } from '../jeux/dominion.js';
import { themeDuJeu } from '../jeux/themes.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { nombre, copie, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { saisieAuPave } from './lot-d-commun.js';
import { pavePlis, signe, moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const lisere = (carte) => h('span', { class: 'dm-lisere', 'aria-hidden': 'true' }, carte.type.map((t) => h('span', { 'data-type': t })));

export function pageComptageDominion(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...dominion.depart(), ...copie(depart.detail) };
  detail.decks ??= {};
  const cartes = dominion.cartes(detail);
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const premiereVide = (id) => Math.max(0, cartes.findIndex((c) => !nombre(detail.decks[id]?.[c.id])));

  const debut = ids.find((id) => !dominion.saisi(detail, id)) ?? ids[0];
  const vue = { id: debut, i: premiereVide(debut) };
  const pave = saisieAuPave();
  let peindre = () => {};

  function choisir(id, i = premiereVide(id)) { Object.assign(vue, { id, i }); pave.commencer(); peindre(); }
  // « Suivant » (touche Entrée) : la tuile d'après, puis le joueur d'après.
  function suivant() {
    if (vue.i < cartes.length - 1) choisir(vue.id, vue.i + 1);
    else joueurSuivant();
  }
  function joueurSuivant() { choisir(ids[(ids.indexOf(vue.id) + 1) % ids.length]); }

  async function taper(touche) {
    const carte = cartes[vue.i];
    const n = pave.taper(touche, { max: NOMBRE_MAX });
    if (n === undefined) { if (/^[0-9]$/.test(touche)) dire(`Pas plus de ${NOMBRE_MAX}.`); return; }
    const deck = (detail.decks[vue.id] ??= {});
    if (n === null) delete deck[carte.id]; else deck[carte.id] = n;
    peindre();
    await enregistrer();
  }

  // Égalité en tête : le joueur qui a joué le moins de tours gagne. On ne le demande que dans ce cas.
  function demanderDepartage(egaux) {
    return new Promise((resoudre) => {
      let reponse = null;
      const feuille = ouvrirFeuille({
        titre: 'Égalité en tête',
        contenu: [
          h('p', { class: 'aide' }, 'Qui a joué le moins de tours ?'),
          ...egaux.map((id) => action('joueur', nom(id), { precision: 'A joué moins de tours : gagne la partie', onclick: () => { reponse = id; feuille.fermer(); } })),
          action('couronne', 'Autant de tours', { precision: 'La victoire est partagée', onclick: () => { reponse = 'egal'; feuille.fermer(); } }),
        ],
        surFermeture: () => resoudre(reponse),
      });
    });
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    let p = partie();
    // D'abord ce qui manque, égalité mise à part ; la question du départage ne vient qu'ensuite.
    const manque = dominion.blocage({ ...p, detail: { ...detail, departage: 'egal' } });
    if (manque) {
      const sans = dominion.sansSaisie(p);
      const jardins = dominion.jardinsSansDeck(p);
      const petit = dominion.deckTropPetit(p);
      const iDeck = cartes.findIndex((c) => c.id === 'deck');
      if (sans.length) { dire(sans.length === 1 ? `Il manque le deck de ${nom(sans[0])}.` : manque); choisir(sans[0], 0); }
      else if (manque.startsWith('Jardins') && jardins.length) { dire(`Jardins : tape le nombre de cartes du deck de ${nom(jardins[0])}.`); choisir(jardins[0], iDeck); }
      else if (manque.startsWith('Un deck') && petit.length) { dire(`Le deck de ${nom(petit[0])} compte moins de cartes que ses cartes à points.`); choisir(petit[0], iDeck); }
      else dire(manque);
      return;
    }
    const egaux = dominion.aDepartager(p);
    if (egaux.length && !dominion.departageValable(p)) {
      const reponse = await demanderDepartage(egaux);
      if (!reponse) return;
      detail.departage = reponse;
      await enregistrer();
      p = partie();
    }
    await conclure({ idPartie, detail, resultat: dominion.resultat(p), correction });
  }

  const clavier = clavierDeSaisie(taper, suivant);

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const onglets = h('div', { class: `lc-onglets${ids.length > 5 ? ' serre' : ''}` });
      const titre = h('span', { class: 'ld-titre' });
      const tuiles = h('div', { class: `dm-tuiles${cartes.length > 12 ? ' dense' : ''}`, style: { '--rangs': String(Math.ceil(cartes.length / 4)) } });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = dominion.totaux(p);
        const points = dominion.points(detail, vue.id);
        const deck = dominion.deck(detail, vue.id);
        const saisis = ids.filter((id) => dominion.saisi(detail, id));
        const maxi = saisis.length ? Math.max(...saisis.map((id) => totaux[id])) : null;

        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => (dominion.saisi(detail, id) ? moins(totaux[id]) : '·'), enTete: (id) => saisis.length > 1 && saisis.includes(id) && totaux[id] === maxi, surChoix: (id) => choisir(id) }));
        titre.textContent = `Deck de ${nom(vue.id)}`;
        tuiles.replaceChildren(...cartes.map((c, i) => {
          const n = nombre(deck[c.id]) ? deck[c.id] : 0;
          const pts = c.compte === false ? null : points[c.id];
          return h('button', { class: `dm-tuile${n ? '' : ' sans-carte'}${vue.i === i ? ' actif' : ''}`, type: 'button', 'aria-pressed': String(vue.i === i), 'aria-label': `${c.nom} : ${n}`, onclick: () => choisir(vue.id, i) },
            lisere(c),
            h('span', { class: 'dm-nom' }, c.nom),
            h('span', { class: 'dm-regle' }, c.regle),
            h('span', { class: 'dm-nombre num' }, String(n)),
            pts === null ? null : h('span', { class: 'dm-points num' }, pts ? signe(pts) : '0'));
        }));
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        const sansDepartage = { ...p, detail: { ...detail, departage: 'egal' } };
        principal.classList.toggle('en-attente', dominion.blocage(sansDepartage) !== null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-dominion' },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        h('main', { class: 'ld-corps dm-corps' },
          h('div', { class: 'ld-consigne' }, titre, h('span', {}, 'Touche une carte, tape le nombre')),
          tuiles),
        pavePlis(taper),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: joueurSuivant }, 'Joueur suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : les cartes à points de chaque deck, du premier au dernier.
export function detailDominion(partie) {
  const detail = { ...dominion.depart(), ...(partie.detail ?? {}) };
  const cartes = dominion.cartes(detail);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const boites = [detail.intrigue ? 'L’Intrigue' : null, detail.prosperite ? 'Prospérité' : null].filter(Boolean);
  const departage = dominion.aDepartager(partie).includes(detail.departage) ? detail.departage : null;
  return h('div', { class: 'jeu-dominion detail-lc detail-dm' },
    duPremierAuDernier(partie).map((p) => {
      const deck = dominion.deck(detail, p.id);
      const points = dominion.points(detail, p.id);
      const lignes = cartes.filter((c) => c.compte !== false && nombre(deck[c.id]) && deck[c.id] > 0);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, dominion.total(detail, p.id)),
        h('div', { class: 'dm-lignes' }, lignes.map((c) => h('div', {}, lisere(c), h('span', { class: 'dm-nom' }, `${c.nom} × ${deck[c.id]}`), h('span', { class: 'num' }, moins(points[c.id]))))),
        nombre(deck.jardins) && deck.jardins > 0 ? h('p', { class: 'pied num' }, `Deck de ${deck.deck ?? 0} cartes`) : null,
        departage === p.id ? h('p', { class: 'pied' }, 'A joué moins de tours : gagne l’égalité.') : null);
    }),
    h('p', { class: 'aide petit' }, `${boites.length ? `Avec ${boites.join(' et ')}. ` : ''}À égalité, le joueur qui a joué le moins de tours gagne.`));
}
