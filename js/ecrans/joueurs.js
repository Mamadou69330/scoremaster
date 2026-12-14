// Onglet Joueurs, fiche d'un joueur (maquette « A · Fiche à dérouler »), création et modification d'un profil.
import { app, jeuDe } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, pastille, vignette, ouvrirFeuille, confirmer, dire, entetePage, titreSection, barre, pluriel, nomAffiche } from '../ui.js';
import { bilanJoueur, faceAFace, filtrerParties } from '../socle/statistiques.js';
import { depuis } from '../socle/dates.js';
import { COULEURS_JOUEURS } from '../socle/theme.js';
import { choisirFichier } from '../socle/photo.js';
import { cadrerPhoto } from '../cadrage.js';
import { lignePartie } from './lignes.js';
import { pageConsultation } from './partie.js';

// --- Onglet ---

export function rendreOngletJoueurs() {
  const depot = app.depot;
  const joueurs = depot.joueurs();
  const archives = depot.joueursArchives();
  const parties = depot.parties();
  const nouveau = h('button', { class: 'bouton-plein avec-icone', type: 'button', onclick: () => feuilleJoueur({ apres: () => nav.rafraichir() }) }, icone('plus', 18, 2.4), 'Nouveau joueur');
  const contenu = [h('div', { class: 'tete-onglet' }, h('h1', {}, 'Joueurs'), joueurs.length ? nouveau : null)];
  if (!joueurs.length) {
    contenu.push(h('div', { class: 'vide-bloc' },
      h('p', {}, 'Aucun joueur pour l’instant. Un profil sert dans tous les jeux : il garde les parties, les victoires et les face-à-face.'),
      nouveau));
  } else {
    contenu.push(h('div', { class: 'liste' }, joueurs.map((j) => {
      const b = bilanJoueur(parties, j.id);
      const sous = b.parties ? `${pluriel(b.parties, 'partie')} · ${pluriel(b.victoires, 'victoire')}` : 'Aucune partie';
      return h('button', { class: 'ligne', type: 'button', onclick: () => nav.ouvrir(pageFiche(j.id)) },
        pastille(j, 44),
        h('span', { class: 'corps' }, h('span', { class: 'ell nom' }, j.nom), h('span', { class: 'sous num' }, sous)),
        h('span', { class: 'chevron' }, icone('suite', 18)));
    })));
  }
  if (archives.length) {
    contenu.push(h('button', { class: 'bouton-contour avec-icone', type: 'button', onclick: () => nav.ouvrir(pageArchives()) }, icone('archive', 18, 1.8), `Joueurs archivés (${archives.length})`));
  }
  return contenu;
}

// --- Joueurs archivés ---

function pageArchives() {
  return {
    onglets: true,
    rendre() {
      const archives = app.depot.joueursArchives();
      return [
        entetePage({ retour: 'Joueurs', surRetour: () => nav.fermer() }),
        h('main', { class: 'corps-page' },
          h('h1', {}, 'Joueurs archivés'),
          h('p', { class: 'aide' }, 'Un joueur archivé n’est plus proposé au lancement d’une partie. Ses parties et ses statistiques restent.'),
          archives.length
            ? h('div', { class: 'liste' }, archives.map((j) => h('div', { class: 'ligne' },
              pastille(j, 44),
              h('span', { class: 'corps' }, h('span', { class: 'ell nom' }, j.nom)),
              h('button', { class: 'bouton-contour petit', type: 'button', onclick: async () => {
                try { await app.depot.retablirJoueur(j.id); dire(`${j.nom} est de retour parmi les joueurs.`); nav.rafraichir(); }
                catch (e) { dire(e.code === 'nom-pris' ? `Un autre joueur s’appelle déjà ${j.nom} : renomme-le d’abord.` : 'Le joueur n’a pas pu être rétabli.'); }
              } }, 'Rétablir'),
              h('button', { class: 'bouton-icone', type: 'button', 'aria-label': `Voir la fiche de ${j.nom}`, onclick: () => nav.ouvrir(pageFiche(j.id)) }, icone('suite', 18)))))
            : h('p', { class: 'aide' }, 'Aucun joueur archivé.')),
      ];
    },
  };
}

// --- Fiche d'un joueur ---

