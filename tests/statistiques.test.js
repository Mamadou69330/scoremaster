// Tests des statistiques, recalculées à partir de l'historique.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bilanJoueur, faceAFace, recordsJeu, frequence, filtrerParties } from '../js/socle/statistiques.js';
import { classer } from '../js/socle/classement.js';

let n = 0;
const jour = (j) => new Date(2026, 10, j, 20, 0).toISOString();

// Partie terminée : tablee = [['camille', 41], ['hugo', 58]] ou, par équipes, [[['camille', 'hugo'], 300], …].
function partie(jeu, j, tablee, { sens = 'haut', etat = 'terminee' } = {}) {
  const participants = tablee.map(([qui], i) => ({ id: `p${i + 1}`, joueurs: [].concat(qui) }));
  const scores = Object.fromEntries(tablee.map(([, score], i) => [`p${i + 1}`, score]));
  const c = classer(participants, scores, sens);
  return {
    id: `partie${++n}`, jeu, sens, etat, debut: jour(j), fin: jour(j), participants,
    resultat: etat === 'terminee' ? { scores, rangs: c.rangs, vainqueurs: c.vainqueurs } : null,
  };
}

const HISTORIQUE = [
  partie('skyjo', 1, [['camille', 41], ['hugo', 58], ['ines', 67]], { sens: 'bas' }),
  partie('skyjo', 2, [['camille', 80], ['hugo', 30]], { sens: 'bas' }),
  partie('skyjo', 3, [['camille', 20], ['ines', 20]], { sens: 'bas' }),          // victoire partagée
  partie('7-wonders', 4, [['hugo', 55], ['camille', 49], ['ines', 61]]),
  partie('skyjo', 5, [['camille', 0], ['hugo', 0]], { sens: 'bas', etat: 'abandonnee' }),
  partie('tichu', 6, [[['camille', 'hugo'], 1000], [['ines', 'yanis'], 400]]),   // par équipes
  partie('skyjo', 7, [['camille', 5], ['hugo', 9]], { sens: 'bas', etat: 'en-cours' }),
  partie('hanabi', 8, [['camille', 21], ['hugo', 21]], { sens: 'commun' }),      // coopératif
];

test('le bilan d’un joueur compte les parties terminées et abandonnées, pas celle en cours', () => {
  const b = bilanJoueur(HISTORIQUE, 'camille');
  assert.equal(b.parties, 7);
  assert.equal(b.victoires, 3); // Skyjo le 1er, Skyjo le 3 (partagée), Tichu en équipe
  assert.equal(Math.round(b.taux * 100), 43);
  assert.equal(b.depuis, jour(1));
});

test('le bilan par jeu se range par victoires, puis par parties', () => {
  const b = bilanJoueur(HISTORIQUE, 'camille');
  assert.deepEqual(b.parJeu, [
    { jeu: 'skyjo', parties: 4, victoires: 2 },
    { jeu: 'tichu', parties: 1, victoires: 1 },
    { jeu: '7-wonders', parties: 1, victoires: 0 },
    { jeu: 'hanabi', parties: 1, victoires: 0 },
  ]);
});

test('la victoire d’une équipe est créditée à chacun de ses membres', () => {
  assert.equal(bilanJoueur(HISTORIQUE, 'yanis').victoires, 0);
  assert.equal(bilanJoueur(HISTORIQUE, 'yanis').parties, 1);
  assert.equal(bilanJoueur(HISTORIQUE, 'hugo').victoires, 2); // Skyjo le 2, Tichu
});

test('un joueur sans partie a un bilan vide, sans taux', () => {
  assert.deepEqual(bilanJoueur(HISTORIQUE, 'personne'), { parties: 0, victoires: 0, taux: null, depuis: null, parJeu: [] });
});

