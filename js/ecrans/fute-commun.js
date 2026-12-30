// Ce que partagent les écrans de Vraiment Très Futé ! et de Clever Cubed (étape 12) : la « Feuille noire » de
// Très Futé ! (maquette acceptée par Yanis le 12 décembre 2026, classes « tf- » de css/jeux.css), les manches et leur
// prime, trois pistes d'actions, les onglets de joueurs, le bandeau du bas, « Annuler », la fin de partie et le détail.
// Chaque jeu apporte ses zones et ce que son bandeau propose (js/ecrans/vraiment-tres-fute.js, clever-cubed.js).
// La logique commune est dans js/jeux/fute-commun.js. Chaque joueur coche sa feuille : le téléphone passe de main en main.
import { app, jeuDe } from '../contexte.js';
import { h, icone, dire } from '../ui.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, croix, de, terminerAvantLaFin } from './lot-b-commun.js';
import { preparerFete } from './fete.js';

export { croix, de };

// Une prime, dessinée pour l'app : relance (flèches), retour (un dé qui revient), joker (un dé à point d'interrogation),
// dé en plus, renard, ou le « ? » de la couleur de sa zone (noir : la zone de son choix).
const DESSINS = {
  relance: '<svg aria-hidden="true" class="trace" viewBox="0 0 24 24" stroke-width="2.6"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3 M19.8 3.8v4.4h-4.4"/></svg>',
  retour: '<svg aria-hidden="true" viewBox="0 0 24 24"><rect class="fu-de" x="10.5" y="10.5" width="11.5" height="11.5" rx="2.6"/><path class="fu-fleche" d="M13.5 6.2H8.4a4.6 4.6 0 0 0-4.6 4.6v3.4 M10.6 2.8l3.3 3.4-3.3 3.4"/></svg>',
  joker: '<svg aria-hidden="true" viewBox="0 0 24 24"><rect class="fu-de" x="3" y="3" width="18" height="18" rx="4.4"/><path class="fu-point" d="M9.2 9.4a2.9 2.9 0 1 1 4.3 2.5c-.9.5-1.5 1.1-1.5 2.2"/><circle class="fu-rond" cx="12" cy="17.3" r="1.25"/></svg>',
  renard: '<svg aria-hidden="true" viewBox="0 0 24 24"><path class="tf-poil" d="M2.5 3.5l6 3.2h7l6-3.2-1.6 9.3L12 21.5 4.1 12.8z"/><path class="tf-yeux" d="M8.2 11.2l2 1.2 M15.8 11.2l-2 1.2"/><circle class="tf-truffe" cx="12" cy="17.6" r="1.4"/></svg>',
};
export function fabriqueDePrimes(noms) {
  return function prime(genre, { gagnee = false, perdue = false } = {}) {
    const zone = genre[0] === '?' && genre !== '?noir' ? genre.slice(1) : null;
    const contenu = DESSINS[genre] ? dessin(DESSINS[genre]) : genre === 'plus' ? '+1' : '?';
    return h('span', { class: `tf-prime${gagnee ? ' gagnee' : ''}${perdue ? ' perdue' : ''}`, 'data-genre': zone ? '?' : genre, 'data-zone': zone, role: 'img',
      'aria-label': `Prime : ${noms[genre]}${gagnee ? ' (gagnée)' : perdue ? ' (perdue)' : ''}` }, contenu);
  };
}
const majuscule = (texte) => texte[0].toUpperCase() + texte.slice(1);
// Un nombre écrit pour l'écran : le signe moins typographique (le vert de Vraiment Très Futé ! peut être négatif).
const ecrit = (n) => String(n).replace('-', '−');

