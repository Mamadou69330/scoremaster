// Paper Dungeons : écran de comptage et détail d'une partie (étape 12, famille des feuilles à cocher). La logique est
// dans js/jeux/paper-dungeons.js. La feuille entière est dans l'app : chaque joueur remplit la sienne, le téléphone passe
// de main en main. Quatre volets : le donjon (on touche la salle où l'on entre), l'équipe (héros et artefacts), la vie
// (cœurs, potions, gemmes, sbires) et les cartes (donjon, monstres, missions, pouvoir, objectif, score). Sous la feuille,
// toujours visibles : le carnet des actions gagnées, la manche (son bouton compte les crânes, mène le combat, passe à la
// suivante) et la santé. Les cases, les pistes, les gestes, le carnet et le bandeau sont ceux de Three Sisters (classes
// « sis- ») ; « pd- » ajoute le plan du donjon et les cartes.
import { app, jeuDe } from '../contexte.js';
import { h, dire, pluriel, ouvrirFeuille, action } from '../ui.js';
import {
  paperDungeons as pd, SALLES, MURS, EAUX, COLONNES, LIGNES, HEROS, ARTEFACTS, NIVEAU_BAS, NIVEAU_MAX, PISTE_SBIRES, PISTE_GEMMES, PENALITES, POTIONS_MAX,
  DONJONS, MONSTRES, POUVOIRS, OBJECTIFS, GLOIRES_OBJECTIF, MISSIONS, MISSIONS_MAX, MANCHES, MANCHES_MONSTRES, CRANES_MAX, PRIX_RESURRECTION,
} from '../jeux/paper-dungeons.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, terminerAvantLaFin } from './lot-b-commun.js';
import { preparerFete } from './fete.js';

const VOLETS = [['donjon', 'Donjon'], ['equipe', 'Équipe'], ['vie', 'Vie'], ['cartes', 'Cartes']];
const ACTIONS = { niveau: 'un niveau', artefact: 'un artefact', sbire: 'un sbire à tuer' };
const PUCES = { niveau: 'Niveau', artefact: 'Artefact', sbire: 'Tuer un sbire' };
const PRIMES = { niveau: 'un niveau', artefact: 'un artefact', potions: 'deux potions', gloire: '2 points' };
const REFUS = {
  entree: 'On entre par une salle de la rangée du bas.', loin: 'Cette salle ne touche pas la tienne.', mur: 'Un mur : il faut la cape d’intangibilité.', eau: 'Une rivière : il faut le médaillon de Khar.',
};

// Les pictogrammes de la feuille, dessinés pour l'app (aplats, grille de 24).
const FORMES = {
  guerrier: '<path d="M12 2l8.500 3v6.500c0 5-3.700 8.500-8.500 10.500-4.800-2-8.500-5.500-8.500-10.500V5z"/>',
  mage: '<path d="M13 2l4.500 14h-11z"/><path d="M2.500 17.500h19v3.500h-19z"/>',
  clerc: '<path d="M9 2.500h6V9h6.500v6H15v6.500H9V15H2.500V9H9z"/>',
  voleur: '<path fill-rule="evenodd" d="M1.500 8c3.500-2 7-2 10.500 0 3.500-2 7-2 10.500 0 0 6-2 9-5.500 9-2.500 0-4-2-5-3.500C11 15 9.500 17 7 17 3.500 17 1.500 14 1.500 8zm4 3.500a2.200 1.500 0 1 0 4.400 0 2.200 1.500 0 1 0-4.400 0zm8.600 0a2.200 1.500 0 1 0 4.400 0 2.200 1.500 0 1 0-4.400 0z"/>',
  piege: '<path d="M1.500 19.500h21V22h-21zM3 18L4.800 4l1.800 14zM8 18L9.800 4l1.800 14zM13 18l1.800-14 1.800 14zM18 18l1.800-14 1.700 14z"/>',
  potion: '<path d="M9.500 2h5v6l5 9.500c1 2.300-.5 4.500-3 4.500h-9c-2.500 0-4-2.200-3-4.500l5-9.500z"/>',
  gemme: '<path d="M6 4h12l4.500 6L12 21.500 1.500 10z"/>',
  artefact: '<path fill-rule="evenodd" d="M12 7.500a7.300 7.300 0 1 0 0 14.600 7.300 7.300 0 0 0 0-14.600zm0 3a4.300 4.300 0 1 1 0 8.600 4.300 4.300 0 0 1 0-8.600z"/><path d="M8 1.500h8L14 7h-4z"/>',
  niveau: '<path d="M12 2.500l9 9.500h-5.500v9.500h-7V12H3z"/>',
  coeur: '<path d="M12 21.500C5 15.500 2 12.500 2 8.300A5 5 0 0 1 12 6a5 5 0 0 1 10 2.300c0 4.200-3 7.200-10 13.200z"/>',
  crane: '<path fill-rule="evenodd" d="M12 2C6.500 2 3 5.800 3 10.500c0 3 1.500 5 3.500 6.300V21h11v-4.200c2-1.300 3.500-3.300 3.500-6.300C21 5.800 17.500 2 12 2zM8.200 9a2.200 2.200 0 1 0 .01 0zm7.600 0a2.200 2.200 0 1 0 .01 0z"/>',
  sbire: '<path fill-rule="evenodd" d="M2 5l5 1.500C8.300 5.500 10 5 12 5s3.700.5 5 1.500L22 5l-2.500 6c0 6-3.500 10-7.500 10s-7.500-4-7.500-10zm6 5.500a1.700 1.700 0 1 0 .01 0zm8 0a1.700 1.700 0 1 0 .01 0z"/>',
};
const picto = (nom, taille = 14, classe = '') => dessin(`<svg aria-hidden="true" class="pd-picto ${nom}${classe ? ` ${classe}` : ''}" width="${taille}" height="${taille}" viewBox="0 0 24 24">${FORMES[nom]}</svg>`);

