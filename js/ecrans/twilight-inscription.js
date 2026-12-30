// Twilight Inscription : écran de comptage et détail d'une partie (étape 12, famille des feuilles à cocher). La logique
// est dans js/jeux/twilight-inscription.js. On joue sur ses quatre feuilles (il y en a 32, toutes différentes) ; l'écran en
// reprend les quatre volets avec ce qu'elles ont en commun : systèmes, reliques et Mecatol Rex, population, piste
// d'industrie, unités et nœuds. L'app tient aussi la table : cartes Objectif, ordre d'arrivée sur Mecatol Rex, et les
// guerres, résolues pour toute la table à partir des forces de chacun. Volets, gestes et bandeau sont ceux de Three
// Sisters (classes « sis- ») ; « in- » ajoute les cercles à entourer, les cartes et les guerres.
import { app, jeuDe } from '../contexte.js';
import { h, dire, pluriel, ouvrirFeuille, action } from '../ui.js';
import {
  twilightInscription as tw, FEUILLES, PISTE_POPULATION, INDUSTRIE, UNITES, OBJECTIFS, PLAFONDS, RELIQUES_MAX, POINTS_RELIQUE_MAX, PISTE_IA, ETAPES, ROMAIN, FORCE_MAX,
} from '../jeux/twilight-inscription.js';
import { de } from '../jeux/donnes.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, terminerAvantLaFin } from './lot-b-commun.js';
import { preparerFete } from './fete.js';

const moins = (n) => String(n).replace('-', '−');
const points = (n) => `${moins(n)} ${Math.abs(n) > 1 ? 'points' : 'point'}`;
const ISSUES = { gagnee: 'gagnée', perdue: 'perdue', nulle: 'égalité' };
const COTES = { gauche: 'à gauche', droite: 'à droite' };

// Les pictogrammes, dessinés pour l'app (aplats, grille de 24).
const FORMES = {
  etoile: '<path d="M12 2l2.800 7.200L22 12l-7.200 2.800L12 22l-2.800-7.200L2 12l7.200-2.800z"/>',
  habitant: '<path d="M12 2.500a4.300 4.300 0 1 1 0 8.600 4.300 4.300 0 0 1 0-8.600zM3.500 21.500c0-5.500 3.500-8.500 8.500-8.500s8.500 3 8.500 8.500z"/>',
  noeud: '<path fill-rule="evenodd" d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/>',
  marchandise: '<path d="M8 3h8v8H8zM3 12.500h8v8H3zM13 12.500h8v8h-8z"/>',
  vote: '<path d="M3.500 11.500L7 8l4 4 8-9 2.500 2.500L11 18z"/><path d="M3 19.500h18V22H3z"/>',
};
const picto = (nom, taille = 14) => dessin(`<svg aria-hidden="true" class="in-picto" width="${taille}" height="${taille}" viewBox="0 0 24 24">${FORMES[nom]}</svg>`);

