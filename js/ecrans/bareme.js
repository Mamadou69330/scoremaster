// Manches à barème (étape 12, famille 6) : un seul écran de comptage pour les jeux décrits dans js/jeux/baremes.js,
// et le détail d'une partie. Dans la lignée du lot F (Rummikub, Mille Bornes) : une tête de joueurs à toucher, la
// manche entre deux flèches, ce qui se dit une fois pour la tablée (jetons, puces, coche, pas à pas), puis, pour le
// joueur choisi, les champs que décrit son jeu : des jetons, des puces numérotées, des cartes ou des dés à toucher,
// un nombre au pavé, une coche, un pas à pas, une rangée de cartes choisies que l'on retourne. L'app applique le barème et l'écrit en toutes lettres. Les règles sont
// dans js/jeux/bareme.js (socle) et js/jeux/baremes.js (jeux).
import { h, dire } from '../ui.js';
import { de, signe, nombre } from '../jeux/donnes.js';
import { themeDuJeu } from '../jeux/themes.js';
import { clavierDeSaisie } from './commun-jeu.js';
import { enteteComptage } from './lot-c-commun.js';
import { pasAPas, saisieAuPave } from './lot-d-commun.js';
import { atelierDeDonnes, titreDeDonne, sousTitreDe, groupeDeJetons, paveDeDonnes, barreDeDonnes, detailDeDonnes } from './lot-e-commun.js';
import { teteDeJoueurs, cartoucheDeJoueur, compteur, ecrireCompteur } from './lot-f-commun.js';

const texte = (x, ...args) => (typeof x === 'function' ? x(...args) : x) ?? '';
const legende = (titre, aide) => h('div', { class: 'le-legende' }, titre, h('span', { class: 'le-note' }, aide ?? ''));