const signe = (n) => (n > 0 ? `+ ${n}` : n < 0 ? `− ${-n}` : '0');
const points = (n) => `${String(n).replace('-', '−')} ${Math.abs(n) > 1 ? 'points' : 'point'}`;
const nomHeros = (id) => HEROS.find((x) => x.id === id).nom.toLowerCase();
const nomSbire = (salle) => `${HEROS.find((x) => x.id === SALLES[salle].sbire).sbire} de niveau ${SALLES[salle].niveau}`;
const parId = (table, id) => table.find((x) => x.id === id) ?? null;

// --- Le plan ---

const PAS = 100;
const centre = (s) => [COLONNES.indexOf(s[0]) * PAS + PAS / 2, LIGNES.indexOf(Number(s[1])) * PAS + PAS / 2];
// Un mur « b:C4 » (sous C4) ou « d:D2 » (à droite de D2), en segment du plan.
function segment(cote, marge = 0) {
  const [x, y] = [COLONNES.indexOf(cote[2]) * PAS, LIGNES.indexOf(Number(cote[3])) * PAS];
  return cote[0] === 'b' ? `M${x + marge} ${y + PAS}H${x + PAS - marge}` : `M${x + PAS} ${y + marge}V${y + PAS - marge}`;
}
// Le chemin parcouru ; par une arche, il sort d'un bord et rentre par l'autre.
function traceRoute(chemin) {
  return chemin.map((s, k) => {
    const [x, y] = centre(s);
    if (!k) return `M${x} ${y}`;
    const avant = centre(chemin[k - 1]);
    if (Math.abs(avant[0] - x) <= PAS) return `L${x} ${y}`;
    const [sortie, entree] = avant[0] > x ? [6 * PAS, 0] : [0, 6 * PAS];
    return `L${sortie} ${y}M${entree} ${y}L${x} ${y}`;
  }).join('');
}
const calque = (idDonjon, chemin = []) => dessin(`<svg aria-hidden="true" class="pd-calque" viewBox="0 0 600 700" preserveAspectRatio="none">
  <path class="route" d="${traceRoute(chemin)}"/><path class="eau" d="${EAUX.map((c) => segment(c, 8)).join('')}"/>
  <path class="mur" d="${[...MURS, ...(DONJONS[idDonjon]?.murs ?? [])].map((c) => segment(c)).join('')}"/></svg>`);
// La petite carte d'un donjon, pour la reconnaître : ses murs et ses trois monstres.
const vignette = (k) => dessin(`<svg aria-hidden="true" class="pd-vignette" viewBox="-6 -6 612 712"><rect class="fond" x="0" y="0" width="600" height="700"/>
  <path class="grille" d="${[1, 2, 3, 4, 5].map((c) => `M${c * PAS} 0V700`).join('')}${[1, 2, 3, 4, 5, 6].map((l) => `M0 ${l * PAS}H600`).join('')}"/>
  <path class="eau" d="${EAUX.map((c) => segment(c, 12)).join('')}"/><path class="imprime" d="${MURS.map((c) => segment(c)).join('')}"/><path class="mur" d="${DONJONS[k].murs.map((c) => segment(c)).join('')}"/>
  ${DONJONS[k].monstres.map((s, i) => { const [x, y] = centre(s); return `<circle class="m${i + 1}" cx="${x}" cy="${y}" r="46"/><text x="${x}" y="${y + 24}" text-anchor="middle">${i + 1}</text>`; }).join('')}</svg>`);

