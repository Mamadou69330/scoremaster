// Ce que partagent les écrans du lot F de l'étape 7 (Mille Bornes, Rummikub, Sushi Go! et Sushi Go Party!) : jeux
// marqués manche par manche, où l'on saisit ce qu'a fait chaque joueur l'un après l'autre. L'atelier d'une partie,
// le titre de manche et la barre du bas viennent du lot E (js/ecrans/lot-e-commun.js).
import { h, pastilles, barre } from '../ui.js';
import { nombre, signe, moins } from '../jeux/donnes.js';

// Tête de joueurs à toucher : une tuile par participant, son total, les points de la manche regardée, sa jauge
// vers le seuil. Le joueur dont on saisit la manche est cerclé ; le total du meneur est en couleur.
// « choisi() » rend le participant en cours de saisie ; « surChoix(id) » le change ; « manche(id) » rend le texte
// écrit sous le total (les points de la manche), ou une chaîne vide. « bas » : le plus petit total mène.
export function teteDeJoueurs(atelier, { choisi, surChoix, signes = false, manche = null, bas = false }) {
  const nb = atelier.depart.participants.length;
  const tuiles = atelier.depart.participants.map((p) => {
    const total = h('span', { class: 'le-total num' });
    const plus = manche ? h('span', { class: 'lf-manche num' }) : null;
    const jauge = nombre(atelier.seuil) ? h('span', { class: 'le-jauge' }) : null;
    const tuile = h('button', { class: 'le-tuile lf-tuile', type: 'button', 'aria-pressed': 'false', onclick: () => surChoix(p.id) },
      h('span', { class: 'le-qui' }, pastilles(p, 20), h('span', { class: 'ell' }, atelier.nom(p.id))), total, plus, jauge);
    return { id: p.id, tuile, total, plus, jauge };
  });
  // Au-delà de cinq joueurs (Sushi Go Party! va jusqu'à huit), les tuiles se rangent sur deux lignes.
  const colonnes = nb <= 5 ? nb : Math.ceil(nb / 2);
  const bloc = h('div', { class: `le-tete joueurs lf-tete${nb > 5 ? ' deux-rangs' : ''}`, role: 'group', 'aria-label': 'Joueur dont on saisit la manche', style: { '--nb': String(colonnes) } }, tuiles.map((t) => t.tuile));
  return {
    bloc,
    peindre() {
      const sommes = atelier.totaux();
      const max = (bas ? Math.min : Math.max)(...Object.values(sommes));
      const seul = Object.values(sommes).filter((v) => v === max).length === 1;
      for (const t of tuiles) {
        const ecrit = signes && sommes[t.id] ? signe(sommes[t.id]) : moins(sommes[t.id]);
        const saisie = choisi() === t.id;
        t.total.textContent = ecrit;
        t.tuile.classList.toggle('meneur', seul && sommes[t.id] === max && atelier.validees() > 0);
        t.tuile.setAttribute('aria-pressed', String(saisie));
        t.tuile.setAttribute('aria-label', `${atelier.nom(t.id)} : ${ecrit} points${saisie ? ', saisie en cours' : ''}`);
        if (t.plus) t.plus.textContent = manche(t.id) || ' ';
        if (t.jauge) t.jauge.replaceChildren(barre(sommes[t.id] / atelier.seuil));
      }
    },
  };
}

// Cartouche d'un joueur : le calcul de sa manche en toutes lettres, et, dessous, ce qui manque encore à la manche.
export function cartoucheDeJoueur() {
  const titre = h('p', { class: 'le-resultat-titre' });
  const lignes = h('div', { class: 'le-resultat-lignes' });
  const manque = h('p', { class: 'lf-manque' });
  return {
    bloc: h('section', { class: 'le-resultat', 'aria-live': 'polite' }, titre, lignes, manque),
    ecrire({ titre: texte, lignes: suite = [], manque: reste = null }) {
      titre.textContent = texte;
      lignes.replaceChildren(...suite.filter(Boolean).map((l) => h('p', {}, l)));
      manque.textContent = reste ?? '';
      manque.hidden = !reste;
    },
  };
}

// Pastille de compte posée au coin d'une carte ou d'une tuile (« ×2 », « 3 », « 1er »).
export const compteur = () => h('span', { class: 'lf-compte num', hidden: true });
export function ecrireCompteur(el, texte) {
  el.hidden = !texte;
  el.textContent = texte || '';
}
