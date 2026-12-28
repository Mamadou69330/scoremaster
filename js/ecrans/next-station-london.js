// Next Station : London : écran de comptage et détail d'une partie (étape 12, famille des feuilles à cocher). La logique
// et le plan sont dans js/jeux/next-station-london.js. La feuille entière est dans l'app, comme à Qwixx et à Encore! :
// chaque joueur trace ses quatre lignes sur son plan, le téléphone passe de main en main, et la zone de score se remplit
// seule. Dix colonnes ne laissent pas des stations assez larges pour en faire des boutons : le plan est une seule surface,
// l'endroit touché donne la station. On prend son crayon, puis on touche la station à relier ; toucher une station de sa
// ligne l'entoure : la section suivante partira de là.
import { app, jeuDe } from '../contexte.js';
import { h, icone, dire } from '../ui.js';
import {
  nextStationLondon as nsl, CRAYONS, DEPARTS, SITES, ECHELLE_TOURISME, POINTS_CORRESPONDANCES, POINTS_OBJECTIF, OBJECTIFS_LONDRES, TAMISE, nomDe,
} from '../jeux/next-station-london.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, croix, terminerAvantLaFin } from './lot-b-commun.js';
import { moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const COTE = 10;
const x = (i) => 5 + 10 * (i % COTE);
const y = (i) => 5 + 10 * Math.floor(i / COTE);
const n2 = (v) => Math.round(v * 100) / 100;
const points = (n) => `${n} point${n > 1 ? 's' : ''}`;
const nomCrayon = (id) => CRAYONS.find((c) => c.id === id).nom;
const MOTIFS = {
  liaison: 'Pas de liaison directe depuis la station entourée.',
  prise: 'Cette liaison est déjà tracée.',
  croise: 'Cette section croiserait une section déjà tracée.',
};

// Les quatre symboles et le « ? » de la station centrale, autour d'un centre.
const SYMBOLES = {
  cercle: (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="1.75"/>`,
  carre: (cx, cy) => `<rect x="${cx - 1.55}" y="${cy - 1.55}" width="3.1" height="3.1" rx="0.35"/>`,
  triangle: (cx, cy) => `<path d="M${cx} ${cy - 2}L${cx + 1.9} ${cy + 1.25}H${cx - 1.9}Z"/>`,
  pentagone: (cx, cy) => `<path d="M${cx} ${cy - 2}L${cx + 1.9} ${n2(cy - 0.62)}L${n2(cx + 1.18)} ${n2(cy + 1.62)}H${n2(cx - 1.18)}L${cx - 1.9} ${n2(cy - 0.62)}Z"/>`,
  joker: (cx, cy) => `<text x="${cx}" y="${n2(cy + 1.6)}" text-anchor="middle">?</text>`,
};
// Le soleil d'un site touristique : seize pointes autour de la station.
const soleil = (cx, cy) => `<polygon class="ns-etoile" points="${Array.from({ length: 16 }, (_, k) => {
  const [a, r] = [(k * Math.PI) / 8, k % 2 ? 3.75 : 4.8];
  return `${n2(cx + r * Math.sin(a))},${n2(cy - r * Math.cos(a))}`;
}).join(' ')}"/>`;
// Ce qui ne change pas : les quartiers, la Tamise, les pointillés des liaisons.
const lit = TAMISE.map(([c, r], k) => `${k ? 'L' : 'M'}${n2((c - 0.5) * 10)} ${n2((r - 0.5) * 10)}`).join('');
const FOND = [
  `<path class="ns-eau" d="${lit}"/><path class="ns-eau-fil" d="${lit}"/>`,
  '<path class="ns-quartier" d="M30 0V100M70 0V100M0 30H100M0 70H100M10 0V10H0M90 0V10H100M0 90H10V100M100 90H90V100"/>',
  `<path class="ns-pointilles" d="${nsl.liaisons.map(([a, b]) => `M${x(a)} ${y(a)}L${x(b)} ${y(b)}`).join('')}"/>`,
].join('');

