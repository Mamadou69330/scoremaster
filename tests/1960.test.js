// Étape 12, famille 7 (séance 75) : 1960 : Kennedy contre Nixon. Cinquante États à donner à l'un, à l'autre ou à
// personne ; l'app additionne les grands électeurs. Nombres lus sur rulespal.com (1960-making-of-the-president) ;
// la vraie élection de 1960 sert de recoupement : ses deux listes d'États retombent sur les totaux connus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kennedyNixon, ETATS, GRANDS_ELECTEURS, MAJORITE } from '../js/jeux/1960.js';
import { moduleDuJeu, refusTablee, rappelDuJeu } from '../js/jeux/index.js';

const jeu = kennedyNixon;
const participants = ['p1', 'p2'].map((id, i) => ({ id, joueurs: [`j${i + 1}`] }));
const partie = (detail) => ({ participants, sens: 'haut', detail });
const donner = (detail, codes, a) => codes.split(' ').reduce((d, code) => jeu.attribuer(d, code, a), detail);
const CATALOGUE = JSON.parse(readFileSync(new URL('../donnees/catalogue.json', import.meta.url), 'utf8'));

// Les États gagnés en 1960 (l'Alabama et le Mississippi mis à part : leurs électeurs se sont partagés ou abstenus).
const A_KENNEDY = 'AR CT DE GA HI IL LA MD MA MI MN MO NV NJ NM NY NC PA RI SC TX WV';
const A_NIXON = 'AK AZ CA CO FL ID IN IA KS KY ME MT NE NH ND OH OK OR SD TN UT VT VA WA WI WY';
const histoire = () => donner(donner(donner(jeu.depart(), A_KENNEDY, 'kennedy'), A_NIXON, 'nixon'), 'AL MS', 'personne');

// La plus petite partie à égalité : mêmes grands électeurs, le reste à personne.
const surDeux = (kennedy, nixon) => jeu.resteA(donner(donner(jeu.depart(), kennedy, 'kennedy'), nixon, 'nixon'), 'personne');

test('cinquante États, 537 grands électeurs, 269 pour la majorité', () => {
  assert.equal(ETATS.length, 50);
  assert.equal(new Set(ETATS.map((e) => e.code)).size, 50);
  assert.equal(new Set(ETATS.map((e) => e.nom)).size, 50);
  assert.equal(ETATS.reduce((n, e) => n + e.ge, 0), 537);
  assert.equal(GRANDS_ELECTEURS, 537);
  assert.equal(MAJORITE, 269);
});

test('sur la carte, chaque État a sa case, dans une grille de onze colonnes et huit rangs', () => {
  assert.equal(new Set(ETATS.map((e) => `${e.col},${e.rang}`)).size, 50, 'deux États sur la même case');
  assert.ok(ETATS.every((e) => e.col >= 0 && e.col < 11 && e.rang >= 0 && e.rang < 8));
  const place = Object.fromEntries(ETATS.map((e) => [e.code, e]));
  assert.ok(place.WA.col < place.ND.col && place.ND.col < place.NY.col, 'd’ouest en est');
  assert.ok(place.MN.rang < place.MO.rang && place.MO.rang < place.LA.rang, 'du nord au sud');
});

test('au départ rien n’est donné : les 537 grands électeurs restent, et la partie ne peut pas finir', () => {
  const d = jeu.depart();
  assert.deepEqual(jeu.voix(d), { kennedy: { ge: 0, etats: 0 }, nixon: { ge: 0, etats: 0 }, personne: { ge: 0, etats: 0 }, reste: { ge: 537, etats: 50 } });
  assert.equal(jeu.blocage(partie(d)), 'Il reste 50 États à donner.');
});

test('donner un État : ses grands électeurs vont au candidat ; le redonner au même le reprend, à un autre le fait passer', () => {
  let d = jeu.attribuer(jeu.depart(), 'NY', 'kennedy');
  assert.deepEqual(jeu.voix(d).kennedy, { ge: 45, etats: 1 });
  d = jeu.attribuer(d, 'NY', 'nixon');
  assert.equal(jeu.voix(d).kennedy.ge, 0);
  assert.deepEqual(jeu.voix(d).nixon, { ge: 45, etats: 1 });
  d = jeu.attribuer(d, 'NY', 'nixon');
  assert.equal(jeu.voix(d).reste.etats, 50);
  assert.deepEqual(d.etats, {}, 'un État repris ne laisse pas de trace');
});

test('un État ou un camp inconnu est refusé, et le détail d’avant n’est jamais modifié', () => {
  const d = jeu.depart();
  assert.equal(jeu.attribuer(d, 'DC', 'kennedy'), null, 'Washington ne vote pas encore en 1960');
  assert.equal(jeu.attribuer(d, 'NY', 'johnson'), null);
  jeu.attribuer(d, 'NY', 'kennedy');
  assert.deepEqual(d.etats, {});
});

test('un détail abîmé se lit sans erreur : ce qui n’est ni un État ni un camp est ignoré', () => {
  assert.equal(jeu.voix({ etats: { NY: 'kennedy', DC: 'kennedy', OH: 'johnson' } }).kennedy.ge, 45);
  assert.equal(jeu.voix({}).reste.etats, 50);
  assert.equal(jeu.voix(undefined).reste.etats, 50);
});

