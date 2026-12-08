// Tests du dépôt : joueurs, parties, favoris, images, enregistrement et sauvegarde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ouvrirDepot } from '../js/socle/depot.js';
import { magasinMemoire } from '../js/socle/magasin-memoire.js';
import { COULEURS_JOUEURS } from '../js/socle/theme.js';
import { SCHEMA, versSauvegarde, lireSauvegarde, migrer, rappelSauvegarde } from '../js/socle/sauvegarde.js';

// Horloge et identifiants prévisibles : chaque appel avance d'une minute.
function atelier(magasin = magasinMemoire()) {
  let minute = 0;
  let n = 0;
  const erreurs = [];
  const options = {
    maintenant: () => new Date(2026, 11, 5, 20, minute++),
    creerId: () => `id${++n}`,
    surErreur: (e) => erreurs.push(e),
  };
  return { magasin, erreurs, options, ouvrir: () => ouvrirDepot(magasin, options) };
}

async function avecTrois() {
  const a = atelier();
  const depot = await a.ouvrir();
  const camille = await depot.creerJoueur({ nom: 'Camille' });
  const hugo = await depot.creerJoueur({ nom: 'Hugo' });
  const ines = await depot.creerJoueur({ nom: 'Inès' });
  return { ...a, depot, camille, hugo, ines };
}

const seuls = (...joueurs) => joueurs.map((j) => ({ joueurs: [j.id] }));
const codeDe = async (promesse) => { try { await promesse; return null; } catch (e) { return e.code; } };

// ——— Joueurs ———

test('un joueur créé reçoit un identifiant, un nom nettoyé et la première couleur libre', async () => {
  const d = await depot_();
  const j = await d.creerJoueur({ nom: '  Camille  ' });
  assert.equal(j.nom, 'Camille');
  assert.equal(j.couleur, COULEURS_JOUEURS[0]);
  assert.equal(j.photo, null);
  assert.ok(j.id && j.creeLe);
  const k = await d.creerJoueur({ nom: 'Hugo' });
  assert.equal(k.couleur, COULEURS_JOUEURS[1]);
});
// Petit raccourci : atelier() sans dépôt ouvert.
async function depot_() { return atelier().ouvrir(); }

test('un nom vide est refusé', async () => {
  const depot = await depot_();
  assert.equal(await codeDe(depot.creerJoueur({ nom: '   ' })), 'nom-vide');
});

test('un nom déjà porté par un joueur actif est refusé, sans tenir compte de la casse ni des accents', async () => {
  const { depot, ines } = await avecTrois();
  assert.equal(await codeDe(depot.creerJoueur({ nom: 'ines' })), 'nom-pris');
  assert.equal(await codeDe(depot.modifierJoueur(ines.id, { nom: 'HUGO' })), 'nom-pris');
  await depot.modifierJoueur(ines.id, { nom: 'Ines' }); // se renommer soi-même reste permis
});

test('les joueurs actifs sortent par ordre alphabétique', async () => {
  const { depot } = await avecTrois();
  await depot.creerJoueur({ nom: 'Élodie' });
  assert.deepEqual(depot.joueurs().map((j) => j.nom), ['Camille', 'Élodie', 'Hugo', 'Inès']);
});

test('renommer un joueur garde son identifiant', async () => {
  const { depot, camille } = await avecTrois();
  await depot.modifierJoueur(camille.id, { nom: 'Cam', couleur: '#F07A95' });
  assert.equal(depot.joueur(camille.id).nom, 'Cam');
  assert.equal(depot.joueur(camille.id).couleur, '#F07A95');
});

