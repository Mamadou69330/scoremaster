// Clever Cubed : écran de comptage et détail d'une partie (étape 12). La feuille entière est dans l'app, sur la
// « Feuille noire » de Très Futé ! : le jaune et ses trois rangs, le turquoise et ses cases teintées, la rangée bleue
// de part et d'autre du 7, les douze cases brunes (sur deux rangs de six, là où la feuille n'a pas de prime), la
// rangée rose. La page défile : les deux grilles d'abord, les rangées ensuite. Le cadre commun est
// js/ecrans/fute-commun.js, la logique js/jeux/clever-cubed.js.
import { h } from '../ui.js';
import {
  cleverCubed, suiteBleue, bleuPermis, ecritRose, teintee, BAREME_JAUNE, GRISES_JAUNES, PRIMES_JAUNES_HAUT, PRIMES_JAUNES_BAS, BAREME_TURQUOISE,
  PRIMES_RANGS_TURQUOISE, PRIMES_COLONNES_TURQUOISE, ETOILES_BLEUES, PRIMES_BLEUES, CASES_BRUNES, PRIMES_BRUNES, BAREME_BRUN, ETOILES_ROSES, PRIMES_ROSES,
  JOKERS, CASES, NOMS_PRIMES,
} from '../jeux/clever-cubed.js';
import { pageFeuilleFutee, detailFeuilleFutee, croix } from './fute-commun.js';

const NOMS_ZONES = { jaune: 'Jaune', turquoise: 'Turquoise', bleu: 'Bleu', brun: 'Brun', rose: 'Rose' };
const ROMAINS = ['I', 'II', 'III'];
const dansLeRang = (croixDuJoueur, r) => croixDuJoueur.filter((i) => Math.floor(i / 6) === r).length;

