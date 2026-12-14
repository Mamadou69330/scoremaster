// Ce que partagent tous les écrans de jeu : en-tête (retour, nom du jeu, menu « … »), pavé numérique intégré,
// menu du jeu (rappel du décompte, historique, favori, image, abandon).
import { app, jeuDe } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, ouvrirFeuille, action, confirmer, dire, nomAffiche } from '../ui.js';
import { choisirFichier } from '../socle/photo.js';
import { cadrerPhoto } from '../cadrage.js';
import { rappelDuJeu } from '../jeux/index.js';

export function enteteJeu({ gauche, surGauche, libelleGauche, titre, menu = null }) {
  return h('header', { class: 'entete-jeu' },
    h('button', { class: 'bouton-icone', type: 'button', 'data-retour': 'oui', 'aria-label': libelleGauche, onclick: surGauche }, icone(gauche)),
    h('span', { class: `ell titre${String(titre ?? '').length > 16 ? ' long' : ''}` }, titre), // un long nom s'écrit plus petit (css/jeux.css)
    menu ? h('button', { class: 'bouton-icone', type: 'button', 'aria-label': 'Menu du jeu', onclick: menu }, icone('points', 24, 3)) : h('span', {}));
}

// Pavé numérique : de grosses touches dessinées dans l'app ; le clavier de l'iPhone ne s'ouvre pas.
export function paveNumerique(taper) {
  const touche = (t, contenu = t, libelle = null) => h('button', { type: 'button', class: /^[0-9]$/.test(t) ? '' : 'outil-pave', 'aria-label': libelle, onclick: () => taper(t) }, contenu);
  return h('div', { class: 'pave' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => touche(c)),
    touche('-', '+/−', 'Changer le signe'), touche('0'), touche('effacer', icone('effacer', 26, 1.8), 'Effacer le dernier chiffre'));
}

// Clavier d'un ordinateur (et des vérifications automatiques) : chiffres, signe, effacement, Entrée pour « Suivant ».
// « touches » : d'autres touches qu'un écran sait lire (« + » pour la dizaine à SCOUT).
export function clavierDeSaisie(taper, suivant, { touches = '' } = {}) {
  const ecoute = (e) => {
    if (e.target.closest?.('input, textarea') || document.querySelector('.voile')) return;
    if (/^[0-9]$/.test(e.key) || e.key === '-' || (e.key.length === 1 && touches.includes(e.key))) { e.preventDefault(); taper(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); taper('effacer'); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); suivant(); }
  };
  return {
    brancher() { document.removeEventListener('keydown', ecoute); document.addEventListener('keydown', ecoute); },
    debrancher() { document.removeEventListener('keydown', ecoute); },
  };
}

export function ouvrirRappel(jeu) {
  const { verifie, lignes } = rappelDuJeu(jeu);
  ouvrirFeuille({
    titre: 'Rappel du décompte',
    contenu: h('div', { class: 'rappel-decompte' },
      lignes.length ? lignes.map((l) => h('p', {}, l)) : h('p', {}, 'Pas de rappel pour ce jeu : fie-toi à sa règle.'),
      !verifie && lignes.length ? h('p', { class: 'aide petit' }, 'Aide-mémoire du catalogue, non vérifié règle par règle : en cas de doute, la règle du jeu fait foi.') : null),
  });
}

// Menu « … » d'un écran de jeu, pendant une partie.
// « terminer » : action proposée par les écrans où la fin ne se décide pas sur l'écran même (manches à seuil).
// « actions » : d'autres actions propres à un écran, en tête du menu : [{ icone, libelle, precision, agir }].
export function ouvrirMenuJeu(idPartie, { terminer = null, actions = [] } = {}) {
  const depot = app.depot;
  const partie = depot.partie(idPartie);
  if (!partie) return;
  const jeu = jeuDe(partie.jeu);
  const favori = depot.favoris().includes(jeu.id);
  const image = depot.image(jeu.id);
  const abandonner = h('button', { class: 'action bouton-danger', type: 'button' }, icone('fermer', 24, 1.8), h('span', { class: 'texte libelle' }, 'Abandonner la partie'));
  const feuille = ouvrirFeuille({
    titre: nomAffiche(jeu.nom),
    contenu: [
      ...actions.map((a) => action(a.icone, a.libelle, { precision: a.precision ?? null, onclick: () => { feuille.fermer(); a.agir(); } })),
      terminer && partie.etat === 'en-cours' && action('couronne', 'Terminer la partie maintenant', { precision: 'Avec les scores déjà saisis', onclick: () => { feuille.fermer(); terminer(); } }),
      action('regle', 'Rappel du décompte', { onclick: () => { feuille.fermer(); ouvrirRappel(jeu); } }),
      action('horloge', 'Historique du jeu', { precision: 'La partie reste en cours', onclick: () => { feuille.fermer(); app.ouvrirHistorique({ jeu: jeu.id }); } }),
      action('etoile', favori ? 'Retirer des favoris' : 'Ajouter aux favoris', { classe: favori ? 'est-favori' : '', onclick: async () => {
        feuille.fermer();
        const ajoute = await depot.basculerFavori(jeu.id);
        dire(ajoute ? `${jeu.nom} ajouté aux favoris.` : `${jeu.nom} retiré des favoris.`);
      } }),
      action('image', 'Changer l’image', { precision: 'Ta photo de la boîte, cadrée en carré', onclick: async () => {
        feuille.fermer();
        const fichier = await choisirFichier('image/*');
        if (!fichier) return;
        try {
          const cadree = await cadrerPhoto(fichier, { cote: 360, titre: 'Cadrer l’image' });
          if (cadree) { await depot.definirImage(jeu.id, cadree); dire(`Image de ${jeu.nom} changée.`); }
        } catch { dire('Cette image n’a pas pu être lue.'); }
      } }),
      image && action('rejouer', 'Revenir à l’illustration', { onclick: async () => { feuille.fermer(); await depot.definirImage(jeu.id, null); dire('Illustration rétablie.'); } }),
      partie.etat === 'en-cours' && abandonner,
    ],
  });
  abandonner.addEventListener('click', async () => {
    if (!await confirmer({ titre: 'Abandonner cette partie ?', texte: 'Elle reste dans l’historique, sans vainqueur.', action: 'Abandonner' })) return;
    feuille.fermer();
    await depot.abandonnerPartie(idPartie);
    dire('Partie abandonnée : elle reste dans l’historique, sans vainqueur.');
    while (nav.sommet()?.partie === idPartie) nav.fermer();
  });
}