test('un joueur archivé quitte les sélections, garde ses parties et se rétablit', async () => {
  const { depot, camille, hugo } = await avecTrois();
  const p = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille, hugo) });
  await depot.terminerPartie(p.id, { scores: { p1: 10, p2: 20 }, rangs: { p1: 1, p2: 2 }, vainqueurs: ['p1'] });
  await depot.archiverJoueur(camille.id);
  assert.deepEqual(depot.joueurs().map((j) => j.nom), ['Hugo', 'Inès']);
  assert.deepEqual(depot.joueursArchives().map((j) => j.nom), ['Camille']);
  assert.equal(depot.joueur(camille.id).nom, 'Camille');
  assert.equal(depot.parties().length, 1);
  await depot.retablirJoueur(camille.id);
  assert.equal(depot.joueurs().length, 3);
  assert.equal(depot.joueursArchives().length, 0);
});

test('le nom d’un archivé redevient disponible, et le rétablir à côté d’un homonyme est refusé', async () => {
  const { depot, camille } = await avecTrois();
  await depot.archiverJoueur(camille.id);
  await depot.creerJoueur({ nom: 'Camille' });
  assert.equal(await codeDe(depot.retablirJoueur(camille.id)), 'nom-pris');
});

test('une équipe se nomme d’après ses membres, sauf si elle porte un nom', async () => {
  const { depot, camille, hugo, ines } = await avecTrois();
  assert.equal(depot.nomParticipant({ joueurs: [camille.id] }), 'Camille');
  assert.equal(depot.nomParticipant({ joueurs: [camille.id, hugo.id] }), 'Camille et Hugo');
  assert.equal(depot.nomParticipant({ joueurs: [camille.id, hugo.id, ines.id] }), 'Camille, Hugo et Inès');
  assert.equal(depot.nomParticipant({ joueurs: [camille.id, hugo.id], nom: 'Les Rouges' }), 'Les Rouges');
});

// ——— Parties ———

test('une partie lancée est en cours, avec ses participants dans l’ordre de table', async () => {
  const { depot, camille, hugo, ines } = await avecTrois();
  const p = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(ines, camille, hugo), detail: { scores: {} } });
  assert.equal(p.etat, 'en-cours');
  assert.deepEqual(p.participants, [{ id: 'p1', joueurs: [ines.id] }, { id: 'p2', joueurs: [camille.id] }, { id: 'p3', joueurs: [hugo.id] }]);
  assert.equal(p.fin, null);
  assert.equal(depot.partieEnCours('skyjo').id, p.id);
  assert.equal(depot.partieEnCours('7-wonders'), null);
});

test('il n’existe qu’une partie en cours par jeu', async () => {
  const { depot, camille, hugo } = await avecTrois();
  await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille, hugo) });
  assert.equal(await codeDe(depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille, hugo) })), 'partie-en-cours');
  await depot.lancerPartie({ jeu: '7-wonders', sens: 'haut', module: 'total', participants: seuls(camille, hugo) });
});

test('une partie demande au moins un participant, et des joueurs connus', async () => {
  const { depot } = await avecTrois();
  assert.equal(await codeDe(depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: [] })), 'sans-participant');
  assert.equal(await codeDe(depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: [{ joueurs: ['inconnu'] }] })), 'joueur-inconnu');
});

test('chaque saisie est enregistrée aussitôt : elle se retrouve après une fermeture', async () => {
  const a = await avecTrois();
  const p = await a.depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(a.camille, a.hugo) });
  await a.depot.enregistrerSaisie(p.id, { scores: { p1: 12 } });
  const rouvert = await a.ouvrir();
  assert.deepEqual(rouvert.partieEnCours('skyjo').detail, { scores: { p1: 12 } });
  assert.equal(rouvert.joueurs().length, 3);
});

test('terminer une partie fixe sa fin et son résultat, et libère le jeu', async () => {
  const { depot, camille, hugo } = await avecTrois();
  const p = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille, hugo) });
  const resultat = { scores: { p1: 41, p2: 58 }, rangs: { p1: 1, p2: 2 }, vainqueurs: ['p1'] };
  const finie = await depot.terminerPartie(p.id, resultat);
  assert.equal(finie.etat, 'terminee');
  assert.ok(finie.fin > finie.debut);
  assert.deepEqual(finie.resultat, resultat);
  assert.equal(depot.partieEnCours('skyjo'), null);
});

