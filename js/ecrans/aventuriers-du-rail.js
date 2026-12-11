// Les Aventuriers du Rail : écran de comptage des trois boîtes (maquette « Billet de train », acceptée par Yanis le
// 11 décembre 2026) et détail d'une partie. La logique de score est dans js/jeux/aventuriers-du-rail.js.
// On tape le score de la piste, puis on ajoute les billets un par un (un talon par billet, qu'on touche pour le
// retirer). Europe : les gares gardées. Scandinavie : le Globe-trotter est donné par l'app.
// Le menu « … » propose de recompter les routes par longueur.
import { app, jeuDe } from '../contexte.js';
import { h, dire, icone, ouvrirFeuille } from '../ui.js';
import { BOITES_AVENTURIERS, BILLET_MAX, GARES } from '../jeux/aventuriers-du-rail.js';
import { themeDuJeu } from '../jeux/themes.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { nombre, copie, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { pasAPas, saisieAuPave } from './lot-d-commun.js';
import { pavePlis, signe, moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const PISTE_MAX = 400;
const boiteDe = (module) => BOITES_AVENTURIERS.find((b) => b.id === module) ?? BOITES_AVENTURIERS[0];
const SORTES = { reussis: { nom: 'Billets réussis', un: 'réussi', signe: 1 }, rates: { nom: 'Billets ratés', un: 'raté', signe: -1 } };

export function pageComptageAventuriers(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const boite = boiteDe(depart.module);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...boite.depart(), ...copie(depart.detail) };
  detail.feuilles ??= {};
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  const feuille = (id) => (detail.feuilles[id] ??= {});
  const liste = (id, sorte) => { const f = feuille(id); if (!Array.isArray(f[sorte])) f[sorte] = []; return f[sorte]; };

  // « champ » : 'piste', ou le billet en cours de saisie { sorte, i }.
  const vue = { id: boite.sansSaisie({ participants: depart.participants, detail })[0] ?? ids[0], champ: 'piste' };
  const pave = saisieAuPave();
  let peindre = () => {};

  // Un billet ajouté mais resté sans valeur ne compte pas : on l'ôte en quittant sa saisie.
  function nettoyer() {
    for (const id of ids) for (const sorte of ['reussis', 'rates']) { const f = detail.feuilles[id]; if (f && Array.isArray(f[sorte])) f[sorte] = f[sorte].filter(nombre); }
  }
  nettoyer(); // une saisie de billet interrompue (app fermée) ne laisse pas de talon vide
  function choisir(id, champ = 'piste') { nettoyer(); Object.assign(vue, { id, champ }); pave.commencer(); peindre(); }
  function joueurSuivant() { choisir(ids[(ids.indexOf(vue.id) + 1) % ids.length]); }
  function nouveauBillet(sorte) {
    nettoyer();
    const billets = liste(vue.id, sorte);
    billets.push(null);
    Object.assign(vue, { champ: { sorte, i: billets.length - 1 } });
    pave.commencer();
    peindre();
  }
  // « Suivant » (touche Entrée) : après la piste, un billet réussi ; après un billet, un autre de la même sorte.
  function suivant() {
    if (vue.champ === 'piste') nouveauBillet('reussis');
    else if (nombre(liste(vue.id, vue.champ.sorte)[vue.champ.i])) nouveauBillet(vue.champ.sorte);
    else choisir(vue.id, 'piste');
  }

  async function taper(touche) {
    const f = feuille(vue.id);
    if (vue.champ === 'piste') {
      const n = pave.taper(touche, { max: PISTE_MAX });
      if (n === undefined) { if (/^[0-9]$/.test(touche)) dire(`Pas plus de ${PISTE_MAX} sur la piste.`); return; }
      if (n === null) delete f.piste; else f.piste = n;
    } else {
      const n = pave.taper(touche, { max: BILLET_MAX });
      if (n === undefined) { if (/^[0-9]$/.test(touche)) dire(`Un billet ne dépasse pas ${BILLET_MAX} points.`); return; }
      liste(vue.id, vue.champ.sorte)[vue.champ.i] = n === 0 ? null : n;
    }
    peindre();
    await enregistrer();
  }
  async function retirerBillet(sorte, i) {
    nettoyer();
    liste(vue.id, sorte).splice(i, 1);
    Object.assign(vue, { champ: 'piste' });
    pave.commencer();
    peindre();
    await enregistrer();
  }
  async function basculerChemin() { const f = feuille(vue.id); f.chemin = f.chemin !== true; peindre(); await enregistrer(); }
  async function reglerGares(n) { feuille(vue.id).gares = n; peindre(); await enregistrer(); }

  // Recompte des routes d'un joueur, longueur par longueur ; le total peut être reporté sur la piste.
  function recompter() {
    nettoyer();
    const id = vue.id;
    const routes = { ...(feuille(id).routes ?? {}) };
    const total = h('span', { class: 'num' });
    const reporter = h('button', { class: 'bouton-plein', type: 'button' });
    const lignes = boite.longueurs.map((l) => {
      const points = h('span', { class: 'ar-points-routes num' });
      const pas = pasAPas({ nom: `une route de ${l}`, lire: () => routes[l] ?? 0, changer: (delta) => { routes[l] = Math.max(0, Math.min(40, (routes[l] ?? 0) + delta)); maj(); } });
      return { l, points, pas, ligne: h('div', { class: 'ar-route' }, h('span', { class: 'ar-longueur' }, h('span', { class: 'num' }, String(l)), ` wagon${l > 1 ? 's' : ''}`, h('small', {}, `${boite.bareme[l]} point${boite.bareme[l] > 1 ? 's' : ''}`)), pas, points) };
    });
    function maj() {
      for (const { l, points, pas } of lignes) { pas.actualiser(); points.textContent = String((routes[l] ?? 0) * boite.bareme[l]); }
      const pts = boite.pointsRoutes(routes);
      total.textContent = String(pts);
      reporter.textContent = `Reporter ${pts} sur la piste`;
    }
    const sousFeuille = ouvrirFeuille({
      titre: `Routes de ${nom(id)}`,
      contenu: h('div', { class: 'ar-recompte' },
        h('p', { class: 'aide' }, 'Compte les routes posées, longueur par longueur.'),
        lignes.map((x) => x.ligne),
        h('div', { class: 'ar-total-routes' }, h('span', {}, 'Total des routes'), total),
        reporter),
    });
    reporter.addEventListener('click', async () => {
      const f = feuille(id);
      f.routes = Object.fromEntries(Object.entries(routes).filter(([, n]) => n > 0));
      f.piste = boite.pointsRoutes(routes);
      sousFeuille.fermer();
      choisir(id, 'piste');
      dire(`Piste de ${nom(id)} : ${f.piste}.`);
      await enregistrer();
    });
    maj();
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    nettoyer();
    const p = partie();
    const manque = boite.blocage(p);
    if (manque) {
      const sans = boite.sansSaisie(p);
      dire(sans.length === 1 ? `Il manque le score de piste de ${nom(sans[0])}.` : manque);
      choisir(sans[0], 'piste');
      return;
    }
    await conclure({ idPartie, detail, resultat: boite.resultat(p), correction });
  }

  const clavier = clavierDeSaisie(taper, suivant);
  const menu = { actions: [{ icone: 'regle', libelle: 'Recompter les routes', precision: 'Si un score de piste paraît faux', agir: recompter }] };

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const onglets = h('div', { class: 'lc-onglets' });
      const rangPiste = h('button', { class: 'ar-rang ar-piste', type: 'button', onclick: () => choisir(vue.id, 'piste') });
      const rangs = { reussis: h('div', { class: 'ar-rang' }), rates: h('div', { class: 'ar-rang' }) };
      const rangBonus = h('div', { class: 'ar-rang ar-bonus' });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });
      const feuilleDePapier = h('div', { class: 'ar-feuille' }, rangPiste, rangs.reussis, rangs.rates, rangBonus);

      peindre = () => {
        const p = partie();
        const totaux = boite.totaux(p);
        const d = boite.decompte(p, vue.id);
        const f = boite.feuille(detail, vue.id);
        const saisis = ids.filter((id) => boite.saisi(detail, id));
        const maxi = saisis.length ? Math.max(...saisis.map((id) => totaux[id])) : null;

        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => (saisis.includes(id) ? moins(totaux[id]) : '·'), enTete: (id) => saisis.length > 1 && saisis.includes(id) && totaux[id] === maxi, surChoix: (id) => choisir(id) }));

        rangPiste.classList.toggle('actif', vue.champ === 'piste');
        rangPiste.setAttribute('aria-pressed', String(vue.champ === 'piste'));
        rangPiste.setAttribute('aria-label', `Piste du plateau : ${nombre(f.piste) ? f.piste : 'à saisir'}`);
        rangPiste.replaceChildren(h('span', { class: 'ld-libelle' }, h('span', {}, 'Piste du plateau'), h('span', { class: 'ld-sous' }, `Le score du pion de ${nom(vue.id)}`)), h('span', { class: 'ar-gros num' }, nombre(f.piste) ? String(f.piste) : '·'));

        for (const [sorte, s] of Object.entries(SORTES)) {
          const billets = Array.isArray(f[sorte]) ? f[sorte] : [];
          const comptes = billets.filter(nombre).length;
          const somme = d[sorte];
          rangs[sorte].replaceChildren(
            h('div', { class: 'ar-tete' }, h('span', { class: 'ar-titre' }, `${s.nom} : ${comptes}`), h('span', { class: `ar-gros num ${sorte}` }, somme ? signe(s.signe * somme) : '0')),
            h('div', { class: 'ar-talons' },
              billets.map((v, i) => {
                const enSaisie = vue.champ !== 'piste' && vue.champ.sorte === sorte && vue.champ.i === i;
                return h('button', { class: `ar-talon num ${sorte}${enSaisie ? ' actif' : ''}`, type: 'button', 'aria-label': nombre(v) ? `Billet ${s.un} de ${v} points : toucher pour le retirer` : `Billet ${s.un} : tape sa valeur`, onclick: () => retirerBillet(sorte, i) }, nombre(v) ? signe(s.signe * v) : '…');
              }),
              h('button', { class: 'ar-ajout', type: 'button', 'aria-label': `Ajouter un billet ${s.un}`, onclick: () => nouveauBillet(sorte) }, icone('plus', 22, 2.4))));
        }

        const bonus = [];
        if (boite.aLeChemin) {
          bonus.push(h('div', { class: 'ar-ligne-bonus' },
            h('span', { class: 'ld-libelle' }, h('span', {}, 'Chemin le plus long'), h('span', { class: 'ld-sous' }, 'À tous les joueurs à égalité')),
            h('button', { class: 'ar-interrupteur', type: 'button', role: 'switch', 'aria-checked': String(f.chemin === true), 'aria-label': 'Chemin le plus long', onclick: basculerChemin }, h('span', { class: 'num' }, f.chemin === true ? '+10' : '0'), h('span', { class: 'ar-bouton', 'aria-hidden': 'true' }))));
        }
        if (boite.aLesGares) {
          const gardees = boite.garesGardees(detail, vue.id);
          bonus.push(h('div', { class: 'ar-ligne-bonus' },
            h('span', { class: 'ld-libelle' }, h('span', {}, 'Gares gardées'), h('span', { class: 'ld-sous' }, `4 points chacune : ${signe(d.gares)}`)),
            h('span', { class: 'ar-gares' }, Array.from({ length: GARES + 1 }, (_, n) => h('button', { type: 'button', 'aria-pressed': String(gardees === n), 'aria-label': `${n} gare${n > 1 ? 's' : ''} gardée${n > 1 ? 's' : ''}`, onclick: () => reglerGares(n) }, String(n))))));
        }
        if (boite.aLeGlobe) {
          bonus.push(h('div', { class: 'ar-ligne-bonus' },
            h('span', { class: 'ld-libelle' }, h('span', {}, 'Globe-trotter'), h('span', { class: 'ld-sous' }, 'Au plus grand nombre de billets réussis')),
            h('span', { class: `ar-gros num${d.globe ? ' reussis' : ''}` }, d.globe ? '+10' : '0')));
        }
        rangBonus.replaceChildren(...bonus);

        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', boite.blocage(p) !== null);
        // La feuille défile quand les billets sont nombreux : le billet en cours de saisie reste en vue.
        feuilleDePapier.querySelector('.ar-talon.actif')?.scrollIntoView?.({ block: 'nearest' });
      };
      peindre();

      return h('div', { class: `ecran-fixe jeu-aventuriers${boite.aLesGares ? ' avec-gares' : ''}` },
        enteteComptage(jeu, idPartie, correction, menu),
        onglets,
        h('main', { class: 'ld-corps ar-corps' },
          feuilleDePapier),
        pavePlis(taper),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: joueurSuivant }, 'Joueur suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : la feuille de chacun, du premier au dernier.
export function detailAventuriers(partie) {
  const boite = boiteDe(partie.module);
  const detail = { ...boite.depart(), ...(partie.detail ?? {}) };
  const p0 = { ...partie, detail };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  const talons = (id, sorte) => boite.billets(detail, id, sorte).map((v) => h('span', { class: `ar-talon num ${sorte}` }, signe(SORTES[sorte].signe * v)));
  return h('div', { class: 'jeu-aventuriers detail-lc detail-ar' },
    duPremierAuDernier(partie).map((p) => {
      const d = boite.decompte(p0, p.id);
      const bonus = [d.chemin ? 'chemin le plus long +10' : null, boite.aLesGares ? `gares ${signe(d.gares)}` : null, d.globe ? 'Globe-trotter +10' : null].filter(Boolean);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'ar-talons' }, h('span', { class: 'ar-talon num piste' }, String(d.piste)), talons(p.id, 'reussis'), talons(p.id, 'rates')),
        h('p', { class: 'pied num' }, `Piste ${d.piste} · billets ${signe(d.reussis - d.rates)}${bonus.length ? ` · ${bonus.join(' · ')}` : ''}`));
    }),
    h('p', { class: 'aide petit' }, 'À égalité, le plus de billets réussis l’emporte.'));
}