// Le plan d'un joueur. « crayon », « active » : la ligne en cours et la station d'où part la prochaine section (l'écran
// de comptage les montre) ; « surPlan » : le plan devient un bouton (sinon lecture seule).
function planDessine(detail, idJoueur, { crayon = null, active = null, surPlan = null } = {}) {
  const f = nsl.feuille(detail, idJoueur);
  const echanges = nsl.correspondancesDe(detail, idJoueur);
  const doubles = new Map(f.lignes.filter((l) => l.double !== null).map((l) => [l.double, l.couleur]));
  const sections = f.lignes.map((l) => l.sections.map(([a, b]) => `<line class="ns-section" data-couleur="${l.couleur}" x1="${x(a)}" y1="${y(a)}" x2="${x(b)}" y2="${y(b)}"/>`).join('')).join('');
  const possibles = crayon && active !== null ? nsl.possibles(detail, idJoueur, crayon, active) : [];
  const stations = nsl.stations.map((s) => {
    const [cx, cy] = [x(s), y(s)];
    const depart = Object.keys(DEPARTS).find((c) => DEPARTS[c] === s);
    return `<g class="ns-station${depart ? ' depart' : ''}${echanges.has(s) ? ' correspondance' : ''}" data-station="${s}"${depart ? ` data-couleur="${depart}"` : ''}>${
      SITES.includes(s) ? soleil(cx, cy) : ''}<circle class="ns-disque" cx="${cx}" cy="${cy}" r="3.3"/><g class="ns-symbole">${SYMBOLES[nsl.forme(s)](cx, cy)}</g>${
      doubles.has(s) ? `<g class="ns-x2" data-couleur="${doubles.get(s)}"><circle cx="${cx + 3.1}" cy="${cy - 3.1}" r="2.3"/><text x="${cx + 3.1}" y="${n2(cy - 2.2)}" text-anchor="middle">×2</text></g>` : ''}</g>`;
  }).join('');
  const reperes = (crayon ? possibles.map((s) => `<circle class="ns-possible" data-couleur="${crayon}" cx="${x(s)}" cy="${y(s)}" r="4.5"/>`).join('') : '')
    + (crayon && active !== null ? `<circle class="ns-active" data-couleur="${crayon}" data-station="${active}" cx="${x(active)}" cy="${y(active)}" r="4.7"/>` : '');
  const svg = dessin(`<svg aria-hidden="true" viewBox="0 0 100 100">${FOND}${sections}${stations}${reperes}</svg>`);
  const nb = f.lignes.reduce((s, l) => s + l.sections.length, 0);
  const libelle = `Plan de Londres : ${nb} section${nb > 1 ? 's' : ''} tracée${nb > 1 ? 's' : ''}${crayon ? `, crayon ${nomCrayon(crayon).toLowerCase()}` : ''}`;
  return surPlan ? h('button', { class: 'ns-plan', type: 'button', 'aria-label': libelle, onclick: surPlan }, svg) : h('div', { class: 'ns-plan', role: 'img', 'aria-label': libelle }, svg);
}

// Pictogrammes de la zone de score : les quartiers, les stations d'un même quartier, la Tamise, une correspondance.
const PICTOS = {
  quartiers: '<svg aria-hidden="true" class="ns-picto" viewBox="0 0 24 24"><path d="M8.5 3v18M15.5 3v18M3 8.5h18M3 15.5h18"/></svg>',
  stations: '<svg aria-hidden="true" class="ns-picto" viewBox="0 0 24 24"><circle cx="10.5" cy="13.5" r="6.2"/><path d="M19 3.5v6M16 6.5h6"/></svg>',
  tamise: '<svg aria-hidden="true" class="ns-picto eau" viewBox="0 0 24 24"><path d="M3 9h18M3 13h18M3 17h18"/></svg>',
  echange: '<svg aria-hidden="true" class="ns-picto" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5.4"/><path d="M12 2.5v4.1M17.4 12h4.1"/></svg>',
};
const signe = (s) => h('span', { class: 'ns-signe', 'aria-hidden': 'true' }, s);

