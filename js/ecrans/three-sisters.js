// Three Sisters : écran de comptage et détail d'une partie (étape 12, famille des feuilles à cocher). La logique est dans
// js/jeux/three-sisters.js. La feuille entière est dans l'app, comme à Qwixx et à Très Futé ! : chaque joueur remplit la
// sienne, le téléphone passe de main en main. Les deux feuilles du jeu tiennent en cinq volets : le jardin (une zone à la
// fois, celle du dé), les vivaces, le verger et le rucher, la remise, les réserves (marchandises, marché, compost, score).
// Un toucher coche la case suivante d'une piste ; l'app ajoute ce que la case rapporte et note au carnet les actions
// à jouer. Sous la feuille, toujours visibles : le carnet, la manche et les deux réserves.
import { app, jeuDe } from '../contexte.js';
import { h, dire, pluriel } from '../ui.js';
import {
  threeSisters as ts, COURGES, VIVACES, RUCHER, FRUITS, OUTILS, MANCHES, MARCHE, MARCHANDISES_MAX, COMPOST_MAX, PAS_ETOILE,
  CASES_MAIS, CASES_HARICOT, POINTS_MAIS, POINTS_HARICOT, COMPOST_PELLE, piedsDe, courgesDe, palierDuMarche,
} from '../jeux/three-sisters.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, croix, terminerAvantLaFin } from './lot-b-commun.js';
import { preparerFete } from './fete.js';

const VOLETS = [['jardin', 'Jardin'], ['vivaces', 'Vivaces'], ['verger', 'Verger et rucher'], ['remise', 'Remise'], ['reserves', 'Réserves']];
const ZONES = [1, 2, 3, 4, 5, 6];
const EVENEMENTS = { remise: 'Remise', pluie: 'Pluie', marche: 'Marché' };
// Les actions du carnet, en toutes lettres et en abrégé (dans une case).
const ACTIONS = {
  fruit: ['Fruit', 'Fruit'], pomme: ['Pomme', 'Pomme'], peche: ['Pêche', 'Pêche'], mure: ['Mûre', 'Mûre'], framboise: ['Framboise', 'Framb.'],
  vivace: ['Vivace', 'Vivace'], tulipe: ['Tulipe', 'Tul.'], hortensia: ['Hortensia', 'Hort.'], iris: ['Iris', 'Iris'], jacinthe: ['Jacinthe', 'Jac.'],
  crocus: ['Crocus', 'Croc.'], jonquille: ['Jonquille', 'Jonq.'], remise: ['Remise', 'Remise'], rucher: ['Rucher', 'Rucher'],
  planter: ['Planter', 'Planter'], arroser: ['Arroser', 'Eau'], jardin: ['Planter ou arroser', 'Jardin'], bonus: ['Étoile', 'Étoile'],
};
const nomAction = (code) => ACTIONS[code][0];
// Ce que fait un outil une fois fini (ceux qui ne valent que des points n'ont pas de ligne).
const EFFETS_OUTILS = {
  bocaux: '+ 1 par mûre', 'garde-manger': '+ 1 par pomme ou pêche', pelle: '3 composts : 1 étoile', coupe: '1, 4, 7 ou 10 selon les sortes de fruits',
  baril: 'Pluie : arroser 1 zone', cocotte: 'Par 2 haricots', etiquettes: 'Marché : + 1 vivace', 'leve-cadres': 'Crocus : + 1 rucher',
  fourche: 'Hortensia : + 1 compost', brouette: 'Remise : + 1 march.', paillis: 'Vivace au lieu du plateau', kit: 'Par courge à la suite', semoir: 'Planter 3 plants',
};
const POINTS_OUTILS = { fruits: '1 à 10', haricots: '1', courges: '1' };
const TEXTES_MARCHE = ['1 compost', '1 vivace, 1 compost', '1 vivace, 1 fruit', '2 vivaces, 1 compost', '2 vivaces, 1 fruit', '2 vivaces, 1 étoile'];
const points = (n) => pluriel(n, 'point');
const longueur = (piste) => (typeof piste.cases === 'number' ? piste.cases : piste.cases.length);