test('le face-à-face compte les victoires de chacun dans les parties terminées jouées l’un contre l’autre', () => {
  const f = faceAFace(HISTORIQUE, 'camille');
  // Contre Hugo : Skyjo 1 (Camille), Skyjo 2 (Hugo), 7 Wonders (ni l'un ni l'autre). Tichu : même équipe, non compté.
  assert.deepEqual(f.find((x) => x.adversaire === 'hugo'), { adversaire: 'hugo', moi: 1, lui: 1, ensemble: 3 });
  // Contre Inès : Skyjo 1 (Camille), Skyjo 3 (partagée : un point chacune), 7 Wonders (Inès), Tichu (Camille).
  assert.deepEqual(f.find((x) => x.adversaire === 'ines'), { adversaire: 'ines', moi: 3, lui: 2, ensemble: 4 });
  assert.deepEqual(f.map((x) => x.adversaire), ['ines', 'hugo', 'yanis']);
});

test('le face-à-face peut se limiter à un jeu', () => {
  const f = faceAFace(HISTORIQUE, 'camille', 'skyjo');
  assert.deepEqual(f.find((x) => x.adversaire === 'ines'), { adversaire: 'ines', moi: 2, lui: 1, ensemble: 2 });
});

test('les records d’un jeu au score le plus bas : le meilleur est le plus petit', () => {
  const r = recordsJeu(HISTORIQUE, 'skyjo', 'bas');
  assert.equal(r.parties, 4);
  assert.equal(r.terminees, 3);
  assert.equal(r.meilleur.score, 20);
  assert.deepEqual(r.meilleur.joueurs, ['camille']);
  assert.equal(r.pire.score, 80);
  assert.deepEqual(r.pire.joueurs, ['camille']);
  assert.equal(Math.round(r.moyenne * 10) / 10, 45.1); // (41+58+67+80+30+20+20) / 7
});

test('les records d’un jeu au score le plus haut : le meilleur est le plus grand, et une équipe le détient ensemble', () => {
  const r = recordsJeu(HISTORIQUE, 'tichu', 'haut');
  assert.equal(r.meilleur.score, 1000);
  assert.deepEqual(r.meilleur.joueurs, ['camille', 'hugo']);
  assert.equal(r.pire.score, 400);
});

test('qui gagne le plus à un jeu : par victoires, puis au meilleur taux', () => {
  const r = recordsJeu(HISTORIQUE, 'skyjo', 'bas');
  assert.deepEqual(r.gagnants, [
    { joueur: 'camille', victoires: 2, parties: 4 },
    { joueur: 'ines', victoires: 1, parties: 2 },
    { joueur: 'hugo', victoires: 1, parties: 3 },
  ]);
});

test('un jeu sans partie terminée n’a pas de record', () => {
  const r = recordsJeu(HISTORIQUE, 'azul', 'haut');
  assert.deepEqual(r, { parties: 0, terminees: 0, meilleur: null, pire: null, moyenne: null, gagnants: [] });
});

test('un jeu coopératif garde ses records, sans vainqueur', () => {
  const r = recordsJeu(HISTORIQUE, 'hanabi', 'commun');
  assert.equal(r.meilleur.score, 21);
  assert.deepEqual(r.meilleur.joueurs, ['camille', 'hugo']);
  assert.deepEqual(r.gagnants.map((g) => g.victoires), [0, 0]);
});

test('la fréquence range les jeux du plus joué au moins joué, avec la date de la dernière partie', () => {
  assert.deepEqual(frequence(HISTORIQUE), [
    { jeu: 'skyjo', parties: 4, derniere: jour(5) },
    { jeu: 'hanabi', parties: 1, derniere: jour(8) },
    { jeu: 'tichu', parties: 1, derniere: jour(6) },
    { jeu: '7-wonders', parties: 1, derniere: jour(4) },
  ]);
});

test('l’historique se filtre par jeu, par joueur, ou les deux, sans la partie en cours', () => {
  assert.equal(filtrerParties(HISTORIQUE, {}).length, 7);
  assert.equal(filtrerParties(HISTORIQUE, { jeu: 'skyjo' }).length, 4);
  assert.equal(filtrerParties(HISTORIQUE, { joueur: 'yanis' }).length, 1);
  assert.equal(filtrerParties(HISTORIQUE, { jeu: 'skyjo', joueur: 'ines' }).length, 2);
});
