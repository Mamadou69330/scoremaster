// Très Futé ! : écran de comptage (maquette « Feuille noire », acceptée par Yanis le 12 décembre 2026) et détail
// d'une partie. La logique est dans js/jeux/tres-fute.js. La feuille entière est dans l'app (décision de Yanis) :
// chaque joueur coche ses cases, le téléphone passe de main en main. Jaune et bleu côte à côte comme sur la feuille ;
// vert, orange et violet se remplissent de gauche à droite : on touche la rangée, puis le bandeau du bas.
import { app, jeuDe } from '../contexte.js';
import { h, icone, dire } from '../ui.js';
import { tresFute, feuilleDe, primesGagnees, violetPermis, GRILLE_JAUNE, COLONNES_JAUNE, PRIMES_RANGS_JAUNE, GRILLE_BLEUE, BAREME_BLEU, PRIMES_RANGS_BLEU,
  PRIMES_COLONNES_BLEU, SEUILS_VERTS, BAREME_VERT, PRIMES_VERTES, FOIS_ORANGE, PRIMES_ORANGE, PRIMES_VIOLETTES, PRIMES_MANCHES, CASES, PISTE, NOMS_PRIMES } from '../jeux/tres-fute.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { memoireDesCoups, boutonAnnuler, croix, de, terminerAvantLaFin } from './lot-b-commun.js';
import { preparerFete } from './fete.js';

const NOMS_ZONES = { jaune: 'Jaune', bleu: 'Bleu', vert: 'Vert', orange: 'Orange', violet: 'Violet' };
const AU_FEMININ = { jaune: 'jaune', bleu: 'bleue', vert: 'verte', orange: 'orange', violet: 'violette' };
// Une prime, dessinée pour l'app : relance (flèches), dé en plus, renard, croix ou nombre de la couleur de sa zone.
const TETE_DE_RENARD = '<path class="tf-poil" d="M2.5 3.5l6 3.2h7l6-3.2-1.6 9.3L12 21.5 4.1 12.8z"/><path class="tf-yeux" d="M8.2 11.2l2 1.2 M15.8 11.2l-2 1.2"/><circle class="tf-truffe" cx="12" cy="17.6" r="1.4"/>';
function prime(genre, { gagnee = false } = {}) {
  const contenu = genre === 'relance' ? dessin('<svg aria-hidden="true" class="trace" viewBox="0 0 24 24" stroke-width="2.6"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3 M19.8 3.8v4.4h-4.4"/></svg>')
    : genre === 'renard' ? dessin(`<svg aria-hidden="true" viewBox="0 0 24 24">${TETE_DE_RENARD}</svg>`)
      : genre === 'plus' ? '+1' : genre === 'x6' ? 'X/6' : genre[0] === 'x' ? 'X' : genre[1];
  return h('span', { class: `tf-prime${gagnee ? ' gagnee' : ''}`, 'data-genre': genre, role: 'img', 'aria-label': `Prime : ${NOMS_PRIMES[genre]}${gagnee ? ' (gagnée)' : ''}` }, contenu);
}
const phrasePrimes = (genres) => `${genres.length > 1 ? 'Primes' : 'Prime'} : ${genres.map((g) => NOMS_PRIMES[g]).join(', ')}.`;

