// Mille Bornes : écran de comptage (maquette « Nationale » du 12 décembre 2026, acceptée par Yanis : « continue »)
// et détail d'une partie. La logique de score est dans js/jeux/mille-bornes.js. Pas de pavé : camp par camp, on
// touche les cartes de bornes posées, les bottes (posée, puis coup-fourré) et les primes du voyage.
import { h, dire } from '../ui.js';
import { milleBornes, VOYAGE, CARTES_BORNES, BOTTES, PRIMES } from '../jeux/mille-bornes.js';
import { de } from '../jeux/donnes.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteComptage, copie } from './lot-c-commun.js';
import { atelierDeDonnes, titreDeDonne, sousTitreDe, barreDeDonnes, detailDeDonnes } from './lot-e-commun.js';
import { teteDeJoueurs, cartoucheDeJoueur, compteur, ecrireCompteur } from './lot-f-commun.js';

const DEUX_CENTS = 200;
const MAX_DEUX_CENTS = 2; // la règle ne laisse poser que deux cartes de 200 bornes par manche
const RESERVEES = ['sans200', 'capot', 'couronnement']; // primes du camp qui termine son voyage
const ETATS = { non: 'non', posee: 'posée', coup: 'coup-fourré' };
const SUITE = { non: 'posee', posee: 'coup', coup: 'non' };

