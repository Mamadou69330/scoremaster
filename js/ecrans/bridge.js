// Bridge : écran de comptage (maquette « Club » du 12 décembre 2026, acceptée par Yanis sans remarque) et détail
// d'une partie. La logique de score est dans js/jeux/bridge.js. Pas de pavé : le camp du déclarant, sa vulnérabilité,
// le contrat (niveau, puis couleur sur une carte), le contre, et les levées du déclarant entre deux boutons - et +.
import { h, icone, dire } from '../ui.js';
import { bridge, CAMPS_BRIDGE, COULEURS_DU_BRIDGE, nomContrat } from '../jeux/bridge.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteComptage, dessin, maintien } from './lot-c-commun.js';
import { atelierDeDonnes, teteDeScores, titreDeDonne, sousTitreDe, groupeDeJetons, cartoucheDeResultat, feuilleDeMarque, barreDeDonnes, detailDeDonnes } from './lot-e-commun.js';

// Les quatre couleurs, dessinées pour l'app (viewBox de 24). Elles servent aussi à Fliptown.
export const FORMES = {
  T: '<circle cx="12" cy="7.2" r="4.3"/><circle cx="6.9" cy="13.8" r="4.3"/><circle cx="17.1" cy="13.8" r="4.3"/><path d="M12 11c0 4.6-1.1 7.4-3.2 9.8h6.4C13.1 18.4 12 15.6 12 11z"/>',
  K: '<path d="M12 2.4l7.4 9.6-7.4 9.6L4.6 12z"/>',
  C: '<path d="M12 20.8C5.7 16.2 2.4 12.8 2.4 8.7A5 5 0 0 1 12 6.6a5 5 0 0 1 9.6 2.1c0 4.1-3.3 7.5-9.6 12.1z"/>',
  P: '<path d="M12 2.2C8 6.8 3.4 9.9 3.4 14a4.4 4.4 0 0 0 7.5 3.1c-.3 1.7-1 2.9-2.2 4.1h6.6c-1.2-1.2-1.9-2.4-2.2-4.1A4.4 4.4 0 0 0 20.6 14c0-4.1-4.6-7.2-8.6-11.8z"/>',
};
const NOMS_COULEURS = { T: 'Trèfle', K: 'Carreau', C: 'Cœur', P: 'Pique', SA: 'Sans-atout' };
const couleur = (c, taille = 22) => (c === 'SA' ? h('span', { class: 'br-sa' }, 'SA')
  : dessin(`<svg aria-hidden="true" class="br-forme br-${c}" width="${taille}" height="${taille}" viewBox="0 0 24 24">${FORMES[c]}</svg>`));
const enLettres = (n) => (n === 1 ? 'une' : String(n));

