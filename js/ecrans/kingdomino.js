// Kingdomino : écran de comptage (maquette « Royaume », acceptée par Yanis le 11 décembre 2026) et détail d'une partie.
// La logique de score est dans js/jeux/kingdomino.js. On dessine le royaume : un pinceau de terrain, puis on touche
// (ou on glisse sur) les cases ; l'outil Couronne ajoute les couronnes. L'app trouve les domaines et les bonus.
// Kingdomino Origins (étape 12) passe par le même écran : ses terrains, des feux, une hutte. En mode Totem, un rang
// de plus (ressources restantes, totems tenus) ; en mode Tribu, une réglette d'outils (ressource, hommes des cavernes)
// à poser sur le dessin.
import { app, jeuDe } from '../contexte.js';
import { h, dire } from '../ui.js';
import { BOITES_KINGDOMINO, kingdomino, TOTEMS, TRIBU, peindreCase as coupDePinceau } from '../jeux/kingdomino.js';
import { themeDuJeu } from '../jeux/themes.js';
import { copie, dessin, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { trace, pasAPas } from './lot-d-commun.js';
import { moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const TRACE_CHATEAU = 'M5 21V8h2V5h2v3h2V5h2v3h2V5h2v3h2v13z M10 21v-5a2 2 0 014 0v5';
const TRACE_GOMME = 'M4 16l9-9 6 6-7 7H8z M9.5 10.5l6 6 M12 20h8';
const TRACE_HUTTE = 'M3 20L12 6l9 14z M9.6 9.6L12 3l2.4 6.6 M10 20v-4a2 2 0 014 0v4';
const couronne = (taille = 15) => dessin(`<svg aria-hidden="true" class="kd-couronne" width="${taille}" height="${taille}" viewBox="0 0 24 24"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/></svg>`);
// Le feu d'Origins tient la place de la couronne (même classe : mêmes tailles, mêmes parcours).
const feu = (taille = 15) => dessin(`<svg aria-hidden="true" class="kd-couronne kd-feu" width="${taille}" height="${taille}" viewBox="0 0 24 24"><path d="M12.5 2c.7 4 5.5 6.2 5.5 11.6a6 6 0 01-12 0c0-2.600 1.200-4.300 2.600-5.700.200 1.900.900 3 1.900 3.200C10.500 7.500 11 4.500 12.500 2z"/></svg>`);
const boiteDe = (module) => BOITES_KINGDOMINO.find((b) => b.id === module) ?? kingdomino;
const nomTerrain = (boite, code) => boite.terrains.find((t) => t.code === code)?.nom ?? '';
const couronnesEcrites = (boite, n) => `${n} ${n > 1 ? boite.mots.couronnes : boite.mots.couronne}`;
const marque = (boite) => (boite.origines ? feu : couronne);
const traceChateau = (boite) => (boite.origines ? TRACE_HUTTE : TRACE_CHATEAU);
const tuileTribu = (membre) => h('span', { class: `kd-tuile${membre.force ? ' guerrier' : ''}`, 'data-sorte': membre.code }, membre.court);
// Ce que regarde un homme des cavernes, dit en une ligne sous le nom du joueur.
const CONSIGNES_TRIBU = { mammouth: 'par mammouth autour', poisson: 'par poisson autour', champignon: 'par champignon autour', silex: 'par silex autour', ressource: 'par ressource autour', feu: 'par feu autour', tribu: 'par voisin de la tribu' };
const consigneTribu = (membre) => (membre.force ? `Un groupe : guerriers × forces (force ${membre.force})` : `${membre.nom} : ${membre.vaut} ${CONSIGNES_TRIBU[membre.compte]}`);

// Remplit une case de la grille (bouton ou simple pavé du détail) d'après son contenu.
function habiller(element, contenu, boite, tailleCouronne = 15) {
  const terrain = typeof contenu === 'string' && contenu !== 'C' ? contenu[0] : null;
  const n = terrain ? Number(contenu[1]) || 0 : 0;
  const ressource = boite.origines && terrain !== null && contenu[1] === 'r';
  const membre = boite.origines && terrain !== null ? TRIBU.find((t) => t.code === contenu[1]) ?? null : null;
  element.dataset.terrain = contenu === 'C' ? 'chateau' : terrain ?? 'vide';
  element.classList.toggle('kd-posee', ressource || membre !== null);
  if (contenu === 'C') element.replaceChildren(trace(traceChateau(boite), tailleCouronne * 2.2, 1.8));
  else if (ressource) element.replaceChildren(h('span', { class: 'kd-ressource' }));
  else if (membre) element.replaceChildren(tuileTribu(membre));
  else element.replaceChildren(...Array.from({ length: n }, () => marque(boite)(tailleCouronne)));
  return { terrain, n, ressource, membre };
}

// Classes de l'écran et du détail : la boîte, la grande grille, le mode d'Origins.
function classesDe(boite, detail) {
  const mode = boite.mode(detail);
  return `jeu-kingdomino${boite.origines ? ' origins' : ''}${mode ? ` mode-${mode}` : ''}${boite.taille(detail) === 7 ? ' duel' : ''}`;
}
// Ce qu'Origins ajoute aux régions, en clair : « Ressources +4 », « Totems +9 », « Tribu +40 ».
const plusDOrigins = (d) => [d.ressources ? `Ressources +${d.ressources}` : null, d.totems ? `Totems +${d.totems}` : null, d.tribu ? `Tribu +${d.tribu}` : null].filter(Boolean);

export function pageComptageKingdomino(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  const jeu = jeuDe(depart.jeu);
  const boite = boiteDe(depart.module);
  const mots = boite.mots;
  const ids = depart.participants.map((p) => p.id);
  const detail = { ...boite.depart(), ...copie(depart.detail) };
  detail.royaumes ??= {};
  const taille = boite.taille(detail);
  const mode = boite.mode(detail);
  const uneLigne = mode === 'totem' || mode === 'tribu';
  const centre = Math.floor((taille * taille) / 2);
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const nom = (id) => depot.nomParticipant(depart.participants.find((p) => p.id === id));
  const enregistrer = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));

  const vue = { id: boite.sansSaisie({ participants: depart.participants, detail })[0] ?? ids[0], pinceau: { outil: 'terrain', terrain: boite.terrains[0].code } };
  let peindre = () => {};

  function choisir(id) { vue.id = id; peindre(); }
  function joueurSuivant() { choisir(ids[(ids.indexOf(vue.id) + 1) % ids.length]); }
  function prendre(pinceau) { vue.pinceau = pinceau; peindre(); }

  function appliquer(i) {
    let royaume = boite.royaume(detail, vue.id);
    // Un royaume encore vide reçoit son château au centre : l'outil Château le déplace.
    if (royaume.every((c) => c === null) && vue.pinceau.outil === 'terrain' && i !== centre) royaume[centre] = 'C';
    royaume = coupDePinceau(royaume, i, vue.pinceau, boite.terrains);
    detail.royaumes[vue.id] = royaume;
    peindre();
  }

  async function terminer() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const p = partie();
    const manque = boite.blocage(p);
    if (manque) {
      const duel = boite.duelRefuse(p);
      const sans = boite.sansSaisie(p);
      const chateaux = boite.sansChateau(p);
      if (sans.length === 1 && !duel) dire(`Il manque ${mots.leRoyaume} de ${nom(sans[0])}.`);
      else if (!sans.length && chateaux.length === 1) dire(`Il manque ${mots.leChateau} du ${mots.royaume} de ${nom(chateaux[0])} : prends l’outil ${mots.Chateau}.`);
      else dire(manque);
      const cible = sans[0] ?? chateaux[0];
      if (cible && !duel) choisir(cible);
      return;
    }
    await conclure({ idPartie, detail, resultat: boite.resultat(p), correction });
  }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() {
      // Le Grand Duel ne se joue qu'à 2 : autant le dire dès l'ouverture, avant de dessiner les royaumes.
      if (taille === 7 && ids.length !== 2) dire(`${mots.duel} se joue à 2 joueurs : relance la partie à 2, ou sans cette option.`);
      const onglets = h('div', { class: 'lc-onglets' });
      const titre = h('span', { class: 'ld-titre' });
      const cases = Array.from({ length: taille * taille }, (_, i) => h('button', { class: 'kd-case', type: 'button', 'data-i': String(i) }));
      const grille = h('div', { class: 'kd-grille' }, cases);
      const consigne = h('span', {});
      const pinceaux = h('div', { class: 'kd-pinceaux' }, boite.terrains.map((t) => h('button', { class: 'kd-pinceau', type: 'button', 'data-terrain': t.code, onclick: () => prendre({ outil: 'terrain', terrain: t.code }) },
        h('span', { class: 'kd-pastille', 'aria-hidden': 'true' }), h('span', {}, t.nom))));
      const outil = (id, libelle, image) => h('button', { class: 'kd-outil', type: 'button', 'data-outil': id, onclick: () => prendre({ outil: id }) }, image, libelle);
      const outils = h('div', { class: 'kd-outils' }, outil('couronne', mots.Couronne, marque(boite)(20)), outil('chateau', mots.Chateau, trace(traceChateau(boite), 20, 1.8)), outil('gomme', 'Gomme', trace(TRACE_GOMME, 20, 1.8)));
      // Origins, mode Tribu : une réglette qui défile, la ressource en bois puis les dix hommes des cavernes.
      const membres = mode === 'tribu' ? [
        h('button', { class: 'kd-membre', type: 'button', 'data-outil': 'ressource', onclick: () => prendre({ outil: 'ressource' }) }, h('span', { class: 'kd-ressource', 'aria-hidden': 'true' }), h('span', {}, 'Ressource')),
        ...TRIBU.map((t) => h('button', { class: 'kd-membre', type: 'button', 'data-sorte': t.code, onclick: () => prendre({ outil: 'tribu', sorte: t.code }) }, tuileTribu(t), h('span', {}, t.nom))),
      ] : [];
      const reglette = membres.length ? h('div', { class: 'kd-tribu' }, membres) : null;
      // Origins, mode Totem : les ressources restées sur les dominos, puis les quatre totems (un seul porteur chacun).
      const reste = mode === 'totem' ? pasAPas({ nom: 'ressources restantes', lire: () => boite.ressources(detail, vue.id), changer: (delta) => { boite.changerRessources(detail, vue.id, delta); enregistrer(); peindre(); } }) : null;
      const totems = mode === 'totem' ? TOTEMS.map((t) => {
        const etat = h('span', { class: 'kd-tot-etat' });
        const bouton = h('button', { class: 'kd-tot', type: 'button', 'data-totem': t.id, onclick: () => { boite.donnerTotem(detail, t.id, vue.id); enregistrer(); peindre(); } }, h('span', { class: 'kd-tot-nom' }, t.nom), etat);
        return { t, bouton, etat };
      }) : [];
      const rangTotem = mode === 'totem' ? h('div', { class: 'kd-totem' },
        h('div', { class: 'kd-reste' }, h('span', { class: 'ld-libelle' }, h('span', {}, 'Ressources restantes'), h('span', { class: 'ld-sous' }, '1 point par ressource en bois')), reste),
        h('div', { class: 'kd-totems' }, totems.map((x) => x.bouton))) : null;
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
        const totaux = boite.totaux(p);
        const royaume = boite.royaume(detail, vue.id);
        const d = boite.decompte(detail, vue.id);
        const saisis = ids.filter((id) => boite.saisi(detail, id));
        const maxi = saisis.length ? Math.max(...saisis.map((id) => totaux[id])) : null;

        onglets.replaceChildren(...ongletsJoueurs({ participants: depart.participants, choisi: vue.id, texte: (id) => (saisis.includes(id) ? moins(totaux[id]) : '·'), enTete: (id) => saisis.length > 1 && saisis.includes(id) && totaux[id] === maxi, surChoix: choisir }));
        titre.textContent = `${mots.Royaume} de ${nom(vue.id)}`;
        const membreChoisi = vue.pinceau.outil === 'tribu' ? TRIBU.find((t) => t.code === vue.pinceau.sorte) : null;
        consigne.textContent = membreChoisi ? consigneTribu(membreChoisi) : vue.pinceau.outil === 'ressource' ? 'Les ressources en bois restantes' : 'Un terrain, puis touche les cases';
        cases.forEach((c, i) => {
          const { terrain, n, ressource, membre } = habiller(c, royaume[i], boite);
          const pose = membre ? membre.nom.toLowerCase() : ressource ? 'une ressource' : couronnesEcrites(boite, n);
          c.setAttribute('aria-label', royaume[i] === 'C' ? mots.Chateau : terrain ? `${nomTerrain(boite, terrain)}, ${pose}` : 'Case vide');
        });
        for (const b of pinceaux.children) b.setAttribute('aria-pressed', String(vue.pinceau.outil === 'terrain' && vue.pinceau.terrain === b.dataset.terrain));
        for (const b of outils.children) b.setAttribute('aria-pressed', String(vue.pinceau.outil === b.dataset.outil));
        for (const b of membres) b.setAttribute('aria-pressed', String(b.dataset.outil ? vue.pinceau.outil === 'ressource' : vue.pinceau.outil === 'tribu' && vue.pinceau.sorte === b.dataset.sorte));
        reste?.actualiser();
        for (const { t, bouton, etat } of totems) {
          const porteur = boite.porteur(detail, t.id);
          bouton.setAttribute('aria-pressed', String(porteur === vue.id));
          bouton.classList.toggle('ailleurs', porteur !== null && porteur !== vue.id);
          etat.textContent = porteur === null || porteur === vue.id ? `${t.points} points` : `chez ${nom(porteur)}`;
        }

        const liste = boite.domaines(detail, vue.id).filter((x) => x.points > 0).sort((a, b) => b.points - a.points);
        const puces = [
          ...plusDOrigins(d).map((texte) => h('span', { class: 'kd-puce acquis' }, texte)),
          detail.harmonie ? h('span', { class: `kd-puce${d.harmonie ? ' acquis' : ''}` }, d.harmonie ? `${mots.harmonie} +5` : `${mots.harmonie} : ${mots.harmonieManque}`) : null,
          detail.milieu ? h('span', { class: `kd-puce${d.milieu ? ' acquis' : ''}` }, d.milieu ? `${mots.milieu} +10` : `${mots.milieu} : ${mots.milieuManque}`) : null,
        ].filter(Boolean);
        const pastilles = liste.map((x) => h('span', { class: 'kd-domaine num', 'aria-label': `${nomTerrain(boite, x.terrain)} : ${x.cases} cases, ${couronnesEcrites(boite, x.couronnes)}, ${x.points} points` }, h('span', { class: 'kd-point', 'data-terrain': x.terrain, 'aria-hidden': 'true' }), `${x.cases} × ${x.couronnes} = ${x.points}`));
        // Avec un rang de plus sous la grille (Totem, Tribu), tout le bilan tient sur une seule ligne qui défile : les primes d'abord.
        domaines.replaceChildren(h('span', { class: 'kd-somme' }, `${mots.Domaines} `, h('span', { class: 'num' }, String(d.domaines))), ...(uneLigne ? puces : []), ...pastilles);
        bonus.replaceChildren(...(uneLigne ? [] : puces));
        principal.textContent = correction ? 'Enregistrer la correction' : 'Terminer la partie';
        principal.classList.toggle('en-attente', boite.blocage(p) !== null);
      };
      peindre();

      return h('div', { class: `ecran-fixe ${classesDe(boite, detail)}`, style: { '--taille': String(taille) } },
        enteteComptage(jeu, idPartie, correction),
        onglets,
        h('main', { class: 'ld-corps kd-corps' },
          h('div', { class: 'ld-consigne' }, titre, consigne),
          ...[h('div', { class: 'kd-cadre' }, grille), pinceaux, outils, reglette, rangTotem, domaines, bonus].filter(Boolean)),
        h('footer', { class: 'barre-action' },
          h('button', { class: 'bouton-contour grand', type: 'button', onclick: joueurSuivant }, 'Joueur suivant'),
          principal));
    },
  };
}