export function pageComptageTresFute(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...tresFute.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nbManches = tresFute.nbManches(depart);
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const coups = memoireDesCoups();
  const vue = { id: ids[0], zone: null }; // « zone » : la rangée choisie (vert, orange ou violet)
  let peindre = () => {};

  function choisir(id) { Object.assign(vue, { id, zone: null }); peindre(); }
  function prendre(zone) { vue.zone = vue.zone === zone ? null : zone; peindre(); }

  async function appliquer(suite) {
    coups.noter(detail);
    detail = suite;
    peindre();
    await enregistrer();
  }
  function marquer(coup) {
    const suite = tresFute.marquer(detail, vue.id, coup);
    if (!suite) return false;
    if (coup.zone !== 'jaune' && coup.zone !== 'bleu') vue.zone = null;
    appliquer(suite.detail);
    if (suite.primes.length) dire(phrasePrimes(suite.primes));
    return true;
  }
  function retirer(coup) {
    const suite = tresFute.retirer(detail, vue.id, coup);
    if (suite) appliquer(suite);
  }
  function toucherJaune(i) { if (feuilleDe(detail, vue.id).jaune.includes(i)) retirer({ zone: 'jaune', i }); else marquer({ zone: 'jaune', i }); }
  function toucherBleu(somme) { if (feuilleDe(detail, vue.id).bleu.includes(somme)) retirer({ zone: 'bleu', somme }); else marquer({ zone: 'bleu', somme }); }
  function lancerDe(face) {
    if (vue.zone === 'violet' && !violetPermis(feuilleDe(detail, vue.id), face)) { dire('En violet, chaque dé dépasse le précédent, sauf après un 6.'); return; }
    marquer({ zone: vue.zone, de: face });
  }
  function jouer(genre) {
    const suite = tresFute.utiliser(detail, vue.id, genre);
    if (suite) appliquer(suite); else dire(genre === 'relances' ? 'Pas de relance à jouer.' : 'Pas de dé en plus à jouer.');
  }
  function oublier(position) {
    const suite = tresFute.oublierPrime(detail, vue.id, position);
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
    if (!correction && !maintenant && !tresFute.derniereManche(p) && !await terminerAvantLaFin(`La partie compte ${nbManches} manches.`)) return;
    await conclure({ idPartie, detail, resultat: tresFute.resultat(p), correction });
  }
  function principalTouche() {
    const p = partie();
    if (correction || tresFute.derniereManche(p)) { terminer(); return; }
    const suite = tresFute.mancheSuivante(p);
    vue.zone = null;
    appliquer(suite.detail);
    dire(suite.prime ? `Manche ${tresFute.manche(suite.detail)} : chacun reçoit ${NOMS_PRIMES[suite.prime]}.` : `Manche ${tresFute.manche(suite.detail)}.`);
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: 'lc-onglets' });
      const bande = h('div', { class: 'tf-bande' });
      const pistes = h('div', { class: 'tf-pistes' });
      const duo = h('div', { class: 'tf-duo' });
      const rangees = h('div', { class: 'tf-rangees' });
      const saisie = h('div', { class: 'tf-saisie' });
      const annulerB = boutonAnnuler(annuler);
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: principalTouche });

      const score = (v) => h('span', { class: 'tf-score num' }, String(v));
      const caseCochable = (valeur, cochee, agir, libelle) => h('button', { class: `tf-case${cochee ? ' cochee' : ''}`, type: 'button', 'aria-pressed': String(cochee), 'aria-label': `${libelle}${cochee ? ', coché' : ''}`, onclick: agir },
        h('span', {}, String(valeur)), cochee ? croix(3.4) : null);

      peindre = () => {
        const p = partie();
        const manche = tresFute.manche(detail);
        const f = feuilleDe(detail, vue.id);
        const d = tresFute.decompte(detail, vue.id);
        const gagnees = primesGagnees(f, manche);
        const totaux = tresFute.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => String(totaux[id]), enTete: (id) => ids.length > 1 && maxi > 0 && totaux[id] === maxi, surChoix: choisir }));

        // Manches et renards
        bande.replaceChildren(h('span', { class: 'tf-libelle' }, 'Manche'),
          ...Array.from({ length: nbManches }, (_, i) => {
            const n = i + 1;
            return h('span', { class: `tf-manche${n === manche ? ' en-jeu' : n < manche ? ' jouee' : ''}`, 'aria-label': `Manche ${n}${n === manche ? ', en cours' : ''}`, 'aria-current': n === manche ? 'true' : null },
              h('span', { class: 'tf-chiffre' }, String(n)), PRIMES_MANCHES[n] ? prime(PRIMES_MANCHES[n]) : null);
          }),
          h('span', { class: 'tf-renards', 'aria-label': `${d.renards} renard${d.renards > 1 ? 's' : ''} : ${d.renard} points` }, prime('renard'), h('span', { class: 'num' }, `${d.renards} × ${Math.min(d.jaune, d.bleu, d.vert, d.orange, d.violet)}`)));

        // Pistes des relances et des dés en plus : gagnée = rond plein, utilisée = rond barré.
        const piste = (genre, libelle, dessinPrime) => {
          const { gagnes, utilises, restants } = tresFute.piste(detail, vue.id, genre);
          return h('button', { class: 'tf-piste', type: 'button', 'aria-label': `${libelle} : ${restants} à jouer. Touche pour en utiliser une.`, onclick: () => jouer(genre) },
            prime(dessinPrime),
            h('span', { class: 'tf-ronds', 'aria-hidden': 'true' }, Array.from({ length: PISTE }, (_, i) => h('span', { class: `tf-rond${i < utilises ? ' utilise' : i < gagnes ? ' gagne' : ''}` }, i < utilises ? croix(4) : null))));
        };
        pistes.replaceChildren(piste('relances', 'Relances', 'relance'), piste('plus', 'Dés en plus', 'plus'));

        // Jaune
        const colonnes = COLONNES_JAUNE.map((pts, c) => [0, 1, 2, 3].every((r) => GRILLE_JAUNE[4 * r + c] === null || f.jaune.includes(4 * r + c)));
        const nbColonnes = colonnes.filter(Boolean).length;
        const jaune = h('section', { class: 'tf-zone', 'data-zone': 'jaune', 'aria-label': 'Zone jaune' },
          h('div', { class: 'tf-zone-tete' }, h('span', {}, `${nbColonnes} colonne${nbColonnes > 1 ? 's' : ''}`), score(d.jaune)),
          h('div', { class: 'tf-grille', style: { '--rangs': '4' } }, [0, 1, 2, 3].flatMap((r) => [
            ...[0, 1, 2, 3].map((c) => {
              const i = 4 * r + c;
              return GRILLE_JAUNE[i] === null ? h('span', { class: 'tf-case imprimee', 'aria-label': 'Case déjà cochée' }, croix(3.4)) : caseCochable(GRILLE_JAUNE[i], f.jaune.includes(i), () => toucherJaune(i), `Jaune ${GRILLE_JAUNE[i]}`);
            }),
            h('span', { class: 'tf-prime-bord' }, prime(PRIMES_RANGS_JAUNE[r], { gagnee: `jaune:rang:${r}` in gagnees })),
          ])),
          h('div', { class: 'tf-pied' }, COLONNES_JAUNE.map((pts, c) => h('span', { class: `tf-colonne num${colonnes[c] ? ' faite' : ''}` }, String(pts))),
            h('span', { class: 'tf-prime-bord' }, prime('plus', { gagnee: 'jaune:diagonale' in gagnees }))),
          h('div', { class: 'tf-aide' }, 'Diagonale complète : un dé en plus'));

        // Bleu
        const bleu = h('section', { class: 'tf-zone', 'data-zone': 'bleu', 'aria-label': 'Zone bleue' },
          h('div', { class: 'tf-zone-tete' }, h('span', { class: 'num' }, `${f.bleu.length} croix`), score(d.bleu)),
          h('div', { class: 'tf-grille', style: { '--rangs': '3' } }, [0, 1, 2].flatMap((r) => [
            ...[0, 1, 2, 3].map((c) => {
              const somme = GRILLE_BLEUE[4 * r + c];
              return somme === null ? h('span', { class: 'tf-des', role: 'img', 'aria-label': 'Dé bleu plus dé blanc' }, h('span', { class: 'tf-de-bleu' }), '+', h('span', { class: 'tf-de-blanc' }))
                : caseCochable(somme, f.bleu.includes(somme), () => toucherBleu(somme), `Bleu ${somme}`);
            }),
            h('span', { class: 'tf-prime-bord' }, prime(PRIMES_RANGS_BLEU[r], { gagnee: `bleu:rang:${r}` in gagnees })),
          ])),
          h('div', { class: 'tf-pied' }, PRIMES_COLONNES_BLEU.map((g, c) => h('span', { class: 'tf-prime-bord' }, prime(g, { gagnee: `bleu:colonne:${c}` in gagnees }))), h('span', {})),
          h('div', { class: 'tf-aide tf-bareme num', 'aria-label': 'Barème du bleu, de 1 à 11 croix' }, BAREME_BLEU.slice(1).map((pts, i) => h('span', { class: i + 1 === f.bleu.length ? 'atteint' : '' }, String(pts)))));
        duo.replaceChildren(jaune, bleu);

        // Vert, orange, violet : onze cases de gauche à droite.
        const rangee = (zone, total, cases, primes, dessus = null) => h('button', { class: 'tf-rangee', type: 'button', 'data-zone': zone, 'aria-pressed': String(vue.zone === zone), 'aria-label': `Zone ${AU_FEMININ[zone]} : ${total} points`, onclick: () => prendre(zone) },
          dessus ? h('div', { class: 'tf-dessus num', 'aria-hidden': 'true' }, dessus) : null,
          h('div', { class: 'tf-ligne' }, h('span', { class: 'tf-total num' }, String(total)), h('div', { class: 'tf-cases' }, cases)),
          h('div', { class: 'tf-dessous' }, Array.from({ length: CASES }, (_, i) => h('span', {}, primes[i + 1] ? prime(primes[i + 1], { gagnee: `${zone}:${i + 1}` in gagnees }) : null))));
        const petite = (contenu, { cochee = false, prochaine = false, classe = '' } = {}) => h('span', { class: `tf-petite${cochee ? ' cochee' : ''}${prochaine ? ' prochaine' : ''} ${classe}` }, contenu, cochee ? croix(4) : null);
        const vert = rangee('vert', d.vert,
          SEUILS_VERTS.map((s, i) => petite(h('span', {}, `≥${s}`), { cochee: i < f.vert, prochaine: vue.zone === 'vert' && i === f.vert, classe: 'seuil' })),
          PRIMES_VERTES, BAREME_VERT.slice(1).map((pts, i) => h('span', { class: i + 1 === f.vert ? 'atteint' : '' }, String(pts))));
        const orange = rangee('orange', d.orange,
          Array.from({ length: CASES }, (_, i) => {
            const fois = FOIS_ORANGE[i + 1];
            if (i < f.orange.length) return petite(h('span', {}, String(f.orange[i] * (fois ?? 1))));
            return petite(fois ? h('span', { class: 'tf-fois' }, `×${fois}`) : null, { prochaine: vue.zone === 'orange' && i === f.orange.length });
          }), PRIMES_ORANGE);
        const violet = rangee('violet', d.violet,
          Array.from({ length: CASES }, (_, i) => petite([i ? h('span', { class: 'tf-monte', 'aria-hidden': 'true' }, '<') : null, i < f.violet.length ? h('span', {}, String(f.violet[i])) : null], { prochaine: vue.zone === 'violet' && i === f.violet.length })),
          PRIMES_VIOLETTES);
        rangees.replaceChildren(vert, orange, violet);

        // Bandeau du bas : la rangée choisie, sinon les primes à placer, sinon une invite.
        const effacer = (zone, vide) => h('button', { class: 'tf-effacer', type: 'button', disabled: vide, 'aria-label': `Effacer la dernière case ${AU_FEMININ[zone]}`, onclick: () => retirer({ zone }) }, icone('effacer', 24, 1.8));
        saisie.dataset.zone = vue.zone ?? '';
        if (vue.zone === 'vert') {
          const pleine = f.vert >= CASES;
          saisie.replaceChildren(
            h('span', { class: 'tf-quoi' }, h('b', {}, 'Vert'), h('span', { class: 'num' }, pleine ? 'rangée pleine' : `case ${f.vert + 1}`)),
            h('button', { class: 'tf-cocher', type: 'button', disabled: pleine, onclick: () => marquer({ zone: 'vert' }) }, pleine ? 'Rangée pleine' : `Cocher : dé de ${SEUILS_VERTS[f.vert]} ou plus`),
            effacer('vert', f.vert === 0));
        } else if (vue.zone) {
          const liste = f[vue.zone];
          const pleine = liste.length >= CASES;
          saisie.replaceChildren(
            h('span', { class: 'tf-quoi' }, h('b', {}, NOMS_ZONES[vue.zone]), h('span', { class: 'num' }, pleine ? 'rangée pleine' : `case ${liste.length + 1}`)),
            h('span', { class: 'tf-faces' }, [1, 2, 3, 4, 5, 6].map((face) => h('button', { class: `tf-face${pleine || (vue.zone === 'violet' && !violetPermis(f, face)) ? ' refusee' : ''}`, type: 'button', 'aria-label': `Dé de ${face}`, onclick: () => (pleine ? dire('La rangée est pleine.') : lancerDe(face)) }, de(face, 36)))),
            effacer(vue.zone, liste.length === 0));
        } else if (f.primes.length) {
          saisie.replaceChildren(
            h('span', { class: 'tf-quoi' }, h('b', {}, 'À placer'), h('span', {}, 'touche pour retirer')),
            h('span', { class: 'tf-attente' }, f.primes.map((g, i) => h('button', { class: 'tf-en-attente', type: 'button', 'aria-label': `Retirer de la liste : ${NOMS_PRIMES[g]}`, onclick: () => oublier(i) }, prime(g), h('span', {}, g === 'xJ' ? 'croix jaune' : g === 'xB' ? 'croix bleue' : 'croix ou 6')))));
        } else {
          saisie.replaceChildren(h('p', { class: 'tf-invite' }, 'Touche une case jaune ou bleue, ou une rangée pour y inscrire un dé.'));
        }

        annulerB.classList.toggle('en-attente', coups.vide);
        principal.textContent = correction ? 'Enregistrer la correction' : tresFute.derniereManche(p) ? 'Terminer la partie' : 'Manche suivante';
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-tf' },
        enteteComptage(jeu, idPartie, correction, { terminer: () => terminer({ maintenant: true }) }),
        onglets,
        h('main', { class: 'tf-corps' }, bande, pistes, duo, rangees),
        saisie,
        h('footer', { class: 'barre-action' }, annulerB, principal));
    },
  };
}