export function pageComptagePaperDungeons(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...pd.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0], volet: 'donjon' };
  let peindre = () => {};

  // Dit ce que le coup a changé pour le joueur affiché.
  function annoncer(avant, apres, tete = null) {
    const e = pd.effets(avant, apres, vue.id);
    const morceaux = [tete,
      e.coeurs > 0 || e.amortis > 0 ? pluriel(Math.max(0, e.coeurs) + Math.max(0, e.amortis), 'dégât') : null,
      e.mort ? `mort et ressuscité : − ${PRIX_RESURRECTION} points` : null,
      e.potions > 0 ? pluriel(e.potions, 'potion') : null, e.gemmes > 0 ? pluriel(e.gemmes, 'gemme') : null,
      ...e.bonus.map((x) => `à jouer : ${ACTIONS[x]}`), ...e.missions.map((id) => `mission faite : ${parId(MISSIONS, id).nom.toLowerCase()}`)].filter(Boolean);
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
  const geste = (suite, refus, tete = null) => { if (suite) appliquer(suite, tete); else if (refus) dire(refus); };

  // --- Les gestes ---
  function entrer(salle) {
    const motif = pd.motifPas(detail, vue.id, salle);
    if (motif === 'donjon') { choisirDonjon(); return; }
    if (motif) { dire(salle === pd.etat(detail, vue.id).position ? 'Tu es dans cette salle.' : REFUS[motif]); return; }
    const s = SALLES[salle];
    const f = pd.feuille(detail, vue.id);
    const neuf = !f.chemin.includes(salle);
    const rencontre = s.sbire && !f.sbires.includes(salle) ? `, ${nomSbire(salle)}` : s.piege ? ', un piège' : '';
    const absente = neuf && s.gemme && pd.gemmesParties(detail, vue.id, ids.length).includes(s.gemme) ? `, gemme ${s.gemme} déjà partie` : '';
    appliquer(pd.entrer(detail, vue.id, salle, ids.length), `Salle ${salle}${rencontre}${absente}`);
  }
  function monter(id) {
    geste(pd.monter(detail, vue.id, id), `Le ${nomHeros(id)} est au niveau 6.`, `${parId(HEROS, id).nom} au niveau ${pd.feuille(detail, vue.id).heros[id] + 1}`);
  }
  function fabriquer(a) {
    const deja = pd.feuille(detail, vue.id).artefacts[a.id];
    geste(pd.fabriquer(detail, vue.id, a.id), `${a.nom} : déjà fini.`, `${a.nom} : ${deja ? 'fini' : 'une moitié'}`);
  }
  const brasser = () => geste(pd.brasser(detail, vue.id), 'Les douze potions sont préparées.', 'Potions');

  // Une action du carnet : on la joue d'ici, ou on la raye.
  function jouerAction(quoi, k) {
    const f = pd.feuille(detail, vue.id);
    const fermerPuis = (agir) => () => { feuille.fermer(); agir(); };
    const choix = quoi === 'niveau'
      ? HEROS.map((x) => action('plus', x.nom, { precision: f.heros[x.id] < NIVEAU_MAX ? `du niveau ${f.heros[x.id]} au niveau ${f.heros[x.id] + 1}` : 'au niveau 6', desactive: f.heros[x.id] >= NIVEAU_MAX, onclick: fermerPuis(() => monter(x.id)) }))
      : quoi === 'artefact'
        ? ARTEFACTS.map((a) => action('plus', a.nom, { precision: ['première moitié', 'seconde moitié', 'fini'][f.artefacts[a.id]], desactive: f.artefacts[a.id] === 2, onclick: fermerPuis(() => fabriquer(a)) }))
        : [h('p', { class: 'pd-note' }, 'Le sbire tombe sans dégâts ; le trésor de sa salle attend ta visite.'),
          h('div', { class: 'pd-sbires-choix' }, LIGNES.flatMap((l) => COLONNES.map((c) => `${c}${l}`)).filter((s) => SALLES[s].sbire).map((s) => h('button', { type: 'button', disabled: pd.motifTuer(detail, vue.id, s) !== null, 'aria-label': `${s}, ${nomSbire(s)}`,
            onclick: fermerPuis(() => appliquer(pd.tuer(detail, vue.id, s), `${s} : ${nomSbire(s)} tué`)) }, h('b', {}, s), marqueSbire(s))))];
    const feuille = ouvrirFeuille({ titre: `À jouer : ${ACTIONS[quoi]}`, contenu: [...choix, action('fermer', 'Rayer cette action', { precision: 'si tu ne peux pas la jouer', onclick: fermerPuis(() => appliquer(pd.rayer(detail, vue.id, k), `Action rayée : ${ACTIONS[quoi]}`)) })], fermer: 'Plus tard' });
  }

  // --- Les cartes ---
  function choisirDonjon() {
    const feuille = ouvrirFeuille({
      titre: 'Quelle carte Donjon ?',
      contenu: [h('p', { class: 'pd-note' }, 'Touche celle qui a les mêmes monstres et les mêmes murs que la vôtre.'),
        h('div', { class: 'pd-donjons' }, DONJONS.map((x, k) => h('button', { type: 'button', 'data-donjon': String(k), 'aria-pressed': String(detail.donjon === k), 'aria-label': `Donjon avec le monstre 1 en ${x.monstres[0]}, le 2 en ${x.monstres[1]}, le 3 en ${x.monstres[2]}`,
          onclick: () => { feuille.fermer(); geste(pd.choisirDonjon(detail, k), 'Le donjon ne change plus : quelqu’un l’a déjà exploré.', 'Donjon choisi'); } }, vignette(k))))],
      fermer: 'Annuler',
    });
  }
  function choisirMonstre(rang, puis = null) {
    const feuille = ouvrirFeuille({
      titre: `Quel monstre ${rang} ?`,
      contenu: MONSTRES.filter((m) => m.rang === rang).map((m) => action(detail.monstres?.[rang - 1] === m.id ? 'coche' : 'suite', `${m.lettre} · ${m.nom}`, { precision: `${nomHeros(m.faible)} compté double, prime : ${PRIMES[m.prime]}`,
        onclick: () => { feuille.fermer(); appliquer(pd.choisirMonstre(detail, m.id), `Monstre ${rang} : ${m.nom}`); puis?.(); } })),
      fermer: 'Annuler',
    });
  }
  // Une liste de cartes où l'on en choisit une (pouvoir, objectif), ou aucune.
  function choisirCarte({ titre, table, choisie, precision, agir }) {
    const feuille = ouvrirFeuille({
      titre,
      contenu: [...table.map((x) => action(x.id === choisie ? 'coche' : 'suite', x.nom, { precision: precision(x), onclick: () => { feuille.fermer(); agir(x.id, x.nom); } })),
        choisie ? action('fermer', 'Aucune carte', { onclick: () => { feuille.fermer(); agir(null, 'aucune'); } }) : null].filter(Boolean),
      fermer: 'Annuler',
    });
  }
  const choisirPouvoir = () => (pd.etat(detail, vue.id).pouvoirFixe ? dire('Le pouvoir ne change plus : tu as déjà joué. « Annuler » revient en arrière.')
    : choisirCarte({ titre: `Pouvoir de ${nom(vue.id)}`, table: POUVOIRS, choisie: pd.feuille(detail, vue.id).pouvoir, precision: (x) => `${x.effet} À la fin : ${points(x.gloire)}`, agir: (id, texte) => appliquer(pd.choisirPouvoir(detail, vue.id, id), `Pouvoir : ${texte.toLowerCase()}`) }));
  const choisirObjectif = () => choisirCarte({ titre: `Objectif de ${nom(vue.id)}`, table: OBJECTIFS, choisie: pd.feuille(detail, vue.id).objectif, precision: (x) => `${x.paliers.join(', ')} : ${GLOIRES_OBJECTIF.join(', ')} points`, agir: (id, texte) => appliquer(pd.choisirObjectif(detail, vue.id, id), `Objectif : ${texte.toLowerCase()}`) });
  function choisirMissions() {
    const liste = h('div', { class: 'pd-missions-choix' });
    const dessiner = () => {
      const prises = pd.missions(detail);
      liste.replaceChildren(...MISSIONS.map((m) => h('button', { type: 'button', 'data-mission': m.id, 'aria-pressed': String(prises.includes(m.id)), disabled: !prises.includes(m.id) && prises.length >= MISSIONS_MAX,
        onclick: () => { const suite = pd.choisirMission(detail, m.id); if (!suite) return; coups.noter(detail); detail = suite; peindre(); dessiner(); enregistrer(); } }, m.nom)));
    };
    dessiner();
    ouvrirFeuille({ titre: 'Les missions de la table', contenu: [h('p', { class: 'pd-note' }, `Les ${MISSIONS_MAX} cartes tirées ; aucune pour une première partie.`), liste], fermer: 'Terminé' });
  }

  // --- La manche ---
  function demanderCranes() {
    const feuille = ouvrirFeuille({
      titre: `Manche ${pd.manche(detail)} : combien de crânes ?`,
      contenu: [h('p', { class: 'pd-note' }, 'Au lancer des six dés. Un dégât par crâne pour toute la table. Trois crânes, ou trois trèfles : on relance.'),
        h('div', { class: 'pd-cranes' }, Array.from({ length: CRANES_MAX + 1 }, (_, n) => h('button', { type: 'button', 'aria-label': pluriel(n, 'crâne'), onclick: () => { feuille.fermer(); compterCranes(n); } }, h('b', { class: 'num' }, String(n)), picto('crane', 22))))],
      fermer: 'Plus tard',
    });
  }
  async function compterCranes(n) {
    const avant = detail;
    const suite = pd.cranes(detail, ids, n);
    if (!suite) return;
    coups.noter(detail);
    detail = suite;
    peindre();
    const morts = ids.filter((id) => pd.effets(avant, suite, id).mort);
    dire(n ? `${pluriel(n, 'crâne')} : un dégât chacun à toute la table${morts.length ? ` · mort et ressuscité : ${morts.map(nom).join(', ')}` : ''}.`.replace('un dégât chacun', n > 1 ? 'un dégât chacun' : 'un dégât') : 'Pas de crâne. Trois actions chacun.');
    await enregistrer();
  }
  async function finirLaManche() {
    const m = pd.manche(detail);
    const suite = pd.prochaine(detail);
    if (suite === null) return;
    const k = MANCHES_MONSTRES.indexOf(m);
    if (suite === 'combat' && detail.donjon === null) { choisirDonjon(); return; }
    if (suite === 'combat' && !pd.monstre(detail, k)) { choisirMonstre(k + 1, finirLaManche); return; }
    const forces = suite === 'combat' ? Object.fromEntries(ids.map((id) => [id, pd.force(detail, id, k)])) : null;
    const avant = detail;
    coups.noter(detail);
    detail = pd.avancer(detail, ids);
    if (suite === 'manche') vue.volet = 'donjon';
    peindre();
    if (suite === 'combat') raconterCombat(avant, forces, k); else dire(`Manche ${pd.manche(detail)} sur ${MANCHES} : on lance les dés.`);
    await enregistrer();
  }
  // Le combat, joueur par joueur : sa force, ce qu'il gagne ou perd, la prime du plus fort.
  function raconterCombat(avant, forces, k) {
    const m = pd.monstre(detail, k);
    ouvrirFeuille({
      titre: `${m.nom} : le combat`,
      contenu: [h('p', { class: 'pd-note' }, `Seuils ${m.seuils.join(', ')} ; ${nomHeros(m.faible)} compté double.`),
        ...ids.map((id) => {
          const c = pd.feuille(detail, id).combats[k];
          const e = pd.effets(avant, detail, id);
          const degats = Math.max(0, e.coeurs) + Math.max(0, e.amortis);
          const prime = c.prime || (c.gloire > 0 && (e.potions > 0 || e.bonus.includes(m.prime)));
          return h('div', { class: 'pd-combat', 'data-joueur': id }, h('b', { class: 'ell' }, nom(id)),
            h('span', {}, c.gloire < 0 ? `fuit${pd.atteint(detail, id, k) ? `, force ${forces[id]}` : ' : monstre pas atteint'}` : `force ${forces[id]}${degats ? `, ${pluriel(degats, 'dégât')}` : ''}${e.mort ? ', mort et ressuscité' : ''}${prime ? `, prime : ${PRIMES[m.prime]}` : ''}`),
            h('b', { class: 'num' }, signe(c.gloire + c.prime)));
        })],
      fermer: 'Continuer',
    });
  }
  function suiteDeLaManche() {
    if (pd.phase(detail) === 0 && !pd.cranesFaits(detail)) demanderCranes(); else finirLaManche();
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
    if (!correction && !pd.fin(p) && !await terminerAvantLaFin(`La partie dure huit manches et trois monstres : vous en êtes à la manche ${pd.manche(detail)}.`)) return;
    await conclure({ idPartie, detail, resultat: pd.resultat(p), correction });
  }

  // --- Les quatre volets ---
  const bouton = (texte, agir, classe = '', attributs = {}) => h('button', { class: `sis-geste${classe ? ` ${classe}` : ''}`, type: 'button', onclick: agir, ...attributs }, texte);
  const caseCochee = (plein, contenu = null, classe = '') => h('span', { class: `sis-boite pd-boite${plein ? ' pleine' : ''}${classe ? ` ${classe}` : ''}` }, contenu);

  function voletDonjon(f) {
    const parties = pd.gemmesParties(detail, vue.id, ids.length);
    const position = f.chemin.at(-1);
    const monstres = detail.donjon === null ? [] : DONJONS[detail.donjon].monstres;
    const salles = LIGNES.flatMap((l) => COLONNES.map((c) => {
      const s = `${c}${l}`;
      const x = SALLES[s];
      const visitee = f.chemin.includes(s);
      const vaincu = f.sbires.includes(s);
      const ouverte = pd.motifPas(detail, vue.id, s) === null;
      const envolee = x.gemme && !(x.gemme in f.gemmes) && parties.includes(x.gemme);
      const m = monstres.indexOf(s);
      const mots = [m >= 0 ? `monstre ${m + 1}` : null, x.sbire ? `${nomSbire(s)}${vaincu ? ', vaincu' : ''}` : null, x.piege ? 'piège' : null, x.potions ? pluriel(x.potions, 'potion') : null, x.bonus ? ACTIONS[x.bonus] : null,
        x.gemme ? `gemme ${x.gemme}${envolee ? ', partie' : ''}` : null, visitee ? 'visitée' : null, s === position ? 'tu es ici' : ouverte ? 'à portée' : null].filter(Boolean).join(', ');
      return h('button', { class: `pd-salle${visitee ? ' vue' : ''}${s === position ? ' ici' : ''}${ouverte ? ' ouverte' : ''}`, type: 'button', 'data-salle': s, 'aria-label': `Salle ${s}${mots ? ` : ${mots}` : ''}`, onclick: () => entrer(s) },
        h('span', { class: 'pd-haut' }, m >= 0 ? h('span', { class: `pd-monstre m${m + 1} num` }, String(m + 1)) : null, x.sbire ? marqueSbire(s, vaincu) : null),
        h('span', { class: 'pd-bas' }, x.piege ? picto('piege', 15) : null,
          h('span', { class: `pd-tresor${visitee || envolee ? ' pris' : ''}` }, Array.from({ length: x.potions ?? 0 }, () => picto('potion', 14)), x.bonus ? picto(x.bonus, 15) : null, x.gemme ? [picto('gemme', 15), h('b', {}, x.gemme)] : null)));
    }));
    return [
      detail.donjon === null ? h('div', { class: 'sis-gestes' }, bouton('Choisir la carte Donjon', choisirDonjon, 'premier')) : null,
      h('div', { class: `pd-cadre${detail.donjon === null ? ' attend' : ''}` },
        h('div', { class: 'pd-lettres', 'aria-hidden': 'true' }, COLONNES.map((c) => h('span', {}, c))),
        h('div', { class: 'pd-chiffres', 'aria-hidden': 'true' }, LIGNES.map((l) => h('span', { class: l === 2 || l === 4 ? 'arche' : '' }, String(l)))),
        h('div', { class: 'pd-plan' }, salles, calque(detail.donjon, f.chemin))),
      h('p', { class: 'sis-aide' }, f.chemin.length ? 'Touche la salle voisine où tu entres : deux pas par dé, trois avec les bottes. Les arches 2 et 4 relient les deux bords.' : 'Entre par une salle de la rangée du bas. Pastille : le héros qui combat le sbire, et le niveau du sbire.'),
    ];
  }
  function voletEquipe(f, d) {
    const bas = Math.min(...HEROS.map((x) => f.heros[x.id]));
    return [
      h('h3', { class: 'sis-titre' }, 'Héros', h('span', {}, `le plus faible, niveau ${bas} : ${points(NIVEAU_BAS[bas - 1])}`)),
      h('div', { class: 'pd-heros' }, HEROS.map((x) => {
        const n = f.heros[x.id];
        return h('button', { class: 'sis-piste pd-piste', type: 'button', 'data-heros': x.id, 'aria-label': `${x.nom}, niveau ${n} sur 6${n >= 4 ? `, ${x.don}` : ''}`, onclick: () => monter(x.id) },
          h('span', { class: 'sis-nom' }, h('b', {}, picto(x.id, 16), x.nom), h('span', { class: `pd-don${n >= 4 ? ' acquis' : ''}` }, `4 : ${x.don}`)),
          h('span', { class: 'sis-cases', style: { '--n': '6' } }, NIVEAU_BAS.map((_, k) => h('span', { class: 'sis-case' }, caseCochee(k < n, h('span', { class: 'sis-dans' }, String(k + 1)), x.id)))));
      }),
      h('div', { class: 'pd-bareme', 'aria-hidden': 'true' }, h('span', {}, 'Le plus faible'), h('span', { class: 'sis-cases', style: { '--n': '6' } }, NIVEAU_BAS.map((n) => h('b', { class: 'num' }, String(n)))))),
      h('p', { class: 'sis-aide' }, 'Un dé au symbole et à la couleur du héros le monte d’un niveau, et donne un point de vie. Au niveau 6 : 1 point de plus.'),
      h('h3', { class: 'sis-titre' }, 'Artefacts', h('span', {}, points(d.artefacts))),
      h('div', { class: 'pd-artefacts' }, ARTEFACTS.map((a) => {
        const n = f.artefacts[a.id];
        return h('button', { class: `sis-outil pd-artefact${n === 2 ? ' fini' : ''}`, type: 'button', 'data-artefact': a.id, 'aria-label': `${a.nom} : ${['à fabriquer', 'une moitié', 'fini'][n]}. ${a.effet}${a.gloire ? ` ${points(a.gloire)}` : ''}`, onclick: () => fabriquer(a) },
          h('b', {}, a.nom),
          h('span', { class: 'sis-effet' }, [a.effet, a.gloire ? points(a.gloire) : null].filter(Boolean).join(', ')),
          h('span', { class: 'sis-pied-outil' }, h('span', { class: 'pd-moities' }, caseCochee(n > 0), caseCochee(n > 1)), a.heros ? picto(a.heros, 15) : h('span', { class: 'pd-tous' }, 'tout dé')));
      })),
      h('p', { class: 'sis-aide' }, 'Un dé, une moitié. Les quatre premiers demandent le symbole de leur héros, ou un trèfle. 1 point par moitié.'),
    ];
  }
  function voletVie(f, e, d) {
    const coeurs = PENALITES.map(([fin, perte]) => h('div', { class: `pd-trio${f.coeurs >= fin ? ' atteint' : ''}` },
      [fin - 2, fin - 1, fin].map((n) => h('span', { class: `pd-coeur${n <= f.coeurs ? ' plein' : ''}${n <= e.sante ? '' : ' sans'}` }, picto('coeur', 19), h('span', { class: 'num' }, String(n)))), h('b', { class: 'num' }, `− ${perte}`)));
    return [
      h('h3', { class: 'sis-titre' }, 'Cœurs', h('span', {}, `${pluriel(f.coeurs, 'touché')} sur ${e.sante} points de vie`)),
      h('div', { class: 'pd-coeurs', role: 'img', 'aria-label': `${f.coeurs} cœurs touchés, ${e.sante} points de vie, pénalité ${points(d.degats)}` }, coeurs),
      h('div', { class: 'sis-gestes' },
        bouton('Un dégât', () => appliquer(pd.blesser(detail, vue.id, 1)), 'etire'), bouton('Effacer un dégât', () => geste(pd.soigner(detail, vue.id), 'Aucun dégât à effacer.', 'Un dégât effacé'), 'etire'),
        bouton(f.mort ? `Ressuscité : −\u00a0${PRIX_RESURRECTION}` : 'Résurrection : non', () => appliquer(pd.basculerMort(detail, vue.id), f.mort ? 'Résurrection effacée' : 'Résurrection notée'), f.mort ? 'etire pd-mort' : 'etire', { 'aria-pressed': String(f.mort) })),
      h('h3', { class: 'sis-titre' }, 'Potions', h('span', {}, e.abri ? `encaissent encore ${pluriel(e.abri, 'dégât')}` : 'deux dégâts chacune')),
      h('div', { class: 'pd-potions', role: 'img', 'aria-label': `${pluriel(f.potions, 'potion')} sur ${POTIONS_MAX}, ${pluriel(f.amortis, 'dégât encaissé', 'dégâts encaissés')}` }, [0, 1, 2].map((r) => [
        [1, 2, 3, 4].map((c) => { const n = 4 * r + c; return h('span', { class: `pd-fiole${n <= f.potions ? ' pleine' : ''}` }, picto('potion', 20), [2 * n - 1, 2 * n].map((k) => picto('coeur', 12, k <= f.amortis ? 'plein' : ''))); }),
        h('span', { class: `pd-bonus${f.potions >= 4 * (r + 1) ? ' pris' : ''}` }, picto(['niveau', 'artefact', 'gemme'][r], 18))])),
      h('div', { class: 'sis-gestes' }, bouton(`Préparer ${e.parDe} potions`, brasser, 'premier')),
      h('h3', { class: 'sis-titre' }, 'Gemmes', h('span', {}, points(d.gemmes))),
      h('div', { class: 'sis-cases pd-suite', style: { '--n': '10' }, role: 'img', 'aria-label': pluriel(e.gemmes, 'gemme') }, PISTE_GEMMES.map((g, k) => h('span', { class: 'sis-case' }, caseCochee(k < e.gemmes, k < e.gemmes ? picto('gemme', 14) : g.bonus ? picto(g.bonus, 13) : null), h('span', { class: 'sis-sous num' }, String(g.vaut))))),
      h('h3', { class: 'sis-titre' }, 'Sbires', h('span', {}, points(d.sbires))),
      h('div', { class: 'sis-cases pd-suite', style: { '--n': '12' }, role: 'img', 'aria-label': pluriel(f.sbires.length, 'sbire vaincu', 'sbires vaincus') }, PISTE_SBIRES.map((n, k) => h('span', { class: 'sis-case' }, caseCochee(k < f.sbires.length, k < f.sbires.length ? picto('sbire', 14) : null), h('span', { class: 'sis-sous num' }, String(n))))),
    ];
  }
  function voletCartes(f, d) {
    const x = pd.faits(detail, vue.id);
    const but = parId(OBJECTIFS, f.objectif);
    const don = parId(POUVOIRS, f.pouvoir);
    return [
      h('h3', { class: 'sis-titre' }, 'La table'),
      h('div', { class: 'pd-table' },
        h('button', { class: 'pd-carte pd-carte-donjon', type: 'button', 'data-carte': 'donjon', 'aria-label': detail.donjon === null ? 'Choisir la carte Donjon' : 'Carte Donjon choisie : la changer', onclick: choisirDonjon }, detail.donjon === null ? h('b', {}, 'Donjon') : vignette(detail.donjon), h('span', {}, detail.donjon === null ? 'à choisir' : 'Donjon')),
        h('div', { class: 'pd-monstres' }, [0, 1, 2].map((k) => {
          const m = pd.monstre(detail, k);
          const c = f.combats[k];
          return h('button', { class: 'pd-carte', type: 'button', 'data-carte': `monstre${k + 1}`, onclick: () => choisirMonstre(k + 1) },
            h('span', { class: `pd-monstre m${k + 1} num` }, String(k + 1)),
            h('span', { class: 'pd-carte-texte' }, h('b', {}, m ? m.nom : `Monstre ${k + 1}`),
              h('span', {}, m ? [`${m.seuils.join(', ')} · `, picto(m.faible, 12), ' double'] : `à choisir, fin de la manche ${MANCHES_MONSTRES[k]}`)),
            m ? h('span', { class: `pd-force num${c && c.gloire < 0 ? ' perte' : ''}` }, c ? signe(c.gloire + c.prime) : [h('small', {}, pd.atteint(detail, vue.id, k) ? 'atteint' : 'pas atteint'), `force ${pd.force(detail, vue.id, k)}`]) : null);
        }))),
      h('button', { class: 'pd-carte pd-missions', type: 'button', 'data-carte': 'missions', onclick: choisirMissions }, h('b', {}, 'Missions'),
        pd.missions(detail).length ? h('span', { class: 'pd-liste' }, pd.missions(detail).map((id) => {
          const quand = f.missions[id];
          const n = pd.pointsMission(detail, ids, vue.id, id);
          const autre = ids.some((j) => j !== vue.id && pd.feuille(detail, j).missions[id] !== undefined);
          return h('span', { class: n ? 'gagnee' : '' }, h('span', {}, parId(MISSIONS, id).nom), h('span', { class: 'num' }, n ? `+ ${n}` : quand !== undefined ? 'trop tard' : autre ? 'prise' : 'ouverte'));
        })) : h('span', {}, 'aucune : toucher pour poser les trois cartes')),
      h('h3', { class: 'sis-titre' }, `Cartes de ${nom(vue.id)}`),
      h('button', { class: 'pd-carte pd-perso', type: 'button', 'data-carte': 'pouvoir', onclick: choisirPouvoir }, h('span', { class: 'pd-carte-texte' }, h('b', {}, don ? don.nom : 'Pouvoir'), h('span', {}, don ? don.effet : 'à choisir')), don ? h('span', { class: `pd-force num${don.gloire < 0 ? ' perte' : ''}` }, signe(don.gloire)) : null),
      h('button', { class: 'pd-carte pd-perso', type: 'button', 'data-carte': 'objectif', onclick: choisirObjectif }, h('span', { class: 'pd-carte-texte' }, h('b', {}, but ? but.nom : 'Objectif'), h('span', {}, but ? `${but.mesure(x)} pour l’instant ; paliers ${but.paliers.join(', ')}` : 'à choisir')), but ? h('span', { class: 'pd-force num' }, signe(d.objectif)) : null),
      h('h3', { class: 'sis-titre' }, 'Score', h('span', { class: 'num' }, points(d.total))),
      decompteDessine(d),
      h('div', { class: 'sis-gestes pd-corriger' }, h('span', { class: 'sis-aide' }, 'Corriger le total à la main'), bouton('−', () => appliquer(pd.ajuster(detail, vue.id, -1), 'Correction : 1 point de moins'), '', { 'aria-label': 'Un point de moins' }), bouton('+', () => appliquer(pd.ajuster(detail, vue.id, 1), 'Correction : 1 point de plus'), '', { 'aria-label': 'Un point de plus' })),
    ];
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 4 ? ' serre' : ''}` });
      const volets = h('div', { class: 'sis-volets', role: 'group', 'aria-label': 'Partie de la feuille' });
      const papier = h('div', { class: 'sis-papier' });
      const corps = h('main', { class: 'sis-corps' }, papier);
      const carnet = h('div', { class: 'sis-carnet' });
      const etat = h('div', { class: 'sis-etat' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });
      let voletPeint = null;

      peindre = () => {
        const p = partie();
        const decomptes = pd.decomptes(p);
        const maxi = Math.max(...ids.map((id) => decomptes[id].total));
        const f = pd.feuille(detail, vue.id);
        const e = pd.etat(detail, vue.id);
        const d = decomptes[vue.id];
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => String(decomptes[id].total).replace('-', '−'), enTete: (id) => maxi > 0 && decomptes[id].total === maxi, surChoix: (id) => { vue.id = id; peindre(); } }));
        volets.replaceChildren(...VOLETS.map(([id, texte]) => h('button', { class: 'sis-volet', type: 'button', 'data-volet': id, 'aria-pressed': String(id === vue.volet), onclick: () => { vue.volet = id; peindre(); } }, texte)));
        papier.dataset.volet = vue.volet;
        papier.replaceChildren(...{ donjon: () => voletDonjon(f), equipe: () => voletEquipe(f, d), vie: () => voletVie(f, e, d), cartes: () => voletCartes(f, d) }[vue.volet]().filter(Boolean));
        if (voletPeint !== `${vue.volet} ${vue.id}`) { corps.scrollTop = 0; voletPeint = `${vue.volet} ${vue.id}`; }

        // Sur un petit écran, le plan défile : on garde en vue la salle du joueur, ou l'entrée, en bas.
        if (vue.volet === 'donjon' && detail.donjon !== null && corps.isConnected) papier.querySelector(`[data-salle="${e.position ?? 'A1'}"]`)?.scrollIntoView({ block: 'nearest' });

        // Le carnet : un toucher joue l'action gagnée (ou la raye).
        const actions = f.carnet.map((quoi, k) => h('button', { class: 'sis-puce etoile pd-puce', type: 'button', 'data-action': quoi, 'aria-label': `Action à jouer : ${ACTIONS[quoi]}`, onclick: () => jouerAction(quoi, k) }, picto(quoi, 15), PUCES[quoi]));
        carnet.replaceChildren(h('span', { class: 'sis-carnet-titre' }, 'À jouer'), actions.length ? h('span', { class: 'sis-puces' }, actions) : h('span', { class: 'sis-rien' }, 'rien pour l’instant'));

        const m = pd.manche(detail);
        const suite = pd.prochaine(detail);
        const k = MANCHES_MONSTRES.indexOf(m);
        let [titre, puis] = ['', ''];
        if (suite === null) [titre, puis] = ['Partie finie', 'reste à compter'];
        else if (pd.phase(detail) === 1) [titre, puis] = [`Manche ${m + 1}`, 'commencer'];
        else if (!pd.cranesFaits(detail)) [titre, puis] = [`Manche ${m} sur ${MANCHES}`, 'compter les crânes'];
        else if (suite === 'combat') [titre, puis] = [`Combattre le monstre ${k + 1}`, pd.monstre(detail, k)?.nom ?? 'carte à choisir'];
        else [titre, puis] = [`Finir la manche ${m}`, `monstre à la fin de la ${MANCHES_MONSTRES.find((x) => x > m)}`];
        const reste = Math.max(0, e.sante - f.coeurs);
        etat.replaceChildren(
          h('button', { class: 'sis-manche', type: 'button', disabled: suite === null, 'aria-label': `${titre} : ${puis}`, onclick: suiteDeLaManche }, h('b', { class: 'num' }, titre), h('span', {}, puis)),
          h('button', { class: 'sis-compteurs', type: 'button', 'aria-label': `${pluriel(reste, 'cœur')} de reste, ${pluriel(e.abri, 'dégât')} de potion, ${pluriel(e.gemmes, 'gemme')}, ${pluriel(f.sbires.length, 'sbire')} : ouvrir la vie`, onclick: () => { vue.volet = 'vie'; peindre(); } },
            [['coeurs', reste, 'coeur'], ['abri', e.abri, 'potion'], ['gemmes', e.gemmes, 'gemme'], ['sbires', f.sbires.length, 'sbire']].map(([cle, n, forme]) => h('span', { 'data-compteur': cle }, h('b', { class: 'num' }, String(n)), picto(forme, 13)))));

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && pd.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-paper-dungeons' },
        enteteComptage(jeu, idPartie, correction),
        onglets, volets, corps,
        h('div', { class: 'sis-bandeau' }, carnet, etat),
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// La pastille d'un sbire : le héros qui le combat et le niveau du sbire.
const marqueSbire = (salle, vaincu = false) => h('span', { class: `pd-sbire ${SALLES[salle].sbire}${vaincu ? ' vaincu' : ''}` }, picto(SALLES[salle].sbire, 12), h('b', { class: 'num' }, String(SALLES[salle].niveau)));

// Les boucliers du bas de la feuille, puis le total.
function decompteDessine(d) {
  const lignes = [
    ...d.monstres.map((n, k) => [`Monstre ${k + 1}`, n]), ['Héros', d.heros], ['Artefacts', d.artefacts], ['Gemmes', d.gemmes], ['Sbires', d.sbires], ['Dégâts', d.degats], ['Résurrection', d.resurrection],
    ['Objectif et pouvoir', d.objectif + d.pouvoir], ['Missions', d.missions], ...(d.autres ? [['Correction', d.autres]] : [])];
  const ecrit = (n) => (n === null ? '-' : String(n).replace('-', '−'));
  return h('dl', { class: 'sis-score pd-score' }, lignes.map(([nom, n]) => [h('dt', {}, nom), h('dd', { class: 'num' }, ecrit(n))]), h('dt', { class: 'total' }, 'Total'), h('dd', { class: 'num total' }, ecrit(d.total)));
}

// Détail d'une partie passée : pour chacun, du premier au dernier, les boucliers de sa feuille et ce qu'il y a fait.
export function detailPaperDungeons(partie) {
  const detail = { ...pd.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const decomptes = pd.decomptes({ ...partie, detail });
  const monstres = [0, 1, 2].map((k) => pd.monstre(detail, k)?.nom).filter(Boolean);
  return h('div', { class: 'jeu-paper-dungeons detail-lc detail-sis' },
    duPremierAuDernier(partie).map((p) => {
      const f = pd.feuille(detail, p.id);
      const e = pd.etat(detail, p.id);
      const don = parId(POUVOIRS, f.pouvoir);
      const but = parId(OBJECTIFS, f.objectif);
      const finis = ARTEFACTS.filter((a) => f.artefacts[a.id] === 2);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, decomptes[p.id].total),
        h('div', { class: 'sis-papier' }, decompteDessine(decomptes[p.id])),
        h('p', { class: 'pied num' }, `${HEROS.map((x) => `${x.nom} ${f.heros[x.id]}`).join(', ')}. ${pluriel(e.salles, 'salle')}, ${pluriel(f.sbires.length, 'sbire')}, ${pluriel(e.gemmes, 'gemme')}, ${pluriel(f.potions, 'potion')}.`),
        finis.length ? h('p', { class: 'pied' }, `Artefacts : ${finis.map((a) => a.nom.toLowerCase()).join(', ')}.`) : null,
        don || but ? h('p', { class: 'pied' }, [don ? `Pouvoir : ${don.nom.toLowerCase()}.` : null, but ? `Objectif : ${but.nom.toLowerCase()}.` : null].filter(Boolean).join(' ')) : null);
    }),
    h('p', { class: 'aide petit' }, `${monstres.length ? `Monstres : ${monstres.join(', ')}. ` : ''}À égalité : le plus de salles visitées.`));
}