export function pageComptageMilleBornes(idPartie, { correction = false } = {}) {
  const atelier = atelierDeDonnes(idPartie, milleBornes, { correction });
  const { jeu, ids, nom } = atelier;
  let qui = ids[0];
  const camp = (id = qui) => milleBornes.campDe(atelier.donne(), id);
  // Retouche le camp en cours de saisie, puis enregistre.
  const retoucher = (fonction) => atelier.changer((d) => {
    const c = { bornes: 0, cartes: {}, bottes: {}, primes: {}, ...copie(d.camps?.[qui]) };
    fonction(c);
    d.camps = { ...(d.camps ?? {}), [qui]: c };
  });

  function poser(km) {
    const c = camp();
    if ((c.bornes ?? 0) + km > VOYAGE) { dire(`Un voyage fait ${VOYAGE} bornes au plus.`); return; }
    if (km === DEUX_CENTS && (c.cartes?.[km] ?? 0) >= MAX_DEUX_CENTS) { dire('Deux cartes de 200 bornes au plus par manche.'); return; }
    if (km === DEUX_CENTS && c.primes?.sans200) { dire(`« ${PRIMES.sans200.nom} » est coché pour ${nom(qui)} : décoche-le d’abord.`); return; }
    retoucher((x) => { x.bornes += km; x.cartes[km] = (x.cartes[km] ?? 0) + 1; });
  }
  const fixer = (bornes) => retoucher((x) => { x.bornes = bornes; x.cartes = {}; });
  function botte(cle) {
    const porteur = milleBornes.porteur(atelier.donne(), cle);
    if (porteur && porteur !== qui) { dire(`« ${BOTTES[cle]} » est chez ${nom(porteur)} : il n’y en a qu’une dans le jeu.`); return; }
    retoucher((x) => { x.bottes[cle] = SUITE[x.bottes[cle] ?? 'non'] ?? 'posee'; });
  }
  function prime(cle) {
    const c = camp();
    const cochee = Boolean(c.primes?.[cle]);
    if (!cochee && cle === 'voyage') {
      const arrive = ids.find((id) => id !== qui && camp(id).primes?.voyage);
      if (arrive) { dire(`${nom(arrive)} a déjà terminé son voyage : un seul camp le termine dans une manche.`); return; }
    }
    if (!cochee && RESERVEES.includes(cle) && !c.primes?.voyage) { dire(`« ${PRIMES[cle].nom} » va au camp qui termine son voyage : coche d’abord « ${PRIMES.voyage.nom} ».`); return; }
    if (!cochee && cle === 'sans200' && c.cartes?.[DEUX_CENTS]) { dire(`Des cartes de 200 bornes sont comptées pour ${nom(qui)}.`); return; }
    retoucher((x) => {
      if (cochee) delete x.primes[cle]; else x.primes[cle] = true;
      // Sans voyage terminé, les primes qui en dépendent tombent.
      if (cochee && cle === 'voyage') for (const reservee of RESERVEES) delete x.primes[reservee];
    });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const tete = teteDeJoueurs(atelier, {
        choisi: () => qui, surChoix: (id) => { qui = id; atelier.repeindre(); },
        manche: (id) => { const total = milleBornes.compte(atelier.donne(), id, ids).total; return total ? `+${total}` : ''; },
      });
      const titre = titreDeDonne(atelier, sousTitreDe(atelier));
      const legendes = { bornes: h('span', {}), bottes: h('span', {}) };
      const total = h('span', { class: 'mb-total num' });
      const borne = h('div', { class: 'mb-borne', role: 'status' }, h('span', { class: 'mb-chapeau' }), total, h('span', { class: 'mb-unite' }, 'bornes'));
      const cartes = CARTES_BORNES.map((km, i) => {
        const compte = compteur();
        const bouton = h('button', { class: `mb-carte c${i}`, type: 'button', onclick: () => poser(km) }, h('span', { class: 'mb-km num' }, String(km)), h('span', { class: 'mb-sous' }, 'km'), compte);
        return { km, bouton, compte };
      });
      const bottes = Object.entries(BOTTES).map(([cle, libelle]) => {
        const etat = h('small', {});
        const bouton = h('button', { class: 'mb-botte', type: 'button', onclick: () => botte(cle) }, h('span', { class: 'mb-botte-nom' }, libelle), etat);
        return { cle, libelle, bouton, etat };
      });
      const primes = Object.entries(PRIMES).map(([cle, p]) => ({
        cle, bouton: h('button', { class: 'le-jeton mb-prime', type: 'button', 'aria-pressed': 'false', onclick: () => prime(cle) }, h('span', { class: 'ell le-nom' }, p.nom), h('small', {}, `+${p.points}`)),
      }));
      const quatre = h('button', { class: 'le-jeton mb-prime mb-auto', type: 'button', 'aria-pressed': 'false', 'aria-label': 'Quatre bottes : 300 points, comptés automatiquement',
        onclick: () => dire('Automatique : 300 points de plus quand les quatre bottes sont dans le même camp.') }, h('span', { class: 'ell le-nom' }, 'Quatre bottes'), h('small', {}, '+300, automatique'));
      const resultat = cartoucheDeJoueur();
      const barre = barreDeDonnes(atelier);

      atelier.brancher(() => {
        const d = atelier.donne();
        const c = camp();
        const compte = milleBornes.compte(d, qui, ids);
        tete.peindre(); titre.peindre(); barre.peindre();
        legendes.bornes.textContent = `Bornes ${de(nom(qui))}`;
        legendes.bottes.textContent = `Bottes ${de(nom(qui))}`;
        total.textContent = String(c.bornes ?? 0);
        borne.setAttribute('aria-label', `${c.bornes ?? 0} bornes pour ${nom(qui)}`);
        for (const carte of cartes) {
          const fois = c.cartes?.[carte.km] ?? 0;
          ecrireCompteur(carte.compte, fois ? `×${fois}` : '');
          carte.bouton.setAttribute('aria-label', `Ajouter une carte de ${carte.km} bornes${fois ? `, déjà ${fois}` : ''}`);
        }
        for (const b of bottes) {
          const porteur = milleBornes.porteur(d, b.cle);
          const ailleurs = porteur && porteur !== qui;
          const etat = ailleurs ? 'ailleurs' : ['posee', 'coup'].includes(c.bottes?.[b.cle]) ? c.bottes[b.cle] : 'non';
          b.bouton.dataset.etat = etat;
          b.etat.textContent = ailleurs ? `chez ${nom(porteur)}` : ETATS[etat];
          b.bouton.setAttribute('aria-label', `${b.libelle} : ${ailleurs ? `chez ${nom(porteur)}` : ETATS[etat]}`);
        }
        for (const p of primes) p.bouton.setAttribute('aria-pressed', String(Boolean(c.primes?.[p.cle])));
        quatre.setAttribute('aria-pressed', String(compte.bottes === 4));
        resultat.ecrire({
          titre: `Manche ${de(nom(qui))} : ${compte.total} point${compte.total > 1 ? 's' : ''}`,
          lignes: [compte.parts.map(([v, libelle]) => `${v} ${libelle}`).join(' + ')],
          manque: atelier.manqueA(),
        });
      }, () => { qui = ids[0]; });
      atelier.repeindre();

      return h('div', { class: 'ecran-fixe jeu-donnes jeu-mille-bornes' },
        enteteComptage(jeu, idPartie, correction),
        tete.bloc, titre.bloc,
        h('main', { class: 'le-corps' },
          h('div', { class: 'le-legende' }, legendes.bornes, h('span', { class: 'le-note' }, '1 point par borne')),
          h('div', { class: 'mb-bornes' }, borne, h('div', { class: 'mb-cartes' }, cartes.map((c) => c.bouton))),
          h('div', { class: 'lf-outils mb-outils' },
            h('button', { class: 'le-jeton', type: 'button', onclick: () => fixer(0) }, 'Remettre à zéro'),
            h('button', { class: 'le-jeton num', type: 'button', 'aria-label': '700 bornes : voyage court', onclick: () => fixer(700) }, '700'),
            h('button', { class: 'le-jeton num', type: 'button', 'aria-label': '1000 bornes : voyage complet', onclick: () => fixer(VOYAGE) }, '1000')),
          h('div', { class: 'le-legende' }, legendes.bottes, h('span', { class: 'le-note' }, '100 points, 400 en coup-fourré')),
          h('div', { class: 'mb-bottes' }, bottes.map((b) => b.bouton)),
          h('div', { class: 'le-legende' }, h('span', {}, 'Primes du voyage'), h('span', { class: 'le-note' }, 'Pour qui termine son voyage')),
          h('div', { class: 'le-jetons mb-primes', style: { '--colonnes': '3' } }, primes.map((p) => p.bouton), quatre),
          resultat.bloc),
        barre.bloc);
    },
  };
}

// Détail d'une partie passée : une ligne par manche (qui a terminé son voyage), les points de chaque camp, les totaux.
export const detailMilleBornes = (partie) => detailDeDonnes(partie, milleBornes, { classe: 'jeu-mille-bornes' });
