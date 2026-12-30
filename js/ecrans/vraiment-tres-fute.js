// Vraiment Très Futé ! : écran de comptage et détail d'une partie (étape 12). La feuille entière est dans l'app, sur
// la « Feuille noire » de Très Futé ! : argent et jaune côte à côte comme sur la feuille, puis les rangées bleue, verte
// et rose, qu'on touche avant de choisir le dé dans le bandeau du bas. Le cadre commun est js/ecrans/fute-commun.js,
// la logique js/jeux/vraiment-tres-fute.js.
import { h } from '../ui.js';
import {
  vraimentTresFute, bleuPermis, etoilesVertes, RANGS_ARGENT, PRIMES_COLONNES_ARGENT, BAREME_ARGENT, GRILLE_JAUNE, PRIMES_RANGS_JAUNE, PRIMES_COLONNES_JAUNE,
  BAREME_JAUNE, BAREME_BLEU, PRIMES_BLEUES, FOIS_VERT, PRIMES_VERTES, SEUILS_ROSES, PRIMES_ROSES, CASES, NOMS_PRIMES,
} from '../jeux/vraiment-tres-fute.js';
import { pageFeuilleFutee, detailFeuilleFutee, croix } from './fute-commun.js';

const NOMS_ZONES = { argent: 'Argent', jaune: 'Jaune', bleu: 'Bleu', vert: 'Vert', rose: 'Rose' };
const RANG_ECRIT = { jaune: 'jaune', bleu: 'bleu', vert: 'vert', rose: 'rose' };
const SOMMES = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const sous = (primes, zone, gagnees, perdue = () => false) => (o) => Array.from({ length: CASES }, (_, i) => h('span', {}, primes[i + 1] ? o.prime(primes[i + 1], { gagnee: `${zone}:${i + 1}` in gagnees, perdue: perdue(i) }) : null));