function corps(o) {
  const { f, d, gagnees, vue } = o;
  // Une case à cocher d'une grille : un toucher la coche, un autre la décoche.
  const caseDe = (zone, i, n, libelle, classe = '') => {
    const cochee = f[zone].includes(i);
    return h('button', { class: `tf-case cc-case ${classe}${cochee ? ' cochee' : ''}`, type: 'button', 'aria-pressed': String(cochee), 'aria-label': `${libelle}${cochee ? ', coché' : ''}`,
      onclick: () => (cochee ? o.retirer({ zone, i }) : o.marquer({ zone, i })) }, h('span', {}, String(n)), cochee ? croix(3.4) : null);
  };
  const points = (pts) => h('span', { class: `tf-colonne num${pts ? ' faite' : ''}` }, String(pts));

  // Jaune : trois rangs ; entre deux rangs, la prime de chaque colonne.
  const entre = (primes, cle) => [h('span', {}), ...primes.map((g, c) => h('span', { class: 'tf-prime-bord' }, o.prime(g, { gagnee: `jaune:${cle}:${c}` in gagnees }))), h('span', {})];
  const rangJaune = (r) => [
    h('span', { class: 'cc-romain', 'aria-hidden': 'true' }, ROMAINS[r]),
    ...[1, 2, 3, 4, 5, 6].map((n) => caseDe('jaune', 6 * r + n - 1, n, `Jaune, rang ${ROMAINS[r]}, ${n}`, GRISES_JAUNES.includes(6 * r + n - 1) ? 'grise' : '')),
    points(BAREME_JAUNE[dansLeRang(f.jaune, r)]),
  ];
  const jaune = h('section', { class: 'tf-zone', 'data-zone': 'jaune', 'aria-label': 'Zone jaune' },
    h('div', { class: 'tf-zone-tete' }, h('span', { class: 'num' }, `Par rang : ${BAREME_JAUNE.slice(1).join(' · ')}`), o.score(d.jaune)),
    h('div', { class: 'cc-jaune' }, rangJaune(0), entre(PRIMES_JAUNES_HAUT, 'haut'), rangJaune(1), entre(PRIMES_JAUNES_BAS, 'bas'), rangJaune(2)),
    h('div', { class: 'tf-aide' }, 'Cases grises : les seules pour les joueurs qui ne lancent pas.'));

  // Turquoise : cinq rangs ; la prime d'un rang ou d'une colonne vient quand ses cases teintées sont cochées.
  const turquoise = h('section', { class: 'tf-zone', 'data-zone': 'turquoise', 'aria-label': 'Zone turquoise' },
    h('div', { class: 'tf-zone-tete' }, h('span', { class: 'num' }, `Par rang : ${BAREME_TURQUOISE.slice(1).join(' · ')}`), o.score(d.turquoise)),
    h('div', { class: 'cc-turquoise' },
      [0, 1, 2, 3, 4].flatMap((r) => [
        ...[1, 2, 3, 4, 5, 6].map((n) => caseDe('turquoise', 6 * r + n - 1, n, `Turquoise, rang ${r + 1}, ${n}`, teintee(6 * r + n - 1) ? 'teintee' : '')),
        h('span', { class: 'tf-prime-bord' }, PRIMES_RANGS_TURQUOISE[r] ? o.prime(PRIMES_RANGS_TURQUOISE[r], { gagnee: `turquoise:rang:${r}` in gagnees }) : null),
        points(BAREME_TURQUOISE[dansLeRang(f.turquoise, r)]),
      ]),
      PRIMES_COLONNES_TURQUOISE.map((g, c) => h('span', { class: 'tf-prime-bord' }, o.prime(g, { gagnee: `turquoise:colonne:${c}` in gagnees }))), h('span', {}), h('span', {})),
    h('div', { class: 'tf-aide' }, 'Une prime vient quand les cases teintées de son rang ou de sa colonne sont cochées.'));

  // Bleu : six cases de chaque côté du 7 ; à gauche on descend, à droite on monte.
  const caseBleue = (cote, n) => {
    const v = f.bleu[cote][n - 1];
    return o.petite(v == null ? null : h('span', {}, String(v)), { prochaine: vue.zone === 'bleu' && n === f.bleu[cote].length + 1, classe: `cc-bleue${v != null && (v <= 4 || v >= 10) ? ' cc-plus4' : ''}` });
  };
  const etoileBleue = (cote, n) => h('span', { class: f.bleu[cote].length === n ? 'atteint' : '' }, String(ETOILES_BLEUES[n - 1]));
  const primeBleue = (cote, n) => h('span', {}, PRIMES_BLEUES[cote][n] ? o.prime(PRIMES_BLEUES[cote][n], { gagnee: `bleu:${cote}:${n}` in gagnees }) : null);
  const versLaGauche = [6, 5, 4, 3, 2, 1];
  const versLaDroite = [1, 2, 3, 4, 5, 6];
  const bleu = o.rangee('bleu', d.bleu, {
    colonnes: 13,
    dessus: [...versLaGauche.map((n) => etoileBleue('gauche', n)), h('span', {}), ...versLaDroite.map((n) => etoileBleue('droite', n))],
    cases: [...versLaGauche.map((n) => caseBleue('gauche', n)), o.petite(h('span', {}, '7'), { classe: 'cc-sept' }), ...versLaDroite.map((n) => caseBleue('droite', n))],
    dessous: [...versLaGauche.map((n) => primeBleue('gauche', n)), h('span', {}), ...versLaDroite.map((n) => primeBleue('droite', n))],
  });
  const aideBleue = h('div', { class: 'cc-aide-bleue num', 'data-zone': 'bleu' }, '− 1 vers la gauche, + 1 vers la droite, ou un 7. 4 points de plus par nombre de 4 ou moins et de 10 ou plus.');

  // Brun : douze cases chiffrées, sur deux rangs de six ; on coche toujours à droite de sa dernière croix.
  const derniere = f.brun.at(-1) ?? -1;
  const toucherBrun = (i) => {
    if (f.brun.includes(i)) { if (!o.retirer({ zone: 'brun', i })) o.dire('Seule la dernière croix brune se retire.'); }
    else if (!o.marquer({ zone: 'brun', i })) o.dire('En brun, on coche toujours à droite de sa dernière croix.');
  };
  const rangBrun = (debut) => [
    h('div', { class: 'cc-brunes' }, Array.from({ length: 6 }, (_, k) => {
      const i = debut + k;
      const cochee = f.brun.includes(i);
      return h('button', { class: `tf-case cc-case cc-brune${cochee ? ' cochee' : i < derniere ? ' sautee' : ''}`, type: 'button', 'aria-pressed': String(cochee),
        'aria-label': `Brun, case ${i + 1} : ${CASES_BRUNES[i]}${cochee ? ', coché' : i < derniere ? ', sautée' : ''}`, onclick: () => toucherBrun(i) }, h('span', {}, String(CASES_BRUNES[i])), cochee ? croix(3.4) : null);
    })),
    h('div', { class: 'cc-entre-brunes' }, Array.from({ length: 5 }, (_, k) => {
      const n = debut + k + 1;   // la prime entre la case n et la case n + 1
      return h('span', {}, PRIMES_BRUNES[n] ? o.prime(PRIMES_BRUNES[n], { gagnee: `brun:${n}` in gagnees, perdue: !(`brun:${n}` in gagnees) && (n - 1 < derniere && !f.brun.includes(n - 1) || n < derniere && !f.brun.includes(n)) }) : null);
    })),
  ];
  const brun = h('section', { class: 'tf-zone cc-brun', 'data-zone': 'brun', 'aria-label': 'Zone brune' },
    h('div', { class: 'tf-zone-tete' }, h('span', { class: 'num' }, `${f.brun.length} croix`), o.score(d.brun)),
    h('div', { class: 'tf-aide tf-bareme num', 'aria-label': 'Barème du brun, de 1 à 12 croix' }, BAREME_BRUN.slice(1).map((pts, i) => h('span', { class: i + 1 === f.brun.length ? 'atteint' : '' }, String(pts)))),
    rangBrun(0), rangBrun(6));

  // Rose : la moitié du dé et la prime, ou le dé multiplié par l'étoile.
  const rose = o.rangee('rose', d.rose, {
    dessus: ETOILES_ROSES.map((e, i) => h('span', { class: f.rose[i]?.mode === 'points' ? 'atteint' : '' }, e ? `×${e}` : '')),
    cases: Array.from({ length: CASES }, (_, i) => o.petite(i < f.rose.length ? h('span', {}, String(ecritRose(f.rose[i].de, f.rose[i].mode, i))) : h('span', { class: 'tf-fois' }, '½'), { prochaine: vue.zone === 'rose' && i === f.rose.length })),
    dessous: Array.from({ length: CASES }, (_, i) => h('span', {}, PRIMES_ROSES[i + 1] ? o.prime(PRIMES_ROSES[i + 1], { gagnee: `rose:${i + 1}` in gagnees, perdue: f.rose[i]?.mode === 'points' }) : null)),
  });

  return [jaune, turquoise, h('div', { class: 'tf-rangees' }, bleu, aideBleue), brun, h('div', { class: 'tf-rangees' }, rose)];
}