// Détail d'une partie passée : le royaume de chacun en petit, ses domaines et ses bonus, du premier au dernier.
export function detailKingdomino(partie) {
  const boite = boiteDe(partie.module);
  const mots = boite.mots;
  const detail = { ...boite.depart(), ...(partie.detail ?? {}) };
  const gagnants = partie.resultat?.vainqueurs ?? [];
  return h('div', { class: `${classesDe(boite, detail)} detail-lc detail-kd`, style: { '--taille': String(boite.taille(detail)) } },
    duPremierAuDernier(partie).map((p) => {
      const d = boite.decompte(detail, p.id);
      const royaume = boite.royaume(detail, p.id);
      const bonus = [...plusDOrigins(d), d.harmonie ? `${mots.harmonie} +5` : null, d.milieu ? `${mots.milieu} +10` : null].filter(Boolean);
      return h('div', { class: `lc-fiche${gagnants.includes(p.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, p, d.total),
        h('div', { class: 'kd-grille mini', 'aria-hidden': 'true' }, royaume.map((c) => { const e = h('span', { class: 'kd-case' }); habiller(e, c, boite, 7); return e; })),
        h('p', { class: 'pied num' }, `${mots.Domaines} : ${d.domaines}${bonus.length ? ` · ${bonus.join(' · ')}` : ''}`));
    }),
    h('p', { class: 'aide petit' }, mots.aide));
}
