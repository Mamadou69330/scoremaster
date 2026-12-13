// Rummikub : écran de comptage (maquette « Chevalet » du 12 décembre 2026, acceptée par Yanis : « continue ») et
// détail d'une partie. La logique de score est dans js/jeux/rummikub.js. Pas de pavé : on indique qui a posé toutes
// ses tuiles, puis on touche, joueur par joueur, les tuiles restées sur son chevalet.
import { h, dire } from '../ui.js';
import { rummikub, JOKER, VALEUR_JOKER, TUILES_PAR_VALEUR, JOKERS_DU_JEU, sommeDe } from '../jeux/rummikub.js';
import { de, signe, moins } from '../jeux/donnes.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteComptage, dessin } from './lot-c-commun.js';
import { atelierDeDonnes, titreDeDonne, sousTitreDe, groupeDeJetons, cartoucheDeResultat, barreDeDonnes, detailDeDonnes } from './lot-e-commun.js';
import { teteDeJoueurs, compteur, ecrireCompteur } from './lot-f-commun.js';

const VALEURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, JOKER];
const FACE_JOKER = '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.8" cy="10" r="1.3" fill="currentColor"/><circle cx="15.2" cy="10" r="1.3" fill="currentColor"/><path d="M8 14.2c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
// Les quatre couleurs de chiffres du jeu, dans l'ordre des valeurs : un repère pour l'œil, sans valeur de score.
const teinte = (valeur) => (valeur === JOKER ? 1 : (valeur - 1) % 4);
const face = (valeur) => (valeur === JOKER ? dessin(FACE_JOKER) : h('span', { class: 'num' }, String(valeur)));
const nomDeTuile = (valeur) => (valeur === JOKER ? 'un joker' : `une tuile ${valeur}`);