function bandeau(o) {
  const { f, vue } = o;
  if (vue.zone === 'bleu') {
    const cote = (nom, libelle) => {
      const pleine = f.bleu[nom].length >= 6;
      const suite = suiteBleue(f, nom);
      const bouton = (v) => h('button', { class: `fu-somme${bleuPermis(f, nom, v) ? '' : ' refusee'}`, type: 'button', 'aria-label': `${libelle} : ${v}`,
        onclick: () => { if (!o.marquer({ zone: 'bleu', cote: nom, valeur: v }, { garder: true })) o.dire(pleine ? 'Ce côté est plein.' : 'Ce nombre ne suit pas le précédent.'); } }, String(v));
      return h('div', { class: 'cc-cote' }, h('span', { class: 'cc-cote-nom' }, libelle),
        suite >= 2 && suite <= 12 ? bouton(suite) : h('span', { class: 'fu-somme refusee', 'aria-hidden': 'true' }, '·'), bouton(7),
        o.effacer(`Effacer le dernier nombre ${libelle.toLowerCase()}`, f.bleu[nom].length === 0, () => o.retirer({ zone: 'bleu', cote: nom })));
    };
    return { haut: true, contenu: [o.quoi('Bleu', 'dé bleu + dé blanc'), h('div', { class: 'cc-cotes' }, cote('gauche', 'À gauche'), cote('droite', 'À droite'))] };
  }
  // Rose : on choisit d'abord la moitié et la prime, ou le dé fois l'étoile ; puis le dé.
  const n = f.rose.length;   // la case à remplir, comptée à partir de 0
  const pleine = n >= CASES;
  const premiere = n === 0;
  const mode = premiere ? 'prime' : (vue.choix.rose ?? 'prime');
  const choisir = (m) => { vue.choix.rose = m; o.peindre(); };
  const genre = PRIMES_ROSES[n + 1];
  const gomme = o.effacer('Effacer la dernière case rose', n === 0, () => o.retirer({ zone: 'rose' }));
  return { haut: true, contenu: [
    o.quoi('Rose', pleine ? 'rangée pleine' : `case ${n + 1}`),
    h('div', { class: 'cc-rose-saisie' },
      pleine ? null : h('div', { class: 'cc-modes', role: 'group', 'aria-label': 'Ce qu’on écrit dans la case' },
        h('button', { class: 'cc-mode', type: 'button', 'aria-pressed': String(mode === 'prime'), onclick: () => choisir('prime') }, 'La moitié', genre ? [' et ', o.prime(genre)] : null),
        premiere ? null : h('button', { class: 'cc-mode', type: 'button', 'aria-pressed': String(mode === 'points'), onclick: () => choisir('points') }, `Le dé × ${ETOILES_ROSES[n]}`)),
      h('div', { class: 'cc-des' }, o.faces(() => !pleine, (face) => (pleine ? o.dire('La rangée est pleine.') : o.marquer({ zone: 'rose', de: face, mode }, { garder: false }))), gomme)),
  ] };
}

