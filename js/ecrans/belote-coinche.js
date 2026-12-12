// Belote et Coinche : écrans de comptage (maquettes « Comptoir » du 12 décembre 2026, acceptées par Yanis sans
// remarque) et détail d'une partie. La logique de score est dans js/jeux/belote-coinche.js.
// Belote : un seul écran (preneurs, points des preneurs au pavé, capot, belote). Coinche : deux temps, l'enchère
// (preneurs, contrat, coinche) puis le décompte ; au premier temps, la place libre montre la feuille de marque.
import { app } from '../contexte.js';
import { h } from '../ui.js';
import { beloteCoinche, CONTRATS_COINCHE, POINTS_DONNE } from '../jeux/belote-coinche.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteComptage } from './lot-c-commun.js';
import { atelierDeDonnes, teteDeScores, titreDeDonne, sousTitreDe, basculeDeTemps, groupeDeJetons, cartoucheDeResultat, feuilleDeMarque, champAuPave,
  paveDeDonnes, barreDeDonnes, detailDeDonnes, sigle, nombre } from './lot-e-commun.js';

const MOTS_COINCHE = ['pas de coinche', 'coinché', 'surcoinché'];

export function pageComptageBelote(idPartie, { correction = false } = {}) {
  const coinche = beloteCoinche.coinche(app.depot.partie(idPartie)?.detail);
  const atelier = atelierDeDonnes(idPartie, beloteCoinche, { correction, deuxTemps: coinche });
  const { depart, jeu, nom } = atelier;
  const [a, b] = depart.participants;
  const decompte = () => !coinche || atelier.vue.temps === 2;
  const champ = champAuPave(atelier, { libelle: 'Points des preneurs', champ: 'points', max: POINTS_DONNE, actif: () => decompte() && !atelier.donne().capot });

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { champ.clavier.debrancher(); },
    rendre() {
      champ.clavier.brancher();
      const tete = teteDeScores(atelier);
      const titre = titreDeDonne(atelier, sousTitreDe(atelier));
      const bascule = coinche ? basculeDeTemps(atelier, ['Enchère', 'Décompte']) : null;
      const equipes = [{ valeur: a.id, nom: nom(a.id) }, { valeur: b.id, nom: nom(b.id) }];
      const preneurs = groupeDeJetons({ titre: 'Preneurs', classe: 'bc-preneurs', choix: equipes, lire: () => atelier.donne().preneurs, surChoix: (valeur) => atelier.changer({ preneurs: valeur }) });
      const contrat = groupeDeJetons({
        titre: 'Contrat', classe: 'bc-contrat', colonnes: 5,
        choix: CONTRATS_COINCHE.map((c) => ({ valeur: c, nom: c === 'capot' ? 'Capot' : String(c) })),
        lire: () => atelier.donne().contrat, surChoix: (valeur) => atelier.changer({ contrat: valeur }),
      });
      const contre = groupeDeJetons({
        titre: 'Coinche', note: 'Points doublés, ou quadruplés', classe: 'bc-coinche',
        choix: [{ valeur: 0, nom: 'Non' }, { valeur: 1, nom: 'Coinché' }, { valeur: 2, nom: 'Surcoinché' }],
        lire: () => atelier.donne().coinche ?? 0, surChoix: (valeur) => atelier.changer({ coinche: valeur }),
      });
      const feuille = feuilleDeMarque(atelier, { colonnes: [sigle(a), sigle(b)] });
      const rappel = h('p', { class: 'le-rappel' });
      const capot = h('button', { class: 'le-jeton', type: 'button', 'aria-pressed': 'false', onclick: () => atelier.changer((d) => { d.capot = !d.capot; }) }, 'Capot');
      const belote = groupeDeJetons({
        titre: 'Belote et rebelote', note: '20 points', classe: 'bc-belote',
        choix: [{ valeur: null, nom: 'Personne' }, ...equipes],
        lire: () => atelier.donne().belote ?? null, surChoix: (valeur) => atelier.changer({ belote: valeur }),
      });
      const resultat = cartoucheDeResultat(atelier);
      const pave = paveDeDonnes(champ.taper);
      const barre = barreDeDonnes(atelier);
      const enchere = h('div', { class: 'le-temps' }, preneurs.bloc, contrat.bloc, contre.bloc, feuille.bloc);
      const compte = h('div', { class: 'le-temps' }, coinche ? rappel : preneurs.bloc, h('div', { class: 'bc-points' }, champ.bloc, capot), belote.bloc, resultat.bloc, h('div', { class: 'le-vide' }));

      atelier.brancher(() => {
        const d = atelier.donne();
        tete.peindre(); titre.peindre(); bascule?.peindre(); barre.peindre();
        enchere.hidden = decompte();
        compte.hidden = !decompte();
        pave.hidden = !decompte();
        preneurs.peindre();
        if (coinche) {
          contrat.peindre(); contre.peindre(); feuille.peindre();
          rappel.replaceChildren(h('b', {}, d.preneurs ? nom(d.preneurs) : 'Les preneurs'), d.contrat === 'capot' ? ' ont demandé le ' : ' ont demandé ',
            h('b', {}, d.contrat === 'capot' ? 'capot' : String(d.contrat ?? '')), ` (${MOTS_COINCHE[d.coinche ?? 0]})`);
        }
        capot.setAttribute('aria-pressed', String(Boolean(d.capot)));
        champ.peindre(d.capot ? 'Tous les plis' : nombre(d.points) ? `Défense : ${POINTS_DONNE - d.points}` : `Sur ${POINTS_DONNE} points`, { eteint: Boolean(d.capot) });
        belote.peindre(); resultat.peindre();
      }, () => champ.commencer());
      atelier.repeindre();

      return h('div', { class: `ecran-fixe jeu-donnes jeu-belote${coinche ? ' jeu-coinche' : ''}` },
        enteteComptage({ ...jeu, nom: coinche ? 'Coinche' : 'Belote' }, idPartie, correction),
        tete.bloc, titre.bloc, bascule?.bloc ?? null,
        h('main', { class: 'le-corps' }, coinche ? enchere : null, compte),
        pave,
        barre.bloc);
    },
  };
}

// Détail d'une partie passée : une ligne par donne (qui a pris, à quel contrat), les points de chaque équipe.
export const detailBelote = (partie) => detailDeDonnes(partie, beloteCoinche, { classe: 'jeu-belote' });