test('une partie abandonnée reste dans l’historique, sans résultat', async () => {
  const { depot, camille, hugo } = await avecTrois();
  const p = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille, hugo) });
  const abandon = await depot.abandonnerPartie(p.id);
  assert.equal(abandon.etat, 'abandonnee');
  assert.equal(abandon.resultat, null);
  assert.ok(abandon.fin);
  assert.equal(depot.partieEnCours('skyjo'), null);
  assert.equal(depot.parties().length, 1);
});

test('corriger une partie terminée remplace son détail et son résultat, sans toucher à ses dates', async () => {
  const { depot, camille, hugo } = await avecTrois();
  const p = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille, hugo) });
  const finie = await depot.terminerPartie(p.id, { scores: { p1: 41, p2: 58 }, rangs: { p1: 1, p2: 2 }, vainqueurs: ['p1'] });
  const corrigee = await depot.corrigerPartie(p.id, { scores: { p1: 61, p2: 58 } }, { scores: { p1: 61, p2: 58 }, rangs: { p1: 2, p2: 1 }, vainqueurs: ['p2'] });
  assert.deepEqual(corrigee.resultat.vainqueurs, ['p2']);
  assert.equal(corrigee.fin, finie.fin);
  assert.equal(corrigee.etat, 'terminee');
  assert.equal(await codeDe(depot.terminerPartie(p.id, corrigee.resultat)), 'partie-close');
});

test('une partie supprimée disparaît, et une note s’ajoute à une partie', async () => {
  const { depot, camille, hugo } = await avecTrois();
  const p = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille, hugo) });
  await depot.noter(p.id, '  Belle remontée  ');
  assert.equal(depot.partie(p.id).note, 'Belle remontée');
  await depot.supprimerPartie(p.id);
  assert.equal(depot.partie(p.id), null);
  assert.equal(depot.parties().length, 0);
});

test('les parties sortent de la plus récente à la plus ancienne', async () => {
  const { depot, camille, hugo } = await avecTrois();
  const r = { scores: { p1: 1, p2: 2 }, rangs: { p1: 2, p2: 1 }, vainqueurs: ['p2'] };
  const un = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille, hugo) });
  await depot.terminerPartie(un.id, r);
  const deux = await depot.lancerPartie({ jeu: '7-wonders', sens: 'haut', module: 'total', participants: seuls(camille, hugo) });
  await depot.terminerPartie(deux.id, r);
  assert.deepEqual(depot.parties().map((p) => p.jeu), ['7-wonders', 'skyjo']);
});

test('la dernière tablée d’un jeu revient dans le même ordre, sans les joueurs archivés', async () => {
  const { depot, camille, hugo, ines } = await avecTrois();
  assert.equal(depot.derniereTablee('skyjo'), null);
  const p = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(ines, camille, hugo) });
  await depot.abandonnerPartie(p.id);
  assert.deepEqual(depot.derniereTablee('skyjo'), [{ joueurs: [ines.id] }, { joueurs: [camille.id] }, { joueurs: [hugo.id] }]);
  await depot.archiverJoueur(camille.id);
  assert.deepEqual(depot.derniereTablee('skyjo'), [{ joueurs: [ines.id] }, { joueurs: [hugo.id] }]);
  assert.equal(depot.derniereTablee('7-wonders'), null);
});

test('la dernière tablée garde les équipes et leur nom', async () => {
  const { depot, camille, hugo, ines } = await avecTrois();
  const yanis = await depot.creerJoueur({ nom: 'Yanis' });
  await depot.lancerPartie({ jeu: 'tichu', sens: 'haut', module: 'total', participants: [{ joueurs: [camille.id, hugo.id], nom: 'Nord-Sud' }, { joueurs: [ines.id, yanis.id] }] });
  assert.deepEqual(depot.derniereTablee('tichu'), [{ joueurs: [camille.id, hugo.id], nom: 'Nord-Sud' }, { joueurs: [ines.id, yanis.id] }]);
});