function corps(o) {
  const { f, d, gagnees, vue } = o;

  // Argent : quatre rangs de 1 à 6, aux couleurs des dés ; la prime d'une colonne est au-dessus.
  const argent = h('section', { class: 'tf-zone', 'data-zone': 'argent', 'aria-label': 'Zone argent' },
    h('div', { class: 'tf-zone-tete' }, h('span', {}, 'Argent'), o.score(d.argent)),
    h('div', { class: 'vf-primes' }, PRIMES_COLONNES_ARGENT.map((g, c) => o.prime(g, { gagnee: `argent:colonne:${c}` in gagnees }))),
    h('div', { class: 'vf-argent' }, RANGS_ARGENT.flatMap((rang, r) => [1, 2, 3, 4, 5, 6].map((n) => {
      const i = 6 * r + n - 1;
      const cochee = f.argent.includes(i);
      return h('button', { class: `tf-case vf-case${cochee ? ' cochee' : ''}`, type: 'button', 'data-rang': rang, 'aria-pressed': String(cochee), 'aria-label': `Argent, ${n} ${RANG_ECRIT[rang]}${cochee ? ', coché' : ''}`,
        onclick: () => (cochee ? o.retirer({ zone: 'argent', i }) : o.marquer({ zone: 'argent', i })) }, h('span', {}, String(n)), cochee ? croix(3.4) : null);
    }))),
    h('div', { class: 'tf-aide tf-bareme num', 'aria-label': 'Barème de chaque rang, de 1 à 6 croix' }, h('span', {}, 'Par rang'), BAREME_ARGENT.slice(1).map((pts) => h('span', {}, String(pts)))));

  // Jaune : dix nombres sur cinq rangs décalés ; un toucher entoure, le suivant barre, le troisième efface.
  const nbCroix = f.jaune.filter((e) => e === 2).length;
  const toucherJaune = (i) => {
    if (f.jaune[i] < 2) o.marquer({ zone: 'jaune', i });
    else if (o.retirer({ zone: 'jaune', i }, 2)) o.dire('Nombre effacé.');
  };
  const jaune = h('section', { class: 'tf-zone', 'data-zone': 'jaune', 'aria-label': 'Zone jaune' },
    h('div', { class: 'tf-zone-tete' }, h('span', { class: 'num' }, `${nbCroix} croix`), o.score(d.jaune)),
    h('div', { class: 'vf-jaune' },
      [0, 1, 2, 3, 4].flatMap((r) => [
        ...[0, 1, 2, 3].map((k) => {
          const i = GRILLE_JAUNE.findIndex((c) => c.rang === r && c.colonne === k);
          if (i < 0) return h('span', {});
          const etat = f.jaune[i];
          return h('button', { class: `vf-nombre${etat ? ' vf-entoure' : ''}${etat === 2 ? ' vf-barre' : ''}`, type: 'button', 'data-etat': String(etat),
            'aria-label': `Jaune ${GRILLE_JAUNE[i].valeur}${etat === 2 ? ', barré' : etat === 1 ? ', entouré' : ''}`, onclick: () => toucherJaune(i) },
          h('span', {}, String(GRILLE_JAUNE[i].valeur)), etat === 2 ? croix(3) : null);
        }),
        h('span', { class: 'tf-prime-bord' }, o.prime(PRIMES_RANGS_JAUNE[r], { gagnee: `jaune:rang:${r}` in gagnees })),
      ]),
      PRIMES_COLONNES_JAUNE.map((g, k) => h('span', { class: 'tf-prime-bord' }, o.prime(g, { gagnee: `jaune:colonne:${k}` in gagnees }))), h('span', {})),
    h('div', { class: 'tf-aide num' }, nbCroix < 10 ? `Croix suivantes : ${BAREME_JAUNE.slice(nbCroix + 1, nbCroix + 4).join(' · ')}` : 'Dix croix : 165'));

  // Bleu : douze sommes qui ne remontent jamais ; l'étoile de la dernière case remplie donne les points.
  const bleu = o.rangee('bleu', d.bleu, {
    dessus: BAREME_BLEU.slice(1).map((pts, i) => h('span', { class: i + 1 === f.bleu.length ? 'atteint' : '' }, String(pts))),
    cases: Array.from({ length: CASES }, (_, i) => o.petite([i ? h('span', { class: 'tf-monte', 'aria-hidden': 'true' }, '≥') : null, i < f.bleu.length ? h('span', {}, String(f.bleu[i])) : null], { prochaine: vue.zone === 'bleu' && i === f.bleu.length })),
    dessous: sous(PRIMES_BLEUES, 'bleu', gagnees)(o),
  });

  // Vert : le dé multiplié par la case ; au-dessus de chaque paire, la première case moins la seconde.
  const etoiles = etoilesVertes(f);
  const vert = o.rangee('vert', d.vert, {
    dessus: etoiles.map((v) => h('span', { class: v === null ? '' : 'atteint', style: { 'grid-column': 'span 2' } }, v === null ? '·' : String(v).replace('-', '−'))),
    cases: Array.from({ length: CASES }, (_, i) => o.petite([i % 2 ? h('span', { class: 'tf-monte', 'aria-hidden': 'true' }, '−') : null, i < f.vert.length ? h('span', {}, String(f.vert[i] * FOIS_VERT[i])) : h('span', { class: 'tf-fois' }, `×${FOIS_VERT[i]}`)],
      { prochaine: vue.zone === 'vert' && i === f.vert.length, classe: i % 2 ? 'vf-seconde' : 'vf-premiere' })),
    dessous: sous(PRIMES_VERTES, 'vert', gagnees)(o),
  });

  // Rose : la somme des dés ; la prime d'une case ne vient que si le dé atteint le seuil écrit dans la case.
  const rose = o.rangee('rose', d.rose, {
    cases: Array.from({ length: CASES }, (_, i) => o.petite(i < f.rose.length ? h('span', {}, String(f.rose[i])) : SEUILS_ROSES[i] ? h('span', { class: 'tf-fois' }, `≥${SEUILS_ROSES[i]}`) : null, { prochaine: vue.zone === 'rose' && i === f.rose.length })),
    dessous: sous(PRIMES_ROSES, 'rose', gagnees, (i) => i < f.rose.length && f.rose[i] < SEUILS_ROSES[i])(o),
  });

  return [h('div', { class: 'tf-duo vf-duo' }, argent, jaune), h('div', { class: 'tf-rangees' }, bleu, vert, rose)];
}

