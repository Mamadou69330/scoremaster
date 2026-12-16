// Onglet Réglages : son, apparence, sauvegarde (export, import par remplacement, rappel), données, version.
import { app } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, ouvrirFeuille, dire, pluriel } from '../ui.js';
import { lireSauvegarde, rappelSauvegarde } from '../socle/sauvegarde.js';
import { jourCourt, versionLisible } from '../socle/dates.js';
import { choisirFichier } from '../socle/photo.js';
import { filtrerParties } from '../socle/statistiques.js';
import { jouer } from '../socle/sons.js';
import { couperSonPrevu } from './outils.js';

// La version de la livraison : la même que VERSION dans sw.js, à changer avec elle (tests/dates.test.js le vérifie).
export const VERSION = 'scoremaster-2026-12-14-1';

export const sauvegardeEnRetard = () => rappelSauvegarde({ derniereSauvegarde: app.depot.reglages().derniereSauvegarde, premiereDonnee: app.depot.premiereDonnee() });

const deuxChiffres = (n) => String(n).padStart(2, '0');

// Rend true si le fichier a bien été remis au téléphone (partage ou téléchargement).
async function exporter() {
  const depot = app.depot;
  const contenu = depot.exporter();
  const d = new Date();
  const nom = `ScoreMaster-${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}-${deuxChiffres(d.getDate())}.json`;
  const fichier = new File([JSON.stringify(contenu)], nom, { type: 'application/json' });
  try {
    if (!app.dansUnCadre && navigator.canShare?.({ files: [fichier] })) {
      await navigator.share({ files: [fichier], title: 'Sauvegarde ScoreMaster' }); // feuille de partage : « Enregistrer dans Fichiers »
    } else {
      const adresse = URL.createObjectURL(fichier);
      const lien = h('a', { href: adresse, download: nom });
      document.body.append(lien);
      lien.click();
      lien.remove();
      setTimeout(() => URL.revokeObjectURL(adresse), 30000);
    }
  } catch (e) {
    if (e.name !== 'AbortError') dire('La sauvegarde n’a pas pu être exportée.');
    return false;
  }
  if (app.dansUnCadre) {
    dire('Dans cette page d’aperçu, le téléchargement peut être refusé. L’export fonctionne sur la version installée.');
    return false;
  }
  await depot.regler({ derniereSauvegarde: new Date().toISOString() });
  dire('Sauvegarde exportée. Range le fichier dans Fichiers ou iCloud Drive.');
  return true;
}

async function importer() {
  const depot = app.depot;
  const fichier = await choisirFichier('.json,application/json');
  if (!fichier) return;
  let donnees;
  try {
    donnees = lireSauvegarde(JSON.parse(await fichier.text()));
  } catch (e) {
    dire({ 'fichier-abime': 'Ce fichier de sauvegarde est incomplet ou abîmé : rien n’a été changé.', 'version-trop-recente': 'Cette sauvegarde vient d’une version plus récente de ScoreMaster : mets d’abord l’app à jour.' }[e.code] ?? 'Ce fichier n’est pas une sauvegarde ScoreMaster : rien n’a été changé.');
    return;
  }
  const ici = `${pluriel(depot.joueurs().length + depot.joueursArchives().length, 'joueur')} et ${pluriel(depot.parties().length, 'partie')}`;
  const remplacer = h('button', { class: 'bouton-danger large', type: 'button' }, h('span', { class: 'libelle' }, 'Remplacer toutes les données'));
  // La feuille « Restaurer cette sauvegarde ? » est déjà la fenêtre de confirmation : un seul toucher remplace.
  remplacer.addEventListener('click', async () => {
    try {
      await depot.importer(donnees);
      feuille.fermer();
      dire('Sauvegarde restaurée.');
      app.surDonneesRemplacees?.();
      nav.rafraichir();
    } catch { dire('La restauration a échoué : rien n’a été changé.'); }
  });
  const feuille = ouvrirFeuille({
    titre: 'Restaurer cette sauvegarde ?', fermer: 'Annuler',
    contenu: [
      h('p', { class: 'aide' }, `Le fichier contient ${pluriel(donnees.joueurs.length, 'joueur')} et ${pluriel(donnees.parties.length, 'partie')}.`),
      h('p', { class: 'aide' }, `Il remplacera tout ce qui est sur ce téléphone (${ici}). Rien n’est fusionné.`),
      h('button', { class: 'bouton-contour large avec-icone', type: 'button', onclick: exporter }, icone('export', 18, 1.8), 'Exporter d’abord ce qui est en place'),
      remplacer,
    ],
  });
}