// Détail d'une partie passée : les points de chaque zone et des renards, du premier au dernier.
export function detailTresFute(partie) {
  const detail = { ...tresFute.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-tf detail-lc detail-tf' },
    duPremierAuDernier(partie).map((p) => {
      const d = tresFute.decompte(detail, p.id);
      const f = feuilleDe(detail, p.id);
      const lignes = [
        ['jaune', 'Jaune', d.jaune], ['bleu', `Bleu : ${f.bleu.length} croix`, d.bleu], ['vert', `Vert : ${f.vert} case${f.vert > 1 ? 's' : ''}`, d.vert],
        ['orange', `Orange${f.orange.length ? ` : ${f.orange.join(', ')}` : ''}`, d.orange], ['violet', `Violet${f.violet.length ? ` : ${f.violet.join(', ')}` : ''}`, d.violet],
      ];
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'tf-lignes' }, lignes.map(([zone, libelle, pts]) => h('div', {}, h('span', { class: 'tf-pastille', 'data-zone': zone, 'aria-hidden': 'true' }), h('span', { class: 'tf-nom ell' }, libelle), h('span', { class: 'num' }, String(pts)))),
          h('div', {}, prime('renard'), h('span', { class: 'tf-nom' }, `${d.renards} renard${d.renards > 1 ? 's' : ''}`), h('span', { class: 'num' }, String(d.renard)))));
    }),
    h('p', { class: 'aide petit' }, `Chaque renard vaut le score de la zone la plus faible. Partie jouée jusqu’à la manche ${tresFute.manche(detail)}.`));
}