export function pageComptageRummikub(idPartie, { correction = false } = {}) {
  const atelier = atelierDeDonnes(idPartie, rummikub, { correction });
  const { jeu, ids, nom } = atelier;
  let qui = ids[0];
  const tuilesDe = (id = qui) => rummikub.tuilesDe(atelier.donne(), id);
  // Le joueur dont on saisit le chevalet : le premier qui n'a pas posé toutes ses tuiles.
  const premierPerdant = () => ids.find((id) => id !== atelier.donne().gagnant) ?? ids[0];

  function choisir(id) { qui = id; atelier.repeindre(); }
  const designer = (valeur) => atelier.changer((d) => {
    d.gagnant = d.gagnant === valeur ? null : valeur;
    // Le gagnant n'a plus de tuile : son chevalet se vide, et la saisie passe à un autre joueur.
    if (ids.includes(d.gagnant)) { d.tuiles = { ...(d.tuiles ?? {}) }; delete d.tuiles[d.gagnant]; }
    if (qui === d.gagnant) qui = ids.find((id) => id !== d.gagnant) ?? ids[0];
  });
  function gagnantChoisi() {
    if (qui !== atelier.donne().gagnant) return false;
    dire(`${nom(qui)} a posé toutes ses tuiles : touche un autre joueur en haut.`);
    return true;
  }
  function toucher(valeur) {
    if (gagnantChoisi()) return;
    if (!rummikub.place(atelier.donne(), valeur)) {
      dire(valeur === JOKER ? `Le jeu n’a que ${JOKERS_DU_JEU} jokers.` : `Le jeu n’a que ${TUILES_PAR_VALEUR} tuiles ${valeur}.`);
      return;
    }
    atelier.changer((d) => { d.tuiles = { ...(d.tuiles ?? {}), [qui]: [...tuilesDe(), valeur] }; });
  }
  function retirer() {
    if (gagnantChoisi()) return;
    if (!tuilesDe().length) { dire(`Le chevalet ${de(nom(qui))} est déjà vide.`); return; }
    atelier.changer((d) => { d.tuiles = { ...d.tuiles, [qui]: tuilesDe().slice(0, -1) }; });
  }
  function vider() {
    if (gagnantChoisi()) return;
    if (!tuilesDe().length) { dire(`Le chevalet ${de(nom(qui))} est déjà vide.`); return; }
    atelier.changer((d) => { d.tuiles = { ...d.tuiles }; delete d.tuiles[qui]; });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const tete = teteDeJoueurs(atelier, {
        choisi: () => qui, surChoix: choisir, signes: true,
        // Sous le total : les points de la manche quand elle est complète, sinon ce qui reste sur le chevalet.
        manche(id) {
          const m = atelier.marque();
          if (m) return signe(m.points[id]);
          const somme = id === atelier.donne().gagnant ? 0 : sommeDe(tuilesDe(id));
          return somme ? moins(-somme) : '';
        },
      });
      const titre = titreDeDonne(atelier, sousTitreDe(atelier));
      const gagnant = groupeDeJetons({
        titre: 'Qui a posé toutes ses tuiles ?', note: 'Pioche vide : personne', classe: 'rk-gagnant',
        choix: [...ids.map((id) => ({ valeur: id, nom: nom(id) })), { valeur: 'personne', nom: 'Personne', libelle: 'Personne : la pioche est vide, plus personne ne peut jouer' }],
        lire: () => atelier.donne().gagnant ?? null, surChoix: designer,
      });
      const legende = h('span', {});
      const rangee = h('div', { class: 'rk-rangee' });
      const somme = h('span', { class: 'rk-somme' });
      const chevalet = h('div', { class: 'rk-chevalet', role: 'status' }, rangee, somme);
      const touches = VALEURS.map((valeur) => {
        const compte = compteur();
        const bouton = h('button', { class: `rk-tuile c${teinte(valeur)}`, type: 'button', onclick: () => toucher(valeur) }, face(valeur), compte);
        return { valeur, bouton, compte };
      });
      const grille = h('div', { class: 'rk-tuiles' }, touches.map((t) => t.bouton));
      const resultat = cartoucheDeResultat(atelier);
      const barre = barreDeDonnes(atelier);

      atelier.brancher(() => {
        const d = atelier.donne();
        const pose = qui === d.gagnant;
        const tuiles = pose ? [] : tuilesDe();
        tete.peindre(); titre.peindre(); gagnant.peindre(); resultat.peindre(); barre.peindre();
        legende.textContent = `Tuiles restantes ${de(nom(qui))}`;
        rangee.replaceChildren(...(pose ? [h('span', { class: 'rk-pose' }, 'A posé toutes ses tuiles')]
          : tuiles.length ? tuiles.map((valeur) => h('span', { class: `rk-petite c${teinte(valeur)}` }, face(valeur)))
            : [h('span', { class: 'rk-pose' }, 'Touche ses tuiles ci-dessous')]));
        somme.replaceChildren(...(pose ? [] : [h('b', { class: 'num' }, String(sommeDe(tuiles))), ' points']));
        chevalet.setAttribute('aria-label', pose ? `${nom(qui)} a posé toutes ses tuiles` : `Chevalet ${de(nom(qui))} : ${sommeDe(tuiles)} points`);
        rangee.scrollLeft = rangee.scrollWidth;
        grille.classList.toggle('eteint', pose);
        for (const t of touches) {
          const fois = tuiles.filter((valeur) => valeur === t.valeur).length;
          ecrireCompteur(t.compte, fois ? `×${fois}` : '');
          t.bouton.setAttribute('aria-label', `Ajouter ${nomDeTuile(t.valeur)}${t.valeur === JOKER ? ` (${VALEUR_JOKER} points)` : ''}${fois ? `, déjà ${fois}` : ''}`);
        }
      }, () => { qui = premierPerdant(); });
      qui = premierPerdant();
      atelier.repeindre();

      return h('div', { class: 'ecran-fixe jeu-donnes jeu-rummikub' },
        enteteComptage(jeu, idPartie, correction),
        tete.bloc, titre.bloc,
        h('main', { class: 'le-corps' },
          gagnant.bloc,
          h('div', { class: 'le-legende' }, legende, h('span', { class: 'le-note' }, `Joker : ${VALEUR_JOKER} points`)),
          chevalet, grille,
          h('div', { class: 'lf-outils' },
            h('button', { class: 'le-jeton', type: 'button', onclick: retirer }, 'Retirer la dernière tuile'),
            h('button', { class: 'le-jeton', type: 'button', onclick: vider }, 'Vider le chevalet')),
          resultat.bloc),
        barre.bloc);
    },
  };
}

// Détail d'une partie passée : une ligne par manche (qui a gagné), les points de chacun, les totaux.
export const detailRummikub = (partie) => detailDeDonnes(partie, rummikub, { classe: 'jeu-rummikub', signes: true, totauxSignes: true });