test('« Le reste » donne d’un coup les États encore libres, sans toucher aux autres', () => {
  const d = jeu.resteA(donner(jeu.depart(), 'NY CA', 'kennedy'), 'nixon');
  assert.deepEqual(jeu.voix(d).kennedy, { ge: 77, etats: 2 });
  assert.deepEqual(jeu.voix(d).nixon, { ge: 460, etats: 48 });
  assert.equal(jeu.resteA(d, 'kennedy'), null, 'plus rien à donner');
  assert.equal(jeu.blocage(partie(d)), null);
});

test('il reste un État : le message est au singulier', () => {
  const d = jeu.attribuer(jeu.resteA(jeu.depart(), 'nixon'), 'OH', 'nixon');
  assert.equal(jeu.blocage(partie(d)), 'Il reste 1 État à donner.');
});

test('la vraie élection : 298 et 220, plus 19 à personne (les 303 et 219 connus, avec 5 voix de l’Alabama)', () => {
  const d = histoire();
  assert.deepEqual(jeu.voix(d), { kennedy: { ge: 298, etats: 22 }, nixon: { ge: 220, etats: 26 }, personne: { ge: 19, etats: 2 }, reste: { ge: 0, etats: 0 } });
  const p = partie(d);
  assert.deepEqual(jeu.issue(p), { gagnants: ['kennedy'], raison: 'electeurs' });
  assert.deepEqual(jeu.resultat(p), { scores: { p1: 298, p2: 220 }, rangs: { p1: 1, p2: 2 }, vainqueurs: ['p1'] });
});

test('sans majorité de 269, le plus haut total gagne quand même', () => {
  // L'exemple de la page : des États vont à personne, et personne n'atteint 269.
  const d = surDeux('NY', 'CA PA');
  assert.deepEqual(jeu.issue(partie(d)), { gagnants: ['nixon'], raison: 'electeurs' });
});

test('les joueurs échangent leurs camps : les États restent au candidat', () => {
  const d = jeu.echanger(histoire(), partie(histoire()));
  assert.deepEqual(jeu.camps(partie(d)), { kennedy: 'p2', nixon: 'p1' });
  assert.equal(jeu.campDe(partie(d), 'p1'), 'nixon');
  assert.deepEqual(jeu.resultat(partie(d)).scores, { p1: 220, p2: 298 });
  assert.deepEqual(jeu.resultat(partie(d)).vainqueurs, ['p2']);
});

test('à égalité de grands électeurs, le plus d’États l’emporte', () => {
  // La Californie (32) contre l'Illinois (27) et le Maine (5).
  const p = partie(surDeux('CA', 'IL ME'));
  assert.equal(jeu.aTrancher(p.detail), false);
  assert.deepEqual(jeu.issue(p), { gagnants: ['nixon'], raison: 'etats' });
  assert.deepEqual(jeu.resultat(p).vainqueurs, ['p2']);
  assert.deepEqual(jeu.resultat(p).scores, { p1: 32, p2: 32 });
});

test('à égalité d’États aussi, les cubes de soutien tranchent ; sinon la victoire se partage', () => {
  const d = surDeux('CA', 'PA');
  assert.equal(jeu.aTrancher(d), true);
  assert.deepEqual(jeu.issue(partie(d)), { gagnants: ['kennedy', 'nixon'], raison: 'egalite' });
  assert.deepEqual(jeu.resultat(partie(d)).vainqueurs, ['p1', 'p2']);
  const tranche = { ...d, soutien: 'nixon' };
  assert.deepEqual(jeu.issue(partie(tranche)), { gagnants: ['nixon'], raison: 'soutien' });
  assert.deepEqual(jeu.resultat(partie(tranche)).vainqueurs, ['p2']);
});

test('la question des cubes ne se pose pas tant qu’il reste des États, et une vieille réponse ne change pas un vrai écart', () => {
  assert.equal(jeu.aTrancher(donner(donner(jeu.depart(), 'CA', 'kennedy'), 'PA', 'nixon')), false);
  assert.deepEqual(jeu.issue(partie({ ...histoire(), soutien: 'nixon' })).gagnants, ['kennedy']);
});

test('la page de fin dit ce qui se compte, sans promettre que le plus haut score gagne (l’égalité se tranche ailleurs)', () => {
  assert.deepEqual(jeu.fin, { phrase: 'en grands électeurs' });
});

test('le catalogue ouvre cet écran, à deux joueurs, avec le rappel de la règle', () => {
  const fiche = CATALOGUE.find?.((j) => j.id === '1960') ?? CATALOGUE.jeux.find((j) => j.id === '1960');
  assert.equal(moduleDuJeu(fiche), jeu);
  assert.equal(fiche.rappel, undefined, 'le rappel est porté par le module');
  assert.ok(fiche.theme);
  assert.match(refusTablee(fiche, [...participants, { id: 'p3', joueurs: ['j3'] }]), /se joue à 2 joueurs/);
  assert.ok(rappelDuJeu(fiche).lignes.join(' ').includes('537'));
});