// ——— Favoris, images, réglages ———

test('un favori s’ajoute, se retire et survit à une fermeture', async () => {
  const a = atelier();
  const depot = await a.ouvrir();
  assert.equal(await depot.basculerFavori('skyjo'), true);
  await depot.basculerFavori('7-wonders');
  assert.equal(await depot.basculerFavori('skyjo'), false);
  assert.deepEqual((await a.ouvrir()).favoris(), ['7-wonders']);
});

test('l’image d’une tuile se pose, se relit et se retire', async () => {
  const a = atelier();
  const depot = await a.ouvrir();
  await depot.definirImage('skyjo', 'data:image/jpeg;base64,AAAA');
  assert.equal((await a.ouvrir()).image('skyjo'), 'data:image/jpeg;base64,AAAA');
  await depot.definirImage('skyjo', null);
  assert.equal((await a.ouvrir()).image('skyjo'), null);
});

test('les réglages ont des valeurs de départ et se modifient un à un', async () => {
  const a = atelier();
  const depot = await a.ouvrir();
  assert.deepEqual(depot.reglages(), { son: true, derniereSauvegarde: null });
  await depot.regler({ son: false });
  assert.deepEqual((await a.ouvrir()).reglages(), { son: false, derniereSauvegarde: null });
});

// ——— Échec d'enregistrement ———

test('si l’enregistrement échoue, l’app est prévenue et la saisie reste en mémoire', async () => {
  const magasin = magasinMemoire();
  const a = atelier(magasin);
  const depot = await a.ouvrir();
  const camille = await depot.creerJoueur({ nom: 'Camille' });
  const p = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille) });
  magasin.ecrire = async () => { throw new Error('stockage plein'); };
  await depot.enregistrerSaisie(p.id, { scores: { p1: 12 } });
  assert.equal(a.erreurs.length, 1);
  assert.deepEqual(depot.partie(p.id).detail, { scores: { p1: 12 } });
});

// ——— Sauvegarde ———

async function depotGarni() {
  const a = await avecTrois();
  const { depot, camille, hugo, ines } = a;
  await depot.modifierJoueur(hugo.id, { photo: 'data:image/jpeg;base64,BBBB' });
  await depot.archiverJoueur(ines.id);
  const p = await depot.lancerPartie({ jeu: 'skyjo', sens: 'bas', module: 'total', participants: seuls(camille, hugo) });
  await depot.terminerPartie(p.id, { scores: { p1: 41, p2: 58 }, rangs: { p1: 1, p2: 2 }, vainqueurs: ['p1'] });
  await depot.noter(p.id, 'Première');
  await depot.lancerPartie({ jeu: '7-wonders', sens: 'haut', module: 'total', participants: seuls(hugo, camille), detail: { scores: { p1: 3 } } });
  await depot.basculerFavori('skyjo');
  await depot.definirImage('skyjo', 'data:image/jpeg;base64,AAAA');
  await depot.regler({ son: false });
  return a;
}

test('un export suivi d’un import restitue les données à l’identique', async () => {
  const { depot } = await depotGarni();
  const fichier = JSON.parse(JSON.stringify(depot.exporter()));
  const autre = atelier();
  const neuf = await autre.ouvrir();
  await neuf.creerJoueur({ nom: 'Quelqu’un d’autre' });
  await neuf.importer(lireSauvegarde(fichier));
  assert.deepEqual(neuf.exporter().donnees, fichier.donnees);
  assert.deepEqual(neuf.joueurs().map((j) => j.nom), ['Camille', 'Hugo']);
  // … et tout cela se retrouve après une fermeture.
  const rouvert = await autre.ouvrir();
  assert.deepEqual(rouvert.exporter().donnees, fichier.donnees);
  assert.equal(rouvert.partieEnCours('7-wonders').detail.scores.p1, 3);
});

