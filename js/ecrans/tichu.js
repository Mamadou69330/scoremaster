// Tichu : écran de comptage (maquette « Laque » du 12 décembre 2026, acceptée par Yanis sans remarque) et détail
// d'une partie. La logique de score est dans js/jeux/tichu.js. Pas de pavé : une carte par joueur (qui sort premier,
// Tichu ou Grand Tichu annoncé), le doublé, puis les points de cartes d'une équipe entre des boutons -10, -5, +5, +10.
import { h, pastille, dire } from '../ui.js';
import { tichu, CARTES_MIN, CARTES_MAX, ANNONCES_TICHU } from '../jeux/tichu.js';
import { de } from '../jeux/donnes.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteComptage } from './lot-c-commun.js';
import { atelierDeDonnes, teteDeScores, titreDeDonne, sousTitreDe, groupeDeJetons, cartoucheDeResultat, barreDeDonnes, detailDeDonnes, sigle, nombre } from './lot-e-commun.js';

export function pageComptageTichu(idPartie, { correction = false } = {}) {
  const atelier = atelierDeDonnes(idPartie, tichu, { correction });
  const { depot, depart, jeu, nom } = atelier;
  const [a, b] = depart.participants;
  // Les joueurs, colonne par colonne : une équipe à gauche, l'autre à droite.
  const places = [0, 1].flatMap((rang) => [a, b].map((equipe) => equipe.joueurs[rang]).filter(Boolean));

  const premier = (idJoueur) => atelier.changer((d) => { d.premier = d.premier === idJoueur ? null : idJoueur; });
  const annoncer = (idJoueur, annonce) => atelier.changer((d) => {
    d.annonces = { ...(d.annonces ?? {}) };
    if (d.annonces[idJoueur] === annonce) delete d.annonces[idJoueur]; else d.annonces[idJoueur] = annonce;
  });
  function cartes(delta) {
    const d = atelier.donne();
    if (d.double) { dire('Avec un doublé, les cartes ne sont pas comptées.'); return; }
    const suite = nombre(d.cartes) ? d.cartes + delta : 50 + delta;
    if (suite < CARTES_MIN || suite > CARTES_MAX) { dire(`De ${CARTES_MIN} à ${CARTES_MAX} points de cartes pour une équipe.`); return; }
    atelier.changer({ cartes: suite });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const tete = teteDeScores(atelier);
      const titre = titreDeDonne(atelier, sousTitreDe(atelier));
      const joueurs = places.map((idJoueur) => {
        const sort = h('span', { class: 'ti-sort' });
        const qui = h('button', { class: 'ti-qui', type: 'button', 'aria-pressed': 'false', onclick: () => premier(idJoueur) },
          pastille(depot.joueur(idJoueur) ?? { nom: '?', couleur: '#8E99AE' }, 22), h('span', { class: 'ell ti-nom' }, nom(idJoueur)), sort);
        const boutons = Object.entries(ANNONCES_TICHU).map(([cle, annonce]) => ({ cle, bouton: h('button', { class: 'ti-annonce', type: 'button', 'aria-pressed': 'false', 'aria-label': `${annonce.nom} annoncé par ${nom(idJoueur)}`, onclick: () => annoncer(idJoueur, cle) }, annonce.nom) }));
        const carte = h('section', { class: 'ti-joueur', 'aria-label': nom(idJoueur) }, qui, h('div', { class: 'ti-annonces' }, boutons.map((x) => x.bouton)));
        return { idJoueur, carte, qui, sort, boutons };
      });
      const double = groupeDeJetons({
        titre: 'Doublé : les deux partenaires sortent en tête', note: '200 points', classe: 'ti-double',
        choix: [{ valeur: null, nom: 'Aucun' }, { valeur: a.id, nom: nom(a.id) }, { valeur: b.id, nom: nom(b.id) }],
        lire: () => atelier.donne().double ?? null, surChoix: (valeur) => atelier.changer({ double: valeur }),
      });
      const pas = (delta) => h('button', { class: 'ti-pas num', type: 'button', 'aria-label': `${delta > 0 ? 'Ajouter' : 'Retirer'} ${Math.abs(delta)} points de cartes`, onclick: () => cartes(delta) }, `${delta > 0 ? '+' : '-'}${Math.abs(delta)}`);
      const valeur = h('span', { class: 'ti-valeur num' });
      const reste = h('span', { class: 'ti-reste' });
      const centre = h('button', { class: 'ti-centre', type: 'button', 'aria-label': 'Points de cartes : 50 partout', onclick: () => { if (!nombre(atelier.donne().cartes)) cartes(0); } }, valeur, reste);
      const boite = h('div', { class: 'ti-cartes' }, pas(-10), pas(-5), centre, pas(5), pas(10));
      const resultat = cartoucheDeResultat(atelier);
      const barre = barreDeDonnes(atelier);

      atelier.brancher(() => {
        const d = atelier.donne();
        tete.peindre(); titre.peindre(); double.peindre(); resultat.peindre(); barre.peindre();
        for (const j of joueurs) {
          const estPremier = d.premier === j.idJoueur;
          j.carte.classList.toggle('premier', estPremier);
          j.qui.setAttribute('aria-pressed', String(estPremier));
          j.qui.setAttribute('aria-label', estPremier ? `${nom(j.idJoueur)} est sorti premier : toucher pour l’enlever` : `${nom(j.idJoueur)} sort premier`);
          j.sort.textContent = estPremier ? 'sort 1er' : '1er ?';
          for (const { cle, bouton } of j.boutons) {
            const annonce = d.annonces?.[j.idJoueur] === cle;
            bouton.setAttribute('aria-pressed', String(annonce));
            bouton.classList.toggle('reussie', annonce && estPremier);
            bouton.classList.toggle('manquee', annonce && Boolean(d.premier) && !estPremier);
          }
        }
        boite.classList.toggle('eteint', Boolean(d.double));
        valeur.textContent = d.double ? '·' : nombre(d.cartes) ? String(d.cartes) : '50';
        valeur.classList.toggle('attente', !d.double && !nombre(d.cartes));
        reste.textContent = d.double ? 'pas de cartes à compter' : nombre(d.cartes) ? `${sigle(b, true)} : ${100 - d.cartes}` : 'à régler';
      });
      atelier.repeindre();

      return h('div', { class: 'ecran-fixe jeu-donnes jeu-tichu' },
        enteteComptage(jeu, idPartie, correction),
        tete.bloc, titre.bloc,
        h('main', { class: 'le-corps' },
          h('div', { class: 'le-legende' }, h('span', {}, 'Annonces et premier sorti'), h('span', { class: 'le-note' }, 'Vert : réussie, rouge : manquée')),
          h('div', { class: 'ti-joueurs' }, joueurs.map((j) => j.carte)),
          double.bloc,
          h('div', { class: 'le-legende' }, h('span', {}, `Points de cartes ${de(nom(a.id))}`), h('span', { class: 'le-note' }, '100 à partager')),
          boite,
          resultat.bloc),
        barre.bloc);
    },
  };
}

// Détail d'une partie passée : une ligne par manche, les points de chaque équipe, les totaux.
export const detailTichu = (partie) => detailDeDonnes(partie, tichu, { classe: 'jeu-tichu', signes: true });