// « regle » : { module, classe, noms (les primes en toutes lettres), nomsZones: { jaune: 'Jaune' }, courts: { '?jaune': 'jaune' },
//   pistes: [{ nom, genre, pluriel, vide, etiquettes? }], invite, corps(o) : les zones, bandeau(o) : le bandeau du bas quand
//   une rangée est choisie (ou null) }. « o » : la feuille du joueur affiché et les gestes (voir « outils » plus bas).
export function pageFeuilleFutee(idPartie, { correction = false } = {}, regle) {
  const { module } = regle;
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const prime = fabriqueDePrimes(regle.noms);
  let detail = { ...module.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nbManches = module.nbManches(depart);
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0], zone: null, choix: {} }; // « zone » : la rangée choisie ; « choix » : ce que le bandeau retient (un mode, un côté)
  let peindre = () => {};
  let montrer = () => {};   // garde la rangée choisie à l'écran quand le bandeau du bas grandit

  const phrasePrimes = (genres) => `${genres.length > 1 ? 'Primes' : 'Prime'} : ${genres.map((g) => regle.noms[g]).join(', ')}.`;
  function choisir(id) { Object.assign(vue, { id, zone: null }); peindre(); }
  function prendre(zone) { vue.zone = vue.zone === zone ? null : zone; peindre(); montrer(); }

  async function appliquer(suite) {
    coups.noter(detail);
    detail = suite;
    peindre();
    await enregistrer();
  }
  // Inscrit une marque ; « garder » laisse la rangée choisie (pour enchaîner dans la même zone).
  function marquer(coup, { garder = false } = {}) {
    const suite = module.marquer(detail, vue.id, coup);
    if (!suite) return false;
    if (!garder) vue.zone = null;
    appliquer(suite.detail);
    montrer();
    if (suite.primes.length) dire(phrasePrimes(suite.primes));
    return true;
  }
  function retirer(coup, pas = 1) {
    let suite = detail;
    for (let i = 0; i < pas && suite; i += 1) suite = module.retirer(suite, vue.id, coup);
    if (suite) appliquer(suite);
    return Boolean(suite);
  }
  function jouer(piste) {
    const suite = module.utiliser(detail, vue.id, piste.nom);
    if (suite) appliquer(suite); else dire(piste.vide);
  }
  function oublier(position) {
    const suite = module.oublierPrime(detail, vue.id, position);
    if (suite) { appliquer(suite); dire('Prime retirée de la liste.'); }
  }
  async function annuler() {
    const avant = coups.reprendre();
    if (!avant) { dire('Rien à annuler.'); return; }
    detail = avant;
    vue.zone = null;
    peindre();
    await enregistrer();
  }
  async function terminer({ maintenant = false } = {}) {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    if (!correction && !maintenant && !module.derniereManche(p) && !await terminerAvantLaFin(`La partie compte ${nbManches} manches.`)) return;
    await conclure({ idPartie, detail, resultat: module.resultat(p), correction });
  }
  function principalTouche() {
    const p = partie();
    if (correction || module.derniereManche(p)) { terminer(); return; }
    const suite = module.mancheSuivante(p);
    vue.zone = null;
    appliquer(suite.detail);
    dire(suite.prime ? `Manche ${module.manche(suite.detail)} : chacun reçoit ${regle.noms[suite.prime]}.` : `Manche ${module.manche(suite.detail)}.`);
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: 'lc-onglets' });
      const bande = h('div', { class: 'tf-bande' });
      const pistes = h('div', { class: 'tf-pistes fu-pistes' });
      const zones = h('div', { class: 'fu-zones' });
      const saisie = h('div', { class: 'tf-saisie' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: principalTouche });

      // Ce que les zones d'un jeu reçoivent pour se dessiner.
      const score = (v) => h('span', { class: 'tf-score num' }, ecrit(v));
      const petite = (contenu, { cochee = false, prochaine = false, classe = '' } = {}) => h('span', { class: `tf-petite${cochee ? ' cochee' : ''}${prochaine ? ' prochaine' : ''} ${classe}` }, contenu, cochee ? croix(4) : null);
      // Une rangée qu'on remplit de gauche à droite : on la touche, puis le bandeau du bas propose les dés.
      const rangee = (zone, total, { dessus = null, cases, dessous = null, colonnes = 12, classe = '' }) => h('button', {
        class: `tf-rangee ${classe}`, type: 'button', 'data-zone': zone, 'aria-pressed': String(vue.zone === zone), 'aria-label': `Zone ${regle.nomsZones[zone].toLowerCase()} : ${total} points`,
        style: { '--cases': String(colonnes) }, onclick: () => prendre(zone),
      },
      dessus ? h('div', { class: 'tf-dessus num', 'aria-hidden': 'true' }, dessus) : null,
      h('div', { class: 'tf-ligne' }, h('span', { class: 'tf-total num' }, ecrit(total)), h('div', { class: 'tf-cases' }, cases)),
      dessous ? h('div', { class: 'tf-dessous' }, dessous) : null);
      const effacer = (libelle, vide, agir) => h('button', { class: 'tf-effacer', type: 'button', disabled: vide, 'aria-label': libelle, onclick: agir }, icone('effacer', 24, 1.8));
      const faces = (permis, agir) => h('span', { class: 'tf-faces' }, [1, 2, 3, 4, 5, 6].map((face) => h('button', { class: `tf-face${permis(face) ? '' : ' refusee'}`, type: 'button', 'aria-label': `Dé de ${face}`, onclick: () => agir(face) }, de(face, 36))));
      const quoi = (titre, sous) => h('span', { class: 'tf-quoi' }, h('b', {}, titre), h('span', { class: 'num' }, sous));

      peindre = () => {
        const p = partie();
        const manche = module.manche(detail);
        const f = module.feuille(detail, vue.id);
        const d = module.decompte(detail, vue.id);
        const gagnees = module.primesGagnees(f, manche);
        const totaux = module.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        const o = { detail, f, d, gagnees, vue, prime, score, petite, rangee, effacer, faces, quoi, marquer, retirer, prendre, peindre, dire };
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => ecrit(totaux[id]), enTete: (id) => ids.length > 1 && maxi > 0 && totaux[id] === maxi, surChoix: choisir }));

        // Manches et renards
        const faible = Math.max(0, Math.min(...module.zones.map((z) => d[z])));
        bande.replaceChildren(h('span', { class: 'tf-libelle' }, 'Manche'),
          ...Array.from({ length: nbManches }, (_, i) => {
            const n = i + 1;
            const genre = module.primesManches[n];
            return h('span', { class: `tf-manche${n === manche ? ' en-jeu' : n < manche ? ' jouee' : ''}`, 'aria-label': `Manche ${n}${n === manche ? ', en cours' : ''}`, 'aria-current': n === manche ? 'true' : null },
              h('span', { class: 'tf-chiffre' }, String(n)), genre ? prime(genre) : null);
          }),
          h('span', { class: 'tf-renards', 'aria-label': `${d.renards} renard${d.renards > 1 ? 's' : ''} : ${d.renard} points` }, prime('renard'), h('span', { class: 'num' }, `${d.renards} × ${faible}`)));

        // Pistes des actions : un rond par action gagnée (plein), barré une fois jouée ; le dernier rond donne une prime.
        pistes.replaceChildren(...regle.pistes.map((piste) => {
          const { gagnes, utilises, restants } = module.piste(detail, vue.id, piste.nom);
          const { ronds, fin } = module.pistes[piste.nom];
          return h('button', { class: 'tf-piste fu-piste', type: 'button', 'data-piste': piste.nom, 'aria-label': `${majuscule(piste.pluriel)} : ${restants} à jouer sur ${gagnes}. Touche pour en jouer.`, onclick: () => jouer(piste) },
            prime(piste.genre),
            h('span', { class: 'fu-ronds', 'aria-hidden': 'true' },
              Array.from({ length: ronds }, (_, i) => h('span', { class: `tf-rond${i < utilises ? ' utilise' : i < gagnes ? ' gagne' : ''}` }, piste.etiquettes?.[i] ?? null, i < utilises ? croix(4) : null)),
              prime(fin, { gagnee: `piste:${piste.nom}` in gagnees })));
        }));

        zones.replaceChildren(...regle.corps(o));

        // Bandeau du bas : la rangée choisie, sinon les primes à placer, sinon une invite.
        saisie.dataset.zone = vue.zone ?? '';
        const bandeau = vue.zone ? regle.bandeau(o) : null;
        saisie.classList.toggle('fu-haut', Boolean(bandeau?.haut));
        if (bandeau) saisie.replaceChildren(...bandeau.contenu);
        else if (f.primes.length) {
          saisie.replaceChildren(
            h('span', { class: 'tf-quoi' }, h('b', {}, 'À placer'), h('span', {}, 'touche pour retirer')),
            h('span', { class: 'tf-attente' }, f.primes.map((g, i) => h('button', { class: 'tf-en-attente', type: 'button', 'aria-label': `Retirer de la liste : ${regle.noms[g]}`, onclick: () => oublier(i) }, prime(g), h('span', {}, regle.courts[g])))));
        } else saisie.replaceChildren(h('p', { class: 'tf-invite' }, regle.invite));

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : module.derniereManche(p) ? 'Terminer la partie' : 'Manche suivante';
      };
      peindre();
      montrer = () => zones.querySelector('.tf-rangee[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });

      return h('div', { class: `ecran-fixe jeu-tf jeu-fu ${regle.classe}` },
        enteteComptage(jeu, idPartie, correction, { terminer: () => terminer({ maintenant: true }) }),
        onglets,
        h('main', { class: 'tf-corps' }, bande, pistes, zones),
        saisie,
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Détail d'une partie passée : les points de chaque zone et des renards, du premier au dernier.
// « lignes(f, d) » : [[zone, libellé, points]].
export function detailFeuilleFutee(partie, regle) {
  const { module } = regle;
  const detail = { ...module.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const prime = fabriqueDePrimes(regle.noms);
  return h('div', { class: `jeu-tf jeu-fu ${regle.classe} detail-lc detail-tf` },
    duPremierAuDernier(partie).map((p) => {
      const d = module.decompte(detail, p.id);
      const f = module.feuille(detail, p.id);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'tf-lignes' }, regle.lignes(f, d).map(([zone, libelle, pts]) => h('div', {}, h('span', { class: 'tf-pastille', 'data-zone': zone, 'aria-hidden': 'true' }), h('span', { class: 'tf-nom ell' }, libelle), h('span', { class: 'num' }, ecrit(pts)))),
          h('div', {}, prime('renard'), h('span', { class: 'tf-nom' }, `${d.renards} renard${d.renards > 1 ? 's' : ''}`), h('span', { class: 'num' }, String(d.renard)))));
    }),
    h('p', { class: 'aide petit' }, `Chaque renard vaut le score de la zone la plus faible. Partie jouée jusqu’à la manche ${module.manche(detail)}.`));
}