function bandeau(o) {
  const { f, vue } = o;
  const zone = vue.zone;
  const pleine = f[zone].length >= CASES;
  const place = pleine ? 'rangée pleine' : `case ${f[zone].length + 1}`;
  const gomme = o.effacer(`Effacer la dernière case ${zone === 'rose' ? 'rose' : zone === 'vert' ? 'verte' : 'bleue'}`, f[zone].length === 0, () => o.retirer({ zone }));
  if (zone === 'bleu') {
    return { haut: true, contenu: [
      o.quoi('Bleu', pleine ? place : `${place} : dé bleu + dé blanc`),
      h('div', { class: 'fu-sommes' }, SOMMES.map((s) => h('button', { class: `fu-somme${bleuPermis(f, s) ? '' : ' refusee'}`, type: 'button', 'aria-label': `Somme de ${s}`,
        onclick: () => { if (pleine) o.dire('La rangée est pleine.'); else if (!o.marquer({ zone: 'bleu', somme: s })) o.dire('En bleu, une somme ne dépasse jamais la précédente.'); } }, String(s))), gomme),
    ] };
  }
  const detail = pleine ? place : zone === 'vert' ? `${place} : dé × ${FOIS_VERT[f.vert.length]}` : SEUILS_ROSES[f.rose.length] ? `${place} : prime à ${SEUILS_ROSES[f.rose.length]} ou plus` : place;
  return { contenu: [
    o.quoi(NOMS_ZONES[zone], detail),
    o.faces(() => !pleine, (face) => (pleine ? o.dire('La rangée est pleine.') : o.marquer({ zone, de: face }))),
    gomme,
  ] };
}

const REGLE = {
  module: vraimentTresFute,
  classe: 'jeu-vf',
  noms: NOMS_PRIMES,
  nomsZones: NOMS_ZONES,
  courts: { '?argent': 'argent', '?jaune': 'jaune', '?bleu': 'bleu', '?vert': 'vert', '?rose': 'rose', '?noir': 'au choix' },
  pistes: [
    { nom: 'relances', genre: 'relance', pluriel: 'relances', vide: 'Pas de relance à jouer.' },
    { nom: 'retours', genre: 'retour', pluriel: 'retours', vide: 'Pas de retour à jouer.' },
    { nom: 'plus', genre: 'plus', pluriel: 'dés en plus', vide: 'Pas de dé en plus à jouer.' },
  ],
  invite: 'Touche une case argent ou jaune, ou une rangée pour y inscrire un dé.',
  corps, bandeau,
  lignes: (f, d) => [
    ['argent', `Argent : ${f.argent.length} croix`, d.argent], ['jaune', `Jaune : ${f.jaune.filter((e) => e === 2).length} croix`, d.jaune],
    ['bleu', `Bleu${f.bleu.length ? ` : ${f.bleu.join(', ')}` : ''}`, d.bleu],
    ['vert', `Vert${f.vert.length ? ` : ${f.vert.map((v, i) => v * FOIS_VERT[i]).join(', ')}` : ''}`, d.vert],
    ['rose', `Rose${f.rose.length ? ` : ${f.rose.join(', ')}` : ''}`, d.rose],
  ],
};

export const pageComptageVraimentTresFute = (idPartie, options) => pageFeuilleFutee(idPartie, options, REGLE);
export const detailVraimentTresFute = (partie) => detailFeuilleFutee(partie, REGLE);