// La zone de score d'un joueur, remplie par l'app. « surObjectif » : les cartes Objectif commun se choisissent (écran de comptage).
function zoneDeScore(detail, idJoueur, { surObjectif = null } = {}) {
  const d = nsl.decompte(detail, idJoueur);
  const colonnes = Array.from({ length: CRAYONS.length }, (_, k) => d.lignes[k] ?? null);
  const rangee = (rang, picto, libelle, valeur, apres) => [
    h('span', { class: 'ns-tete', title: libelle }, dessin(picto), rang === 'tamise' ? h('span', { class: 'ns-deux num' }, '2') : null),
    ...colonnes.map((l) => h('span', { class: `ns-val num${l ? '' : ' vide'}`, 'data-rang': rang, 'data-couleur': l?.couleur ?? null, 'aria-label': l ? `${libelle}, ligne ${nomCrayon(l.couleur).toLowerCase()} : ${valeur(l)}` : null }, l ? String(valeur(l)) : '')),
    h('span', { class: 'ns-entre', 'aria-hidden': 'true' }), ...colonnes.map(() => signe(apres)),
  ];
  const table = h('div', { class: 'ns-table' },
    rangee('quartiers', PICTOS.quartiers, 'Quartiers traversés', (l) => l.quartiers, '×'),
    rangee('stations', PICTOS.stations, 'Stations dans un même quartier', (l) => l.stations, '+'),
    rangee('tamise', PICTOS.tamise, 'Passages sous la Tamise', (l) => l.tamise, '='),
    h('span', { class: 'ns-tete ns-egal', 'aria-hidden': 'true' }),
    ...colonnes.map((l) => h('span', { class: `ns-val total num${l ? '' : ' vide'}`, 'data-rang': 'total', 'data-couleur': l?.couleur ?? null, 'aria-label': l ? `Ligne ${nomCrayon(l.couleur).toLowerCase()} : ${points(l.total)}` : null }, l ? String(l.total) : '')));
  // Échelle touristique : un symbole coché par passage d'une ligne par un site ; le premier non coché donne les points.
  const coches = Math.min(d.sites, ECHELLE_TOURISME.length - 1);
  const echelle = h('div', { class: 'ns-echelle', role: 'img', 'aria-label': `Sites touristiques : ${d.sites} passage${d.sites > 1 ? 's' : ''}, ${points(d.tourisme)}` },
    ECHELLE_TOURISME.map((v, k) => h('span', { class: `ns-symbole num${k < coches ? ' coche' : ''}${k === coches ? ' gagne' : ''}` }, String(v), k < coches ? croix(3.4) : null)));
  const echanges = h('div', { class: 'ns-echanges-rang' },
    [2, 3, 4].map((n) => h('span', { class: 'ns-corr', 'data-lignes': String(n), 'aria-label': `Correspondances à ${n} lignes : ${d.correspondances[n]}` },
      dessin(PICTOS.echange), h('b', { class: 'ns-vaut num' }, String(POINTS_CORRESPONDANCES[n])), signe('×'), h('span', { class: 'ns-nb num' }, String(d.correspondances[n])))));
  const cartes = nsl.cartes(detail);
  const atteints = nsl.atteints(detail, idJoueur);
  const objectifs = nsl.avecObjectifs(detail) ? h('div', { class: 'ns-objectifs' },
    h('span', { class: 'ns-titre' }, surObjectif ? 'Objectifs communs : les deux cartes de la partie' : 'Objectifs communs'),
    (surObjectif ? OBJECTIFS_LONDRES : OBJECTIFS_LONDRES.filter((o) => cartes.includes(o.id))).map((o) => {
      const pose = cartes.includes(o.id);
      const etat = pose ? (atteints[o.id] ? `atteint, ${points(POINTS_OBJECTIF)}` : 'pas encore atteint') : 'carte hors de la partie';
      const contenu = [h('span', { class: 'ns-nom' }, o.nom), pose ? h('span', { class: 'ns-etat num' }, atteints[o.id] ? `+${POINTS_OBJECTIF}` : '·') : null];
      const classe = `ns-objectif${pose && atteints[o.id] ? ' atteint' : ''}`;
      return surObjectif ? h('button', { class: classe, type: 'button', 'aria-pressed': String(pose), 'aria-label': `${o.texte} : ${etat}`, onclick: () => surObjectif(o) }, contenu)
        : h('span', { class: `${classe} pose`, 'aria-label': `${o.texte} : ${etat}` }, contenu);
    })) : null;
  const terme = (classe, libelle, valeur) => h('span', { class: `ns-terme ${classe}` }, h('span', { class: 'num' }, String(valeur)), h('span', {}, libelle));
  const calcul = h('div', { class: 'ns-calcul', 'aria-label': `Total : ${d.total}` },
    terme('ns-somme', 'lignes', d.somme), signe('+'), terme('ns-tourisme', 'sites', d.tourisme), signe('+'), terme('ns-echanges', 'corresp.', d.echanges),
    ...(nsl.avecObjectifs(detail) ? [signe('+'), terme('ns-bonus', 'objectifs', d.bonus)] : []), signe('='), terme('ns-final total', 'total', moins(d.total)));
  return h('div', { class: 'ns-score' }, [table, echelle, echanges, objectifs, calcul].filter(Boolean));
}