test('le fichier de sauvegarde porte son format, son schéma et sa date', async () => {
  const { depot } = await depotGarni();
  const fichier = depot.exporter();
  assert.equal(fichier.format, 'scoremaster-sauvegarde');
  assert.equal(fichier.schema, SCHEMA);
  assert.ok(!Number.isNaN(Date.parse(fichier.exporteLe)));
  assert.deepEqual(Object.keys(fichier.donnees).sort(), ['favoris', 'images', 'joueurs', 'parties', 'reglages']);
});

test('un fichier qui n’est pas une sauvegarde ScoreMaster est refusé', () => {
  const code = (x) => { try { lireSauvegarde(x); return null; } catch (e) { return e.code; } };
  assert.equal(code(null), 'fichier-inconnu');
  assert.equal(code({ format: 'autre', schema: 1, donnees: {} }), 'fichier-inconnu');
  assert.equal(code({ format: 'scoremaster-sauvegarde', schema: 1 }), 'fichier-inconnu');
  assert.equal(code({ format: 'scoremaster-sauvegarde', schema: 1, donnees: { joueurs: 'x', parties: [], favoris: [], images: {}, reglages: {} } }), 'fichier-abime');
  assert.equal(code({ format: 'scoremaster-sauvegarde', schema: 1, donnees: { joueurs: [{ nom: 'sans identifiant' }], parties: [], favoris: [], images: {}, reglages: {} } }), 'fichier-abime');
  assert.equal(code(versSauvegarde({ joueurs: [], parties: [], favoris: [], images: {}, reglages: {} }, new Date())), null);
});

test('une sauvegarde d’une version plus récente de l’app est refusée', () => {
  assert.throws(() => lireSauvegarde({ format: 'scoremaster-sauvegarde', schema: SCHEMA + 1, donnees: {} }), (e) => e.code === 'version-trop-recente');
});

test('les migrations s’enchaînent de l’ancien schéma au schéma courant, sans rien perdre', () => {
  const migrations = {
    1: (d) => ({ ...d, joueurs: d.joueurs.map((j) => ({ ...j, surnom: null })) }),
    2: (d) => ({ ...d, parties: d.parties.map((p) => ({ ...p, lieu: '' })) }),
  };
  const ancien = { joueurs: [{ id: 'a', nom: 'Camille' }], parties: [{ id: 'x' }], favoris: ['skyjo'], images: {}, reglages: {} };
  const neuf = migrer(ancien, 1, 3, migrations);
  assert.deepEqual(neuf.joueurs, [{ id: 'a', nom: 'Camille', surnom: null }]);
  assert.deepEqual(neuf.parties, [{ id: 'x', lieu: '' }]);
  assert.deepEqual(neuf.favoris, ['skyjo']);
  assert.deepEqual(migrer(ancien, 3, 3, migrations), ancien);
  assert.throws(() => migrer(ancien, 0, 3, migrations), (e) => e.code === 'migration-absente');
});

test('un dépôt enregistré sous un schéma plus récent ne s’ouvre pas', async () => {
  const magasin = magasinMemoire();
  await magasin.ecrire('meta', { schema: SCHEMA + 1 });
  assert.equal(await codeDe(ouvrirDepot(magasin)), 'version-trop-recente');
});

test('le rappel de sauvegarde vient après un mois, et jamais sans données', () => {
  const now = new Date(2026, 11, 9);
  const jour = (n) => new Date(2026, 11, 9 - n).toISOString();
  assert.equal(rappelSauvegarde({ derniereSauvegarde: jour(40), premiereDonnee: jour(200) }, now), true);
  assert.equal(rappelSauvegarde({ derniereSauvegarde: jour(10), premiereDonnee: jour(200) }, now), false);
  assert.equal(rappelSauvegarde({ derniereSauvegarde: null, premiereDonnee: jour(40) }, now), true);
  assert.equal(rappelSauvegarde({ derniereSauvegarde: null, premiereDonnee: jour(5) }, now), false);
  assert.equal(rappelSauvegarde({ derniereSauvegarde: null, premiereDonnee: null }, now), false);
});
