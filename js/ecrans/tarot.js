// Tarot : écran de comptage (maquettes « Atouts » du 12 décembre 2026, acceptées par Yanis sans remarque) et détail
// d'une partie. La logique de score est dans js/jeux/tarot.js. Deux temps : le contrat (preneur, joueur appelé à cinq,
// contrat), puis le décompte (bouts, points du preneur au pavé, primes à toucher pour les faire tourner).
import { h, pastille } from '../ui.js';
import { tarot, CONTRATS_TAROT, CHELEMS, POINTS_DU_JEU, ATOUTS_POIGNEE } from '../jeux/tarot.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteComptage } from './lot-c-commun.js';
import { atelierDeDonnes, teteDeScores, titreDeDonne, sousTitreDe, basculeDeTemps, groupeDeJetons, cartoucheDeResultat, feuilleDeMarque, champAuPave,
  paveDeDonnes, barreDeDonnes, detailDeDonnes, nombre } from './lot-e-commun.js';

const ARTICLES = { prise: 'une prise', garde: 'une garde', sans: 'une garde sans le chien', contre: 'une garde contre le chien' };

export function pageComptageTarot(idPartie, { correction = false } = {}) {
  const atelier = atelierDeDonnes(idPartie, tarot, { correction, deuxTemps: true });
  const { depot, depart, jeu, nom, ids } = atelier;
  const aCinq = ids.length === 5;
  const demi = ids.length !== 4;
  const decompte = () => atelier.vue.temps === 2;
  const champ = champAuPave(atelier, { libelle: 'Ses points', champ: 'points', max: POINTS_DU_JEU, demi, actif: decompte });
  const joueur = (p) => depot.joueur(p.joueurs[0]);
  const initiale = (p) => (joueur(p)?.nom ?? '?').trim().charAt(0).toUpperCase();

  // Les trois primes : un toucher passe à la valeur suivante.
  const atouts = ATOUTS_POIGNEE[ids.length];
  const PRIMES = [
    { champ: 'petit', nom: 'Petit au bout', valeurs: [null, 'attaque', 'defense'], textes: ['Non', 'Preneur', 'Défense'] },
    { champ: 'poignee', nom: 'Poignée', valeurs: [null, 'simple', 'double', 'triple'], textes: ['Non', `Simple (${atouts[0]})`, `Double (${atouts[1]})`, `Triple (${atouts[2]})`] },
    { champ: 'chelem', nom: 'Chelem', valeurs: [null, ...Object.keys(CHELEMS)], textes: ['Non', ...Object.values(CHELEMS).map((c) => c.nom)] },
  ];

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { champ.clavier.debrancher(); },
    rendre() {
      champ.clavier.brancher();
      const tete = teteDeScores(atelier, { signes: true });
      const titre = titreDeDonne(atelier, sousTitreDe(atelier));
      const bascule = basculeDeTemps(atelier, ['Contrat', 'Décompte']);
      const jetonJoueur = (p) => ({ valeur: p.id, libelle: nom(p.id), contenu: h('span', { class: 'ta-joueur' }, aCinq ? null : pastille(joueur(p), 20), h('span', { class: 'ell' }, nom(p.id))) });
      const preneur = groupeDeJetons({
        titre: 'Preneur', classe: 'ta-preneur', choix: depart.participants.map(jetonJoueur),
        lire: () => atelier.donne().preneur,
        surChoix: (valeur) => atelier.changer((d) => { d.preneur = valeur; if (d.appele === valeur) d.appele = null; }),
      });
      const appele = aCinq ? groupeDeJetons({
        titre: 'Appelé', note: 'Le partenaire du preneur', classe: 'ta-appele',
        choix: [...depart.participants.map(jetonJoueur), { valeur: 'seul', nom: 'Seul' }],
        lire: () => atelier.donne().appele, surChoix: (valeur) => { if (valeur !== atelier.donne().preneur) atelier.changer({ appele: valeur }); },
      }) : null;
      const contrat = groupeDeJetons({
        titre: 'Contrat', classe: 'ta-contrat', colonnes: 2,
        choix: Object.entries(CONTRATS_TAROT).map(([cle, c]) => ({ valeur: cle, nom: c.nom, precision: `points × ${c.fois}` })),
        lire: () => atelier.donne().contrat, surChoix: (valeur) => atelier.changer({ contrat: valeur }),
      });
      const feuille = feuilleDeMarque(atelier, { colonnes: depart.participants.map(initiale), signes: true });
      const rappel = h('p', { class: 'le-rappel' });
      const bouts = groupeDeJetons({
        titre: 'Bouts du preneur', classe: 'ta-bouts',
        choix: [0, 1, 2, 3].map((n) => ({ valeur: n, nom: String(n), libelle: `${n} bout${n > 1 ? 's' : ''}` })),
        lire: () => atelier.donne().bouts, surChoix: (valeur) => atelier.changer({ bouts: valeur }),
      });
      const primes = PRIMES.map((prime) => {
        const valeur = h('span', { class: 'ta-prime-valeur' });
        const bouton = h('button', { class: 'ta-prime', type: 'button', onclick: () => atelier.changer((d) => {
          d[prime.champ] = prime.valeurs[(prime.valeurs.indexOf(d[prime.champ] ?? null) + 1) % prime.valeurs.length];
        }) }, h('span', { class: 'ta-prime-nom' }, prime.nom), valeur);
        return { prime, bouton, valeur };
      });
      const resultat = cartoucheDeResultat(atelier);
      const pave = paveDeDonnes(champ.taper, { demi });
      const barre = barreDeDonnes(atelier);
      const temps1 = h('div', { class: 'le-temps' }, preneur.bloc, appele?.bloc ?? null, contrat.bloc, feuille.bloc);
      const temps2 = h('div', { class: 'le-temps' }, rappel,
        h('div', { class: 'ta-duo' }, bouts.bloc, h('div', { class: 'ta-points' }, champ.bloc)),
        h('section', { class: 'le-groupe' }, h('div', { class: 'le-legende' }, h('span', {}, 'Primes'), h('span', { class: 'le-note' }, 'Touche pour changer')),
          h('div', { class: 'ta-primes' }, primes.map((x) => x.bouton))),
        resultat.bloc, h('div', { class: 'le-vide' }));

      atelier.brancher(() => {
        const d = atelier.donne();
        tete.peindre(); titre.peindre(); bascule.peindre(); barre.peindre();
        temps1.hidden = decompte();
        temps2.hidden = !decompte();
        pave.hidden = !decompte();
        preneur.peindre(); contrat.peindre(); feuille.peindre(); bouts.peindre(); resultat.peindre();
        if (appele) {
          appele.peindre();
          appele.boutons.forEach((b, i) => { b.disabled = depart.participants[i]?.id === d.preneur && Boolean(d.preneur); });
        }
        const c = CONTRATS_TAROT[d.contrat];
        rappel.replaceChildren(h('b', {}, d.preneur ? nom(d.preneur) : 'Le preneur'), ' prend ', h('b', {}, ARTICLES[d.contrat] ?? 'un contrat'), c ? ` (points × ${c.fois})` : '',
          aCinq && d.appele ? (d.appele === 'seul' ? ', seul' : `, avec ${nom(d.appele)}`) : '');
        const aFaire = tarot.aFaire(d);
        champ.peindre(aFaire === null ? `Sur ${POINTS_DU_JEU} points` : `${aFaire} à faire`);
        for (const { prime, bouton, valeur } of primes) {
          const i = Math.max(0, prime.valeurs.indexOf(d[prime.champ] ?? null));
          valeur.textContent = prime.textes[i];
          bouton.classList.toggle('active', i > 0);
          bouton.setAttribute('aria-label', `${prime.nom} : ${prime.textes[i]}. Toucher pour changer`);
        }
      }, () => champ.commencer());
      atelier.repeindre();

      return h('div', { class: `ecran-fixe jeu-donnes jeu-tarot${aCinq ? ' a-cinq' : ''}` },
        enteteComptage(jeu, idPartie, correction),
        tete.bloc, titre.bloc, bascule.bloc,
        h('main', { class: 'le-corps' }, temps1, temps2),
        pave,
        barre.bloc);
    },
  };
}

// Détail d'une partie passée : une ligne par donne (contrat, preneur, chute), les points de chaque joueur.
export const detailTarot = (partie) => detailDeDonnes(partie, tarot, { classe: 'jeu-tarot', signes: true, totauxSignes: true });
