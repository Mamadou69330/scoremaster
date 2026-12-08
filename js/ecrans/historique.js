// Onglet Historique (maquette « A · Journal ») : jeux les plus joués, puis les parties par mois,
// de la plus récente à la plus ancienne, avec un filtre par jeu et un filtre par joueur.
import { app, jeuDe } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, pastille, vignette, ouvrirFeuille, nomAffiche } from '../ui.js';
import { filtrerParties, frequence } from '../socle/statistiques.js';
import { moisAnnee, cleMois, ilYA } from '../socle/dates.js';
import { lignePartie } from './lignes.js';
import { pageConsultation } from './partie.js';

const PAR_PAGE = 60;
const filtre = { jeu: null, joueur: null };
let visibles = PAR_PAGE;

export function filtrerHistorique({ jeu = null, joueur = null } = {}) {
  filtre.jeu = jeu;
  filtre.joueur = joueur;
  visibles = PAR_PAGE;
}

function choisirFiltre(titre, options, actuel, appliquer) {
  const feuille = ouvrirFeuille({
    titre,
    contenu: h('div', { class: 'choix' }, options.map((o) => h('button', { class: `action${o.id === actuel ? ' choisi' : ''}`, type: 'button', onclick: () => { feuille.fermer(); appliquer(o.id); visibles = PAR_PAGE; nav.rafraichir(); } },
      o.visuel, h('span', { class: 'texte' }, o.nom, o.precision && h('small', {}, o.precision)), o.id === actuel && icone('coche', 20, 2.4)))),
  });
}

export function rendreOngletHistorique() {
  const depot = app.depot;
  const toutes = depot.parties();
  const jouees = filtrerParties(toutes);
  const parties = filtrerParties(toutes, filtre);
  const plusJoues = frequence(toutes);
  const joueurFiltre = filtre.joueur ? depot.joueur(filtre.joueur) : null;

  const boutonJeu = h('button', { class: `filtre${filtre.jeu ? ' actif' : ''}`, type: 'button', onclick: () => choisirFiltre('Filtrer par jeu', [
    { id: null, nom: 'Tous les jeux', visuel: h('span', { class: 'vignette neutre', style: { '--t': '36px' } }) },
    ...plusJoues.map((f) => ({ id: f.jeu, nom: nomAffiche(jeuDe(f.jeu).nom), precision: `${f.parties} partie${f.parties > 1 ? 's' : ''}`, visuel: vignette(f.jeu, 36) })),
  ], filtre.jeu, (id) => { filtre.jeu = id; }) }, h('span', { class: 'ell' }, filtre.jeu ? nomAffiche(jeuDe(filtre.jeu).nom) : 'Tous les jeux'), icone('bas', 16, 2.2));

  const ayantJoue = new Set(jouees.flatMap((p) => p.participants.flatMap((x) => x.joueurs)));
  const boutonJoueur = h('button', { class: `filtre${filtre.joueur ? ' actif' : ''}`, type: 'button', onclick: () => choisirFiltre('Filtrer par joueur', [
    { id: null, nom: 'Tous les joueurs', visuel: h('span', { class: 'pastille neutre', style: { '--t': '36px' } }) },
    ...[...depot.joueurs(), ...depot.joueursArchives()].filter((j) => ayantJoue.has(j.id)).map((j) => ({ id: j.id, nom: j.nom, precision: j.archiveLe ? 'Archivé' : null, visuel: pastille(j, 36) })),
  ], filtre.joueur, (id) => { filtre.joueur = id; }) }, h('span', { class: 'ell' }, joueurFiltre ? joueurFiltre.nom : 'Tous les joueurs'), icone('bas', 16, 2.2));

  const contenu = [h('div', { class: 'tete-onglet colonne' }, h('h1', {}, 'Historique'), jouees.length ? h('div', { class: 'filtres' }, boutonJeu, boutonJoueur) : null)];

  if (!jouees.length) {
    contenu.push(h('div', { class: 'vide-bloc' }, h('p', {}, 'Aucune partie pour l’instant. Chaque partie terminée ou abandonnée viendra s’inscrire ici, avec son vainqueur et ses scores.')));
    return contenu;
  }

  if (!filtre.jeu && !filtre.joueur && plusJoues.length > 1) {
    contenu.push(h('section', {}, h('h2', { class: 'petit-titre' }, 'Les plus joués'),
      h('div', { class: 'plus-joues' }, plusJoues.slice(0, 10).map((f) => h('button', { class: 'carte-jeu', type: 'button', onclick: () => { filtre.jeu = f.jeu; visibles = PAR_PAGE; nav.rafraichir(); window.scrollTo(0, 0); } },
        h('span', { class: 'haut' }, vignette(f.jeu, 30), h('span', { class: 'num' }, String(f.parties))),
        h('span', { class: 'bas' }, h('span', { class: 'ell nom' }, nomAffiche(jeuDe(f.jeu).nom)), h('span', { class: 'quand' }, ilYA(f.derniere))))))));
  }

  if (!parties.length) {
    contenu.push(h('div', { class: 'vide-bloc' }, h('p', {}, 'Aucune partie ne correspond à ces filtres.'),
      h('button', { class: 'bouton-plein', type: 'button', onclick: () => { filtrerHistorique(); nav.rafraichir(); } }, 'Voir toutes les parties')));
    return contenu;
  }

  const journal = h('section', { class: 'journal' });
  let mois = null;
  for (const p of parties.slice(0, visibles)) {
    const cle = cleMois(p.fin ?? p.debut);
    if (cle !== mois) { mois = cle; journal.append(h('div', { class: 'mois' }, h('span', {}, moisAnnee(p.fin ?? p.debut)))); }
    journal.append(lignePartie(p, (x) => nav.ouvrir(pageConsultation(x.id))));
  }
  contenu.push(journal);
  if (parties.length > visibles) {
    contenu.push(h('button', { class: 'bouton-contour large', type: 'button', onclick: () => { visibles += PAR_PAGE; nav.rafraichir(); } }, `Afficher les parties plus anciennes (${parties.length - visibles})`));
  }
  return contenu;
}
