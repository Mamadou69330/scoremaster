// Fliptown : écran de comptage et détail d'une partie (étape 12, famille des feuilles à cocher). La logique est dans
// js/jeux/fliptown.js. Le plateau entier est dans l'app : chaque joueur remplit le sien, le téléphone passe de main en
// main. Les quatre panneaux du plateau tiennent en six volets : la piste (cœur), les Badlands (pique), la mine
// (carreau), la ville (trèfle), le cimetière et les réserves (poker, shérif, dollars, pépites, étoiles, avis de
// recherche, score). Un toucher entoure un lieu ; l'app donne ce qu'il rapporte et note au carnet les actions gagnées
// dans une autre région. Sous le plateau, toujours visibles : le carnet, la manche (son bouton pose la carte de poker
// du tour, finit la manche, appelle le shérif) et les quatre réserves. Les cases, les gestes, le carnet et le bandeau
// sont ceux de Three Sisters (classes « sis- ») ; « ft- » ajoute les lieux du plateau.
import { app, jeuDe } from '../contexte.js';
import { h, dire, pluriel, ouvrirFeuille, action, confirmer } from '../ui.js';
import {
  fliptown as ft, VALEURS, COULEURS, PISTE, CIBLES, MINE, VILLE, CIMETIERE, CENTRE, MAINS, HOTEL, TERRES, ECURIES, MAGASIN, ARMURERIE, HORS_LA_LOI,
  BANQUE, EGLISE, SALOON, CLUB, CACHETTE, PLUS, MANCHES, CARTES_PAR_MANCHE, OUTILS_MAX, formeDe,
} from '../jeux/fliptown.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, terminerAvantLaFin } from './lot-b-commun.js';
import { preparerFete } from './fete.js';
import { FORMES } from './bridge.js';

const VOLETS = ['piste', 'badlands', 'mine', 'ville', 'cimetiere', 'reserves'];
const NOMS_VOLETS = { piste: 'Piste', badlands: 'Badlands', mine: 'Mine', ville: 'Ville', cimetiere: 'Tombes', reserves: 'Réserves' };
const NOMS_REGIONS = { piste: 'Piste', badlands: 'Badlands', mine: 'Mine', ville: 'Ville', cimetiere: 'Cimetière' };
const ENSEIGNES = { piste: 'coeur', badlands: 'pique', mine: 'carreau', ville: 'trefle' };
const CLES_FORMES = { carreau: 'K', trefle: 'T', coeur: 'C', pique: 'P' };
const NOMS_COULEURS = { carreau: 'carreau', trefle: 'trèfle', coeur: 'cœur', pique: 'pique' };
const NOMS_CIBLES = { poulet: 'Poulet', betail: 'Bétail', diligence: 'Diligence', train: 'Train' };
const NOMS_OBJETS = { pelle: 'Pelle', 'cheval-travail': 'Cheval de travail', 'cheval-piste': 'Cheval de piste', batee: 'Batée du magasin', pioche: 'Pioche', bandana: 'Bandana', pistolet: 'Pistolet', carabine: 'Carabine' };
const ACTIONS = { piste: 'une action sur la piste', badlands: 'une action aux Badlands', mine: 'une action à la mine', ville: 'une action en ville', cimetiere: 'une action au cimetière' };
const NOMS_COMPTES = { tombes: 'tombe', batiments: 'bâtiment', salles: 'salle', arrets: 'arrêt', braquages: 'braquage' };
const RESERVES = [['dollars', 'Dollars', '$'], ['or', 'Pépites d’or', 'or'], ['etoiles', 'Étoiles', '★'], ['avis', 'Avis de recherche', 'avis'], ['batees', 'Batées', null], ['marteaux', 'Marteaux', null]];
const EFFETS = {
  'croque-mort': '1re visite : plus d’avis de recherche au cimetière. 2e visite : la pelle, 1 ★ par tombe.',
  banque: `${BANQUE.prix} $ : mise sur le rouge ou le noir. 1, 2 ou 3 ★ (selon la manche) quand les trois cartes du tour sont de cette couleur.`,
  cachette: `Barre jusqu’à ${CACHETTE.max} avis de recherche.`,
  ecuries: `Cheval de travail, ${ECURIES.travail.prix} $ : un marteau et 1 ★. Cheval de piste, ${ECURIES.piste.prix} $ : + ${PLUS['cheval-piste']} sur la piste.`,
  magasin: `Batée et 1 ★ : ${MAGASIN.batee.prix} $. Pioche (± ${PLUS.pioche} à la mine) et 1 ★ : ${MAGASIN.pioche.prix} $. Bandana (1 avis de moins par braquage) : ${MAGASIN.bandana.prix} $.`,
  eglise: `${EGLISE.prix} $ par avis barré, ${EGLISE.max} au plus.`,
  hotel: `${HOTEL.prix} $ la nuit. Étoiles d’argent : ${HOTEL.etoiles.join(', ')} ; seule la dernière compte.`,
  terres: `Une forme sur la grille : ${Object.values(TERRES.prix).join(', ')} $. Des ★ par case, ${TERRES.prime} de plus pour les neuf.`,
  armurerie: `Pistolet, ${ARMURERIE.pistolet.prix} $ : + ${PLUS.pistolet} au braquage. Puis carabine, ${ARMURERIE.carabine.prix} $ : + ${PLUS.carabine}.`,
  cautions: 'Traque un valet, une dame ou un roi : chaque fois qu’il sort, 4 $, 2 pépites ou 2 avis barrés.',
  sherif: 'Regarde la carte du shérif, puis 1 ★ ou 2 avis barrés.',
  saloon: `${SALOON.prix} $ = 1 ★, ${SALOON.max} au plus par visite.`,
  club: `1 pépite = 1 ★, ${CLUB.max} au plus par visite.`,
};
const REFUS = {
  dollars: 'pas assez de dollars', or: 'pas assez de pépites', deja: 'déjà fait', pistolet: 'il faut d’abord le pistolet', plein: 'les quatre nuits sont prises',
  avis: 'plus de dons que d’avis à barrer', trop: 'huit au plus', rien: 'rien à y gagner',
};
const TOMBE = '<path d="M6 21V10.5a6 6 0 0 1 12 0V21z"/>';