// Une case de la feuille : carrée ou ronde, cochée ou non, avec ce qu'elle rapporte écrit dedans.
// « genre » : m (marchandises), c (compost), p (points), a (action), corr (correction du dé).
function boite({ rond = false, cochee = false, texte = '', genre = '' } = {}) {
  return h('span', { class: `sis-boite${rond ? ' rond' : ''}${cochee ? ' cochee' : ''}${genre ? ` ${genre}` : ''}` }, texte ? h('span', { class: 'sis-dans' }, texte) : null, cochee ? croix(2.6) : null);
}
// Ce qu'une case de piste rapporte : [texte dans la case, genre, texte sous la case, son genre].
function rapport(c) {
  const sous = c.p ? [String(c.p), 'p'] : ['', ''];
  if (c.m) return [`+${c.m}`, 'm', ...sous];
  if (c.c) return [`+${c.c}`, 'c', '', ''];
  if (c.peche) return [`+${c.peche}`, 'm', 'pêche', ''];
  if (c.de) return [`±${c.de}`, 'corr', 'dé', ''];
  if (c.a) return [ACTIONS[c.a[0]][1], 'a', c.a.length > 1 ? `×${c.a.length}` : '', ''];
  return c.p ? [String(c.p), 'p', '', ''] : ['', '', '', ''];
}
// Une piste (vivace, rangée du verger, section du rucher) : son nom, ses cases de gauche à droite. Avec « agir », la
// rangée entière est le bouton qui coche la case suivante.
function pisteDessinee({ piste, niveau, note = null, derniere = null, verrou = false, agir = null }) {
  const cases = piste.cases.map((c, i) => {
    const [texte, genre, sous, genreSous] = i === piste.cases.length - 1 && derniere ? derniere : rapport(c);
    return h('span', { class: 'sis-case' }, boite({ rond: Boolean(c.rond), cochee: i < niveau, texte, genre }), h('span', { class: `sis-sous ${genreSous}` }, sous));
  });
  const pleine = niveau >= piste.cases.length;
  const libelle = `${piste.nom} : ${niveau} case${niveau > 1 ? 's' : ''} sur ${piste.cases.length}${pleine ? ', pleine' : ''}${verrou ? ', fermée tant que la ruche n’est pas finie' : ''}`;
  const dedans = [h('span', { class: 'sis-nom' }, h('b', {}, piste.nom), note ? h('span', {}, note) : null), h('span', { class: 'sis-cases', style: { '--n': String(piste.cases.length) } }, cases)];
  const classe = `sis-piste${pleine ? ' pleine' : ''}${verrou ? ' verrou' : ''}`;
  return agir ? h('button', { class: classe, type: 'button', 'data-piste': piste.id, 'aria-label': libelle, onclick: agir }, dedans) : h('div', { class: classe, 'data-piste': piste.id, role: 'img', 'aria-label': libelle }, dedans);
}
// Un plant du jardin, de bas en haut : ses cases carrées, puis le rond de la récolte.
function plantDessine({ sorte, nom, cases, niveau, prime, genre, classe = '', libelle, agir = null }) {
  const colonne = Array.from({ length: cases }, (_, k) => {
    const rang = cases - 1 - k; // la case du haut d'abord
    return boite({ rond: rang === cases - 1, cochee: rang < niveau });
  });
  const dedans = [h('span', { class: `sis-prime ${genre}` }, prime), h('span', { class: 'sis-tige' }, colonne), h('span', { class: 'sis-quoi' }, nom)];
  const tout = `sis-plant ${sorte}${niveau === cases ? ' recolte' : niveau > 0 ? ' pousse' : ''}${classe ? ` ${classe}` : ''}`;
  return agir ? h('button', { class: tout, type: 'button', 'aria-label': libelle, onclick: agir }, dedans) : h('span', { class: tout, role: 'img', 'aria-label': libelle }, dedans);
}