export function pageFiche(idJoueur) {
  return {
    onglets: true,
    rendre() {
      const depot = app.depot;
      const joueur = depot.joueur(idJoueur);
      if (!joueur) return [entetePage({ retour: 'Joueurs', surRetour: () => nav.fermer() }), h('main', { class: 'corps-page' }, h('p', { class: 'aide' }, 'Ce joueur n’existe plus.'))];
      const parties = depot.parties();
      const bilan = bilanJoueur(parties, idJoueur);
      const duels = faceAFace(parties, idJoueur).filter((d) => depot.joueur(d.adversaire));
      const dernieres = filtrerParties(parties, { joueur: idJoueur }).slice(0, 3);
      const modifier = h('button', { class: 'action-entete', type: 'button', onclick: () => feuilleJoueur({ joueur, apres: (resultat) => (resultat === 'archive' ? nav.fermer() : nav.rafraichir()) }) }, icone('crayon', 18, 1.8), 'Modifier');
      const taux = bilan.taux === null ? '-' : `${Math.round(bilan.taux * 100)} %`;

      const corps = [
        h('div', { class: 'identite' },
          pastille(joueur, 72),
          h('div', {}, h('h1', {}, joueur.nom),
            h('p', {}, joueur.archiveLe ? 'Joueur archivé' : bilan.depuis ? `Joue depuis ${depuis(bilan.depuis)}` : 'Pas encore de partie'))),
        h('div', { class: 'chiffres' },
          h('div', {}, h('span', { class: 'num' }, String(bilan.parties)), h('span', {}, bilan.parties > 1 ? 'Parties' : 'Partie')),
          h('div', {}, h('span', { class: 'num' }, String(bilan.victoires)), h('span', {}, bilan.victoires > 1 ? 'Victoires' : 'Victoire')),
          h('div', {}, h('span', { class: 'num' }, taux), h('span', {}, 'Réussite'))),
      ];
      if (!bilan.parties) {
        corps.push(h('p', { class: 'aide' }, 'Ses victoires par jeu, ses face-à-face et ses dernières parties apparaîtront ici après sa première partie.'));
      } else {
        corps.push(h('section', {}, titreSection('Victoires par jeu'), bilan.parJeu.map((l) => h('div', { class: 'ligne-barre' },
          vignette(l.jeu, 36),
          h('div', { class: 'corps' },
            h('div', { class: 'haut' }, h('span', { class: 'ell nom' }, nomAffiche(jeuDe(l.jeu).nom)), h('span', { class: 'compte num' }, h('b', {}, String(l.victoires)), ` sur ${l.parties}`)),
            barre(l.victoires / l.parties))))));
        if (duels.length) {
          corps.push(h('section', {}, titreSection('Face-à-face'),
            h('p', { class: 'aide petit' }, 'Ses victoires, puis celles de l’autre joueur, dans les parties jouées l’un contre l’autre.'),
            duels.map((d) => {
              const autre = depot.joueur(d.adversaire);
              return h('div', { class: 'ligne-barre duel' },
                pastille(autre, 36),
                h('div', { class: 'corps' },
                  h('div', { class: 'haut' }, h('span', { class: 'ell nom' }, `contre ${autre.nom}`), h('span', { class: 'bilan num' }, `${d.moi} - ${d.lui}`)),
                  d.moi + d.lui === 0
                    ? h('span', { class: 'barre', 'aria-hidden': 'true' })
                    : h('span', { class: 'barre-duel', 'aria-hidden': 'true' },
                      d.moi > 0 && h('span', { style: { flex: `${d.moi} 1 0`, background: joueur.couleur } }),
                      d.lui > 0 && h('span', { style: { flex: `${d.lui} 1 0`, background: autre.couleur } }))));
            })));
        }
        corps.push(h('section', {}, titreSection('Dernières parties'),
          h('div', { class: 'journal' }, dernieres.map((p) => lignePartie(p, (x) => nav.ouvrir(pageConsultation(x.id))))),
          h('button', { class: 'bouton-contour large', type: 'button', onclick: () => app.ouvrirHistorique({ joueur: idJoueur }) }, `Tout l’historique de ${joueur.nom}`)));
      }
      return [entetePage({ retour: 'Joueurs', surRetour: () => nav.fermer(), droite: modifier }), h('main', { class: 'corps-page fiche' }, corps)];
    },
  };
}

// --- Création et modification d'un profil ---

