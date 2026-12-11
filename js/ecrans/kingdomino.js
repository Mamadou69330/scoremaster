// Kingdomino : écran de comptage (maquette « Royaume », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/kingdomino.js. On dessine le royaume : un pinceau de terrain, puis on touche
// (ou on glisse sur) les cases ; l'outil Couronne ajoute les couronnes. L'app trouve les domaines et les bonus.
import { app, jeuDe } from '../contexte.js';
import { h, dire } from '../ui.js';
import { kingdomino, TERRAINS_KD, domainesDe, peindreCase as coupDePinceau } from '../jeux/kingdomino.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { trace } from './lot-d-commun.js';
import { moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const TRACE_CHATEAU = 'M5 21V8h2V5h2v3h2V5h2v3h2V5h2v3h2v13z M10 21v-5a2 2 0 014 0v5';
const TRACE_GOMME = 'M4 16l9-9 6 6-7 7H8z M9.5 10.5l6 6 M12 20h8';
const couronne = (taille = 15) => dessin(`<svg aria-hidden="true" class="kd-couronne" width="${taille}" height="${taille}" viewBox="0 0 24 24"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/></svg>`);
const nomTerrain = (code) => TERRAINS_KD.find((t) => t.code === code)?.nom ?? '';
const couronnesEcrites = (n) => `${n} couronne${n > 1 ? 's' : ''}`;

// Remplit une case de la grille (bouton ou simple pavé du détail) d'après son contenu.
function habiller(element, contenu, tailleCouronne = 15) {
  const terrain = typeof contenu === 'string' && contenu !== 'C' ? contenu[0] : null;
  const n = terrain ? Number(contenu[1]) || 0 : 0;
  element.dataset.terrain = contenu === 'C' ? 'chateau' : terrain ?? 'vide';
  element.replaceChildren(...(contenu === 'C' ? [trace(TRACE_CHATEAU, tailleCouronne * 2.2, 1.8)] : Array.from({ length: n }, () => couronne(tailleCouronne))));
  return { terrain, n };
}

export function pageComptageKingdomino(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...kingdomino.depart(), ...copie(depart.detail) };
  detail.royaumes ??= {};
  const taille = kingdomino.taille(detail);
  const centre = Math.floor((taille * taille) / 2);
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));

  const vue = { id: kingdomino.sansSaisie({ participants: depart.participants, detail })[0] ?? ids[0], pinceau: { outil: 'terrain', terrain: 'B' } };
  let peindre = () => {};

  function choisir(id) { vue.id = id; peindre(); }
  function joueurSuivant() { choisir(ids[(ids.indexOf(vue.id) + 1) % ids.length]); }
  function prendre(pinceau) { vue.pinceau = pinceau; peindre(); }

  function appliquer(i) {
    let royaume = kingdomino.royaume(detail, vue.id);
    // Un royaume encore vide reçoit son château au centre : l'outil Château le déplace.
    if (royaume.every((c) => c === null) && vue.pinceau.outil !== 'chateau' && vue.pinceau.outil !== 'gomme' && i !== centre) royaume[centre] = 'C';
    royaume = coupDePinceau(royaume, i, vue.pinceau);
    detail.royaumes[vue.id] = royaume;
    peindre();
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    const manque = kingdomino.blocage(p);
    if (manque) {
      const sans = kingdomino.sansSaisie(p);
      const chateaux = kingdomino.sansChateau(p);
      if (sans.length === 1 && !manque.startsWith('Le Grand Duel')) dire(`Il manque le royaume de ${nom(sans[0])}.`);
      else if (!sans.length && chateaux.length === 1) dire(`Il manque le château du royaume de ${nom(chateaux[0])} : prends l’outil Château.`);
      else dire(manque);
      const cible = sans[0] ?? chateaux[0];
      if (cible && !manque.startsWith('Le Grand Duel')) choisir(cible);
      return;
    }
    await conclure({ idPartie, detail, resultat: kingdomino.resultat(p), correction });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      // Le Grand Duel ne se joue qu'à 2 : autant le dire dès l'ouverture, avant de dessiner les royaumes.
      if (taille === 7 && ids.length !== 2) dire('Le Grand Duel se joue à 2 joueurs : relance la partie à 2, ou sans cette option.');
      const onglets = h('div', { class: 'lc-onglets' });
      const titre = h('span', { class: 'ld-titre' });
      const cases = Array.from({ length: taille * taille }, (_, i) => h('button', { class: 'kd-case', type: 'button', 'data-i': String(i) }));
      const grille = h('div', { class: 'kd-grille' }, cases);
      const pinceaux = h('div', { class: 'kd-pinceaux' }, TERRAINS_KD.map((t) => h('button', { class: 'kd-pinceau', type: 'button', 'data-terrain': t.code, onclick: () => prendre({ outil: 'terrain', terrain: t.code }) },
        h('span', { class: 'kd-pastille', 'aria-hidden': 'true' }), h('span', {}, t.nom))));
      const outil = (id, libelle, image) => h('button', { class: 'kd-outil', type: 'button', 'data-outil': id, onclick: () => prendre({ outil: id }) }, image, libelle);
      const outils = h('div', { class: 'kd-outils' }, outil('couronne', 'Couronne', couronne(20)), outil('chateau', 'Château', trace(TRACE_CHATEAU, 20, 1.8)), outil('gomme', 'Gomme', trace(TRACE_GOMME, 20, 1.8)));
      const domaines = h('div', { class: 'kd-domaines' });
      const bonus = h('div', { class: 'kd-bonus' });
      const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: terminer });

      // Peindre au doigt : un toucher agit sur la case ; en glissant, un terrain ou la gomme s'étend aux cases survolées.
      let trait = null; // { dernier } pendant qu'un doigt est posé sur la grille
      const indexSous = (e) => { const c = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.kd-case'); return c && grille.contains(c) ? Number(c.dataset.i) : -1; };
      grille.addEventListener('pointerdown', (e) => {
        const i = indexSous(e);
        if (i < 0) return;
        e.preventDefault();
        trait = { dernier: i };
        try { grille.setPointerCapture(e.pointerId); } catch { /* sans capture, le glisser s'arrête au bord */ }
        appliquer(i);
      });
      grille.addEventListener('pointermove', (e) => {
        if (!trait || !['terrain', 'gomme'].includes(vue.pinceau.outil)) return;
        const i = indexSous(e);
        if (i < 0 || i === trait.dernier) return;
        trait.dernier = i;
        appliquer(i);
      });
      const finir = () => { if (!trait) return; trait = null; enregistrer(); };
      grille.addEventListener('pointerup', finir);
      grille.addEventListener('pointercancel', finir);
      // Au clavier (Entrée ou Espace sur une case), pas de pointeur : le clic agit.
      grille.addEventListener('click', (e) => { if (e.detail !== 0) return; const c = e.target.closest('.kd-case'); if (c) { appliquer(Number(c.dataset.i)); enregistrer(); } });

      peindre = () => {
        const p = partie();
        const totaux = kingdomino.totaux(p);
        const royaume = kingdomino.royaume(detail, vue.id);
        const d = kingdomino.decompte(detail, vue.id);
        const saisis = ids.filter((id) => kingdomino.saisi(detail, id));
        const maxi = saisis.length ? Math.max(...saisis.map((id) => totaux[id])) : null;

        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => (saisis.includes(id) ? moins(totaux[id]) : '·'), enTete: (id) => saisis.length > 1 && saisis.includes(id) && totaux[id] === maxi, surChoix: choisir }));
        titre.textContent = `Royaume de ${nom(vue.id)}`;
        cases.forEach((c, i) => {
          const { terrain, n } = habiller(c, royaume[i]);
          c.setAttribute('aria-label', royaume[i] === 'C' ? 'Château' : terrain ? `${nomTerrain(terrain)}, ${couronnesEcrites(n)}` : 'Case vide');
        });
        for (const b of pinceaux.children) b.setAttribute('aria-pressed', String(vue.pinceau.outil === 'terrain' && vue.pinceau.terrain === b.dataset.terrain));
        for (const b of outils.children) b.setAttribute('aria-pressed', String(vue.pinceau.outil === b.dataset.outil));

        const liste = domainesDe(royaume, taille).filter((x) => x.points > 0).sort((a, b) => b.points - a.points);
        domaines.replaceChildren(h('span', { class: 'kd-somme' }, 'Domaines ', h('span', { class: 'num' }, String(d.domaines))),
          ...liste.map((x) => h('span', { class: 'kd-domaine num', 'aria-label': `${nomTerrain(x.terrain)} : ${x.cases} cases, ${couronnesEcrites(x.couronnes)}, ${x.points} points` }, h('span', { class: 'kd-point', 'data-terrain': x.terrain, 'aria-hidden': 'true' }), `${x.cases} × ${x.couronnes} = ${x.points}`)));
        bonus.replaceChildren(...[
          detail.harmonie ? h('span', { class: `kd-puce${d.harmonie ? ' acquis' : ''}` }, d.harmonie ? 'Harmonie +5' : 'Harmonie : royaume incomplet') : null,
          detail.milieu ? h('span', { class: `kd-puce${d.milieu ? ' acquis' : ''}` }, d.milieu ? 'Empire du milieu +10' : 'Empire du milieu : château excentré') : null,
        ].filter(Boolean));
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', kingdomino.blocage(p) !== null);
      };
      peindre();

      return h('div', { class: `ecran-fixe jeu-kingdomino${taille === 7 ? ' duel' : ''}`, style: { '--taille': String(taille) } },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        h('main', { class: 'ld-corps kd-corps' },
          h('div', { class: 'ld-consigne' }, titre, h('span', {}, 'Un terrain, puis touche les cases')),
          h('div', { class: 'kd-cadre' }, grille), pinceaux, outils, domaines, bonus),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: joueurSuivant }, 'Joueur suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : le royaume de chacun en petit, ses domaines et ses bonus, du premier au dernier.
export function detailKingdomino(partie) {
  const detail = { ...kingdomino.depart(), ...(partie.detail ?? {}) };
  const taille = kingdomino.taille(detail);
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: `jeu-kingdomino detail-lc detail-kd${taille === 7 ? ' duel' : ''}`, style: { '--taille': String(taille) } },
    duPremierAuDernier(partie).map((p) => {
      const d = kingdomino.decompte(detail, p.id);
      const royaume = kingdomino.royaume(detail, p.id);
      const bonus = [d.harmonie ? 'Harmonie +5' : null, d.milieu ? 'Empire du milieu +10' : null].filter(Boolean);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'kd-grille mini', 'aria-hidden': 'true' }, royaume.map((c) => { const e = h('span', { class: 'kd-case' }); habiller(e, c, 7); return e; })),
        h('p', { class: 'pied num' }, `Domaines : ${d.domaines}${bonus.length ? ` · ${bonus.join(' · ')}` : ''}`));
    }),
    h('p', { class: 'aide petit' }, 'Un domaine vaut ses cases multipliées par ses couronnes. À égalité : le plus grand domaine, puis le plus de couronnes.'));
}