export const pageComptageBareme = (module) => function pageComptage(idPartie, { correction = false } = {}) {
  const atelier = atelierDeDonnes(idPartie, module, { correction });
  const { jeu, ids, nom } = atelier;
  const partie = () => atelier.partie();
  const complet = (id) => module.complete(atelier.donne(), partie(), id);
  const premierASaisir = () => ids.find((id) => !complet(id)) ?? ids[0];
  let qui = ids[0];
  const saisie = saisieAuPave();
  const main = (id = qui) => atelier.donne().mains?.[id] ?? {};
  // Un champ s'adresse au joueur choisi, ou à la tablée (« id » nul : ce qui se dit une fois pour tous).
  const AU_JOUEUR = { id: () => qui, lire: () => main(), nom: () => nom(qui) };
  const A_LA_TABLEE = { id: () => null, lire: () => atelier.donne().table ?? {}, nom: () => '' };

  function choisir(id) { qui = id; saisie.commencer(); atelier.repeindre(); }
  // Écrit un champ (de la tablée si « id » est nul) ; un champ décisif fait passer au joueur suivant qui reste à saisir.
  function ecrire(id, champ, valeur, avance = champ.avance) {
    const avant = id !== null && complet(id);
    return atelier.changer((d) => {
      module.poser(partie(), d, id, champ.cle, valeur);
      if (id !== null && avance && !avant && complet(id)) { qui = [...ids.slice(ids.indexOf(id) + 1), ...ids].find((autre) => !complet(autre)) ?? qui; saisie.commencer(); }
    });
  }

  // --- Les champs : chacun est bâti une fois, puis repeint (un bouton tenu ne doit pas être remplacé). ---
  function jetons(champ, cible = AU_JOUEUR) {
    const groupe = groupeDeJetons({
      titre: texte(champ.titre), note: champ.aide ?? '', classe: 'bm-champ', colonnes: champ.colonnes ?? champ.choix.length,
      choix: champ.choix.map((c) => ({ ...c, nom: c.nom ?? nom(c.valeur) })),
      lire: () => { const v = cible.lire()[champ.cle]; return v === undefined ? champ.defaut : v; },
      surChoix: (valeur) => ecrire(cible.id(), champ, valeur),
    });
    return { bloc: groupe.bloc, peindre: () => groupe.peindre() };
  }

  function puces(champ, cible = AU_JOUEUR) {
    const boutons = [];
    for (let n = champ.min ?? 0; n <= champ.max; n += 1) {
      const note = champ.note ? champ.note(n) : '';
      boutons.push({ n, bouton: h('button', { class: 'bm-puce', type: 'button', 'aria-pressed': 'false', 'aria-label': `${n}${note ? ` : ${note}` : ''}`, onclick: () => ecrire(cible.id(), champ, n) },
        h('span', { class: 'num' }, String(n)), note ? h('small', {}, note) : null) });
    }
    const titre = h('span', {});
    // « ruban » : une seule rangée qui défile sous le doigt, pour un grand choix de nombres dont les petits servent le plus.
    const groupe = h('div', { class: `bm-puces${champ.ruban ? ' bm-ruban' : ''}`, role: 'group', style: { '--colonnes': String(champ.colonnes ?? Math.min(boutons.length, 9)) } }, boutons.map((b) => b.bouton));
    const bloc = h('section', { class: 'bm-champ' }, legende(titre, champ.aide), groupe);
    let vu = null;
    return {
      bloc,
      peindre() {
        const valeur = cible.lire()[champ.cle];
        titre.textContent = texte(champ.titre, cible.nom());
        groupe.setAttribute('aria-label', titre.textContent);
        for (const b of boutons) b.bouton.setAttribute('aria-pressed', String(valeur === b.n));
        if (!champ.ruban) return;
        // Le nombre choisi revient en vue quand on change de joueur ou de valeur ; sans choix, la rangée repart du début.
        const cle = bloc.hidden ? null : `${cible.id()}:${valeur}`;
        if (cle !== null && cle !== vu) {
          const choisi = boutons.find((b) => b.n === valeur)?.bouton;
          groupe.scrollLeft = choisi ? choisi.offsetLeft - (groupe.clientWidth - choisi.offsetWidth) / 2 : 0;
        }
        vu = cle;
      },
    };
  }

  function cartes(champ) {
    const fois = champ.fois ?? 1;
    const toutes = [];
    const annotees = module.cartesDe(champ).some((carte) => carte.note !== undefined);
    const rangs = champ.rangs.map((rang) => h('div', { class: `bm-rang${rang.forme ? ` bm-forme-${rang.forme}` : ''}` },
      rang.titre ? h('span', { class: 'bm-rang-titre num' }, rang.titre) : null,
      h('div', { class: 'bm-cartes', style: { '--colonnes': String(champ.colonnes ?? rang.cartes.length) } }, rang.cartes.map((carte) => {
        const compte = compteur();
        const bouton = h('button', { class: `bm-carte${/^\d+$/.test(carte.face) ? '' : ' mot'}${annotees ? ' annotee' : ''}`, type: 'button', 'data-valeur': String(carte.valeur), onclick: () => toucher(carte) },
          h('span', { class: 'num' }, carte.face), annotees ? h('small', {}, carte.note ?? '') : null, compte);
        toutes.push({ carte, bouton, compte });
        return bouton;
      }))));
    function toucher(carte) {
      let refus = null;
      atelier.changer((d) => { refus = module.toucher(partie(), d, qui, champ, carte.valeur); });
      if (refus) dire(refus);
    }
    const rien = champ.rien ? h('button', { class: 'le-jeton bm-rien', type: 'button', 'aria-pressed': 'false', onclick: () => {
      const vide = Array.isArray(main()[champ.cle]) && main()[champ.cle].length === 0;
      ecrire(qui, champ, vide ? null : [], Boolean(champ.avanceSurRien) && !vide);
    } }, champ.rien) : null;
    const retirer = fois > 1 ? h('button', { class: 'le-jeton bm-retirer', type: 'button', onclick: () => {
      if (!(main()[champ.cle] ?? []).length) { dire('Rien à retirer.'); return; }
      atelier.changer((d) => module.retirer(partie(), d, qui, champ));
    } }, 'Retirer le dernier') : null;
    const titre = h('span', {});
    return {
      bloc: h('section', { class: `bm-champ${champ.forme ? ` bm-${champ.forme}` : ''}` }, legende(titre, champ.aide), h('div', { class: 'bm-rangs' }, rangs),
        rien || retirer ? h('div', { class: 'bm-outils' }, rien, retirer) : null),
      peindre() {
        const posees = main()[champ.cle] ?? [];
        titre.textContent = texte(champ.titre, nom(qui));
        for (const t of toutes) {
          const n = posees.filter((v) => v === t.carte.valeur).length;
          // Une carte qui n'existe qu'en un exemplaire s'allume ; les autres portent leur compte (« fois » de la carte, ou du champ).
          const sien = module.foisDe(champ, t.carte.valeur);
          if (sien === 1) t.bouton.setAttribute('aria-pressed', String(n > 0)); else ecrireCompteur(t.compte, n ? `×${n}` : '');
          // « ordonnees » : l'ordre où on les a touchées compte, chaque carte choisie porte son numéro.
          if (fois === 1 && champ.ordonnees) ecrireCompteur(t.compte, n ? String(posees.indexOf(t.carte.valeur) + 1) : '');
          t.bouton.setAttribute('aria-label', `${t.carte.nom ?? t.carte.face}${n ? (sien === 1 ? ', touché' : `, déjà ${n}`) : ''}`);
        }
        rien?.setAttribute('aria-pressed', String(Array.isArray(main()[champ.cle]) && !posees.length));
      },
    };
  }

  // Les cartes choisies dans un autre champ (« de »), rangées dans l'ordre où on les a touchées. Chacune est en haut,
  // à l'endroit, ou en bas, retournée : un toucher la fait passer de l'un à l'autre. Les places vides portent leur numéro.
  function faces(champ) {
    const source = module.tousLesChamps(partie()).find((c) => c.cle === champ.de);
    const parValeur = new Map(source.rangs.flatMap((rang) => rang.cartes.map((carte) => [carte.valeur, { ...carte, forme: rang.forme }])));
    function retourner(i) {
      const valeur = (main()[champ.de] ?? [])[i];
      if (valeur === undefined) { dire(champ.vide ?? 'Choisis d’abord une carte.'); return; }
      let refus = null;
      atelier.changer((d) => { refus = module.retourner(partie(), d, qui, champ, valeur); });
      if (refus) dire(refus);
    }
    const places = Array.from({ length: champ.places ?? source.total }, (_, i) => {
      const face = h('span', { class: 'bm-face-nom' });
      const note = h('small', {});
      const etat = h('span', { class: 'bm-face-etat' });
      return { face, note, etat, bouton: h('button', { class: 'bm-face', type: 'button', onclick: () => retourner(i) }, h('span', { class: 'bm-face-carte' }, face, note), etat) };
    });
    const titre = h('span', {});
    return {
      bloc: h('section', { class: 'bm-champ' }, legende(titre, champ.aide), h('div', { class: 'bm-faces', style: { '--colonnes': String(places.length) } }, places.map((place) => place.bouton))),
      peindre() {
        const posees = main()[champ.de] ?? [];
        const retournees = main()[champ.cle] ?? [];
        titre.textContent = texte(champ.titre, nom(qui));
        places.forEach((place, i) => {
          const carte = parValeur.get(posees[i]);
          const bas = Boolean(carte) && retournees.includes(posees[i]);
          const mot = bas ? champ.bas : champ.haut;
          place.bouton.className = `bm-face${carte ? '' : ' vide'}${carte?.forme ? ` bm-forme-${carte.forme}` : ''}${bas ? ' retournee' : ''}`;
          place.face.textContent = carte ? carte.face : String(i + 1);
          place.note.textContent = carte?.note ?? '';
          place.etat.textContent = carte ? mot ?? '' : '';
          place.bouton.setAttribute('aria-label', carte ? `${carte.nom ?? carte.face}${mot ? `, ${mot}` : ''}` : `Place ${i + 1}, vide`);
          if (carte) place.bouton.setAttribute('aria-pressed', String(bas)); else place.bouton.removeAttribute('aria-pressed');
        });
      },
    };
  }

  function coche(champ, cible = AU_JOUEUR) {
    const bouton = h('button', { class: 'le-jeton bm-coche', type: 'button', 'aria-pressed': 'false', onclick: () => ecrire(cible.id(), champ, !cible.lire()[champ.cle]) },
      h('span', { class: 'ell le-nom' }, texte(champ.titre)), champ.precision ? h('small', {}, champ.precision) : null);
    return { bloc: h('section', { class: 'bm-champ' }, bouton), peindre: () => bouton.setAttribute('aria-pressed', String(Boolean(cible.lire()[champ.cle]))) };
  }

  function pas(champ, cible = AU_JOUEUR) {
    const lire = () => cible.lire()[champ.cle] ?? champ.min ?? 0;
    const pasApas = pasAPas({ nom: texte(champ.titre), lire, changer: (delta) => {
      const n = lire() + delta;
      if (n < (champ.min ?? 0) || n > champ.max) return;
      ecrire(cible.id(), champ, n);
    } });
    return {
      bloc: h('section', { class: `bm-champ bm-pas${champ.forme ? ` bm-${champ.forme}` : ''}` }, h('span', { class: 'bm-pas-texte' }, h('span', { class: 'bm-pas-titre' }, texte(champ.titre)), champ.precision ? h('small', {}, champ.precision) : null), pasApas),
      peindre: () => pasApas.actualiser(),
    };
  }

  // Un nombre tapé au pavé : le champ est toujours prêt, la première touche après un changement de joueur le remplace.
  function auPave(champ) {
    const valeur = h('span', { class: 'le-champ-valeur num' });
    const libelle = h('span', { class: 'le-champ-libelle' });
    async function taper(touche) {
      if (touche === '-') return;
      const n = saisie.taper(touche, { max: champ.max });
      if (n === undefined) { dire(`Pas plus de ${champ.max}.`); return; }
      await ecrire(qui, champ, n);
    }
    return {
      taper,
      bloc: h('section', { class: 'bm-champ' }, h('div', { class: 'le-champ', role: 'status' },
        h('span', { class: 'le-champ-texte' }, libelle, h('span', { class: 'le-champ-precision' }, champ.precision ?? '')), valeur)),
      peindre() {
        const v = main()[champ.cle];
        libelle.textContent = texte(champ.titre, nom(qui));
        valeur.textContent = nombre(v) ? String(v) : '·';
        valeur.classList.toggle('attente', !nombre(v));
      },
    };
  }

  // Les cartes et le nombre au pavé ne s'adressent qu'à un joueur ; les autres champs servent aussi à la tablée.
  const FABRIQUES = { puces, cartes, faces, coche, pas, pave: auPave, jetons };

  let clavier = null;
  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    quitter() { clavier?.debrancher(); },
    rendre() {
      const tete = teteDeJoueurs(atelier, {
        choisi: () => qui, surChoix: choisir, bas: module.sens === 'bas',
        manche(id) { const a = module.apercu(atelier.donne(), partie(), id, nom); return a ? signe(a.points) : ''; },
      });
      const sousTitre = sousTitreDe(atelier);
      const titre = titreDeDonne(atelier, () => module.sousTitre?.(partie(), atelier.vue.m) ?? (module.texteDuSeuil && nombre(atelier.seuil) ? module.texteDuSeuil : sousTitre()));
      const tablee = module.tableDe(partie()).map((champ) => ({ champ, ...FABRIQUES[champ.type](champ, A_LA_TABLEE) }));
      const champs = module.tousLesChamps(partie()).map((champ) => ({ champ, ...FABRIQUES[champ.type](champ) }));
      const tape = champs.find((c) => c.champ.type === 'pave');
      const pave = tape ? paveDeDonnes(tape.taper) : null;
      // Le clavier d'un ordinateur tape dans le même champ ; Entrée passe au joueur suivant. Un seul à la fois, même si l'écran est rendu de nouveau.
      clavier?.debrancher();
      clavier = tape ? clavierDeSaisie(tape.taper, () => choisir(ids[(ids.indexOf(qui) + 1) % ids.length])) : null;
      clavier?.brancher();
      const resultat = cartoucheDeJoueur();
      const barre = barreDeDonnes(atelier);

      atelier.brancher(() => {
        const d = atelier.donne();
        const montres = new Set(module.champsDe(partie(), d, qui).map((c) => c.cle));
        tete.peindre(); titre.peindre(); barre.peindre();
        for (const t of tablee) t.peindre();
        for (const c of champs) { c.bloc.hidden = !montres.has(c.champ.cle); c.peindre(); }
        if (pave) pave.hidden = !montres.has(tape.champ.cle);
        const a = module.apercu(d, partie(), qui, nom);
        const points = a ? `${String(a.points).replace('-', '−')} point${Math.abs(a.points) > 1 ? 's' : ''}` : null;
        resultat.ecrire({ titre: a ? `${nom(qui)} : ${points}` : `Manche ${de(nom(qui))}`, lignes: a?.lignes ?? [], manque: atelier.manqueA() });
      }, () => { qui = premierASaisir(); saisie.commencer(); });
      qui = premierASaisir();
      atelier.repeindre();

      return h('div', { class: `ecran-fixe jeu-donnes jeu-bareme jeu-${module.id}` },
        enteteComptage(jeu, idPartie, correction),
        tete.bloc, titre.bloc,
        h('main', { class: 'le-corps' },
          tablee.map((t) => t.bloc),
          champs.map((c) => (c === tape ? [c.bloc, pave] : c.bloc)),
          resultat.bloc),
        barre.bloc);
    },
  };
};

// Détail d'une partie passée : une ligne par manche (ce qui s'y est joué), les points de chacun, les totaux.
// Quand le plus petit total gagne, un nombre négatif est une bonne nouvelle : il ne s'écrit pas en rouge.
export const detailBareme = (module) => (partie) => detailDeDonnes(partie, module, { classe: `jeu-bareme jeu-${module.id}${module.sens === 'bas' ? ' bm-bas' : ''}`, signes: true });
