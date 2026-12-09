// Les thèmes des jeux restent lisibles : contraste calculé, pas jugé à l'œil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, CARTES_SKYJO, SCEAU_CHATEAU, palierSkyjo, themeDuJeu } from '../js/jeux/themes.js';
import { contraste, COULEURS_JOUEURS } from '../js/socle/theme.js';

for (const [jeu, t] of Object.entries(THEMES)) {
  test(`thème de ${jeu} : textes lisibles sur le fond et sur les surfaces`, () => {
    for (const encre of [t.texte, t.second, t.or, t.alerte]) {
      assert.ok(contraste(encre, t.fond) >= 4.5, `${encre} sur ${t.fond}`);
      assert.ok(contraste(encre, t.surface) >= 4.5, `${encre} sur ${t.surface}`);
    }
    assert.ok(contraste(t.surPlein, t.plein) >= 4.5, 'bouton principal');
    assert.ok(contraste(t.fond, t.or) >= 4.5, 'marche du vainqueur');
  });
}

test('Skyjo : chaque carte de score est lisible, et les paliers suivent le score', () => {
  for (const [fond, encre] of CARTES_SKYJO) assert.ok(contraste(encre, fond) >= 4.5, `${encre} sur ${fond}`);
  assert.deepEqual([-4, 0, 1, 9, 10, 19, 20, 36].map(palierSkyjo), [0, 1, 2, 2, 3, 3, 4, 4]);
});

test('Château Combo : le chiffre d’un sceau de cire reste lisible, du reflet à l’ombre de la cire', () => {
  assert.ok(SCEAU_CHATEAU.cire.length >= 2);
  for (const cire of SCEAU_CHATEAU.cire) assert.ok(contraste(SCEAU_CHATEAU.chiffre, cire) >= 4.5, `${SCEAU_CHATEAU.chiffre} sur ${cire}`);
  // le sceau se détache de la carte qui le porte
  assert.ok(contraste(SCEAU_CHATEAU.cire[0], THEMES['chateau-combo'].surface) >= 3);
});

test('les pastilles des joueurs gardent une initiale lisible', () => {
  for (const c of COULEURS_JOUEURS) assert.ok(contraste('#0B1F45', c) >= 4.5, c);
});

test('un jeu sans thème propre garde le thème provisoire', () => {
  assert.equal(themeDuJeu({ id: 'skyjo' }).jeu, 'skyjo');
  const t = themeDuJeu({ id: 'azul', couleur: '#2A6FB0' });
  assert.equal(t.jeu, undefined);
  assert.ok(contraste(t.texte, t.surface) >= 7);
});