export function pageComptageTwilightInscription(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const ia = tw.avecIA(ids.length);
  let detail = { ...tw.depart(), ...copie(depart.detail) };
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => (id === 'ia' ? 'l’IA' : depot.nomParticipant(depart.participants.find((p) => p.id === id)));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0], volet: 'navigation' };
  let peindre = () => {};

  async function appliquer(suite, texte = null) {
    if (!suite) return;
    coups.noter(detail);
    detail = suite;
    peindre();
    if (texte) dire(texte);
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
    if (!correction && !tw.fin(p) && !await terminerAvantLaFin(`Il manque des résultats de guerre à partir de l’étape ${ROMAIN[tw.prochaineGuerre(detail, ids)]}. Ils comptent dans le score.`)) return;
    await conclure({ idPartie, detail, resultat: tw.resultat(p), correction });
  }

  // --- Les feuilles de choix ---
  // Une grille de nombres : un seul toucher suffit. « effacer » : libellé du bouton qui retire la valeur.
  function choisirNombre({ titre, note = null, valeurs, choisi = null, effacer = null, fermer = 'Annuler', surFermeture = null, agir }) {
    let repondu = false;
    const repondre = (n) => () => { repondu = true; feuille.fermer(); agir(n); };
    const feuille = ouvrirFeuille({
      titre,
      contenu: [note ? h('p', { class: 'in-note' }, note) : null,
        h('div', { class: 'in-nombres' }, valeurs.map((n) => h('button', { type: 'button', class: 'num', 'aria-pressed': String(n === choisi), onclick: repondre(n) }, String(n)))),
        effacer && choisi !== null ? action('fermer', effacer, { onclick: repondre(null) }) : null].filter(Boolean),
      fermer,
      surFermeture: () => { if (!repondu) surFermeture?.(); },
    });
  }
  const jusqua = (n, debut = 0) => Array.from({ length: n + 1 - debut }, (_, k) => k + debut);

  function choisirCarte(feuille, puis = null) {
    const posee = tw.carte(detail, feuille);
    const choix = ouvrirFeuille({
      titre: `Objectif ${FEUILLES.find((x) => x.id === feuille).nom} de la table`,
      contenu: [...OBJECTIFS[feuille].map((o) => action(o.id === posee?.id ? 'coche' : 'suite', `${o.nom} · ${o.premier} / ${o.ensuite}`, { precision: o.but, onclick: () => { choix.fermer(); appliquer(tw.choisirObjectif(detail, feuille, o.id), `Objectif ${FEUILLES.find((x) => x.id === feuille).nom} : ${o.nom.toLowerCase()}.`); puis?.(); } })),
        posee ? action('fermer', 'Retirer la carte', { onclick: () => { choix.fermer(); appliquer(tw.choisirObjectif(detail, feuille, null), 'Carte retirée.'); } }) : null].filter(Boolean),
      fermer: 'Annuler',
    });
  }
  function objectif(feuille) {
    const carte = tw.carte(detail, feuille);
    if (!carte) { choisirCarte(feuille, () => objectif(feuille)); return; }
    const actuel = tw.feuille(detail, vue.id).objectifs[feuille];
    const dejaPris = ids.some((id) => id !== vue.id && tw.feuille(detail, id).objectifs[feuille] === 'premier');
    const repondre = (quand, texte) => () => { choix.fermer(); appliquer(tw.atteindre(detail, vue.id, feuille, quand), texte); };
    const choix = ouvrirFeuille({
      titre: `${carte.nom} : ${nom(vue.id)}`,
      contenu: [h('p', { class: 'in-note' }, `But : ${carte.but}.`),
        action(actuel === 'premier' ? 'coche' : 'suite', `Rempli en premier : ${carte.premier} points`, { precision: dejaPris ? 'seulement à la même étape que le premier' : 'ou à la même étape que le premier', onclick: repondre('premier', `${carte.nom} : ${carte.premier} points.`) }),
        action(actuel === 'ensuite' ? 'coche' : 'suite', `Rempli après un autre : ${carte.ensuite} points`, { precision: ia ? 'un joueur ou l’IA' : null, onclick: repondre('ensuite', `${carte.nom} : ${carte.ensuite} points.`) }),
        actuel ? action('fermer', 'Pas rempli', { onclick: repondre(null, 'Objectif effacé.') }) : null,
        action('crayon', 'Changer la carte de la table', { onclick: () => { choix.fermer(); choisirCarte(feuille); } })].filter(Boolean),
      fermer: 'Annuler',
    });
  }
  function cartesObjectif() {
    const choix = ouvrirFeuille({
      titre: 'Les objectifs de la table',
      contenu: FEUILLES.map((x) => { const o = tw.carte(detail, x.id); return action(o ? 'coche' : 'plus', o ? `${x.nom} : ${o.nom}` : x.nom, { precision: o ? `${o.premier} points au premier, ${o.ensuite} ensuite : ${o.but}` : 'carte à choisir', onclick: () => { choix.fermer(); choisirCarte(x.id, cartesObjectif); } }); }),
      fermer: 'Terminé',
    });
  }

  function relique(k) {
    const valeur = tw.feuille(detail, vue.id).reliques[k] ?? null;
    choisirNombre({ titre: 'Points de la relique', note: 'Le nombre imprimé en bas de la carte.', valeurs: jusqua(POINTS_RELIQUE_MAX), choisi: valeur, effacer: 'Retirer cette relique', agir: (n) => appliquer(tw.relique(detail, vue.id, k, n), n === null ? 'Relique retirée.' : `Relique : ${points(n)}.`) });
  }
  function mecatol() {
    const liste = tw.arrivees(detail);
    const dernier = liste.at(-1);
    const cases = tw.casesMecatol(ids.length);
    const ligne = (qui) => { const p = tw.placeMecatol(detail, qui, ids.length); return h('div', { class: 'in-arrivee' }, h('b', { class: 'num' }, `${p.rang}`), h('span', { class: 'ell' }, nom(qui)), h('span', { class: 'num' }, qui === 'ia' ? 'aucun point' : points(p.points))); };
    const arriver = (qui, avec) => () => {
      choix.fermer();
      const suite = tw.conquerir(detail, qui, avec, ids.length);
      const p = suite && tw.placeMecatol(suite, qui, ids.length);
      appliquer(suite, qui === 'ia' ? 'L’IA prend une case de Mecatol Rex.' : `Mecatol Rex : ${points(p.points)}, entoure ${pluriel(p.votes, 'vote')}.`);
    };
    const partir = (qui) => () => { choix.fermer(); appliquer(tw.quitterMecatol(detail, qui), `Mecatol Rex : ${nom(qui)}, effacé.`); };
    const proposer = (qui) => {
      if (liste.some((x) => x.qui === qui)) return [action('fermer', `Effacer ${nom(qui)}`, { onclick: partir(qui) })];
      const p = cases[liste.length];
      if (!p) return [];
      const q = dernier ? tw.placeMecatol(detail, dernier.qui, ids.length) : null;
      return [
        action('plus', `${qui === 'ia' ? 'L’IA' : nom(qui)} arrive${dernier ? ', à une autre étape' : ' en premier'}`, { precision: qui === 'ia' ? `prend la case ${liste.length + 1}` : `case ${liste.length + 1} : ${points(p.points)}, ${pluriel(p.votes, 'vote')}`, onclick: arriver(qui, false) }),
        dernier ? action('plus', `${qui === 'ia' ? 'L’IA' : nom(qui)} arrive à la même étape que ${nom(dernier.qui)}`, { precision: qui === 'ia' ? 'partage sa case' : `case ${q.rang} : ${points(q.points)}, ${pluriel(q.votes, 'vote')}`, onclick: arriver(qui, true) }) : null].filter(Boolean);
    };
    const choix = ouvrirFeuille({ titre: 'Mecatol Rex', contenu: [...(liste.length ? [h('div', { class: 'in-arrivees' }, liste.map((x) => ligne(x.qui)))] : []), ...proposer(vue.id), ...(ia ? proposer('ia') : [])], fermer: 'Fermer' });
  }

  // --- Les guerres ---
  // Une force : celle d'un joueur dans une de ses sections, ou celle de l'IA pour l'étape. « apres » : ce qui suit.
  function demanderForce(etape, f, cote, apres) {
    const qui = f[cote];
    if (qui === 'ia') {
      choisirNombre({ titre: `Force de l’IA, étape ${ROMAIN[etape]}`, note: 'Le nombre au-dessus de sa dernière case barrée. Il sert dans toutes ses guerres.', valeurs: PISTE_IA[etape], choisi: tw.forceIA(detail, etape), effacer: 'Effacer', fermer: 'Voir la guerre', surFermeture: () => guerre(etape),
        agir: async (n) => { await appliquer(tw.noterForceIA(detail, etape, n)); apres(); } });
      return;
    }
    const autre = f[cote === 'gauche' ? 'droite' : 'gauche'];
    choisirNombre({ titre: `${nom(qui)} : force ${COTES[cote]}`, note: `Guerre ${ROMAIN[etape]}, contre ${nom(autre)}. Nœuds marqués de la section, plus les bonus.`, valeurs: jusqua(FORCE_MAX), choisi: tw.guerre(detail, etape, f)[cote], effacer: 'Effacer', fermer: 'Voir la guerre', surFermeture: () => guerre(etape),
      agir: async (n) => { await appliquer(tw.noterForce(detail, etape, f.cle, cote, n)); apres(); } });
  }
  // Demande une à une les forces qui manquent, puis montre la guerre.
  function saisirGuerre(etape) {
    for (const f of tw.frontieres(detail, ids)) {
      const g = tw.guerre(detail, etape, f);
      if (g.issue !== null) continue;
      for (const cote of ['gauche', 'droite']) if (g[cote] === null) { demanderForce(etape, f, cote, () => saisirGuerre(etape)); return; }
    }
    guerre(etape);
  }
  function guerre(etape) {
    const manque = tw.frontieres(detail, ids).some((f) => tw.guerre(detail, etape, f).issue === null);
    const lignes = tw.frontieres(detail, ids).map((f) => {
      const g = tw.guerre(detail, etape, f);
      const force = (cote) => h('button', { class: 'in-force num', type: 'button', 'data-force': `${f.cle} ${cote}`, 'aria-label': `Force ${de(nom(f[cote]))} ${COTES[cote]} : ${g[cote] ?? 'à saisir'}`, onclick: () => { feuille.fermer(); demanderForce(etape, f, cote, () => guerre(etape)); } }, g[cote] === null ? '?' : String(g[cote]));
      const camp = (cote) => h('span', { class: `in-camp ell${g.issue === cote ? ' gagne' : ''}` }, nom(f[cote]));
      return h('div', { class: 'in-guerre', 'data-cle': f.cle }, camp('gauche'), force('gauche'), h('span', { class: 'in-contre' }, 'contre'), force('droite'), camp('droite'),
        h('button', { class: 'in-issue', type: 'button', onclick: () => { feuille.fermer(); resultat(etape, f); } }, g.issue === null ? 'résultat à la main' : g.issue === 'nulle' ? 'égalité, personne ne gagne' : `${nom(f[g.issue])} gagne`.replace(/^l/, 'L')));
    });
    const feuille = ouvrirFeuille({
      titre: `Guerre de l’étape ${ROMAIN[etape]}`,
      contenu: [h('p', { class: 'in-note' }, `Le vainqueur entoure le gain au-dessus de sa force${etape === 5 ? ' : 3 points' : ''} ; le vaincu, son − 1.`), ...lignes, manque ? action('plus', 'Saisir les forces qui manquent', { onclick: () => { feuille.fermer(); saisirGuerre(etape); } }) : null].filter(Boolean),
      fermer: 'Terminé',
    });
  }
  function resultat(etape, f) {
    const repondre = (issue) => () => { choix.fermer(); appliquer(tw.noterIssue(detail, etape, f.cle, issue)); guerre(etape); };
    const choix = ouvrirFeuille({
      titre: `${nom(f.gauche)} contre ${nom(f.droite)}`.replace(/^l/, 'L'),
      contenu: [h('p', { class: 'in-note' }, 'Sans donner les forces, ou quand un pouvoir de faction change le résultat.'),
        ...['gauche', 'droite'].map((cote) => action('suite', `${nom(f[cote])} gagne`.replace(/^l/, 'L'), { onclick: repondre(cote) })), action('suite', 'Égalité', { onclick: repondre('nulle') }), action('rejouer', 'Selon les forces', { onclick: repondre(null) })],
      fermer: 'Annuler',
    });
  }

  // --- Les quatre volets ---
  const bouton = (texte, agir, attributs = {}) => h('button', { class: 'sis-geste', type: 'button', onclick: agir, ...attributs }, texte);
  const titre = (texte, droite = null) => h('h3', { class: 'sis-titre' }, texte, droite ? h('span', {}, droite) : null);
  const cercle = (plein, n, libelle, agir, attributs = {}) => h('button', { class: `in-cercle num${plein ? ' plein' : ''}`, type: 'button', 'aria-pressed': String(plein), 'aria-label': libelle, onclick: agir, ...attributs }, h('span', {}, n));
  // Une suite de cercles qui se remplit dans l'ordre : toucher le dernier plein l'efface.
  function suiteDeCercles(f, quoi, valeurs, libelle) {
    const n = f[quoi];
    return h('div', { class: 'in-cercles', 'data-suite': quoi }, valeurs.map((v, k) => cercle(k < n, [String(v), picto('etoile', 11)], `${libelle} ${k + 1} : ${points(v)}`, () => appliquer(tw.compter(detail, vue.id, quoi, k + 1 === n ? k : k + 1)))));
  }
  const memeValeur = (n, v) => Array.from({ length: n }, () => v);

  function carteObjectif(feuille, f) {
    const o = tw.carte(detail, feuille);
    const quand = f.objectifs[feuille];
    return h('button', { class: `in-carte${o && quand ? ' rempli' : ''}`, type: 'button', 'data-objectif': feuille, onclick: () => objectif(feuille) },
      h('span', { class: 'in-carte-texte' }, h('b', {}, o ? o.nom : 'Objectif'), h('span', {}, o ? o.but : 'choisir la carte posée au centre de la table')),
      o ? h('span', { class: 'in-paliers num' }, h('b', { class: quand === 'premier' ? 'pris' : '' }, String(o.premier)), h('b', { class: quand === 'ensuite' ? 'pris' : '' }, String(o.ensuite))) : null);
  }
  // Les trois cases du coin de la feuille, et la correction à la main.
  function sommeDeLaFeuille(feuille, f, d) {
    const x = d[feuille];
    const corriger = (n) => bouton(n > 0 ? '+' : '−', () => appliquer(tw.ajuster(detail, vue.id, feuille, n)), { 'aria-label': n > 0 ? 'Un point de plus' : 'Un point de moins' });
    const case_ = (n, texte) => h('span', { class: 'in-somme-case' }, h('b', { class: 'num' }, moins(n)), h('small', {}, texte));
    const niveau = tw.niveau(detail, ids.length, d.total);
    return [
      h('div', { class: 'in-somme', role: 'group', 'aria-label': `Objectif ${x.objectif}, feuille ${x.feuille}, sous-total ${x.total}` }, case_(x.objectif, 'Objectif'), h('i', { 'aria-hidden': 'true' }, '+'), case_(x.feuille, 'Feuille'), h('i', { 'aria-hidden': 'true' }, '='), case_(x.total, 'Sous-total')),
      h('div', { class: 'sis-gestes in-corriger' }, h('span', { class: 'sis-aide' }, f.autres[feuille] ? `Correction de la feuille : ${f.autres[feuille] > 0 ? '+ ' : ''}${moins(f.autres[feuille])}` : 'Autres points de cette feuille'), corriger(-1), corriger(1)),
      niveau ? h('p', { class: `in-niveau${niveau.defaite ? ' perdu' : ''}` }, `Face à l’IA, ${points(d.total)} : ${niveau.titre.toLowerCase()}.`) : null,
    ];
  }

  const VOLETS = {
    navigation: (f) => {
      const place = tw.placeMecatol(detail, vue.id, ids.length);
      const autres = tw.arrivees(detail).filter((x) => x.qui !== vue.id);
      return [
        titre('Systèmes', points(2 * f.systemes2 + 4 * f.systemes4)),
        suiteDeCercles(f, 'systemes2', memeValeur(PLAFONDS.systemes2, 2), 'Système à 2 points'),
        suiteDeCercles(f, 'systemes4', memeValeur(PLAFONDS.systemes4, 4), 'Système à 4 points'),
        titre('Reliques', points(f.reliques.reduce((s, n) => s + n, 0))),
        h('div', { class: 'sis-gestes' }, f.reliques.map((n, k) => bouton([h('b', { class: 'num' }, String(n)), picto('etoile', 12)], () => relique(k), { class: 'sis-geste in-relique', 'aria-label': `Relique ${k + 1} : ${points(n)}` })),
          f.reliques.length < RELIQUES_MAX ? bouton('Ajouter une relique', () => relique(f.reliques.length), { class: 'sis-geste etire' }) : null),
        titre('Mecatol Rex', place ? points(place.points) : 'pas encore pris'),
        h('button', { class: `in-mecatol${place ? ' pris' : ''}`, type: 'button', onclick: mecatol },
          h('span', { class: 'in-planete num', 'aria-hidden': 'true' }, place ? [String(place.points), picto('etoile', 12)] : '?'),
          h('span', { class: 'in-carte-texte' }, h('b', {}, place ? `Case ${place.rang} : ${pluriel(place.votes, 'vote')}` : 'J’arrive sur Mecatol Rex'),
            h('span', {}, autres.length ? `Aussi pris par ${autres.map((x) => nom(x.qui)).join(', ')}` : place ? 'seul pour l’instant' : 'personne n’y est encore'))),
      ];
    },
    expansion: (f, d) => [
      titre('Population', `${pluriel(f.population, 'habitant')}, ${points(PISTE_POPULATION.slice(0, f.population).reduce((s, n) => s + n, 0))}`),
      suiteDeCercles(f, 'population', PISTE_POPULATION, 'Population'),
      h('p', { class: 'sis-aide' }, 'La piste se remplit du bas vers le haut de la feuille : ici de gauche à droite. Touche le dernier cercle entouré.'),
    ],
    industrie: (f) => [
      titre('Piste d’industrie', 'les cercles entourés'),
      INDUSTRIE.map((r) => h('div', { class: 'in-rang', 'data-rang': r.id }, h('b', {}, r.nom),
        r.points.map((n, k) => cercle(f.industrie[r.id][k], [String(n), picto('etoile', 11), h('small', {}, `${r.cases[k]} cases`)], `${r.nom}, ${r.cases[k]} cases : ${points(n)}`, () => appliquer(tw.cercle(detail, vue.id, r.id, k)))))),
      titre('Ce qu’il te reste', 'non dépensé'),
      h('div', { class: 'in-reserves' },
        [['marchandises', 'marchandise', 'marchandise', f.marchandises < 2 ? '1 point les deux' : `font ${points(Math.floor(f.marchandises / 2))}`], ['votes', 'vote', 'vote', 'en cas d’égalité']].map(([cle, mot, forme, effet]) => h('button', { type: 'button', 'data-reserve': cle, 'aria-label': `${pluriel(f[cle], mot)}, ${effet} : changer`,
          onclick: () => choisirNombre({ titre: `${cle === 'votes' ? 'Votes' : 'Marchandises'} non dépensé${cle === 'votes' ? 's' : 'es'}`, valeurs: jusqua(PLAFONDS[cle]), choisi: f[cle], agir: (n) => appliquer(tw.compter(detail, vue.id, cle, n)) }) },
        h('span', { class: 'in-nombre num' }, picto(forme, 18), String(f[cle])), h('b', {}, f[cle] > 1 ? `${mot}s` : mot), h('small', {}, effet)))),
    ],
    guerre: (f, d) => {
      const guerres = tw.guerresDe(detail, ids, vue.id);
      const g = tw.pointsGuerres(detail, ids, vue.id);
      return [
        titre('Unités construites', points(UNITES.reduce((s, u) => s + u.points * f[u.id], 0))),
        UNITES.map((u) => h('div', { class: 'in-rang', 'data-rang': u.id }, h('b', {}, u.nom), suiteDeCercles(f, u.id, memeValeur(u.max, u.points), u.nom))),
        titre('Nœuds à 1 point', points(f.noeuds)),
        suiteDeCercles(f, 'noeuds', memeValeur(PLAFONDS.noeuds, 1), 'Nœud'),
        titre('Guerres', points(g)),
        ids.length === 2 ? h('div', { class: 'sis-gestes' }, bouton(`${nom(ids[1])} est à ${detail.cote === 'droite' ? 'droite' : 'gauche'} ${de(nom(ids[0]))}`, () => appliquer(tw.changerCote(detail), 'Voisins échangés.'), { 'data-cote': detail.cote })) : null,
        h('div', { class: 'in-tour' }, h('span', {}), ...['gauche', 'droite'].map((c) => h('span', { class: 'ell' }, `${c === 'gauche' ? '← ' : ''}${nom(guerres[0][c].contre)}${c === 'droite' ? ' →' : ''}`)),
          guerres.flatMap((x) => [h('b', { class: 'num' }, ROMAIN[x.etape]), ...['gauche', 'droite'].map((c) => {
            const y = x[c];
            const connue = y.moi !== null && y.lui !== null;
            const gain = y.issue === 'perdue' ? ' − 1' : y.issue === 'gagnee' && x.etape === 5 ? ' + 3' : '';
            return h('button', { class: `in-bataille ${y.issue ?? 'vide'}`, type: 'button', 'data-bataille': `${x.etape} ${c}`, 'aria-label': `Étape ${ROMAIN[x.etape]}, contre ${nom(y.contre)} : ${y.issue ? ISSUES[y.issue] : 'à saisir'}`, onclick: () => guerre(x.etape) },
              y.issue === null ? 'à saisir' : [connue ? h('span', { class: 'num' }, `${y.moi} à ${y.lui}`) : null, h('b', {}, `${ISSUES[y.issue]}${gain}`)]);
          })])),
      ];
    },
  };

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 4 ? ' serre' : ''}` });
      const volets = h('div', { class: 'sis-volets', role: 'group', 'aria-label': 'Feuille' });
      const papier = h('div', { class: 'sis-papier' });
      const corps = h('main', { class: 'sis-corps' }, papier);
      const etat = h('div', { class: 'sis-etat' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });
      let voletPeint = null;

      peindre = () => {
        const p = partie();
        const decomptes = tw.decomptes(p);
        const maxi = Math.max(...ids.map((id) => decomptes[id].total));
        const f = tw.feuille(detail, vue.id);
        const d = decomptes[vue.id];
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => moins(decomptes[id].total), enTete: (id) => maxi > 0 && decomptes[id].total === maxi, surChoix: (id) => { vue.id = id; peindre(); } }));
        volets.replaceChildren(...FEUILLES.map(({ id, nom: texte }) => h('button', { class: 'sis-volet in-volet', type: 'button', 'data-volet': id, 'aria-pressed': String(id === vue.volet), onclick: () => { vue.volet = id; peindre(); } }, h('span', {}, texte), h('b', { class: 'num' }, moins(d[id].total)))));
        papier.dataset.volet = vue.volet;
        papier.replaceChildren(...[carteObjectif(vue.volet, f), ...VOLETS[vue.volet](f, d), ...sommeDeLaFeuille(vue.volet, f, d)].flat().filter(Boolean));
        if (voletPeint !== `${vue.volet} ${vue.id}`) { corps.scrollTop = 0; voletPeint = `${vue.volet} ${vue.id}`; }

        const suivante = tw.prochaineGuerre(detail, ids);
        const posees = FEUILLES.filter((x) => tw.carte(detail, x.id)).length;
        etat.replaceChildren(
          h('button', { class: 'sis-manche', type: 'button', 'data-geste': 'guerre', onclick: () => (suivante ? saisirGuerre(suivante) : guerre(5)) }, h('b', { class: 'num' }, suivante ? `Guerre de l’étape ${ROMAIN[suivante]}` : 'Guerres résolues'), h('span', {}, suivante ? 'saisir les forces' : 'revoir la dernière')),
          h('button', { class: 'sis-manche', type: 'button', 'data-geste': 'objectifs', onclick: cartesObjectif }, h('b', {}, 'Cartes Objectif'), h('span', { class: 'num' }, posees === 4 ? 'les quatre sont posées' : `${posees} sur 4 ${posees > 1 ? 'posées' : 'posée'}`)));

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && tw.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-twilight-inscription' },
        enteteComptage(jeu, idPartie, correction),
        onglets, volets, corps,
        h('div', { class: 'sis-bandeau' }, etat),
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Détail d'une partie passée : pour chacun, les trois cases de ses quatre feuilles, puis ce qui les compose.
export function detailTwilightInscription(partie) {
  const detail = { ...tw.depart(), ...(partie.detail ?? {}) };
  const ids = partie.participants.map((p) => p.id);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const decomptes = tw.decomptes({ ...partie, detail });
  const cartes = FEUILLES.map((x) => tw.carte(detail, x.id)?.nom).filter(Boolean);
  return h('div', { class: 'jeu-twilight-inscription detail-lc detail-sis' },
    duPremierAuDernier(partie).map((p) => {
      const f = tw.feuille(detail, p.id);
      const d = decomptes[p.id];
      const place = tw.placeMecatol(detail, p.id, ids.length);
      const issues = tw.guerresDe(detail, ids, p.id).flatMap((g) => [g.gauche.issue, g.droite.issue]);
      const compte = (x) => issues.filter((i) => i === x).length;
      const niveau = tw.niveau(detail, ids.length, d.total);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'sis-papier' }, h('div', { class: 'in-bilan num' }, h('span', {}), ['Objectif', 'Feuille', 'Total'].map((t) => h('small', {}, t)),
          FEUILLES.flatMap(({ id, nom }) => [h('span', { 'data-feuille': id }, nom), h('span', {}, moins(d[id].objectif)), h('span', {}, moins(d[id].feuille)), h('b', {}, moins(d[id].total))]))),
        h('p', { class: 'pied num' }, `${place ? `Mecatol Rex : case ${place.rang}. ` : ''}${f.reliques.length ? `Reliques : ${f.reliques.join(', ')}. ` : ''}${pluriel(f.population, 'habitant')}. Guerres : ${pluriel(compte('gagnee'), 'gagnée')}, ${pluriel(compte('perdue'), 'perdue')}. ${pluriel(f.votes, 'vote')} de reste.`),
        niveau ? h('p', { class: 'pied' }, `Face à l’IA : ${niveau.titre.toLowerCase()}.`) : null);
    }),
    h('p', { class: 'aide petit' }, `${cartes.length ? `Objectifs : ${cartes.join(', ')}. ` : ''}À égalité : le plus de votes non dépensés.`));
}
