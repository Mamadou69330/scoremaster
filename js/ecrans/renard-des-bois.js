// Le Renard des Bois – écran de comptage (maquette « Conte », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/renard-des-bois.js. Pas de pavé : une bande de 13 cartes qu'on touche ou qu'on
// glisse pour partager les plis entre les deux joueurs, et trois tuiles pour dire qui a ramassé chaque 7.
import { app, jeuDe } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, pastilles, dire, nomAffiche } from '../ui.js';
import { renard, SEPT, PLIS_RENARD } from '../jeux/renard-des-bois.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteJeu, ouvrirMenuJeu } from './commun-jeu.js';
import { pageFin } from './partie.js';
import { preparerFete } from './fete.js';

const SVG = 'http://www.w3.org/2000/svg';
// Les trois couleurs du jeu, dessinées pour l'app : une cloche, une clé, une lune.
const TRACES = {
  cloche: 'M5.5 17h13 M7 17v-5a5 5 0 0 1 10 0v5 M12 5v2 M10.4 20a1.7 1.7 0 0 0 3.2 0',
  cle: 'M11.6 12a3.6 3.6 0 1 0-7.2 0a3.6 3.6 0 1 0 7.2 0Z M11.6 12H20 M17 12v3 M20 12v2.4',
  lune: 'M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5Z',
};
const NOMS = { cloche: 'cloches', cle: 'clés', lune: 'lunes' };
function picto(couleur, taille = 24) {
  const svg = document.createElementNS(SVG, 'svg');
  for (const [a, v] of Object.entries({ 'aria-hidden': 'true', width: taille, height: taille, viewBox: '0 0 24 24', 'stroke-width': 1.8, class: 'trace' })) svg.setAttribute(a, v);
  const c = document.createElementNS(SVG, 'path');
  c.setAttribute('d', TRACES[couleur]);
  svg.append(c);
  return svg;
}

// Libellés sans genre : l'app ne connaît pas celui des joueurs.
const PALIERS = { humilite: 'Humilité', defaite: 'Défaite', victoire: 'Victoire', cupidite: 'Cupidité' };
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const signe = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const EN_LETTRES = ['', 'un 7', 'deux 7', 'trois 7'];
const resume = (plis, sept) => [pluriel(plis, 'pli'), EN_LETTRES[sept]].filter(Boolean).join(', ');
const sapins = () => h('div', { class: 'rb-sapins', 'aria-hidden': 'true' }, h('span', {}), h('span', {}), h('span', {}), h('span', {}));
const trio = () => h('div', { class: 'rb-trio', 'aria-hidden': 'true' }, SEPT.map((c) => picto(c, 16)));

// Couleurs des deux joueurs sur la bande : celles de leurs profils ; si elles sont pareilles, le second passe à l'ivoire.
function couleurs(partie) {
  const de = (p) => app.depot.joueur(p.joueurs[0])?.couleur ?? '#8E99AE';
  const [a, b] = partie.participants.map(de);
  return [a, a.toLowerCase() === b.toLowerCase() ? '#F6EEDC' : b];
}

// Une manche passée, sur une ligne : points et résumé de chaque joueur de part et d'autre du numéro de manche.
function ligneManche(manche, m, ids, attributs = null) {
  const c = renard.manche(manche, ids);
  const [a, b] = ids;
  const contenu = [
    h('span', { class: 'rb-pts num' }, c.complet ? signe(c.points[a]) : '·'),
    h('span', { class: 'rb-resume' }, c.complet ? resume(c.plis[a], c.sept[a]) : ''),
    h('span', { class: 'rb-numero' }, `Manche ${m + 1}`),
    h('span', { class: 'rb-resume droite' }, c.complet ? resume(c.plis[b], c.sept[b]) : ''),
    h('span', { class: 'rb-pts droite num' }, c.complet ? signe(c.points[b]) : '·'),
  ];
  return attributs ? h('button', { type: 'button', class: 'rb-ligne', ...attributs }, contenu) : h('div', { class: 'rb-ligne' }, contenu);
}