// feuilleJoueur({ joueur?, apres(resultat) }) : sans « joueur », crée un profil. « apres » reçoit le joueur enregistré, ou « archive ».
export function feuilleJoueur({ joueur = null, apres = () => {} } = {}) {
  const depot = app.depot;
  let couleur = joueur?.couleur ?? depot.couleurLibre();
  let photo = joueur?.photo ?? null;

  const champ = h('input', { class: 'champ', type: 'text', id: 'nom-joueur', value: joueur?.nom ?? '', maxlength: '24', placeholder: 'Prénom', autocomplete: 'off', autocapitalize: 'words', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const erreur = h('p', { class: 'erreur', role: 'alert', hidden: true });
  const apercu = h('span', { class: 'apercu' });
  const couleurs = h('div', { class: 'couleurs', role: 'radiogroup', 'aria-label': 'Couleur du joueur' });
  const retirerPhoto = h('button', { class: 'bouton-texte', type: 'button', onclick: () => { photo = null; peindre(); } }, 'Retirer la photo');

  function peindre() {
    apercu.replaceChildren(pastille({ nom: champ.value || '?', couleur, photo }, 64));
    couleurs.replaceChildren(...COULEURS_JOUEURS.map((c) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(c === couleur), 'aria-label': `Couleur ${COULEURS_JOUEURS.indexOf(c) + 1}`,
      style: { '--c': c }, onclick: () => { couleur = c; peindre(); },
    }, c === couleur ? icone('coche', 18, 2.6) : null)));
    retirerPhoto.hidden = !photo;
  }
  champ.addEventListener('input', () => { erreur.hidden = true; peindre(); });

  async function choisirPhoto() {
    const fichier = await choisirFichier('image/*');
    if (!fichier) return;
    try {
      const cadree = await cadrerPhoto(fichier, { cote: 256, rond: true, titre: 'Cadrer la photo' });
      if (cadree) { photo = cadree; peindre(); }
    } catch { dire('Cette image n’a pas pu être lue.'); }
  }

  async function enregistrer() {
    try {
      const resultat = joueur
        ? await depot.modifierJoueur(joueur.id, { nom: champ.value, couleur, photo })
        : await depot.creerJoueur({ nom: champ.value, couleur, photo });
      feuille.fermer();
      apres(resultat);
    } catch (e) {
      erreur.textContent = e.code === 'nom-vide' ? 'Il faut un nom.' : e.code === 'nom-pris' ? 'Un joueur porte déjà ce nom.' : 'Le profil n’a pas pu être enregistré.';
      erreur.hidden = false;
      champ.focus();
    }
  }
  champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enregistrer(); } });

  const contenu = [
    h('div', { class: 'profil-edition' }, apercu,
      h('div', { class: 'profil-champs' }, h('label', { for: 'nom-joueur', class: 'etiquette' }, 'Nom'), champ, erreur)),
    h('div', { class: 'etiquette' }, 'Couleur'), couleurs,
    h('div', { class: 'rangee' },
      h('button', { class: 'bouton-contour avec-icone', type: 'button', onclick: choisirPhoto }, icone('photo', 18, 1.8), 'Choisir une photo'),
      retirerPhoto),
    h('button', { class: 'bouton-plein large', type: 'button', onclick: enregistrer }, joueur ? 'Enregistrer' : 'Créer le joueur'),
  ];
  if (joueur && !joueur.archiveLe) {
    const archiver = h('button', { class: 'bouton-danger large', type: 'button' }, h('span', { class: 'libelle' }, 'Archiver ce joueur'));
    archiver.addEventListener('click', async () => {
      if (!await confirmer({ titre: `Archiver ${joueur.nom} ?`, texte: 'Ses parties restent dans l’historique. Ce profil ne sera plus proposé pour une nouvelle partie.', action: 'Archiver' })) return;
      await depot.archiverJoueur(joueur.id);
      feuille.fermer();
      dire(`${joueur.nom} est archivé. Ses parties restent dans l’historique.`);
      apres('archive');
    });
    contenu.push(archiver);
  }
  const feuille = ouvrirFeuille({ titre: joueur ? 'Modifier le joueur' : 'Nouveau joueur', contenu, fermer: 'Annuler' });
  peindre();
  if (!joueur) champ.focus();
  return feuille;
}
