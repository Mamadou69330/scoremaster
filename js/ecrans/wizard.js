// Wizard – écran de comptage (maquette « Grimoire », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/wizard.js ; la saisie en deux temps est partagée avec Skull King (plis-a-paris.js).
// Une feuille de score comme celle de Skyjo : une case par joueur et par manche, avec le pari, les plis et les points.
import { nav } from '../navigation.js';
import { h, nomAffiche } from '../ui.js';
import { wizard } from '../jeux/wizard.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteJeu, ouvrirMenuJeu } from './commun-jeu.js';
import { atelierPlis, pavePlis, basculePhase, teteDeFeuille, rangsDeFeuille, detailDePlis, moins } from './plis-a-paris.js';

const SVG = 'http://www.w3.org/2000/svg';
function etoile() {
  const svg = document.createElementNS(SVG, 'svg');
  for (const [a, v] of Object.entries({ 'aria-hidden': 'true', viewBox: '0 0 24 24' })) svg.setAttribute(a, v);
  const c = document.createElementNS(SVG, 'path');
  c.setAttribute('d', 'M12 2c.8 5.5 4.5 9.2 10 10-5.5.8-9.2 4.5-10 10-.8-5.5-4.5-9.2-10-10 5.5-.8 9.2-4.5 10-10Z');
  svg.append(c);
  return svg;
}
// Ornements : quelques étoiles derrière l'en-tête, et les quatre couleurs du jeu sous le titre.
const ciel = () => h('div', { class: 'wz-ciel', 'aria-hidden': 'true' }, Array.from({ length: 6 }, etoile));
const tranche = () => h('div', { class: 'tranche wz-tranche', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(() => h('span', {})));
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

export function pageComptageWizard(idPartie, { correction = false } = {}) {
  const a = atelierPlis(idPartie, wizard, { correction });
  const { ids, detail, vue } = a;

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(a.jeu),
    quitter() { a.clavier.debrancher(); },
    rendre() {
      a.clavier.brancher();
      const titreManche = h('span', { class: 'titre-jeu' });
      const bascule = basculePhase((phase) => a.basculer(phase));
      const tableau = h('div', { class: 'fs-rangs' });
      const totaux = h('div', { class: 'fs-rang fs-totaux' });
      const controle = h('span', { class: 'wz-controle' });
      const bouton = h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => a.principal().action() });

      a.brancher(() => {
        const cartes = wizard.cartes(vue.m);
        const manche = detail.manches[vue.m];
        titreManche.replaceChildren('Manche ', h('span', { class: 'num' }, String(vue.m + 1)), ' sur ', h('span', { class: 'num' }, String(a.nbManches)));
        bascule.regler(vue.phase);
        tableau.replaceChildren(...rangsDeFeuille({ module: wizard, manches: detail.manches, ids, atelier: a, nom: a.nom }));
        const sommes = wizard.totaux(a.partie());
        const tete = Math.max(...ids.map((id) => sommes[id]));
        totaux.replaceChildren(h('span', { class: 'fs-libelle' }, 'Total'), ...ids.map((id) => h('span', { class: `num fs-total${sommes[id] === tete && detail.manches.length > 1 ? ' en-tete' : ''}` }, moins(sommes[id]))));
        const etat = wizard.etatManche(manche, ids, cartes);
        controle.textContent = vue.phase === 'paris'
          ? `Paris : ${wizard.annonces(manche, ids)} pour ${pluriel(cartes, 'pli')}`
          : `Plis saisis : ${etat.pris} sur ${cartes}`;
        controle.classList.toggle('alerte', vue.phase === 'plis' && (etat.pris > cartes || Boolean(etat.ecart)));
        const principal = a.principal();
        bouton.textContent = principal.libelle;
        bouton.classList.toggle('en-attente', principal.attente);
        tableau.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
      });
      a.repeindre();

      return h('div', { class: `ecran-fixe jeu-wizard${ids.length > 4 ? ' serre' : ''}`, style: { '--colonnes': String(ids.length) } },
        ciel(),
        enteteJeu(correction
          ? { gauche: 'fermer', libelleGauche: 'Annuler la correction', surGauche: () => nav.fermer(), titre: nomAffiche(a.jeu.nom) }
          : { gauche: 'retour', libelleGauche: 'Quitter : la partie reste en cours', surGauche: () => nav.fermer(), titre: nomAffiche(a.jeu.nom), menu: () => ouvrirMenuJeu(idPartie) }),
        tranche(),
        h('div', { class: 'sous-titre-jeu' }, titreManche, correction ? h('span', {}, 'Correction') : null, bascule.bloc),
        h('main', { class: 'feuille-score' }, teteDeFeuille(a.depart), tableau, totaux,
          h('div', { class: 'pp-legende' },
            h('span', {}, h('span', { class: 'pp-pari', 'aria-hidden': 'true' }), 'le pari'),
            h('span', {}, h('span', { class: 'pp-pli', 'aria-hidden': 'true' }), 'les plis gagnés'),
            controle)),
        pavePlis(a.taper),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: a.suivant }, 'Suivant'),
          bouton));
    },
  };
}

// Détail d'une partie passée : la feuille complète, en lecture seule.
export const detailWizard = (partie) => detailDePlis(partie, wizard, 'jeu-wizard');