export function pageComptageBridge(idPartie, { correction = false } = {}) {
  const atelier = atelierDeDonnes(idPartie, bridge, { correction });
  const { depart, jeu } = atelier;
  const [a, b] = depart.participants;

  // Changer de niveau garde l'écart s'il reste possible (13 levées au plus, 0 au moins).
  const niveau = (n) => atelier.changer((d) => {
    d.niveau = n;
    const [min, max] = bridge.bornesEcart(n);
    d.ecart = Math.max(min, Math.min(max, d.ecart ?? 0));
  });
  function levees(delta) {
    const d = atelier.donne();
    if (!d.niveau) { dire('Choisis d’abord le niveau du contrat.'); return; }
    const [min, max] = bridge.bornesEcart(d.niveau);
    const suite = (d.ecart ?? 0) + delta;
    if (suite < min || suite > max) return;
    atelier.changer({ ecart: suite });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const tete = teteDeScores(atelier, { etiquettes: CAMPS_BRIDGE.map((c) => c.nom) });
      const titre = titreDeDonne(atelier, sousTitreDe(atelier));
      const declarant = groupeDeJetons({
        titre: 'Déclarant', classe: 'br-declarant',
        choix: [{ valeur: a.id, nom: CAMPS_BRIDGE[0].nom }, { valeur: b.id, nom: CAMPS_BRIDGE[1].nom }],
        lire: () => atelier.donne().declarant, surChoix: (valeur) => atelier.changer({ declarant: valeur }),
      });
      const vulnerable = groupeDeJetons({
        titre: 'Vulnérable', classe: 'br-vulnerable',
        choix: [{ valeur: false, nom: 'Non' }, { valeur: true, nom: 'Oui' }],
        lire: () => Boolean(atelier.donne().vulnerable), surChoix: (valeur) => atelier.changer({ vulnerable: valeur }),
      });
      const niveaux = groupeDeJetons({
        titre: 'Contrat', note: ' ', classe: 'br-niveaux',
        choix: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ valeur: n, nom: String(n), libelle: `Niveau ${n}` })),
        lire: () => atelier.donne().niveau, surChoix: niveau,
      });
      const couleurs = groupeDeJetons({
        classe: 'br-couleurs',
        choix: COULEURS_DU_BRIDGE.map((c) => ({ valeur: c, contenu: couleur(c), libelle: NOMS_COULEURS[c] })),
        lire: () => atelier.donne().couleur, surChoix: (valeur) => atelier.changer({ couleur: valeur }),
      });
      const contre = groupeDeJetons({
        titre: 'Contre', classe: 'br-contre',
        choix: [{ valeur: 0, nom: 'Non' }, { valeur: 1, nom: 'X', libelle: 'Contré' }, { valeur: 2, nom: 'XX', libelle: 'Surcontré' }],
        lire: () => atelier.donne().contre ?? 0, surChoix: (valeur) => atelier.changer({ contre: valeur }),
      });
      const nb = h('span', { class: 'br-nb' });
      const issue = h('span', { class: 'br-issue' });
      const moins = maintien(h('button', { class: 'br-pas', type: 'button', 'aria-label': 'Une levée de moins' }, icone('moins', 22, 2.4)), () => levees(-1));
      const plus = maintien(h('button', { class: 'br-pas', type: 'button', 'aria-label': 'Une levée de plus' }, icone('plus', 22, 2.4)), () => levees(1));
      const resultat = cartoucheDeResultat(atelier);
      const feuille = feuilleDeMarque(atelier, { colonnes: CAMPS_BRIDGE.map((c) => c.court) });
      const barre = barreDeDonnes(atelier);

      atelier.brancher(() => {
        const d = atelier.donne();
        tete.peindre(); titre.peindre(); declarant.peindre(); vulnerable.peindre(); couleurs.peindre(); contre.peindre(); resultat.peindre(); feuille.peindre(); barre.peindre();
        niveaux.peindre(d.niveau && d.couleur ? nomContrat(d.niveau, d.couleur) : '');
        const faites = bridge.levees(d);
        const ecart = d.ecart ?? 0;
        nb.textContent = faites === null ? 'Levées' : `${faites} levée${faites > 1 ? 's' : ''}`;
        issue.textContent = faites === null ? 'choisis le niveau' : ecart > 0 ? `${enLettres(ecart)} de mieux` : ecart < 0 ? `chute de ${-ecart}` : 'juste fait';
        issue.classList.toggle('chute', faites !== null && ecart < 0);
      });
      atelier.repeindre();

      return h('div', { class: 'ecran-fixe jeu-donnes jeu-bridge' },
        enteteComptage(jeu, idPartie, correction),
        tete.bloc, titre.bloc,
        h('main', { class: 'le-corps' },
          h('div', { class: 'br-duo br-qui' }, declarant.bloc, vulnerable.bloc),
          niveaux.bloc, couleurs.bloc,
          h('div', { class: 'br-duo br-issue-duo' }, contre.bloc,
            h('section', { class: 'le-groupe' }, h('div', { class: 'le-legende' }, h('span', {}, 'Levées du déclarant')),
              h('div', { class: 'br-levees' }, moins, h('span', { class: 'br-compte' }, nb, issue), plus))),
          resultat.bloc, feuille.bloc),
        barre.bloc);
    },
  };
}

// Détail d'une partie passée : une ligne par donne (camp du déclarant, contrat, issue), les points de chaque camp.
export const detailBridge = (partie) => detailDeDonnes(partie, bridge, { classe: 'jeu-bridge' });
