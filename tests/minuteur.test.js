// Tests du minuteur (js/socle/minuteur.js) : le temps restant se calcule sur l'heure, pas sur des tics.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DUREES_PRETES, DUREE_MIN, DUREE_MAX, creerMinuteur, demarrer, mettreEnPause, remettre, regler, resteMs, part, avancer, afficher, dureeLibre } from '../js/socle/minuteur.js';

const T0 = 1_000_000;

test('les durées prêtes sont 30 secondes et 1 minute', () => {
  assert.deepEqual(DUREES_PRETES, [30, 60]);
});

test('un minuteur neuf est prêt, avec toute sa durée', () => {
  const m = creerMinuteur(30);
  assert.equal(m.etat, 'pret');
  assert.equal(resteMs(m, T0), 30000);
  assert.equal(part(m, T0), 1);
});

test('en marche, le temps restant suit l’heure', () => {
  const m = demarrer(creerMinuteur(30), T0);
  assert.equal(m.etat, 'marche');
  assert.equal(resteMs(m, T0 + 12500), 17500);
  assert.equal(resteMs(m, T0 + 40000), 0);
  assert.ok(Math.abs(part(m, T0 + 15000) - 0.5) < 1e-9);
});

test('la pause fige le temps restant, la reprise repart de là', () => {
  let m = demarrer(creerMinuteur(60), T0);
  m = mettreEnPause(m, T0 + 20000);
  assert.equal(m.etat, 'pause');
  assert.equal(resteMs(m, T0 + 500000), 40000);
  m = demarrer(m, T0 + 500000);
  assert.equal(m.etat, 'marche');
  assert.equal(resteMs(m, T0 + 510000), 30000);
});

test('à zéro, le minuteur est fini et le signale une seule fois', () => {
  let m = demarrer(creerMinuteur(30), T0);
  let pas = avancer(m, T0 + 29999);
  assert.equal(pas.fini, false);
  assert.equal(pas.minuteur.etat, 'marche');
  pas = avancer(m, T0 + 30000);
  assert.equal(pas.fini, true);
  assert.equal(pas.minuteur.etat, 'fini');
  m = pas.minuteur;
  assert.equal(avancer(m, T0 + 31000).fini, false);
  assert.equal(resteMs(m, T0 + 31000), 0);
});

test('un téléphone resté en veille au-delà de la fin retrouve un minuteur fini', () => {
  const m = demarrer(creerMinuteur(30), T0);
  assert.equal(avancer(m, T0 + 3_600_000).minuteur.etat, 'fini');
});

test('ni la pause ni la fin ne s’appliquent à un minuteur à l’arrêt', () => {
  const m = creerMinuteur(30);
  assert.equal(mettreEnPause(m, T0).etat, 'pret');
  assert.equal(avancer(m, T0 + 99999).fini, false);
  const enPause = mettreEnPause(demarrer(m, T0), T0 + 1000);
  assert.equal(avancer(enPause, T0 + 99999).fini, false);
});

test('remettre à zéro rend la durée entière ; relancer un minuteur fini repart du début', () => {
  let m = mettreEnPause(demarrer(creerMinuteur(60), T0), T0 + 45000);
  m = remettre(m);
  assert.equal(m.etat, 'pret');
  assert.equal(resteMs(m, T0), 60000);
  const fini = avancer(demarrer(creerMinuteur(30), T0), T0 + 30000).minuteur;
  const relance = demarrer(fini, T0 + 50000);
  assert.equal(relance.etat, 'marche');
  assert.equal(resteMs(relance, T0 + 50000), 30000);
});

test('changer la durée remet le minuteur à l’arrêt', () => {
  const m = regler(demarrer(creerMinuteur(30), T0), 90);
  assert.equal(m.etat, 'pret');
  assert.equal(m.duree, 90);
  assert.equal(resteMs(m, T0), 90000);
});

test('une durée est bornée et arrondie à la seconde', () => {
  assert.equal(creerMinuteur(0).duree, DUREE_MIN);
  assert.equal(creerMinuteur(999999).duree, DUREE_MAX);
  assert.equal(creerMinuteur('abc').duree, 60);
  assert.equal(regler(creerMinuteur(30), 44.6).duree, 45);
});

test('l’affichage arrondit à la seconde supérieure : 0:00 ne s’affiche qu’à la fin', () => {
  assert.equal(afficher(30000), '0:30');
  assert.equal(afficher(29001), '0:30');
  assert.equal(afficher(29000), '0:29');
  assert.equal(afficher(1), '0:01');
  assert.equal(afficher(0), '0:00');
  assert.equal(afficher(65000), '1:05');
  assert.equal(afficher(600000), '10:00');
  assert.equal(afficher(-50), '0:00');
});

test('la durée libre additionne minutes et secondes, dans les bornes', () => {
  assert.equal(dureeLibre(2, 30), 150);
  assert.equal(dureeLibre(0, 0), DUREE_MIN);
  assert.equal(dureeLibre(500, 0), DUREE_MAX);
  assert.equal(dureeLibre(1, 75), 135);
});