const signe = (n) => (n > 0 ? `+ ${n}` : `− ${-n}`);
const points = (n) => pluriel(n, 'point');
const valeurDe = (carte) => VALEURS.indexOf(carte) + 1;
// « du 7 », « de l'as », « du valet », « de la dame », « du roi ».
const de = (carte) => ({ A: 'de l’as', J: 'du valet', Q: 'de la dame', K: 'du roi' }[carte] ?? `du ${carte}`);
const svg = (forme, classe, taille) => dessin(`<svg aria-hidden="true" class="ft-enseigne ${classe}" width="${taille}" height="${taille}" viewBox="0 0 24 24">${forme}</svg>`);
const enseigne = (couleur, taille = 14) => svg(FORMES[CLES_FORMES[couleur]], couleur === 'carreau' || couleur === 'coeur' ? 'rouge' : 'noir', taille);
// La marque d'une région : sa couleur de carte, ou une tombe pour le cimetière.
const marque = (region, taille = 14) => (region === 'cimetiere' ? svg(TOMBE, 'noir', taille) : enseigne(ENSEIGNES[region], taille));

// Ce que rapporte un lieu, en mots (pour les messages et les libellés)...
function motsDe(r) {
  return [
    r.etoiles ? `${r.etoiles} ★` : null, r.dollars ? `${r.dollars} $` : null, r.or ? pluriel(r.or, 'pépite') : null,
    r.batee ? 'une batée' : null, r.marteau ? 'un marteau' : null, r.choix ? 'une batée ou un marteau' : null,
    r.gracie ? `${r.gracie} avis barrés` : null, r.avis ? `${r.avis} avis de recherche` : null, r.bonus ? ACTIONS[r.bonus] : null,
  ].filter(Boolean).join(', ');
}
// ... et dessiné dans sa case : étoiles en rouge, dollars et pépites en brun, avis en encre, action par sa marque.
function gains(r) {
  const bout = (classe, ...contenu) => h('span', { class: classe }, ...contenu);
  return h('span', { class: 'ft-gains' }, [
    r.etoiles ? bout('e', `${r.etoiles} ★`) : null, r.dollars ? bout('d', `${r.dollars} $`) : null, r.or ? bout('d', `${r.or} or`) : null,
    r.batee ? bout('d', 'batée') : null, r.marteau ? bout('d', 'marteau') : null, r.choix ? bout('d', 'batée ou marteau') : null,
    r.gracie ? bout('a', `− ${r.gracie} avis`) : null, r.avis ? bout('a', `+ ${r.avis} avis`) : null, r.bonus ? bout('b', marque(r.bonus, 13), 'action') : null,
  ].filter(Boolean));
}
const carteDessinee = (texte) => h('span', { class: 'ft-carte num' }, texte);
const carteJouee = (c) => h('span', { class: 'ft-jouee' }, h('b', { class: 'num' }, VALEURS[c.v - 1]), enseigne(c.c, 13));
const nomMain = (id) => (id === 'rien' ? 'Rien' : MAINS.find((m) => m.id === id)?.nom ?? '');