export function pageComptageThreeSisters(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...ts.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0], volet: 'jardin', zone: 1 };
  let peindre = () => {};

  // Dit ce que le coup a rapporté : récoltes du jardin, marchandises, compost, étoiles, actions à jouer.
  function annoncer(avant, apres, tete = null) {
    const a = ts.decompte(avant, vue.id);
    const b = ts.decompte(apres, vue.id);
    const e = ts.effets(avant, apres, vue.id);
    const recoltes = [[b.mais - a.mais, 'maïs', 'maïs'], [b.haricots - a.haricots, 'haricot', 'haricots'], [b.courges - a.courges, 'courge', 'courges']].filter(([n]) => n > 0).map(([n, un, plusieurs]) => pluriel(n, un, plusieurs));
    const morceaux = [tete, recoltes.length ? `Récolte : ${recoltes.join(', ')}` : null,
      e.marchandises > 0 ? `+ ${pluriel(e.marchandises, 'marchandise')}` : null,
      e.compost > 0 ? `+ ${e.compost} compost` : null,
      e.etoiles ? (e.etoiles > 1 ? `${e.etoiles} étoiles : ${e.etoiles} actions bonus` : 'Une étoile : une action bonus') : null,
      e.actions.length ? `À jouer : ${e.actions.map(nomAction).join(', ')}` : null].filter(Boolean);
    if (morceaux.length) dire(`${morceaux.join(' · ')}.`);
  }
  async function appliquer(suite, tete = null) {
    const avant = detail;
    coups.noter(detail);
    detail = suite;
    peindre();
    annoncer(avant, suite, tete);
    await enregistrer();
  }

  function planter(sorte, i) {
    const motif = ts.motifPlant(detail, vue.id, sorte, i);
    if (motif === 'mais') { dire('Ce haricot attend que son maïs ait deux cases.'); return; }
    if (motif) {
      const f = ts.feuille(detail, vue.id);
      const recolte = sorte === 'courge' ? f.courges[i] === COURGES[i].cases : sorte === 'mais' ? f.mais[i] === CASES_MAIS : f.haricots[i] === CASES_HARICOT;
      dire(recolte ? 'Déjà récolté.' : 'Déjà planté : arrose la zone pour le faire pousser.');
      return;
    }
    appliquer(ts.planter(detail, vue.id, sorte, i));
  }
  function arroser() {
    const suite = ts.arroser(detail, vue.id, vue.zone);
    if (suite) appliquer(suite); else dire(`Rien à arroser en zone ${vue.zone} : plante d’abord.`);
  }
  function pleuvoir() {
    const suite = ts.pluie(detail, vue.id);
    if (suite) appliquer(suite, 'Pluie sur les six zones'); else dire('Rien à arroser : aucun plant en terre.');
  }
  function avancer(section, piste) {
    const motif = ts.motifPiste(detail, vue.id, section, piste.id);
    if (motif === 'ruche') { dire('La ruche d’abord : ses cinq cases ouvrent la cire, le miel et l’essaim.'); return; }
    if (motif) { dire(section === 'outils' ? `${piste.nom} : outil fini.` : `${piste.nom} : plus de case à cocher.`); return; }
    const suite = ts.avancer(detail, vue.id, section, piste.id);
    const finie = ts.niveau(suite, vue.id, section, piste.id) === longueur(piste);
    let tete = null;
    if (finie && section === 'outils') tete = `${piste.nom} : outil fini`;
    else if (finie && section === 'vivaces') tete = `${piste.nom} finie`;
    else if (finie && piste.id === 'ruche') tete = 'Ruche finie : la cire, le miel et l’essaim sont ouverts';
    appliquer(suite, tete);
  }
  // Un geste des réserves : s'il est refusé, on dit pourquoi.
  function reserve(suite, refus, tete = null) { if (suite) appliquer(suite, tete); else dire(refus); }
  function mancheSuivante() {
    const suite = ts.mancheSuivante(detail);
    if (!suite) return;
    appliquer(suite, `Manche ${ts.manche(suite)} sur ${MANCHES.length}. Elle finira par : ${EVENEMENTS[ts.evenement(suite)]}`);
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
    if (!correction && !ts.fin(p) && !await terminerAvantLaFin(`La partie dure huit manches : vous en êtes à la manche ${ts.manche(detail)}.`)) return;
    await conclure({ idPartie, detail, resultat: ts.resultat(p), correction });
  }

  // --- Les cinq volets de la feuille du joueur affiché ---
  function voletJardin(f) {
    const zone = vue.zone;
    const choix = h('div', { class: 'sis-zones', role: 'group', 'aria-label': 'Zone du jardin' }, ZONES.map((z) => {
      const pieds = piedsDe(z);
      const enTerre = pieds.filter((i) => f.mais[i] > 0 && f.mais[i] < CASES_MAIS).length + pieds.filter((i) => f.haricots[i] > 0 && f.haricots[i] < CASES_HARICOT).length + courgesDe(z).filter((i) => f.courges[i] > 0 && f.courges[i] < COURGES[i].cases).length;
      return h('button', { class: 'sis-zone num', type: 'button', 'aria-pressed': String(z === zone), 'aria-label': `Zone ${z} : ${pluriel(enTerre, 'plant')} en terre`, onclick: () => { vue.zone = z; peindre(); } },
        String(z), enTerre ? h('span', { class: 'sis-pastille', 'aria-hidden': 'true' }, String(enTerre)) : null);
    }));
    // La ronde des courges : celles de la zone, et les vivaces qui les relient entre elles et aux zones voisines.
    const rangs = courgesDe(zone);
    const lien = (i) => { // le lien entre la courge i et la suivante
      const suivante = (i + 1) % COURGES.length;
      const fait = f.courges[i] === COURGES[i].cases && f.courges[suivante] === COURGES[suivante].cases;
      const ailleurs = COURGES[i].zone !== zone ? COURGES[i].zone : COURGES[suivante].zone !== zone ? COURGES[suivante].zone : null;
      const v = VIVACES.find((x) => x.id === COURGES[i].lien);
      return h('span', { class: `sis-lien${fait ? ' fait' : ''}`, 'data-vivace': v.id, title: v.nom, role: 'img', 'aria-label': `${v.nom}, entre deux courges${ailleurs ? `, vers la zone ${ailleurs}` : ''}${fait ? ' : obtenue' : ''}` },
        h('b', {}, ACTIONS[v.id][1]), ailleurs ? h('span', { class: 'num' }, `zone ${ailleurs}`) : null);
    };
    const ronde = h('div', { class: 'sis-ronde' }, lien((rangs[0] + COURGES.length - 1) % COURGES.length), rangs.flatMap((i) => [
      plantDessine({ sorte: 'courge', nom: 'Courge', cases: COURGES[i].cases, niveau: f.courges[i], prime: `+${COURGES[i].marchandises}`, genre: 'm',
        libelle: `Courge de ${pluriel(COURGES[i].cases, 'case')} : ${f.courges[i]} cochée${f.courges[i] > 1 ? 's' : ''}, ${pluriel(COURGES[i].marchandises, 'marchandise')} à la récolte`, agir: () => planter('courge', i) }),
      lien(i)]));
    const pieds = h('div', { class: 'sis-pieds' }, piedsDe(zone).map((i, k) => h('span', { class: 'sis-pied' },
      plantDessine({ sorte: 'mais', nom: 'Maïs', cases: CASES_MAIS, niveau: f.mais[i], prime: String(POINTS_MAIS), genre: 'p', libelle: `Maïs ${k + 1} : ${f.mais[i]} case${f.mais[i] > 1 ? 's' : ''} sur ${CASES_MAIS}`, agir: () => planter('mais', i) }),
      plantDessine({ sorte: 'haricot', nom: 'Haricot', cases: CASES_HARICOT, niveau: f.haricots[i], prime: String(POINTS_HARICOT), genre: 'p', classe: f.haricots[i] === 0 && ts.motifPlant(detail, vue.id, 'haricot', i) ? 'attend' : '',
        libelle: `Haricot ${k + 1} : ${f.haricots[i]} case${f.haricots[i] > 1 ? 's' : ''} sur ${CASES_HARICOT}`, agir: () => planter('haricot', i) }))));
    const gestes = h('div', { class: 'sis-gestes' },
      h('button', { class: 'sis-geste premier', type: 'button', onclick: arroser }, `Arroser la zone ${zone}`),
      h('button', { class: `sis-geste${!correction && ts.evenement(detail) === 'pluie' ? ' du-jour' : ''}`, type: 'button', onclick: pleuvoir }, 'Pluie'));
    return [choix, gestes, ronde, pieds, h('p', { class: 'sis-aide' }, 'Touche un plant pour le planter. Arroser fait monter d’une case tous les plants de la zone.')];
  }
  function voletVivaces(f, d) {
    return [...VIVACES.map((v) => pisteDessinee({ piste: v, niveau: f.vivaces[v.id], derniere: v.points === 'fruits' ? ['1', 'p', 'par fruit', ''] : [String(v.points), 'p', '', ''],
      note: f.vivaces[v.id] === v.cases.length ? points(d.points.vivaces[v.id]) : null, agir: () => avancer('vivaces', v) })),
      h('p', { class: 'sis-aide' }, 'Orange : marchandises. Brun : compost. Bleu : points, si la vivace est finie. La tulipe : 15 points au plus.')];
  }
  function voletVerger(f, d) {
    const ruche = f.rucher.ruche === longueur(RUCHER[0]);
    return [
      h('h3', { class: 'sis-titre' }, 'Verger', h('span', { class: 'num' }, points(d.fruits))),
      ...FRUITS.map((x) => pisteDessinee({ piste: x, niveau: f.fruits[x.id], agir: () => avancer('fruits', x) })),
      h('h3', { class: 'sis-titre' }, 'Rucher', h('span', { class: 'num' }, points(d.rucher))),
      ...RUCHER.map((x) => pisteDessinee({ piste: x, niveau: f.rucher[x.id], verrou: x.id !== 'ruche' && !ruche, agir: () => avancer('rucher', x) })),
      h('p', { class: 'sis-aide' }, 'Un rond coché est une récolte. La ruche finie ouvre la cire, le miel et l’essaim.'),
    ];
  }
  function voletRemise(f, d) {
    return [h('div', { class: 'sis-remise' }, OUTILS.map((o) => {
      const niveau = f.outils[o.id];
      const fini = niveau === o.cases;
      const vaut = typeof o.points === 'number' ? String(o.points) : POINTS_OUTILS[o.points];
      return h('button', { class: `sis-outil${fini ? ' fini' : ''}`, type: 'button', 'data-outil': o.id,
        'aria-label': `${o.nom} : ${niveau} case${niveau > 1 ? 's' : ''} sur ${o.cases}${fini ? `, fini, ${points(d.points.outils[o.id])}` : ''}`, onclick: () => avancer('outils', o) },
      h('b', {}, o.nom), h('span', { class: 'sis-effet' }, EFFETS_OUTILS[o.id] ?? ''),
      h('span', { class: 'sis-pied-outil' }, h('span', { class: 'sis-cases-outil' }, Array.from({ length: o.cases }, (_, k) => boite({ rond: k === o.cases - 1, cochee: k < niveau }))),
        h('span', { class: 'sis-vaut num' }, fini ? String(d.points.outils[o.id]) : vaut)));
    })), h('p', { class: 'sis-aide' }, 'Un outil ne sert et ne compte qu’une fois fini. En bleu : ses points.')];
  }
  function voletReserves(f, d) {
    const palier = palierDuMarche(f.marchandises);
    const libre = f.compost - f.depense;
    const marchandises = h('div', { class: 'sis-grille marchandises', role: 'img', 'aria-label': `${pluriel(f.marchandises, 'marchandise')} sur ${MARCHANDISES_MAX}` },
      Array.from({ length: MARCHANDISES_MAX }, (_, k) => {
        const etoile = (k + 1) % PAS_ETOILE === 0;
        return h('span', { class: `sis-grain${etoile ? ' etoile' : ''}${k < f.marchandises ? ' plein' : ''}` }, etoile && (k + 1) % 10 === 0 ? h('span', { class: 'num' }, String(k + 1)) : null);
      }));
    const compost = h('div', { class: 'sis-grille compost', role: 'img', 'aria-label': `Compost : ${libre} à dépenser, ${f.depense} dépensé${f.depense > 1 ? 's' : ''}` },
      Array.from({ length: COMPOST_MAX }, (_, k) => h('span', { class: `sis-grain${k < f.depense ? ' depense' : k < f.compost ? ' plein' : ''}` }, (k + 1) % 10 === 0 ? h('span', { class: 'num' }, String(k + 1)) : null)));
    const geste = (texte, agir, classe = '') => h('button', { class: `sis-geste${classe ? ` ${classe}` : ''}`, type: 'button', onclick: agir }, texte);
    return [
      h('h3', { class: 'sis-titre' }, 'Marchandises', h('span', { class: 'num' }, `${f.marchandises} sur ${MARCHANDISES_MAX}`)),
      marchandises,
      h('div', { class: 'sis-gestes' },
        geste('+ 1', () => reserve(ts.marchandises(detail, vue.id, 1), 'La piste des marchandises est pleine.')),
        geste('− 1', () => reserve(ts.marchandises(detail, vue.id, -1), 'Aucune marchandise à retirer.')),
        geste('1 compost et 4 marchandises', () => reserve(ts.provisions(detail, vue.id), 'Les deux pistes sont pleines.'), 'etire')),
      h('h3', { class: 'sis-titre' }, 'Marché', h('span', {}, 'selon les marchandises')),
      h('ol', { class: 'sis-marche' }, MARCHE.map((p, k) => h('li', { class: p === palier ? 'atteint' : '', 'aria-current': p === palier ? 'true' : null }, h('span', { class: 'num' }, `${p.seuil} et plus`), h('span', {}, TEXTES_MARCHE[k])))),
      h('div', { class: 'sis-gestes' }, geste('Aller au marché', () => reserve(ts.marche(detail, vue.id), '', `Marché, ligne « ${palier.seuil} et plus »`), `etire${!correction && ts.evenement(detail) === 'marche' ? ' du-jour' : ''}`)),
      h('h3', { class: 'sis-titre' }, 'Compost', h('span', { class: 'num' }, `${libre} à dépenser`)),
      compost,
      h('div', { class: 'sis-gestes' },
        geste('+ 1', () => reserve(ts.compost(detail, vue.id, 1), 'La piste du compost est pleine.')),
        geste('Dépenser 1', () => reserve(ts.depenser(detail, vue.id, 1), 'Plus de compost à dépenser.'), 'etire'),
        ts.outilFini(detail, vue.id, 'pelle') ? geste(`Pelle : ${COMPOST_PELLE} contre 1 étoile`, () => reserve(ts.pelle(detail, vue.id), `Il faut ${COMPOST_PELLE} composts.`, 'Pelle'), 'etire') : null),
      h('h3', { class: 'sis-titre' }, 'Score', h('span', { class: 'num' }, points(d.total))),
      decompteDessine(d),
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
        const totaux = ts.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        const f = ts.feuille(detail, vue.id);
        const d = ts.decompte(detail, vue.id);
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => String(totaux[id]), enTete: (id) => maxi > 0 && totaux[id] === maxi, surChoix: (id) => { vue.id = id; peindre(); } }));
        volets.replaceChildren(...VOLETS.map(([id, texte]) => h('button', { class: 'sis-volet', type: 'button', 'aria-pressed': String(id === vue.volet), onclick: () => { vue.volet = id; peindre(); } }, texte)));
        papier.dataset.volet = vue.volet;
        papier.replaceChildren(...{ jardin: voletJardin, vivaces: voletVivaces, verger: voletVerger, remise: voletRemise, reserves: voletReserves }[vue.volet](f, d).filter(Boolean));
        if (voletPeint !== `${vue.volet} ${vue.id}`) { corps.scrollTop = 0; voletPeint = `${vue.volet} ${vue.id}`; }

        // Le carnet : les actions à jouer, de la plus ancienne à la plus récente ; un toucher raye celle qu'on ne jouera pas.
        carnet.replaceChildren(h('span', { class: 'sis-carnet-titre' }, 'À jouer'), f.carnet.length
          ? h('span', { class: 'sis-puces' }, f.carnet.map((code, k) => h('button', { class: `sis-puce${code === 'bonus' ? ' etoile' : ''}`, type: 'button', 'aria-label': `${nomAction(code)} : rayer cette action`, onclick: () => appliquer(ts.rayer(detail, vue.id, k)) }, nomAction(code))))
          : h('span', { class: 'sis-rien' }, 'rien pour l’instant'));
        const manche = ts.manche(detail);
        etat.replaceChildren(
          h('button', { class: 'sis-manche', type: 'button', disabled: correction || manche >= MANCHES.length, 'aria-label': `Manche ${manche} sur ${MANCHES.length}, événement : ${EVENEMENTS[ts.evenement(detail)]}. Passer à la manche suivante`, onclick: mancheSuivante },
            h('b', { class: 'num' }, `Manche ${manche} sur ${MANCHES.length}`), h('span', {}, `puis ${EVENEMENTS[ts.evenement(detail)]}`)),
          h('button', { class: 'sis-compteurs', type: 'button', 'aria-label': `${pluriel(f.marchandises, 'marchandise')}, ${f.compost - f.depense} compost à dépenser : ouvrir les réserves`, onclick: () => { vue.volet = 'reserves'; peindre(); } },
            h('span', { class: 'm' }, h('b', { class: 'num' }, String(f.marchandises)), 'marchandises'), h('span', { class: 'c' }, h('b', { class: 'num' }, String(f.compost - f.depense)), 'compost')));

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && ts.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-three-sisters' },
        enteteComptage(jeu, idPartie, correction),
        onglets, volets, corps,
        h('div', { class: 'sis-bandeau' }, carnet, etat),
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Le cadre « score final » de la feuille : les cinq sous-totaux et le total.
function decompteDessine(d) {
  const lignes = [['Jardin', d.jardin], ['Vivaces', d.vivaces], ['Rucher', d.rucher], ['Verger', d.fruits], ['Remise', d.remise]];
  return h('dl', { class: 'sis-score' }, lignes.flatMap(([nom, n]) => [h('dt', {}, nom), h('dd', { class: 'num' }, String(n))]), h('dt', { class: 'total' }, 'Total'), h('dd', { class: 'num total' }, String(d.total)));
}