export function pageComptageRenard(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const [A, B] = ids;
  const detail = JSON.parse(JSON.stringify(depart.detail?.manches?.length ? depart.detail : renard.depart()));
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const participant = (id) => depart.participants.find((p) => p.id === id);
  const nom = (id) => depot.nomParticipant(participant(id));
  const [couleurA, couleurB] = couleurs(depart);
  const enCours = () => detail.manches.length - 1;
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  let vue = enCours();
  let peindre = () => {};

  const manche = () => detail.manches[vue];
  async function fixer(plis, { garder = true } = {}) {
    manche().plis = Math.min(PLIS_RENARD, Math.max(0, plis));
    peindre();
    if (garder) await enregistrer();
  }
  // « +1 pli » : la frontière avance d'une carte. Tant que rien n'est partagé, on part du milieu.
  const unDePlus = (id) => {
    const plis = manche().plis;
    if (typeof plis !== 'number') return fixer(id === A ? 7 : 6);
    return fixer(plis + (id === A ? 1 : -1));
  };
  async function tourner(couleur) {
    const sept = (manche().sept ??= {});
    sept[couleur] = sept[couleur] === A ? B : sept[couleur] === B ? null : A;
    peindre();
    await enregistrer();
  }

  async function valider() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    if (!correction && vue < enCours()) { vue = enCours(); peindre(); return; }
    if (!correction && typeof detail.manches[enCours()].plis !== 'number') { dire(`Partage d’abord les 13 plis de la manche ${enCours() + 1}.`); return; }
    const p = partie();
    const manque = renard.blocage(p);
    if (manque) { dire(manque); return; }
    if (correction) {
      const garde = { ...detail, manches: renard.jouees(p) };
      await depot.corrigerPartie(idPartie, garde, renard.resultat({ ...p, detail: garde }));
      dire('Correction enregistrée : le classement et les statistiques sont à jour.');
      nav.fermer();
    } else if (renard.seuilAtteint(p)) {
      await depot.enregistrerSaisie(idPartie, detail);
      await depot.terminerPartie(idPartie, renard.resultat(p));
      nav.remplacer(pageFin(idPartie, { fete: true }));
    } else {
      detail.manches.push(renard.nouvelleManche());
      vue = enCours();
      peindre(); // avant l'enregistrement : un toucher immédiat ne doit pas tomber dans la manche validée
      await depot.enregistrerSaisie(idPartie, detail);
    }
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      const seuil = renard.seuil(partie());
      const panneau = (id, droite) => {
        const points = h('span', { class: 'rb-gain num' });
        const total = h('span', { class: 'rb-total' });
        const jauge = h('span', { style: { background: id === A ? couleurA : couleurB } });
        const reste = h('span', { class: 'rb-reste' });
        const bloc = h('div', { class: `rb-panneau${droite ? ' droite' : ''}` },
          h('div', { class: 'rb-qui' }, pastilles(participant(id), 30), h('span', { class: 'ell rb-nom' }, nom(id)), h('span', { class: 'rb-vide' }), points),
          h('div', { class: 'rb-score' }, total, h('span', { class: 'rb-sur' }, `sur ${seuil}`)),
          h('div', { class: 'rb-jauge' }, jauge),
          reste);
        return { bloc, points, total, jauge, reste };
      };
      const panneaux = { [A]: panneau(A, false), [B]: panneau(B, true) };
      const titreManche = h('span', { class: 'titre-jeu rb-manche' });
      const consigne = h('span', { class: 'rb-consigne' });
      const cartes = Array.from({ length: PLIS_RENARD }, () => h('span', {}));
      const bande = h('div', { class: 'rb-bande', role: 'slider', tabindex: '0', 'aria-label': `Plis de ${nom(A)}`, 'aria-valuemin': '0', 'aria-valuemax': String(PLIS_RENARD), style: { '--a': couleurA, '--b': couleurB } }, cartes);
      const partA = h('span', { class: 'rb-part' });
      const partB = h('span', { class: 'rb-part droite' });
      const tuiles = h('div', { class: 'rb-sept' });
      const passees = h('div', { class: 'rb-passees' });
      const bouton = h('button', { class: 'bouton-plein grand', type: 'button', onclick: valider });

      // Toucher ou glisser sur la bande : la frontière se pose au plus près du doigt.
      const viser = (e) => { const r = bande.getBoundingClientRect(); return Math.round(((e.clientX - r.left) / r.width) * PLIS_RENARD); };
      let glisse = false;
      bande.addEventListener('pointerdown', (e) => { glisse = true; try { bande.setPointerCapture(e.pointerId); } catch { /* capture facultative */ } fixer(viser(e), { garder: false }); });
      bande.addEventListener('pointermove', (e) => { if (glisse && viser(e) !== manche().plis) fixer(viser(e), { garder: false }); });
      const lacher = () => { if (glisse) { glisse = false; enregistrer(); } };
      bande.addEventListener('pointerup', lacher);
      bande.addEventListener('pointercancel', lacher);
      bande.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        unDePlus(e.key === 'ArrowRight' ? A : B);
      });

      peindre = () => {
        const p = partie();
        const m = manche();
        const calcul = renard.manche(m, ids);
        const totaux = renard.totaux(p);
        for (const id of ids) {
          const x = panneaux[id];
          x.points.textContent = calcul.complet ? signe(calcul.points[id]) : '';
          x.points.hidden = !calcul.complet;
          x.total.textContent = String(totaux[id]);
          x.jauge.style.width = `${Math.min(100, Math.round((totaux[id] / seuil) * 100))}%`;
          x.reste.textContent = totaux[id] >= seuil ? `${seuil} points atteints` : `encore ${pluriel(seuil - totaux[id], 'point')}`;
        }
        titreManche.textContent = `Manche ${vue + 1}`;
        consigne.textContent = correction || vue < enCours() ? 'Correction de cette manche' : 'Touche ou glisse pour partager les 13 plis';
        const plis = typeof m.plis === 'number' ? m.plis : null;
        cartes.forEach((carte, i) => { carte.className = plis === null ? '' : i < plis ? `a${i === plis - 1 ? ' bord' : ''}` : 'b'; });
        bande.setAttribute('aria-valuenow', String(plis ?? 0));
        bande.setAttribute('aria-valuetext', plis === null ? 'Plis pas encore partagés' : `${nom(A)} ${pluriel(plis, 'pli')}, ${nom(B)} ${pluriel(PLIS_RENARD - plis, 'pli')}`);
        const part = (bloc, n) => {
          if (n === null) { bloc.replaceChildren(h('span', { class: 'rb-plis' }, '13 plis'), h('span', { class: 'rb-palier' }, 'à partager')); return; }
          const { points, palier } = renard.pointsPlis(n);
          bloc.replaceChildren(h('span', { class: 'rb-plis' }, pluriel(n, 'pli')), h('span', { class: 'rb-palier' }, `${PALIERS[palier]} : ${pluriel(points, 'point')}`));
        };
        part(partA, plis);
        part(partB, plis === null ? null : PLIS_RENARD - plis);
        if (plis === null) partB.replaceChildren();

        tuiles.replaceChildren(...SEPT.map((couleur) => {
          const qui = m.sept?.[couleur] ?? null;
          return h('button', { type: 'button', class: `rb-tuile${qui === A ? ' a' : qui === B ? ' b' : ''}`, style: { '--a': couleurA, '--b': couleurB },
            'aria-label': `7 de ${NOMS[couleur]} : ${qui ? `ramassé par ${nom(qui)}` : 'pas sorti'}. Toucher pour changer.`, onclick: () => tourner(couleur) },
            h('span', { class: 'rb-sept-haut' }, h('span', { class: 'rb-carte7' }, '7'), picto(couleur)),
            qui ? h('span', { class: 'rb-sept-qui' }, pastilles(participant(qui), 18), h('span', { class: 'ell' }, `${nom(qui)} +1`)) : h('span', { class: 'rb-sept-qui' }, 'Pas sorti'));
        }));

        const autres = detail.manches.map((x, i) => [x, i]).filter(([, i]) => (correction ? true : i < enCours()));
        passees.replaceChildren(...autres.map(([x, i]) => ligneManche(x, i, ids, { 'aria-pressed': String(i === vue), 'aria-label': `Corriger la manche ${i + 1}`, onclick: () => { vue = i === vue && !correction ? enCours() : i; peindre(); } })));
        passees.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });

        const n = enCours() + 1;
        const complete = typeof detail.manches[enCours()].plis === 'number';
        bouton.textContent = correction ? 'Enregistrer la correction' : vue < enCours() ? `Revenir à la manche ${n}` : complete && renard.seuilAtteint(p) ? 'Terminer la partie' : `Valider la manche ${n}`;
        bouton.classList.toggle('en-attente', correction ? renard.blocage(p) !== null : vue === enCours() && !complete);
      };
      peindre();

      return h('div', { class: 'ecran-fixe jeu-renard' },
        sapins(),
        enteteJeu(correction
          ? { gauche: 'fermer', libelleGauche: 'Annuler la correction', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom) }
          : { gauche: 'retour', libelleGauche: 'Quitter : la partie reste en cours', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom), menu: () => ouvrirMenuJeu(idPartie) }),
        trio(),
        h('section', { class: 'rb-panneaux' }, panneaux[A].bloc, panneaux[B].bloc),
        h('section', { class: 'rb-partage' },
          h('div', { class: 'rb-tete' }, titreManche, consigne),
          bande,
          h('div', { class: 'rb-parts' }, partA, partB),
          h('div', { class: 'rb-plus' },
            h('button', { type: 'button', class: 'rb-un', onclick: () => unDePlus(A), 'aria-label': `Un pli de plus pour ${nom(A)}` }, pastilles(participant(A), 22), '+1 pli'),
            h('button', { type: 'button', class: 'rb-un', onclick: () => unDePlus(B), 'aria-label': `Un pli de plus pour ${nom(B)}` }, '+1 pli', pastilles(participant(B), 22)))),
        h('section', { class: 'rb-septs' },
          h('div', { class: 'rb-tete' }, h('span', { class: 'rb-question' }, 'Qui a ramassé les 7 ?'), h('span', { class: 'rb-consigne' }, '1 point par 7')),
          tuiles),
        h('main', { class: 'rb-historique' }, passees),
        h('footer', { class: 'barre-action' }, bouton));
    },
  };
}

// Détail d'une partie passée : les deux totaux, puis les manches une à une, en lecture seule.
export function detailRenard(partie) {
  const ids = partie.participants.map((p) => p.id);
  const manches = renard.jouees(partie);
  const totaux = renard.totaux({ ...partie, detail: { manches } });
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: 'jeu-renard detail-renard' },
    h('div', { class: 'rb-duel' }, partie.participants.map((p, i) => h('div', { class: `rb-camp${i ? ' droite' : ''}${gagnants.includes(p.id) ? ' gagne' : ''}` },
      pastilles(p, 36), h('span', { class: 'ell rb-nom' }, app.depot.nomParticipant(p)), h('span', { class: 'rb-total' }, String(totaux[p.id]))))),
    h('div', { class: 'rb-passees' }, manches.map((manche, m) => ligneManche(manche, m, ids))),
    h('p', { class: 'rb-note' }, `Partie en ${renard.seuil(partie)} points. De 0 à 3 plis ou de 7 à 9 : 6 points ; 4, 5 ou 6 plis : 1, 2 ou 3 points ; 10 plis et plus : rien. Un point par 7 ramassé.`));
}