export function pageComptageFliptown(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...ft.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const noms = (liste) => liste.map(nom).join(', ');
  // Ceux qu'on attend, en peu de mots pour le bouton de la manche.
  const attendus = (liste) => (liste.length === 1 ? nom(liste[0]) : `${liste.length} joueurs`);
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0], volet: 'piste' };
  let peindre = () => {};

  // Dit ce que le coup a changé pour le joueur affiché.
  function annoncer(avant, apres, tete = null) {
    const e = ft.effets(avant, apres, vue.id);
    const morceaux = [tete,
      e.etoiles ? `${signe(e.etoiles)} ★` : null, e.dollars ? `${signe(e.dollars)} $` : null, e.or ? `${signe(e.or)} or` : null,
      e.batees > 0 ? 'une batée' : null, e.marteaux > 0 ? 'un marteau' : null, e.avis ? `${signe(e.avis)} avis` : null,
      ...e.bonus.map((r) => `une action à jouer : ${NOMS_REGIONS[r]}`)].filter(Boolean);
    if (morceaux.length) dire(`${morceaux.join(' · ')}.`);
  }
  async function appliquer(suite, tete = null) {
    if (!suite) return;
    const avant = detail;
    coups.noter(detail);
    detail = suite;
    peindre();
    annoncer(avant, suite, tete);
    await enregistrer();
  }
  // Un geste : s'il est refusé, on dit pourquoi.
  function geste(suite, refus, tete = null) { if (suite) appliquer(suite, tete); else if (refus) dire(refus); }

  // --- La piste ---
  function arreter(k, option = null) {
    const motif = ft.motifArret(detail, vue.id, k, option);
    const position = ft.etat(detail, vue.id).position;
    if (motif === 'derriere') { dire(k === position ? 'Tu es à cet arrêt.' : 'Cet arrêt est derrière toi : on ne revient pas en arrière.'); return; }
    if (motif === 'choix') {
      const feuille = ouvrirFeuille({
        titre: `Arrêt ${de(PISTE[k].carte)} : batée ou marteau ?`,
        contenu: [
          action('plus', 'Une batée', { precision: '1 pépite à chaque fin de manche', onclick: () => { feuille.fermer(); arreter(k, 'batee'); } }),
          action('plus', 'Un marteau', { precision: '2 dollars à chaque fin de manche', onclick: () => { feuille.fermer(); arreter(k, 'marteau'); } }),
        ],
        fermer: 'Annuler',
      });
      return;
    }
    if (motif) return;
    const sautes = k - position - 1;
    appliquer(ft.arret(detail, vue.id, k, option), `Arrêt ${de(PISTE[k].carte)}${sautes > 0 ? `, ${pluriel(sautes, 'arrêt sauté', 'arrêts sautés')}` : ''}`);
  }

  // --- Les Badlands ---
  function braquer(rang, carte) {
    if (ft.motifBraquage(detail, vue.id, carte) === 'faite') { dire('Cette cible est déjà entourée.'); return; }
    const e = ft.etat(detail, vue.id);
    const avis = Math.max(0, rang.avis - e.moinsAvis);
    const titre = `${NOMS_CIBLES[rang.id]} ${de(carte)}`;
    const issue = (reussi) => () => { feuille.fermer(); appliquer(ft.braquer(detail, vue.id, carte, reussi), `${titre} : braquage ${reussi ? 'réussi' : 'raté'}`); };
    const feuille = ouvrirFeuille({
      titre: `${titre} : le braquage`,
      contenu: [
        h('p', { class: 'ft-note' }, `Tire une carte de braquage${e.plus.braquage ? ` et ajoute ${e.plus.braquage} (${NOMS_OBJETS[e.arme].toLowerCase()})` : ''}. Vaut-elle au moins ${valeurDe(carte)} ?`),
        action('coche', 'Réussi', { precision: `${pluriel(avis, 'avis de recherche', 'avis de recherche')}, ${rang.etoiles} ★, ${rang.dollars[rang.cartes.indexOf(carte)]} $`, onclick: issue(true) }),
        action('fermer', 'Raté', { precision: `${pluriel(avis, 'avis de recherche', 'avis de recherche')}, ${rang.etoiles / 2} ★, pas de dollars`, onclick: issue(false) }),
      ],
      fermer: 'Annuler',
    });
  }

  // --- La mine ---
  function descendre(salle) {
    const motif = ft.motifSalle(detail, vue.id, salle.id);
    if (motif === 'faite') { dire('Cette salle est déjà entourée.'); return; }
    if (motif === 'fermee') { dire('Aucune salle entourée ne mène ici : on descend de salle en salle.'); return; }
    appliquer(ft.descendre(detail, vue.id, salle.id), `Mine, niveau ${salle.niveau}`);
  }

  // --- La ville ---
  const premiere = (b) => !ft.feuille(detail, vue.id).ville.includes(b.carte);
  const visite = (b, choix, tete) => appliquer(ft.visiter(detail, vue.id, b.id, choix), tete ?? b.nom);
  const notePremiere = (b) => (premiere(b) ? h('p', { class: 'ft-note' }, `Première visite : ${motsDe(b.prime)} en plus.`) : null);
  // « Seulement la visite » : pour le cadeau de la première fois, sans rien acheter.
  const sansRien = (b, feuille) => (premiere(b) && ft.motifVisite(detail, vue.id, b.id) === null
    ? action('suite', 'Seulement la visite', { precision: `Pour ${motsDe(b.prime)}`, onclick: () => { feuille().fermer(); visite(b, null); } }) : null);
  // Une feuille de choix : une ligne par offre du bâtiment, grisée avec sa raison quand elle est refusée.
  function offrir(b, offres) {
    const feuille = ouvrirFeuille({
      titre: `${b.nom} (${b.carte})`,
      contenu: [notePremiere(b),
        ...offres.map(({ choix, libelle, precision }) => {
          const motif = ft.motifVisite(detail, vue.id, b.id, choix);
          return action(motif ? 'fermer' : 'coche', libelle, { precision: motif ? `${precision} · ${REFUS[motif] ?? 'impossible'}` : precision, desactive: motif !== null, onclick: () => { feuille.fermer(); visite(b, choix, `${b.nom} : ${libelle.toLowerCase()}`); } });
        }),
        sansRien(b, () => feuille)].filter(Boolean),
      fermer: 'Annuler',
    });
  }
  // Un nombre de 1 à 8 : dons à l'église, étoiles au saloon ou au club.
  function demanderNombre(b, { question, tete }) {
    const boutons = Array.from({ length: 8 }, (_, k) => h('button', { type: 'button', class: 'num', disabled: ft.motifVisite(detail, vue.id, b.id, k + 1) !== null, 'aria-label': String(k + 1),
      onclick: () => { feuille.fermer(); visite(b, k + 1, tete(k + 1)); } }, String(k + 1)));
    const feuille = ouvrirFeuille({
      titre: `${b.nom} (${b.carte})`,
      contenu: [notePremiere(b), h('p', { class: 'ft-note' }, question), h('div', { class: 'ft-grille-nombres', role: 'group', 'aria-label': question }, boutons), sansRien(b, () => feuille)].filter(Boolean),
      fermer: 'Annuler',
    });
  }
  // Le bureau foncier : on touche deux ou trois cases libres de la grille, l'app reconnaît la forme et son prix.
  function demanderTerres(b) {
    const f = ft.feuille(detail, vue.id);
    let choisies = [];
    const note = h('p', { class: 'ft-note', 'aria-live': 'polite' });
    const valider = h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => { feuille.fermer(); visite(b, choisies, `${b.nom} : ${pluriel(choisies.length, 'case')}`); } }, 'Prendre ces cases');
    const grille = h('div', { class: 'ft-terrain', role: 'group', 'aria-label': 'Grille du bureau foncier' });
    const dessiner = () => {
      grille.replaceChildren(...TERRES.valeurs.map((valeur, k) => h('button', { type: 'button', class: 'num', disabled: f.terres.includes(k), 'aria-pressed': String(choisies.includes(k)), 'aria-label': `Case ${k + 1} : ${valeur} ★${f.terres.includes(k) ? ', déjà prise' : ''}`,
        onclick: () => { choisies = choisies.includes(k) ? choisies.filter((x) => x !== k) : [...choisies, k]; dessiner(); } }, `${valeur} ★`)));
      const forme = formeDe(choisies);
      const motif = ft.motifVisite(detail, vue.id, b.id, choisies);
      const etoiles = choisies.reduce((s, k) => s + TERRES.valeurs[k], 0) + (f.terres.length + choisies.length === TERRES.valeurs.length ? TERRES.prime : 0);
      note.textContent = forme ? `${{ deux: 'Deux cases', ligne: 'Trois cases en ligne', coude: 'Trois cases en angle' }[forme]} : ${TERRES.prix[forme]} $, ${etoiles} ★${motif === 'dollars' ? ' · pas assez de dollars' : ''}.`
        : 'Touche deux cases voisines (4 $), trois en ligne (6 $) ou trois en angle (8 $).';
      valider.disabled = motif !== null;
    };
    dessiner();
    const feuille = ouvrirFeuille({ titre: `${b.nom} (${b.carte})`, contenu: [notePremiere(b), grille, note, valider, sansRien(b, () => feuille)].filter(Boolean), fermer: 'Annuler' });
  }
  function visiter(b) {
    const f = ft.feuille(detail, vue.id);
    if (b.id === 'croque-mort') {
      const neuf = premiere(b);
      geste(ft.visiter(detail, vue.id, b.id), 'Plus rien à gagner chez le croque-mort.', neuf ? 'Croque-mort : plus d’avis de recherche au cimetière' : 'Croque-mort : la pelle, 1 ★ par tombe');
    } else if (b.id === 'cachette') {
      geste(ft.visiter(detail, vue.id, b.id), 'Aucun avis de recherche à barrer.', 'Cachette');
    } else if (b.id === 'banque') {
      offrir(b, [['rouge', 'Miser sur le rouge', 'carreau et cœur'], ['noir', 'Miser sur le noir', 'trèfle et pique']].map(([choix, libelle, quoi]) => ({ choix, libelle, precision: `${BANQUE.prix} $ · ${quoi}` })));
    } else if (b.id === 'ecuries') {
      offrir(b, [{ choix: 'travail', libelle: 'Cheval de travail', precision: `${ECURIES.travail.prix} $ · un marteau et 1 ★` }, { choix: 'piste', libelle: 'Cheval de piste', precision: `${ECURIES.piste.prix} $ · + ${PLUS['cheval-piste']} à la carte sur la piste` }]);
    } else if (b.id === 'magasin') {
      offrir(b, [{ choix: 'batee', libelle: 'Batée', precision: `${MAGASIN.batee.prix} $ · 1 ★, et 1 pépite à chaque fin de manche` }, { choix: 'pioche', libelle: 'Pioche', precision: `${MAGASIN.pioche.prix} $ · 1 ★, et ± ${PLUS.pioche} à la carte dans la mine` },
        { choix: 'bandana', libelle: 'Bandana', precision: `${MAGASIN.bandana.prix} $ · 1 avis de moins à chaque braquage` }]);
    } else if (b.id === 'armurerie') {
      offrir(b, [{ choix: 'pistolet', libelle: 'Pistolet', precision: `${ARMURERIE.pistolet.prix} $ · + ${PLUS.pistolet} à la carte de braquage` }, { choix: 'carabine', libelle: 'Carabine', precision: `${ARMURERIE.carabine.prix} $ · + ${PLUS.carabine}, à la place du pistolet` }]);
    } else if (b.id === 'hotel') {
      offrir(b, [{ choix: 'nuit', libelle: 'Passer une nuit', precision: f.hotel < HOTEL.etoiles.length ? `${HOTEL.prix} $ · l’étoile d’argent passe à ${HOTEL.etoiles[f.hotel]}` : `${HOTEL.prix} $` }]);
    } else if (b.id === 'cautions') {
      offrir(b, HORS_LA_LOI.map((c) => ({ choix: c, libelle: `Traquer ${{ J: 'le valet', Q: 'la dame', K: 'le roi' }[c]}`, precision: 'Chaque fois qu’il sort : 4 $, 2 pépites ou 2 avis barrés' })));
    } else if (b.id === 'sherif') {
      offrir(b, [{ choix: 'etoile', libelle: 'Une étoile', precision: 'Après avoir regardé la carte du shérif' }, { choix: 'gracie', libelle: 'Barrer 2 avis de recherche', precision: 'Après avoir regardé la carte du shérif' }]);
    } else if (b.id === 'eglise') {
      demanderNombre(b, { question: `Combien d’avis de recherche à barrer, à ${EGLISE.prix} $ l’un ?`, tete: (n) => `Église : ${pluriel(n, 'don')}` });
    } else if (b.id === 'saloon') {
      demanderNombre(b, { question: `Combien d’étoiles, à ${SALOON.prix} $ l’une ?`, tete: () => 'Saloon' });
    } else if (b.id === 'club') {
      demanderNombre(b, { question: 'Combien d’étoiles, à 1 pépite l’une ?', tete: () => 'Club des prospecteurs' });
    } else if (b.id === 'terres') {
      if (f.terres.length === TERRES.valeurs.length) dire('Les neuf cases du bureau foncier sont prises.'); else demanderTerres(b);
    }
  }
  // Ce qui revient au début d'un tour : la banque paie, un hors-la-loi traqué est sorti.
  function hommeSorti() {
    const feuille = ouvrirFeuille({
      titre: 'Un hors-la-loi traqué est sorti',
      contenu: [['dollars', '4 dollars'], ['or', '2 pépites'], ['gracie', 'Barrer 2 avis de recherche']].map(([quoi, libelle]) => action('coche', libelle, { onclick: () => { feuille.fermer(); appliquer(ft.prime(detail, vue.id, quoi), 'Cautions'); } })),
      fermer: 'Annuler',
    });
  }

  // --- Le cimetière ---
  function fouiller(k) {
    if (ft.motifTombe(detail, vue.id, k) === 'faite') { dire(k === CENTRE ? 'La tombe du centre est entourée dès le départ.' : 'Cette tombe est déjà entourée.'); return; }
    appliquer(ft.fouiller(detail, vue.id, k), 'Cimetière');
  }

  // --- Le poker ---
  // La carte de poker du tour : sa valeur, puis sa couleur (qui la pose).
  function demanderCarte() {
    const f = ft.feuille(detail, vue.id);
    const m = ft.manche(detail);
    const posees = f.poker[m - 1];
    if (ft.phase(detail) !== 0) { dire('Les tours de cette manche sont finis.'); return; }
    if (posees.length >= CARTES_PAR_MANCHE) { dire('Tes cinq cartes de la manche sont posées.'); return; }
    let valeur = null;
    const valeurs = h('div', { class: 'ft-grille-valeurs', role: 'group', 'aria-label': 'Valeur de la carte' });
    const couleurs = h('div', { class: 'ft-grille-couleurs', role: 'group', 'aria-label': 'Couleur de la carte' });
    const dessiner = () => {
      valeurs.replaceChildren(...VALEURS.map((texte, k) => h('button', { type: 'button', class: 'num', 'aria-pressed': String(valeur === k + 1), onclick: () => { valeur = k + 1; dessiner(); } }, texte)));
      couleurs.replaceChildren(...COULEURS.map((c) => h('button', { type: 'button', 'aria-label': NOMS_COULEURS[c], disabled: valeur === null || ft.motifCarte(detail, vue.id, valeur, c) !== null,
        onclick: () => { feuille.fermer(); appliquer(ft.poser(detail, vue.id, valeur, c), `Carte de poker ${posees.length + 1} sur ${CARTES_PAR_MANCHE} : ${VALEURS[valeur - 1]} de ${NOMS_COULEURS[c]}`); } }, enseigne(c, 24))));
    };
    dessiner();
    const feuille = ouvrirFeuille({
      titre: `Carte de poker : manche ${m}, tour ${posees.length + 1}`,
      contenu: [posees.length ? h('p', { class: 'ft-note ft-posees' }, 'Déjà posées : ', posees.map(carteJouee)) : null, valeurs, couleurs].filter(Boolean),
      fermer: 'Annuler',
    });
  }

  // --- La manche et le shérif ---
  async function finirLesTours() {
    const manquantes = ft.cartesManquantes(detail, ids);
    if (manquantes.length && !await confirmer({ titre: `Finir les tours de la manche ${ft.manche(detail)} ?`, texte: `Il manque des cartes de poker : ${manquantes.map((x) => `${nom(x.id)} ${x.cartes} sur ${CARTES_PAR_MANCHE}`).join(', ')}.`, action: 'Finir les tours', danger: false })) return;
    const avant = detail;
    const suite = ft.avancer(detail, ids);
    if (!suite) return;
    coups.noter(detail);
    detail = suite;
    vue.volet = 'reserves';
    peindre();
    const e = ft.effets(avant, suite, vue.id);
    const idMain = ft.feuille(suite, vue.id).mains[ft.manche(suite) - 1];
    dire(`Fin des tours. ${nom(vue.id)} : ${nomMain(idMain).toLowerCase()}${e.etoiles ? `, ${signe(e.etoiles)} ★` : ''}${e.dollars ? `, ${signe(e.dollars)} $` : ''}${e.or ? `, ${signe(e.or)} or` : ''}. Au shérif.`);
    await enregistrer();
  }
  async function mancheSuivante() {
    const suite = ft.avancer(detail, ids);
    if (!suite) return;
    coups.noter(detail);
    detail = suite;
    vue.volet = 'piste';
    peindre();
    dire(`Manche ${ft.manche(suite)} sur ${MANCHES} : on mélange les cartes, cinq tours.`);
    await enregistrer();
  }
  // Retourne la carte du shérif : qui a assez peu d'avis est libre aussitôt.
  async function reveler(v) {
    let suite = ft.reveler(detail, v);
    if (!suite) return;
    for (const id of ids) suite = ft.juger(suite, id) ?? suite;
    const arretes = ft.aRegler(suite, ids);
    coups.noter(detail);
    detail = suite;
    peindre();
    dire(`Carte du shérif : ${VALEURS[v - 1]}. ${arretes.length ? `${pluriel(arretes.length, 'arrêté')} : ${noms(arretes)}.` : 'Personne n’est arrêté.'}`);
    await enregistrer();
    if (arretes.includes(vue.id)) ouvrirSherif();
  }
  function ouvrirSherif() {
    const v = ft.verdict(detail, vue.id);
    if (ft.phase(detail) !== 1 || v.regle !== null) return;
    const payer = action('coche', `Payer le shérif : ${pluriel(v.avis, 'pépite')}`, { precision: v.peutSoudoyer ? 'Les avis de recherche restent' : 'pas assez de pépites', desactive: !v.peutSoudoyer,
      onclick: () => { feuille.fermer(); appliquer(ft.soudoyer(detail, vue.id), 'Shérif payé'); } });
    const suiteDuJugement = v.carte === null
      ? [h('p', { class: 'ft-note' }, 'Ou retourne la carte du shérif (elle vaut pour toute la table) :'),
        h('div', { class: 'ft-grille-valeurs', role: 'group', 'aria-label': 'Carte du shérif' }, VALEURS.map((texte, k) => h('button', { type: 'button', class: 'num', onclick: () => { feuille.fermer(); reveler(k + 1); } }, texte)))]
      : [h('p', { class: 'ft-note' }, `Carte du shérif : ${VALEURS[v.carte - 1]}, moins que tes avis de recherche. Tu es arrêté${v.avis >= 14 ? ' : à 14 avis ou plus, ce sont des étoiles' : ''}.`),
        action('moins', `Payer ${v.peine.dollars} $`, { precision: v.peutPayer ? null : v.avis >= 14 ? '14 avis ou plus' : 'pas assez de dollars', desactive: !v.peutPayer, onclick: () => { feuille.fermer(); appliquer(ft.juger(detail, vue.id, 'dollars'), 'Arrêté'); } }),
        action('moins', `Perdre ${v.peine.etoiles} étoiles`, { precision: 'Autant qu’on en a', onclick: () => { feuille.fermer(); appliquer(ft.juger(detail, vue.id, 'etoiles'), 'Arrêté'); } })];
    const feuille = ouvrirFeuille({ titre: `Shérif : ${pluriel(v.avis, 'avis de recherche', 'avis de recherche')}`, contenu: [payer, ...suiteDuJugement], fermer: 'Plus tard' });
  }
  // Le bouton de la manche : la carte de poker du tour, la fin des tours, le shérif, la manche suivante.
  function suiteDeLaManche() {
    if (ft.phase(detail) === 0) {
      if (ft.etat(detail, vue.id).cartes < CARTES_PAR_MANCHE) demanderCarte(); else finirLesTours();
      return;
    }
    const reste = ft.aRegler(detail, ids);
    if (reste.includes(vue.id)) ouvrirSherif();
    else if (reste.length) dire(`Le shérif attend ${noms(reste)}.`);
    else mancheSuivante();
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
    if (!correction && !ft.fin(p) && !await terminerAvantLaFin(`La partie dure trois manches : vous en êtes à la manche ${ft.manche(detail)}${ft.phase(detail) === 1 ? ', au shérif' : ''}.`)) return;
    await conclure({ idPartie, detail, resultat: ft.resultat(p), correction });
  }

  // --- Les six volets du plateau du joueur affiché ---
  const bouton = (texte, agir, classe = '') => h('button', { class: `sis-geste${classe ? ` ${classe}` : ''}`, type: 'button', onclick: agir }, texte);
  const objet = (id, texte) => h('span', { class: `ft-objet${ft.feuille(detail, vue.id).objets.includes(id) ? ' acquis' : ''}` }, texte);
  function voletPiste(f, e) {
    return [
      h('div', { class: 'ft-objets' }, objet('cheval-piste', `Cheval de piste : + ${PLUS['cheval-piste']} à ta carte`)),
      h('div', { class: 'ft-piste' }, PISTE.map((arret, k) => {
        const etat = f.piste.includes(k) ? 'entoure' : e.sautes.includes(k) ? 'saute' : '';
        return h('button', { class: `ft-lieu ${etat}`, type: 'button', 'data-arret': String(k), 'aria-label': `Arrêt ${de(arret.carte)} : ${motsDe(arret)}${etat === 'entoure' ? ', entouré' : etat === 'saute' ? ', sauté' : ''}`, onclick: () => arreter(k) },
          carteDessinee(`≥ ${arret.carte}`), gains(arret));
      })),
      h('p', { class: 'sis-aide' }, 'Avec un cœur : arrête-toi où tu veux, tant que ta carte vaut au moins celle de l’arrêt (as 1, valet 11, dame 12, roi 13). Les arrêts sautés sont perdus.'),
    ];
  }
  function voletBadlands(f) {
    return [
      h('div', { class: 'ft-objets' }, objet('bandana', 'Bandana : 1 avis de moins'), objet('pistolet', `Pistolet : + ${PLUS.pistolet}`), objet('carabine', `Carabine : + ${PLUS.carabine}`)),
      ...CIBLES.map((rang) => h('section', { class: 'ft-rang' },
        h('div', { class: 'ft-rang-tete' }, h('b', {}, rang.nom), h('span', { class: 'ft-gains' }, h('span', { class: 'a' }, `+ ${rang.avis} avis`), h('span', { class: 'e' }, `${rang.etoiles} ★`)),
          h('span', { class: `ft-gains ft-trio${rang.cartes.every((c) => f.cibles[c]) ? ' prise' : ''}` }, 'les trois : ', h('span', { class: 'b' }, marque(rang.bonus, 13), 'action'))),
        h('div', { class: 'ft-cibles' }, rang.cartes.map((carte, i) => {
          const etat = f.cibles[carte];
          return h('button', { class: `ft-lieu${etat ? ' entoure' : ''}${etat === 'rate' ? ' rate' : ''}`, type: 'button', 'data-cible': carte, 'aria-label': `${NOMS_CIBLES[rang.id]} ${de(carte)} : ${rang.dollars[i]} $${etat ? `, braquage ${etat === 'reussi' ? 'réussi' : 'raté'}` : ''}`, onclick: () => braquer(rang, carte) },
            carteDessinee(carte), h('span', { class: 'ft-gains' }, h('span', { class: 'd' }, etat === 'rate' ? 'raté' : `${rang.dollars[i]} $`)));
        })))),
      h('p', { class: 'sis-aide' }, 'Avec un pique : entoure la cible de ta carte, puis tire une carte de braquage. Au moins la valeur de la cible : tout est gagné. Sinon : tous les avis, la moitié des étoiles, pas de dollars.'),
    ];
  }
  function voletMine(f, e, d) {
    const parNiveau = [1, 2, 3, 4].map((n) => MINE.filter((s) => s.niveau === n));
    const salles = parNiveau.flatMap((niveau, n) => niveau.map((s, j) => {
      const etat = e.salles[s.id];
      // Le passage qui vient de la salle du dessus à gauche s'écrit à gauche, l'autre à droite.
      const cote = (parent) => ((parent === null ? 0 : parNiveau[n - 1].findIndex((x) => x.id === parent)) === j ? 'droite' : 'gauche');
      const acces = h('span', { class: 'ft-acces num' }, ['gauche', 'droite'].map((c) => { const a = s.acces.find(([parent]) => cote(parent) === c); return h('span', {}, a ? `${a[1]}-${a[2]}` : ''); }));
      const fond = s.compte ? h('span', { class: 'ft-gains' }, h('span', { class: 'a' }, `+ ${s.avis} avis`), h('span', { class: 's' }, etat === 'faite' ? `${d.salles[s.id]} ☆` : `1 ☆ par ${NOMS_COMPTES[s.compte]}`)) : gains(s);
      const libelle = `Salle du niveau ${s.niveau}, cartes ${s.acces.map(([, a, b]) => `${a} à ${b}`).join(' ou ')} : ${s.compte ? `${s.avis} avis de recherche, 1 étoile d’argent par ${NOMS_COMPTES[s.compte]}` : motsDe(s)}${etat === 'faite' ? ', entourée' : etat === 'fermee' ? ', fermée' : ''}`;
      return h('button', { class: `ft-lieu ft-salle ${etat === 'faite' ? 'entoure' : etat}`, type: 'button', 'data-salle': s.id, style: { 'grid-column': `${4 - n + 2 * j} / span 2`, 'grid-row': String(n + 2) }, 'aria-label': libelle, onclick: () => descendre(s) }, acces, fond);
    }));
    return [
      h('div', { class: 'ft-objets' }, objet('pioche', `Pioche : ± ${PLUS.pioche} à ta carte`)),
      h('div', { class: 'ft-mine' }, salles),
      h('p', { class: 'sis-aide' }, 'Avec un carreau : entre par une salle du haut, puis descends d’une salle entourée à sa voisine du dessous, si ta carte est dans l’intervalle écrit entre elles. ☆ : étoiles d’argent, comptées à la fin.'),
    ];
  }
  function voletVille(f) {
    const acquis = (b) => ({
      'croque-mort': [f.ville.includes('A') ? 'ami' : null, f.objets.includes('pelle') ? 'pelle' : null],
      banque: [f.banque.length ? `mise sur le ${f.banque.join(' et le ')}` : null],
      ecuries: [f.objets.includes('cheval-travail') ? 'travail' : null, f.objets.includes('cheval-piste') ? 'piste' : null],
      magasin: ['batee', 'pioche', 'bandana'].map((o) => (f.objets.includes(o) ? { batee: 'batée', pioche: 'pioche', bandana: 'bandana' }[o] : null)),
      hotel: [f.hotel ? `${pluriel(f.hotel, 'nuit')} : ${HOTEL.etoiles[f.hotel - 1]} ☆` : null],
      terres: [f.terres.length ? `${pluriel(f.terres.length, 'case')} sur 9` : null],
      armurerie: [f.objets.includes('carabine') ? 'carabine' : f.objets.includes('pistolet') ? 'pistolet' : null],
      cautions: [f.horsLaLoi.length ? `traque ${f.horsLaLoi.join(', ')}` : null],
    }[b.id] ?? []).filter(Boolean).join(', ');
    return [
      h('div', { class: 'ft-ville' }, VILLE.map((b) => {
        const venu = f.ville.includes(b.carte);
        const tenu = acquis(b);
        return h('button', { class: `ft-batiment${venu ? ' entoure' : ''}`, type: 'button', 'data-batiment': b.id, 'aria-label': `${b.nom}, carte ${b.carte}${venu ? ', déjà visité' : `, première visite : ${motsDe(b.prime)}`}${tenu ? `, ${tenu}` : ''}`, onclick: () => visiter(b) },
          h('span', { class: 'ft-fronton' }, carteDessinee(b.carte), h('b', {}, b.nom), h('span', { class: `ft-gains ft-prime${venu ? ' prise' : ''}` }, b.prime.etoiles ? h('span', { class: 'e' }, `${b.prime.etoiles} ★`) : h('span', { class: 'b' }, marque(b.prime.bonus, 13)))),
          h('span', { class: 'sis-effet' }, EFFETS[b.id]),
          tenu ? h('span', { class: 'ft-tenu' }, tenu) : null);
      })),
      h('p', { class: 'sis-aide' }, 'Avec un trèfle : visite le bâtiment de ta carte. En haut à droite, le cadeau de la première visite. Un bâtiment se revisite, sans ce cadeau.'),
    ];
  }
  function voletCimetiere(f, e) {
    const place = (k) => ({ 'grid-row': String(2 * Math.floor(k / 3) + 1), 'grid-column': String(2 * (k % 3) + 1) });
    const tombes = Array.from({ length: 9 }, (_, k) => {
      const faite = k === CENTRE || f.tombes.includes(k);
      return h('button', { class: `ft-lieu ft-tombe${faite ? ' entoure' : ''}`, type: 'button', 'data-tombe': String(k), style: place(k), 'aria-label': `Tombe ${k + 1}${k === CENTRE ? ', au centre, entourée dès le départ' : faite ? ', entourée' : ''}`, onclick: () => fouiller(k) },
        h('span', { class: 'ft-rip' }, k === CENTRE ? 'Centre' : 'RIP'));
    });
    const recompenses = CIMETIERE.map((r) => {
      const [a, b] = r.entre;
      const prise = r.entre.every((t) => t === CENTRE || f.tombes.includes(t));
      const ici = b === a + 1 ? { 'grid-row': String(2 * Math.floor(a / 3) + 1), 'grid-column': String(2 * (a % 3) + 2) } : { 'grid-row': String(2 * Math.floor(a / 3) + 2), 'grid-column': String(2 * (a % 3) + 1) };
      return h('span', { class: `ft-entre${prise ? ' prise' : ''}`, style: ici }, gains(r));
    });
    return [
      h('div', { class: 'ft-objets' }, h('span', { class: `ft-objet${e.ami ? ' acquis' : ''}` }, e.ami ? 'Ami du croque-mort : pas d’avis' : '1 avis de recherche par tombe'), objet('pelle', 'Pelle : 1 ★ par tombe')),
      h('div', { class: 'ft-cimetiere' }, tombes, recompenses),
      h('p', { class: 'sis-aide' }, 'À la place de ta couleur et de ta valeur : entoure une tombe. Entre deux tombes voisines entourées, la récompense est gagnée, une seule fois.'),
    ];
  }
  function voletReserves(f, e, d) {
    const m = ft.manche(detail);
    const tours = ft.phase(detail) === 0;
    const v = ft.verdict(detail, vue.id);
    const REGLES = { 'pot-de-vin': 'payé en pépites', libre: 'libre', dollars: 'arrêté, payé en dollars', etoiles: 'arrêté, payé en étoiles' };
    const sherif = !tours ? [
      h('h3', { class: 'sis-titre' }, `Shérif, manche ${m}`, h('span', {}, v.carte === null ? 'carte cachée' : `carte : ${VALEURS[v.carte - 1]}`)),
      v.regle ? h('p', { class: 'sis-aide ft-regle' }, `${nom(vue.id)} : ${REGLES[v.regle]}.`) : h('div', { class: 'sis-gestes' }, bouton(`Régler le shérif : ${pluriel(v.avis, 'avis de recherche', 'avis de recherche')}`, ouvrirSherif, 'premier')),
    ] : [];
    const colonnes = f.poker.map((cartes, k) => {
      const lue = f.mains[k] ?? (k === m - 1 ? e.main : null);
      const payee = MAINS.find((x) => x.id === f.mains[k]);
      return h('div', { class: `ft-colonne${k === m - 1 ? ' ft-du-jour' : ''}`, 'data-manche': String(k + 1) },
        h('h4', {}, `Manche ${k + 1}`),
        Array.from({ length: CARTES_PAR_MANCHE }, (_, i) => (cartes[i] ? carteJouee(cartes[i]) : h('span', { class: 'ft-jouee ft-libre' }))),
        h('span', { class: 'ft-main' }, lue ? nomMain(lue) : k < m ? 'pas encore de paire' : '', payee ? h('span', { class: 'num' }, ` ${payee.dollars} $ et ${payee.etoiles} ★`) : null));
    });
    return [
      ...sherif,
      h('h3', { class: 'sis-titre' }, 'Poker', h('span', {}, tours ? `manche ${m}, ${pluriel(e.cartes, 'carte')} sur ${CARTES_PAR_MANCHE}` : `manche ${m} payée`)),
      h('div', { class: 'ft-poker' }, colonnes),
      tours ? h('div', { class: 'sis-gestes' }, bouton('Poser la carte du tour', demanderCarte, 'etire'), bouton('Reprendre la dernière', () => geste(ft.reprendre(detail, vue.id), 'Aucune carte à reprendre dans cette manche.', 'Carte reprise'), 'etire')) : null,
      tours ? h('div', { class: 'sis-gestes' }, bouton(`Finir la manche ${m} : poker, pépites, dollars, shérif`, finirLesTours, 'etire')) : null,
      h('ol', { class: 'sis-marche ft-tableau' }, MAINS.map((x) => h('li', { class: tours && e.main === x.id ? 'atteint' : '', 'aria-current': tours && e.main === x.id ? 'true' : null }, h('span', {}, x.nom), h('span', { class: 'num' }, `${x.dollars} $ et ${x.etoiles} ★`)))),
      h('h3', { class: 'sis-titre' }, 'Réserves', h('span', {}, `fin de manche : + ${pluriel(f.batees, 'pépite')}, + ${f.marteaux * 2} $`)),
      h('div', { class: 'ft-reserves' }, RESERVES.map(([cle, libelle]) => h('div', { class: 'ft-reserve', 'data-reserve': cle },
        h('span', {}, libelle, cle === 'batees' || cle === 'marteaux' ? h('small', {}, ` sur ${OUTILS_MAX}`) : null), h('b', { class: 'num' }, String(f[cle])),
        h('button', { class: 'sis-geste', type: 'button', 'aria-label': `${libelle} : retirer 1`, onclick: () => geste(ft.ajuster(detail, vue.id, cle, -1), 'Déjà à zéro.') }, '−'),
        h('button', { class: 'sis-geste', type: 'button', 'aria-label': `${libelle} : ajouter 1`, onclick: () => geste(ft.ajuster(detail, vue.id, cle, 1), 'C’est le maximum.') }, '+')))),
      h('div', { class: 'sis-gestes' },
        bouton('Valeur ± 1 : − 1 or', () => geste(ft.ajuster(detail, vue.id, 'or', -1), 'Plus de pépite.', 'Valeur de la carte changée de 1'), 'etire'),
        bouton('Couleur : − 2 or', () => geste(ft.ajuster(detail, vue.id, 'or', -2), 'Il faut 2 pépites.', 'Couleur de la carte changée'), 'etire')),
      h('p', { class: 'sis-aide' }, 'Les boutons − et + corrigent une réserve à la main : ressources de départ d’un personnage, étoiles d’une carte Prime (7, puis 4).'),
      f.objets.length ? h('p', { class: 'sis-aide ft-liste-objets' }, h('b', {}, 'Objets : '), f.objets.map((o) => NOMS_OBJETS[o]).join(', '), '.') : null,
      h('h3', { class: 'sis-titre' }, 'Score', h('span', { class: 'num' }, points(d.total))),
      decompteDessine(d),
    ];
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 4 ? ' serre' : ''}` });
      const volets = h('div', { class: 'sis-volets', role: 'group', 'aria-label': 'Partie du plateau' });
      const papier = h('div', { class: 'sis-papier' });
      const corps = h('main', { class: 'sis-corps' }, papier);
      const carnet = h('div', { class: 'sis-carnet' });
      const etat = h('div', { class: 'sis-etat' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });
      let voletPeint = null;

      peindre = () => {
        const p = partie();
        const totaux = ft.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        const f = ft.feuille(detail, vue.id);
        const e = ft.etat(detail, vue.id);
        const d = ft.decompte(detail, vue.id);
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => String(totaux[id]), enTete: (id) => maxi > 0 && totaux[id] === maxi, surChoix: (id) => { vue.id = id; peindre(); } }));
        volets.replaceChildren(...VOLETS.map((id) => h('button', { class: 'sis-volet ft-volet', type: 'button', 'data-volet': id, 'aria-pressed': String(id === vue.volet), 'aria-label': id === 'reserves' ? 'Réserves, poker et score' : NOMS_REGIONS[id], onclick: () => { vue.volet = id; peindre(); } },
          id === 'reserves' ? h('span', { class: 'ft-etoile' }, '★') : marque(id, 15), h('span', {}, NOMS_VOLETS[id]))));
        papier.dataset.volet = vue.volet;
        const contenu = { piste: () => voletPiste(f, e), badlands: () => voletBadlands(f), mine: () => voletMine(f, e, d), ville: () => voletVille(f), cimetiere: () => voletCimetiere(f, e), reserves: () => voletReserves(f, e, d) }[vue.volet]();
        papier.replaceChildren(...contenu.filter(Boolean));
        if (voletPeint !== `${vue.volet} ${vue.id}`) { corps.scrollTop = 0; voletPeint = `${vue.volet} ${vue.id}`; }

        // Le carnet : les actions gagnées dans une autre région (un toucher raye celle qu'on ne jouera pas), puis ce
        // qui revient à chaque tour : la banque, les hors-la-loi traqués.
        const actions = f.carnet.map((region, k) => h('button', { class: 'sis-puce etoile ft-puce', type: 'button', 'aria-label': `Action à jouer : ${NOMS_REGIONS[region]}. Rayer cette action`, onclick: () => appliquer(ft.rayer(detail, vue.id, k), `Action rayée : ${NOMS_REGIONS[region]}`) }, marque(region, 14), NOMS_REGIONS[region]));
        const rentes = [
          f.banque.length ? h('button', { class: 'sis-puce ft-puce', type: 'button', 'data-rente': 'banque', 'aria-label': `La banque paie : les trois cartes du tour sont ${f.banque.map((c) => (c === 'rouge' ? 'rouges' : 'noires')).join(' ou ')}`, onclick: () => appliquer(ft.banquePaie(detail, vue.id), `La banque paie (${f.banque.join(' ou ')})`) }, `Banque ${f.banque.join(' et ')}`) : null,
          f.horsLaLoi.length ? h('button', { class: 'sis-puce ft-puce', type: 'button', 'data-rente': 'cautions', 'aria-label': `Un hors-la-loi traqué est sorti : ${f.horsLaLoi.join(', ')}`, onclick: hommeSorti }, `Traque ${f.horsLaLoi.join(' ')}`) : null].filter(Boolean);
        carnet.replaceChildren(h('span', { class: 'sis-carnet-titre' }, 'À jouer'), actions.length || rentes.length ? h('span', { class: 'sis-puces' }, actions, rentes) : h('span', { class: 'sis-rien' }, 'rien pour l’instant'));

        const m = ft.manche(detail);
        const reste = ft.aRegler(detail, ids);
        const manquantes = ft.cartesManquantes(detail, ids);
        let [titre, puis, fini] = ['', '', false];
        if (ft.phase(detail) === 0) {
          if (e.cartes < CARTES_PAR_MANCHE) [titre, puis] = [`Manche ${m} · tour ${e.cartes + 1} sur ${CARTES_PAR_MANCHE}`, 'poser la carte de poker'];
          else [titre, puis] = [`Finir la manche ${m}`, manquantes.length ? `attend ${attendus(manquantes.map((x) => x.id))}` : 'poker, pépites, dollars, shérif'];
        } else if (reste.includes(vue.id)) [titre, puis] = [`Manche ${m} · shérif`, 'à régler'];
        else if (reste.length) [titre, puis] = [`Manche ${m} · shérif`, `attend ${attendus(reste)}`];
        else if (m < MANCHES) [titre, puis] = [`Manche ${m + 1}`, 'commencer'];
        else [titre, puis, fini] = ['Partie finie', 'reste à compter', true];
        etat.replaceChildren(
          h('button', { class: 'sis-manche', type: 'button', disabled: fini, 'aria-label': `${titre} : ${puis}`, onclick: suiteDeLaManche }, h('b', { class: 'num' }, titre), h('span', {}, puis)),
          h('button', { class: 'sis-compteurs', type: 'button', 'aria-label': `${f.dollars} dollars, ${pluriel(f.or, 'pépite')}, ${pluriel(f.etoiles, 'étoile')}, ${f.avis} avis de recherche : ouvrir les réserves`, onclick: () => { vue.volet = 'reserves'; peindre(); } },
            RESERVES.slice(0, 4).map(([cle, , court]) => h('span', { 'data-compteur': cle }, h('b', { class: 'num' }, String(f[cle])), court))));

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && ft.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-fliptown' },
        enteteComptage(jeu, idPartie, correction),
        onglets, volets, corps,
        h('div', { class: 'sis-bandeau' }, carnet, etat),
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Le cadre « score final » du plateau : les cinq sous-totaux, le total, et le titre du livret.
function decompteDessine(d) {
  const lignes = [['Étoiles', d.etoiles], ['Dollars (1 point par 4)', d.dollars], ['Pépites (1 point par 2)', d.or], ['Étoiles d’argent de la mine', d.mine], ['Étoile d’argent de l’hôtel', d.hotel]];
  return h('dl', { class: 'sis-score' }, lignes.flatMap(([nom, n]) => [h('dt', {}, nom), h('dd', { class: 'num' }, String(n))]), h('dt', { class: 'total' }, 'Total'), h('dd', { class: 'num total' }, String(d.total)),
    h('dt', { class: 'ft-titre' }, d.titre), h('dd', { class: 'ft-titre num' }, `${d.avis} avis`));
}

// Détail d'une partie passée : pour chacun, du premier au dernier, le score final de son plateau et ce qu'il y a fait.
export function detailFliptown(partie) {
  const detail = { ...ft.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-fliptown detail-lc detail-sis' },
    duPremierAuDernier(partie).map((p) => {
      const d = ft.decompte(detail, p.id);
      const f = ft.feuille(detail, p.id);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'sis-papier' }, decompteDessine(d)),
        h('p', { class: 'pied num' }, `${pluriel(f.piste.length, 'arrêt')} sur la piste, ${pluriel(Object.keys(f.cibles).length, 'braquage')}, ${pluriel(f.mine.length, 'salle')} de la mine, ${pluriel(f.ville.length, 'bâtiment')}, ${pluriel(f.tombes.length + 1, 'tombe')}.`),
        h('p', { class: 'pied' }, `Poker : ${f.mains.map((id, k) => `manche ${k + 1}, ${id ? nomMain(id).toLowerCase() : 'non jouée'}`).join(' ; ')}.`),
        f.objets.length ? h('p', { class: 'pied' }, `Objets : ${f.objets.map((o) => NOMS_OBJETS[o].toLowerCase()).join(', ')}.`) : null);
    }),
    h('p', { class: 'aide petit' }, '1 point par étoile, par 4 dollars et par 2 pépites, plus les étoiles d’argent de la mine et de l’hôtel. À égalité : le moins d’avis de recherche, puis le plus de pépites, puis de dollars.'));
}
