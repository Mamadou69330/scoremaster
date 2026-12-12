// Yam's : écran de comptage (maquette « Tapis vert », acceptée par Yanis le 12 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/yams.js. On touche une case de la feuille, puis le score obtenu parmi ceux
// que l'app propose (décision de Yanis) : pas de pavé. Avec « Plus et Moins », un rang de plus sous la feuille.
import { app, jeuDe } from '../contexte.js';
import { h, dire } from '../ui.js';
import { yams, SEUIL_BONUS, BONUS } from '../jeux/yams.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { de } from './lot-b-commun.js';
import { preparerFete } from './fete.js';

// Le dessin d'une case : un dé pour les faces, un dé gravé pour les combinaisons.
const grave = (dedans) => dessin(`<svg aria-hidden="true" class="lb-de" width="24" height="24" viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="5.5"/>${dedans}</svg>`);
const texte = (t, corps = 11) => grave(`<text x="12" y="${12 + corps * 0.36}" text-anchor="middle" font-size="${corps}" font-weight="700">${t}</text>`);
const trait = (chemin) => grave(`<path class="ym-trait" d="${chemin}"/>`);
const DESSINS = {
  brelan: () => texte('×3'), carre: () => texte('×4'), full: () => texte('3+2', 9.5), yam: () => texte('×5'), chance: () => texte('?', 14),
  petite: () => trait('M6 17v-2 M10 17v-5 M14 17v-8 M18 17v-11'), grande: () => trait('M5 17v-2 M8.5 17v-4 M12 17v-6.5 M15.5 17v-9 M19 17v-11.5'),
  plus: () => trait('M12 7v10 M7 12h10'), moins: () => trait('M7 12h10'),
};
const dessinDe = (c) => (c.face ? de(c.face) : DESSINS[c.id]());
const des = (n) => `${n} dé${n > 1 ? 's' : ''}`;