const ligne = (libelle, precision, droite = null) => h('div', { class: 'ligne-reglage' }, h('span', { class: 'libelle' }, libelle, precision && h('small', {}, precision)), droite);

export function rendreOngletReglages() {
  const depot = app.depot;
  const reglages = depot.reglages();
  const parties = filtrerParties(depot.parties()).length;
  const stockage = { base: 'Sur ce téléphone', local: 'Sur ce téléphone (stockage réduit)', memoire: 'Nulle part : cette page ne peut rien enregistrer' }[depot.genre] ?? 'Sur ce téléphone';
  const horsLigne = { pret: 'Oui : l’app s’ouvre sans réseau', installation: 'Mise en place en cours…', absent: app.dansUnCadre ? 'Non dans cette page d’aperçu' : 'Non sur ce navigateur' }[app.horsLigne.etat];

  return [
    h('div', { class: 'tete-onglet' }, h('h1', {}, 'Réglages')),
    sauvegardeEnRetard() && h('p', { class: 'rappel' }, icone('export', 18, 1.8), h('span', {}, reglages.derniereSauvegarde ? 'La dernière sauvegarde date de plus d’un mois.' : 'Aucune sauvegarde depuis plus d’un mois de parties.')),
    h('section', {}, h('h2', { class: 'petit-titre' }, 'Sauvegarde'),
      ligne('Dernière sauvegarde', reglages.derniereSauvegarde ? jourCourt(reglages.derniereSauvegarde) : 'Jamais'),
      h('div', { class: 'rangee egale' },
        h('button', { class: 'bouton-plein avec-icone', type: 'button', onclick: async () => { if (await exporter()) nav.rafraichir(); } }, icone('export', 18, 2), 'Exporter'),
        h('button', { class: 'bouton-contour avec-icone', type: 'button', onclick: importer }, icone('import', 18, 1.8), 'Importer')),
      h('p', { class: 'aide petit' }, 'L’export crée un fichier avec les joueurs, les parties, les images et les réglages. L’import remplace tout par le contenu d’un de ces fichiers.')),
    h('section', {}, h('h2', { class: 'petit-titre' }, 'Son et apparence'),
      ligne('Sons', 'Dés, pièce, tirage au sort et fin du minuteur', h('button', { class: 'bascule', type: 'button', role: 'switch', 'aria-checked': String(reglages.son), 'aria-label': 'Sons', onclick: async () => {
        await depot.regler({ son: !reglages.son });
        if (reglages.son) couperSonPrevu(); else jouer('piece'); // un son d'essai quand on les rallume
        nav.rafraichir();
      } })),
      ligne('Apparence', 'Claire ou sombre, comme l’iPhone')),
    h('section', {}, h('h2', { class: 'petit-titre' }, 'Données'),
      ligne('Enregistrées', stockage),
      ligne('Contenu', `${pluriel(depot.joueurs().length, 'joueur')} · ${pluriel(parties, 'partie')} · ${app.jeux.length} jeux au catalogue`),
      ligne('Disponible hors ligne', horsLigne),
      app.horsLigne.verifier && h('button', { class: 'bouton-contour large', type: 'button', onclick: app.horsLigne.verifier }, 'Chercher une mise à jour')),
    h('p', { class: 'version' }, `ScoreMaster · ${versionLisible(VERSION)}`),
  ];
}