const REGLE = {
  module: cleverCubed,
  classe: 'jeu-cc',
  noms: NOMS_PRIMES,
  nomsZones: NOMS_ZONES,
  courts: { '?jaune': 'jaune', '?turquoise': 'turquoise', '?bleu': 'bleu', '?brun': 'brun', '?rose': 'rose', '?noir': 'au choix' },
  pistes: [
    { nom: 'relances', genre: 'relance', pluriel: 'relances', vide: 'Pas de relance à jouer.' },
    { nom: 'jokers', genre: 'joker', pluriel: 'jokers', vide: 'Pas de joker à jouer.', etiquettes: JOKERS.map((v) => String(v ?? '?')) },
    { nom: 'plus', genre: 'plus', pluriel: 'dés en plus', vide: 'Pas de dé en plus à jouer.' },
  ],
  invite: 'Touche une case jaune, turquoise ou brune, ou une rangée pour y inscrire un nombre.',
  corps, bandeau,
  lignes: (f, d) => [
    ['jaune', `Jaune : ${f.jaune.length} croix`, d.jaune], ['turquoise', `Turquoise : ${f.turquoise.length} croix`, d.turquoise],
    ['bleu', `Bleu : ${[...f.bleu.gauche].reverse().join(', ')}${f.bleu.gauche.length ? ', ' : ''}(7)${f.bleu.droite.length ? ', ' : ''}${f.bleu.droite.join(', ')}`, d.bleu],
    ['brun', `Brun : ${f.brun.length} croix`, d.brun],
    ['rose', `Rose${f.rose.length ? ` : ${f.rose.map((e, i) => ecritRose(e.de, e.mode, i)).join(', ')}` : ''}`, d.rose],
  ],
};

export const pageComptageCleverCubed = (idPartie, options) => pageFeuilleFutee(idPartie, options, REGLE);
export const detailCleverCubed = (partie) => detailFeuilleFutee(partie, REGLE);