export function pageComptageYams(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  let detail = { ...yams.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const cases = yams.cases(detail);
  const variante = detail.plusMoins === true;
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));

  // On ouvre sur le joueur qui a rempli le moins de cases (le premier de la table à égalité).
  const debut = [...ids].sort((a, b) => yams.remplies(detail, a) - yams.remplies(detail, b))[0];
  const vue = { id: debut, idCase: null };
  let peindre = () => {};

  function choisir(id, idCase = null) { Object.assign(vue, { id, idCase }); peindre(); }
  function joueurSuivant() { choisir(ids[(ids.indexOf(vue.id) + 1) % ids.length]); }

  async function ecrire(valeur) {
    // Toucher le score déjà inscrit vide la case.
    const actuel = yams.valeur(detail, vue.id, vue.idCase);
    const suite = yams.ecrire(detail, vue.id, vue.idCase, actuel === valeur ? null : valeur);
    if (!suite) return;
    detail = suite;
    peindre();
    await enregistrer();
  }

  async function terminer({ incomplet = false } = {}) {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    const manque = incomplet ? null : yams.blocage(p);
    if (manque) {
      const sans = yams.incomplets(p);
      dire(sans.length === 1 ? `${manque.replace(/\.$/, '')} sur la feuille de ${nom(sans[0])}.` : manque);
      choisir(sans.includes(vue.id) ? vue.id : sans[0]);
      return;
    }
    await conclure({ idPartie, detail, resultat: yams.resultat(p, { incomplet }), correction });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const onglets = h('div', { class: `lc-onglets${ids.length > 5 ? ' serre' : ''}` });
      const titre = h('span', { class: 'ld-titre' });
      const tour = h('span', {});
      const gauche = h('div', { class: 'ym-colonne' });
      const droite = h('div', { class: 'ym-colonne' });
      const milieu = h('div', { class: 'ym-milieu' });
      const rappel = h('div', { class: 'ym-rappel' });
      const saisie = h('div', { class: 'ym-saisie' });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => terminer() });

      const rang = (c) => {
        const v = yams.valeur(detail, vue.id, c.id);
        const actif = vue.idCase === c.id;
        const annule = c.partie === 'milieu' && yams.plusMoinsAnnules(detail, vue.id);
        const precision = v === 0 ? 'barré' : annule ? 'annulé' : c.regle;
        return h('button', { class: `ym-rang${actif ? ' actif' : ''}`, type: 'button', 'aria-pressed': String(actif), 'aria-label': `${c.nom} : ${v === null ? 'vide' : v}`, onclick: () => choisir(vue.id, actif ? null : c.id) },
          dessinDe(c),
          h('span', { class: 'ym-libelle' }, h('span', { class: 'ym-nom' }, c.nom), h('span', { class: 'ym-regle' }, precision)),
          h('span', { class: `ym-case num${v === null ? ' vide-case' : v === 0 || annule ? ' barree' : ''}` }, v === null ? '' : String(v)));
      };

      peindre = () => {
        const p = partie();
        const totaux = yams.totaux(p);
        const maxi = Math.max(...ids.map((id) => totaux[id]));
        const haut = yams.haut(detail, vue.id);
        const bonus = yams.bonus(detail, vue.id);
        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => String(totaux[id]), enTete: (id) => ids.length > 1 && maxi > 0 && totaux[id] === maxi, surChoix: (id) => choisir(id) }));
        titre.textContent = `Feuille de ${nom(vue.id)}`;
        const remplies = yams.remplies(detail, vue.id);
        tour.textContent = remplies >= cases.length ? 'Feuille pleine' : `Tour ${remplies + 1} sur ${cases.length}`;
        gauche.replaceChildren(...cases.filter((c) => c.partie === 'haut').map(rang),
          h('div', { class: `ym-bonus${bonus ? ' gagne' : ''}` },
            h('span', { class: 'ym-bonus-tete' }, h('span', {}, `Bonus de ${BONUS}`), h('span', { class: 'num' }, bonus ? 'gagné' : `${haut} sur ${SEUIL_BONUS}`)),
            h('span', { class: 'ym-jauge', 'aria-hidden': 'true' }, h('span', { style: { width: `${Math.min(100, Math.round((haut / SEUIL_BONUS) * 100))}%` } }))));
        droite.replaceChildren(...cases.filter((c) => c.partie === 'bas').map(rang));
        milieu.replaceChildren(...cases.filter((c) => c.partie === 'milieu').map(rang));
        const morceau = (libelle, valeur) => h('span', {}, `${libelle} `, h('b', { class: 'num' }, String(valeur)));
        rappel.replaceChildren(morceau('Haut', haut), morceau('Bonus', bonus), morceau('Bas', yams.bas(detail, vue.id)),
          h('span', { class: 'ym-total' }, 'Total ', h('b', { class: 'num' }, String(totaux[vue.id]))));

        const c = cases.find((x) => x.id === vue.idCase);
        if (!c) {
          saisie.className = 'ym-saisie vide-saisie';
          saisie.replaceChildren(h('p', { class: 'ym-invite' }, remplies >= cases.length ? `La feuille de ${nom(vue.id)} est pleine.` : 'Touche une case de la feuille, puis le score obtenu.'));
        } else {
          const actuel = yams.valeur(detail, vue.id, c.id);
          const moinsDe = c.id === 'plus' ? yams.valeur(detail, vue.id, 'moins') : null;
          const plusDe = c.id === 'moins' ? yams.valeur(detail, vue.id, 'plus') : null;
          const perdant = (v) => (moinsDe !== null && v <= moinsDe) || (plusDe !== null && v >= plusDe);
          const consigne = c.face ? `${c.nom} : combien de ${c.face} ?` : c.somme ? `${c.nom} : la somme des cinq dés` : `${c.nom} : réussi ou barré ?`;
          const aide = moinsDe !== null ? `${moinsDe + 1} ou plus pour compter` : plusDe !== null ? `${plusDe - 1} ou moins pour compter` : 'Touche le score obtenu';
          saisie.className = `ym-saisie${c.somme ? ' sommes' : ''}`;
          saisie.replaceChildren(
            h('div', { class: 'ym-consigne' }, h('span', { class: 'ld-titre' }, consigne), h('span', {}, aide)),
            h('div', { class: 'ym-jetons', style: { '--colonnes': String(c.somme ? 7 : c.choix.length) } }, c.choix.map((v) => h('button', {
              class: `ym-jeton${v === 0 || perdant(v) ? ' pale' : ''}${actuel === v ? ' inscrit' : ''}`, type: 'button', 'aria-pressed': String(actuel === v),
              'aria-label': v === 0 ? `Barrer ${c.nom}` : `${v} points`, onclick: () => ecrire(v),
            }, h('span', { class: 'num' }, String(v)), c.somme ? null : h('span', { class: 'ym-sous' }, v === 0 ? 'barrer' : c.face ? des(v / c.face) : 'réussi')))));
        }
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', yams.blocage(p) !== null);
      };
      peindre();

      return h('div', { class: `ecran-fixe jeu-yams${variante ? ' variante' : ''}` },
        enteteComptage({ ...jeu, nom: yams.nom }, idPartie, correction, { terminer: () => terminer({ incomplet: true }) }), // « Yam’s » tout court dans l'en-tête
        onglets,
        h('main', { class: 'ym-corps' },
          h('div', { class: 'ld-consigne' }, titre, tour),
          h('div', { class: 'ym-feuille' }, gauche, droite),
          variante ? milieu : null,
          rappel),
        saisie,
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: joueurSuivant }, 'Joueur suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : la feuille de chaque joueur, du premier au dernier.
export function detailYams(partie) {
  const detail = { ...yams.depart(), ...(partie.detail ?? {}) };
  const cases = yams.cases(detail);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-yams detail-lc detail-ym' },
    duPremierAuDernier(partie).map((p) => {
      const bonus = yams.bonus(detail, p.id);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, yams.total(detail, p.id)),
        h('div', { class: 'ym-lignes' }, cases.map((c) => {
          const v = yams.valeur(detail, p.id, c.id);
          return h('div', {}, dessinDe(c), h('span', { class: 'ym-nom' }, c.nom), h('span', { class: 'num' }, v === null ? '·' : String(v)));
        })),
        h('p', { class: 'pied num' }, `Haut ${yams.haut(detail, p.id)}${bonus ? `, bonus ${bonus}` : ', pas de bonus'}${detail.plusMoins ? `, Plus et Moins ${yams.milieu(detail, p.id)}` : ''}, bas ${yams.bas(detail, p.id)}`));
    }),
    h('p', { class: 'aide petit' }, `Bonus de ${BONUS} points à ${SEUIL_BONUS} dans la partie haute.${detail.plusMoins ? ' Plus et Moins : les deux comptent si le Plus dépasse le Moins.' : ''}`));
}