export function pageComptageNextStation(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...nsl.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  // Par joueur : le crayon en main (à la reprise, celui de sa dernière ligne commencée) et, par crayon, la station entourée.
  const vue = { id: ids[0], crayons: Object.fromEntries(ids.map((id) => [id, nsl.feuille(detail, id).lignes.at(-1)?.couleur ?? null])), actives: {} };
  let peindre = () => {};

  const crayon = () => vue.crayons[vue.id];
  // La station entourée : celle qu'on a touchée si elle est toujours sur la ligne, sinon le bout de la dernière section, sinon le départ.
  function active() {
    const c = crayon();
    if (!c) return null;
    const ligne = nsl.ligne(detail, vue.id, c);
    const voulue = vue.actives[`${vue.id}:${c}`];
    if (!ligne) return DEPARTS[c];
    return ligne.sections.flat().includes(voulue) ? voulue : ligne.sections.at(-1)[1];
  }
  const entourer = (station) => { vue.actives[`${vue.id}:${crayon()}`] = station; };

  function choisir(id) { vue.id = id; peindre(); }
  function prendre(couleur) { vue.crayons[vue.id] = couleur; peindre(); }

  async function appliquer(suite) {
    coups.noter(detail);
    detail = suite;
    peindre();
    await enregistrer();
  }

  function toucherPlan(evenement) {
    const cadre = evenement.currentTarget.getBoundingClientRect();
    if (evenement.detail === 0 || !cadre.width || !cadre.height) { dire('Touche une station du plan pour y prolonger ta ligne.'); return; }
    const c = Math.max(0, Math.min(COTE - 1, Math.floor(((evenement.clientX - cadre.left) / cadre.width) * COTE)));
    const r = Math.max(0, Math.min(COTE - 1, Math.floor(((evenement.clientY - cadre.top) / cadre.height) * COTE)));
    const station = COTE * r + c;
    if (!nsl.forme(station)) return;
    const couleur = crayon();
    if (!couleur) { dire('Prends d’abord ton crayon : touche sa couleur.'); return; }
    const ligne = nsl.stationsDe(detail, vue.id, couleur);
    const departs = ligne.length ? ligne : [DEPARTS[couleur]];
    // Une station de sa ligne : on l'entoure, la prochaine section partira de là.
    if (departs.includes(station)) { entourer(station); peindre(); return; }
    let origine = active();
    const motif = nsl.motif(detail, vue.id, couleur, origine, station);
    if (motif !== null) {
      // La station entourée n'y mène pas : si une seule autre station de la ligne l'atteint, c'est d'elle qu'on part.
      const autres = departs.filter((o) => nsl.motif(detail, vue.id, couleur, o, station) === null);
      if (autres.length > 1) { dire('Touche d’abord la station d’où repartir.'); return; }
      if (!autres.length) { dire(MOTIFS[motif] ?? MOTIFS.liaison); return; }
      [origine] = autres;
    }
    const suite = nsl.tracer(detail, vue.id, couleur, origine, station);
    entourer(station);
    appliquer(suite);
  }
  function gommer() {
    const couleur = crayon();
    if (!couleur) { dire('Prends d’abord ton crayon : touche sa couleur.'); return; }
    const suite = nsl.effacer(detail, vue.id, couleur);
    if (!suite) { dire(`Rien à effacer sur la ligne ${nomCrayon(couleur).toLowerCase()}.`); return; }
    entourer(null);
    appliquer(suite);
  }
  function doubler() {
    const couleur = crayon();
    const suite = couleur ? nsl.doubler(detail, vue.id, couleur, active()) : null;
    if (!suite) { dire('Trace d’abord une section : la station entourée comptera pour deux.'); return; }
    const double = nsl.ligne(suite, vue.id, couleur).double;
    appliquer(suite);
    dire(double === null ? 'La station ne compte plus double.' : `La station ${nomDe(double)} compte pour deux sur la ligne ${nomCrayon(couleur).toLowerCase()}.`);
  }
  function objectif(o) {
    const suite = nsl.objectif(detail, o.id);
    if (!suite) { dire('Deux objectifs communs par partie : retire d’abord une carte.'); return; }
    appliquer(suite);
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
    if (!correction && !nsl.fin(p) && !await terminerAvantLaFin('Une partie compte quatre manches : chaque joueur trace quatre lignes, une par crayon.')) return;
    await conclure({ idPartie, detail, resultat: nsl.resultat(p), correction });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 4 ? ' serre' : ''}` });
      const corps = h('main', { class: 'ns-corps' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      peindre = () => {
        const p = partie();
        const totaux = nsl.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => moins(totaux[id]), enTete: (id) => ids.length > 1 && totaux[id] === maxi && ids.some((i) => totaux[i] !== maxi), surChoix: choisir }));

        const enMain = crayon();
        const crayons = h('div', { class: 'ns-crayons' },
          CRAYONS.map((c) => {
            const ligne = nsl.decompteLigne(detail, vue.id, c.id);
            return h('button', { class: 'ns-crayon', type: 'button', 'data-couleur': c.id, 'aria-pressed': String(enMain === c.id), 'aria-label': `Crayon ${c.nom.toLowerCase()} : ${ligne ? points(ligne.total) : 'ligne à tracer'}`, onclick: () => prendre(c.id) },
              h('span', { class: 'ns-nom' }, c.nom), h('span', { class: 'ns-points num' }, ligne ? String(ligne.total) : '·'));
          }),
          nsl.avecPouvoirs(detail) ? h('button', { class: 'ns-outil ns-double num', type: 'button', 'aria-label': 'Station double : la station entourée compte pour deux', onclick: doubler }, '×2') : null,
          h('button', { class: 'ns-outil ns-gomme', type: 'button', 'aria-label': 'Effacer la dernière section de la ligne', onclick: gommer }, icone('effacer', 24, 1.8)));
        const haut = corps.scrollTop;
        corps.replaceChildren(crayons, planDessine(detail, vue.id, { crayon: enMain, active: active(), surPlan: toucherPlan }), zoneDeScore(detail, vue.id, { surObjectif: objectif }));
        corps.scrollTop = haut;

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', !correction && nsl.fin(p) === null);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-next-station' },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        corps,
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Détail d'une partie passée : le plan de chacun et son décompte, du premier au dernier.
export function detailNextStation(partie) {
  const detail = { ...nsl.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-next-station detail-lc detail-ns' },
    duPremierAuDernier(partie).map((p) => {
      const d = nsl.decompte(detail, p.id);
      const corr = [2, 3, 4].filter((n) => d.correspondances[n]).map((n) => `${d.correspondances[n]} à ${n} lignes`);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        planDessine(detail, p.id),
        h('p', { class: 'pied num' }, `Lignes : ${d.somme}${d.lignes.length ? ` (${d.lignes.map((l) => `${nomCrayon(l.couleur).toLowerCase()} ${l.quartiers} × ${l.stations}${l.tamise ? ` + ${l.tamise}` : ''} = ${l.total}`).join(', ')})` : ''}`),
        h('p', { class: 'pied num' }, `Sites touristiques : ${d.sites} passage${d.sites > 1 ? 's' : ''}, ${points(d.tourisme)}. Correspondances : ${corr.length ? `${corr.join(', ')}, ${points(d.echanges)}` : 'aucune'}.`),
        d.objectifs.length ? h('p', { class: 'pied num' }, `Objectifs communs : ${d.objectifs.map((o) => `${OBJECTIFS_LONDRES.find((c) => c.id === o.id).nom.toLowerCase()} ${o.fait ? `+${POINTS_OBJECTIF}` : 'manqué'}`).join(', ')}.`) : null);
    }),
    h('p', { class: 'aide petit' }, 'Une ligne : quartiers traversés × stations dans un même quartier, + 2 par passage sous la Tamise. Correspondance : 2, 5 ou 9 points pour 2, 3 ou 4 lignes.'));
}