// Détail d'une partie passée : pour chacun, du premier au dernier, le score final de sa feuille et ce qu'il a récolté.
export function detailThreeSisters(partie) {
  const detail = { ...ts.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const liste = (noms, vide) => (noms.length ? noms.join(', ') : vide);
  return h('div', { class: 'jeu-three-sisters detail-lc detail-sis' },
    duPremierAuDernier(partie).map((p) => {
      const d = ts.decompte(detail, p.id);
      const f = ts.feuille(detail, p.id);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'sis-papier' }, decompteDessine(d)),
        h('p', { class: 'pied num' }, `Jardin : ${d.mais} maïs, ${pluriel(d.haricots, 'haricot')}, ${pluriel(d.courges, 'courge')}. Verger : ${pluriel(d.recoltes, 'fruit')}.`),
        h('p', { class: 'pied' }, `Vivaces finies : ${liste(VIVACES.filter((v) => f.vivaces[v.id] === v.cases.length).map((v) => v.nom.toLowerCase()), 'aucune')}.`),
        h('p', { class: 'pied' }, `Outils finis : ${liste(OUTILS.filter((o) => f.outils[o.id] === o.cases).map((o) => o.nom.toLowerCase()), 'aucun')}.`),
        h('p', { class: 'pied num' }, `${pluriel(f.marchandises, 'marchandise')}, ${f.compost - f.depense} compost restant.`));
    }),
    h('p', { class: 'aide petit' }, 'Maïs récolté : 3 points ; haricot : 1 point. Une vivace, un outil ne comptent que finis. À égalité, le plus de points au jardin l’emporte.'));
}
