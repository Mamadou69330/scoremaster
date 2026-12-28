// Sushi Go! et Sushi Go Party! : écrans de comptage (maquettes « Comptoir » et « Soirée » du 12 décembre 2026,
// acceptées par Yanis : « continue ») et détail d'une partie. La logique de score est dans js/jeux/sushi-go.js.
// Pas de pavé : joueur par joueur, on touche une carte pour l'ajouter. Sushi Go Party! commence par le choix du menu.
// Sushi Roll (étape 12) passe par le même comptoir : on y touche des dés, et la case des jetons ne se montre qu'à la
// dernière manche.
import { h, dire } from '../ui.js';
import { sushiGo, sushiGoParty, sushiRoll, TUILES, FAMILLES, MENUS, menuRefuse } from '../jeux/sushi-go.js';
import { de, nombre } from '../jeux/donnes.js';
import { themeDuJeu } from '../jeux/themes.js';
import { enteteComptage, dessin } from './lot-c-commun.js';
import { atelierDeDonnes, titreDeDonne, barreDeDonnes, detailDeDonnes } from './lot-e-commun.js';
import { teteDeJoueurs, cartoucheDeJoueur, compteur, ecrireCompteur } from './lot-f-commun.js';

// Dessins des cases, tracés pour l'app : des formes simples, sans rapport avec les illustrations de l'éditeur.
const RIZ = '#FFF7E8';
const NORI = '#1D2B2E';
const sushi = (dessus, trait = '') => `<rect x="3" y="12" width="18" height="7" rx="3.5" fill="${RIZ}"/><rect x="4" y="7" width="16" height="6" rx="3" fill="${dessus}"/>${trait}`;
const DESSINS = {
  omelette: sushi('#F6CF4A', `<rect x="10.5" y="6.5" width="3" height="13" fill="${NORI}"/>`),
  saumon: sushi('#FF8A6B', '<path d="M8 7.5l2 5M12 7.5l2 5M16 7.5l2 5" stroke="#FFD2C2" stroke-width="1.3"/>'),
  calamar: sushi('#E9E1F2', '<path d="M7 8.5h10" stroke="#B9A8D6" stroke-width="1.3"/>'),
  maki: `<circle cx="12" cy="12" r="9.5" fill="${NORI}"/><circle cx="12" cy="12" r="6.6" fill="${RIZ}"/><circle cx="12" cy="12" r="2.8" fill="#F0705A"/>`,
  temaki: `<path d="M4 5h16l-8 16z" fill="${NORI}"/><path d="M6.5 5h11l-1.4 3.2H7.9z" fill="${RIZ}"/><circle cx="12" cy="5.4" r="2.2" fill="#F0705A"/>`,
  california: `<circle cx="12" cy="12" r="9.5" fill="${RIZ}"/><circle cx="12" cy="12" r="5.6" fill="${NORI}"/><circle cx="12" cy="12" r="2.8" fill="#7BCB6A"/>`,
  tempura: '<path d="M5 19c2-7 6-12 13-14 1 4-3 11-10 15z" fill="#F2B950"/><path d="M5 19l-2 2" stroke="#E0705A" stroke-width="2.4" stroke-linecap="round"/>',
  sashimi: '<path d="M3 15l5-8h13l-5 8z" fill="#FF8A6B"/><path d="M9 7l-5 8M14 7l-5 8M19 7l-5 8" stroke="#FFD2C2" stroke-width="1.4"/>',
  gyoza: `<path d="M2.5 15a9.5 9.5 0 0 1 19 0z" fill="${RIZ}"/><path d="M5 15c1-2 2-2 3 0s2 2 3 0 2-2 3 0 2 2 3 0" fill="none" stroke="#C9B68F" stroke-width="1.5"/>`,
  anguille: sushi('#8B5A3C', '<path d="M6 10h12" stroke="#D9A066" stroke-width="1.4"/>'),
  tofu: `<rect x="4" y="7" width="16" height="11" rx="2" fill="${RIZ}"/><path d="M4 12.5h16" stroke="#D9CDB4" stroke-width="1.4"/>`,
  rond: `<circle cx="12" cy="12" r="8.5" fill="${RIZ}"/><rect x="8" y="14" width="8" height="6.5" fill="${NORI}"/>`,
  triangle: `<path d="M12 3l9.5 17h-19z" fill="${RIZ}"/><rect x="8.5" y="14" width="7" height="6" fill="${NORI}"/>`,
  carre: `<rect x="4" y="4" width="16" height="16" rx="2" fill="${RIZ}"/><rect x="8.5" y="13" width="7" height="7" fill="${NORI}"/>`,
  rectangle: `<rect x="2.5" y="7" width="19" height="11" rx="2" fill="${RIZ}"/><rect x="9" y="7" width="6" height="11" fill="${NORI}"/>`,
  edamame: '<path d="M3 14c3-7 13-9 18-5-2 6-12 9-18 5z" fill="#7BCB6A"/><circle cx="8.5" cy="13" r="1.8" fill="#4E9A45"/><circle cx="12.5" cy="11.5" r="1.8" fill="#4E9A45"/><circle cx="16.5" cy="10.2" r="1.8" fill="#4E9A45"/>',
  miso: '<path d="M3 11h18a9 9 0 0 1-18 0z" fill="#B5462F"/><ellipse cx="12" cy="11" rx="9" ry="2.6" fill="#E9B872"/>',
  the: '<path d="M5 9h12v4a6 6 0 0 1-12 0z" fill="#E9E1F2"/><path d="M17 10h2a2 2 0 0 1 0 4h-2" fill="none" stroke="#E9E1F2" stroke-width="1.8"/><path d="M9 6c0-1.5 1.5-1.5 1.5-3M13 6c0-1.5 1.5-1.5 1.5-3" stroke="#C9E4E4" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
  serie: '<rect x="3" y="7" width="8" height="11" rx="1.5" fill="#6FB7EE"/><rect x="8" y="6" width="8" height="11" rx="1.5" fill="#8CC6F2"/><rect x="13" y="5" width="8" height="11" rx="1.5" fill="#B5DAF7"/>',
  soja: '<path d="M9 3h6v3l2 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l2-3z" fill="#5A3A2A"/><rect x="9" y="3" width="6" height="3" fill="#E0705A"/>',
  couleurs: '<circle cx="8" cy="9" r="4.5" fill="#F0705A"/><circle cx="16" cy="9" r="4.5" fill="#7BCB6A"/><circle cx="12" cy="16" r="4.5" fill="#6FB7EE"/>',
  emporter: '<path d="M5 9h14l-1.5 11h-11z" fill="#E9E1F2"/><path d="M4 9l2-4h12l2 4z" fill="#C9B8E0"/><path d="M9 5c0-2.4 6-2.4 6 0" fill="none" stroke="#C9B8E0" stroke-width="1.6"/>',
  flan: '<path d="M6 19l2-11h8l2 11z" fill="#F2C97A"/><path d="M7.6 8h8.8l.5 2.6H7.1z" fill="#A8632B"/>',
  glace: '<path d="M8 12l4 9 4-9z" fill="#E2B36B"/><circle cx="12" cy="9" r="5" fill="#9BD08A"/>',
  pasteque: '<path d="M3 9a9 9 0 0 0 18 0z" fill="#5CB85C"/><path d="M5 9a7 7 0 0 0 14 0z" fill="#F0705A"/>',
  ananas: '<ellipse cx="12" cy="14.5" rx="5.5" ry="7" fill="#F2B950"/><path d="M12 8c-2-3-4-3-5-2 2 0 3 1 3.5 2.4M12 8c2-3 4-3 5-2-2 0-3 1-3.5 2.4M12 8V3.5" stroke="#5CB85C" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  orange: '<circle cx="12" cy="13" r="8" fill="#F59A23"/><path d="M12 5c1-2 3-2.5 4-2" stroke="#5CB85C" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  wasabi: '<path d="M5 17c0-5 3-9 7-9s7 4 7 9z" fill="#9BD08A"/>',
  jetons: `<circle cx="9" cy="10" r="6.5" fill="#6FB7EE"/><path d="M6.5 7.5l5 5M11.5 7.5l-5 5" stroke="${RIZ}" stroke-width="1.6" stroke-linecap="round"/><circle cx="16" cy="15" r="6" fill="#F2C14E"/><path d="M13.5 13.5h5M13.5 16.5h5" stroke="#7A5A12" stroke-width="1.5" stroke-linecap="round"/>`,
  retirer: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 12h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
};
const image = (sorte, taille = 24) => dessin(`<svg aria-hidden="true" width="${taille}" height="${taille}" viewBox="0 0 24 24">${DESSINS[sorte]}</svg>`);

// Sous chaque case, tant qu'elle ne rapporte rien : son barème en trois mots.
const AIDES = {
  omelette: '1 pt', saumon: '2 pts', calamar: '3 pts', omelette3: 'sur wasabi', saumon3: 'sur wasabi', calamar3: 'sur wasabi',
  maki: 'icônes', temaki: 'le plus, le moins', california: 'ta place', tempura: '5 les deux', sashimi: '10 les trois', gyoza: '1, 3, 6, 10, 15',
  anguille: '−3, puis 7', tofu: '2, 6, puis 0', rond: 'onigiri', triangle: 'onigiri', carre: 'onigiri', rectangle: 'onigiri', edamame: 'par adversaire',
  miso: '3 pts', the: 'par carte', serie: 'cartes', soja: '4 pts', couleurs: 'différentes', emporter: '2 pts',
  flan: 'à la fin', glace: 'à la fin', pasteque: 'à la fin', ananas: 'à la fin', orange: 'à la fin',
};
// La ligne du décompte que nourrit une case, et la valeur d'un sushi.
const PART = { maki: 'makis', temaki: 'temaki', california: 'california', tempura: 'tempura', sashimi: 'sashimis', gyoza: 'gyoza', anguille: 'anguille', tofu: 'tofu',
  edamame: 'edamame', miso: 'soupe miso', the: 'thé', soja: 'sauce soja', emporter: 'à emporter', ravioli: 'raviolis' };
const SUSHI = { omelette: 1, saumon: 2, calamar: 3, omelette3: 3, saumon3: 6, calamar3: 9 };
const PLACES = ['', '1er', '2e', '3e'];
const pts = (v) => `${String(v).replace('-', '−')} pt${Math.abs(v) > 1 ? 's' : ''}`;
const n = (cartes, cle) => (nombre(cartes?.[cle]) ? cartes[cle] : 0);
const NOMBRES = ['aucun', 'un', 'deux', 'trois'];
// Avec un wasabi au menu, chaque sushi « × 3 » se range juste sous le sushi simple (la grille a quatre colonnes) :
// des rangées pleines d'autres cases d'abord, puis les trois sushis et une case, puis les trois « × 3 » et le reste.
function ranger(cases) {
  const triples = cases.filter((c) => c.wasabi);
  if (!triples.length) return cases;
  const simples = cases.filter((c) => c.famille === 'nigiri' && !c.wasabi);
  const autres = cases.filter((c) => c.famille !== 'nigiri');
  const avant = Math.max(0, Math.floor((autres.length - 1) / 4) * 4);
  return [...autres.slice(0, avant), ...simples, ...autres.slice(avant, avant + 1), ...triples, ...autres.slice(avant + 1)];
}

function pageComptageSushi(regles, classe, idPartie, { correction = false } = {}) {
  const atelier = atelierDeDonnes(idPartie, regles, { correction });
  const { jeu, ids, nom, detail, depot } = atelier;
  const party = regles.party;
  const des = regles.des;
  const objet = des ? ['un dé', 'le retirer'] : ['une carte', 'la retirer'];
  const racine = h('div', { class: `ecran-fixe jeu-donnes jeu-sushi ${classe}` });
  let qui = ids[0];
  let retrait = false;

  // --- Le menu de la partie (Sushi Go Party!) ---
  const enregistrerMenu = () => (correction ? null : depot.enregistrerSaisie(idPartie, detail));
  function ecranDuMenu() {
    const interdite = (cle) => (TUILES[cle].mini && ids.length < TUILES[cle].mini ? 'ne se joue pas à deux' : TUILES[cle].maxi && ids.length > TUILES[cle].maxi ? 'ne se joue pas à plus de six' : null);
    const peindre = () => {
      for (const m of menus) m.bouton.setAttribute('aria-pressed', String(m.tuiles.length === detail.menu.length && m.tuiles.every((t) => detail.menu.includes(t))));
      for (const f of familles) {
        const choisies = detail.menu.filter((t) => TUILES[t].famille === f.cle).length;
        f.note.textContent = `${choisies} sur ${f.nb}`;
        for (const j of f.jetons) j.bouton.setAttribute('aria-pressed', String(detail.menu.includes(j.cle)));
      }
      const refus = menuRefuse(detail.menu, ids.length);
      bouton.classList.toggle('en-attente', refus !== null);
      aide.textContent = refus ?? 'Le menu reste le même pour les trois manches.';
    };
    async function fixer(tuiles) { detail.menu = [...tuiles]; peindre(); await enregistrerMenu(); }
    function basculer(cle) {
      const famille = TUILES[cle].famille;
      const { nb, nom: nomFamille } = FAMILLES[famille];
      if (detail.menu.includes(cle)) { fixer(detail.menu.filter((t) => t !== cle)); return; }
      const refus = interdite(cle);
      if (refus) { dire(`« ${TUILES[cle].nom} » ${refus}.`); return; }
      const autres = detail.menu.filter((t) => TUILES[t].famille === famille);
      if (nb === 1) { fixer([...detail.menu.filter((t) => TUILES[t].famille !== famille), cle]); return; }
      if (autres.length >= nb) { dire(`${nomFamille} : ${NOMBRES[nb]} au plus. Retires-en un d’abord.`); return; }
      fixer([...detail.menu, cle]);
    }
    async function commencer() {
      const refus = menuRefuse(detail.menu, ids.length);
      if (refus) { dire(refus); return; }
      detail.menuFixe = true;
      monter();
      await enregistrerMenu();
    }
    const menus = MENUS.map((m) => ({ ...m, bouton: h('button', { class: 'su-menu', type: 'button', 'aria-pressed': 'false', onclick: () => fixer(m.tuiles) }, m.nom) }));
    const familles = Object.entries(FAMILLES).map(([cle, f]) => {
      const note = h('span', { class: 'le-note' });
      const jetons = Object.keys(TUILES).filter((t) => TUILES[t].famille === cle).map((t) => ({
        cle: t, bouton: h('button', { class: `le-jeton${interdite(t) ? ' estompe' : ''}`, type: 'button', 'aria-pressed': 'false', onclick: () => basculer(t) }, h('span', { class: 'ell le-nom' }, TUILES[t].nom)),
      }));
      return { cle, nb: f.nb, note, jetons,
        bloc: h('section', { class: 'le-groupe' }, h('div', { class: 'le-legende' }, h('span', {}, f.nom), note),
          h('div', { class: 'le-jetons', role: 'group', 'aria-label': f.nom, style: { '--colonnes': jetons.length === 3 ? '3' : '4' } }, jetons.map((j) => j.bouton))) };
    });
    const aide = h('p', { class: 'le-rappel su-aide', 'aria-live': 'polite' });
    const bouton = h('button', { class: 'bouton-plein grand', type: 'button', onclick: commencer }, atelier.validees() > 0 ? 'Reprendre la partie' : 'Commencer la manche 1');
    peindre();
    return [
      enteteComptage(jeu, idPartie, correction),
      h('div', { class: 'su-tete-menu' }, h('h2', {}, 'Le menu de la partie'), h('p', {}, 'Les sushis, un maki, trois hors-d’œuvre, deux suppléments, un dessert')),
      h('main', { class: 'le-corps' },
        h('div', { class: 'le-legende' }, h('span', {}, 'Menus de la règle'), h('span', { class: 'le-note' }, 'Ou compose le tien dessous')),
        h('div', { class: 'su-menus', role: 'group', 'aria-label': 'Menus de la règle' }, menus.map((m) => m.bouton)),
        familles.map((f) => f.bloc),
        aide),
      h('footer', { class: 'barre-action' }, bouton),
    ];
  }

  // --- Le comptage d'une manche ---
  function ecranDeComptage() {
    const cases = ranger(regles.cases(detail));
    const menu = regles.menu(detail);
    const cartesDe = (id = qui) => atelier.donne().cartes?.[id] ?? {};
    const comptes = () => regles.comptes(atelier.donne(), atelier.partie());
    function toucher(c) {
      const valeur = n(cartesDe(), c.cle);
      let suite;
      if (c.places) suite = c.places[(c.places.indexOf(valeur) + 1) % c.places.length]; // california : 1er, 2e, 3e, puis rien
      else if (retrait) {
        if (!valeur) { dire(`${c.nom} : rien à retirer pour ${nom(qui)}.`); return; }
        suite = valeur - 1;
      } else {
        if (valeur >= c.max) { dire(`${c.nom} : ${c.max} au plus.`); return; }
        suite = valeur + 1;
      }
      atelier.changer((d) => { d.cartes = { ...(d.cartes ?? {}), [qui]: { ...cartesDe(), [c.cle]: suite } }; });
    }
    const changerMenu = async () => { detail.menuFixe = false; monter(); await enregistrerMenu(); };
    const tete = teteDeJoueurs(atelier, {
      choisi: () => qui, surChoix: (id) => { qui = id; atelier.repeindre(); },
      manche: (id) => (Object.values(cartesDe(id)).some((v) => v > 0) ? `+${comptes()[id].total}`.replace('+-', '−') : ''),
    });
    const titre = titreDeDonne(atelier, () => (des ? 'Puddings et jetons comptés à la fin' : party ? 'Desserts comptés à la fin' : 'Flans comptés à la fin'));
    const legende = h('span', {});
    const mode = h('span', { class: 'le-note' });
    const cartes = cases.map((c) => {
      const compte = compteur();
      const aide = h('span', { class: 'su-aide-carte' });
      const bouton = h('button', { class: `su-carte f-${c.famille}`, type: 'button', onclick: () => toucher(c) },
        h('span', { class: 'su-dessin' }, image(c.dessin), c.wasabi ? image('wasabi', 15) : null), h('span', { class: 'ell su-nom' }, c.nom), aide, compte);
      return { c, bouton, aide, compte };
    });
    const retirer = h('button', { class: 'su-carte su-retirer', type: 'button', 'aria-pressed': 'false', onclick: () => { retrait = !retrait; atelier.repeindre(); } }, image('retirer'), h('span', { class: 'su-nom' }, 'Retirer'));
    const resultat = cartoucheDeJoueur();
    const barre = barreDeDonnes(atelier);
    const notes = des ? [
      'Makis et puddings : compte les icônes, pas les dés.',
      'Un nigiri posé sur un wasabi se compte dans la case « × 3 », juste dessous : il vaut le triple.',
      'Les jetons Menu et Baguettes restants se comptent à la manche 3.',
    ] : [
      menu.includes('maki') && 'Makis : compte les icônes en haut des cartes, pas les cartes.',
      menu.includes('wasabi') && 'Un sushi posé sur un wasabi se compte dans la case « × 3 », juste dessous : il vaut le triple.',
      menu.includes('california') && 'California : touche la case pour passer de 1er (8 points) à 2e (5), puis 3e (2).',
      menu.includes('the') && 'Thé : « Grande série » est le nombre de cartes de ta couleur la plus fournie, Thé compris.',
      menu.includes('soja') && 'Sauce soja : « Couleurs » est le nombre de couleurs de fond différentes parmi tes cartes.',
    ].filter(Boolean);

    const blocNotes = notes.length ? h('p', { class: 'le-rappel su-notes' }, notes.join(' ')) : null;

    atelier.brancher(() => {
      const mes = cartesDe();
      // Sushi Roll, dernière manche : la case des jetons prend une rangée, les notes lui laissent la place.
      if (blocNotes) blocNotes.hidden = des && atelier.vue.m === regles.nbManches - 1;
      const compte = comptes()[qui];
      const ligneDe = (libelle) => compte.parts.find(([l]) => l === libelle);
      tete.peindre(); titre.peindre(); barre.peindre();
      legende.textContent = `${des ? 'Dés' : 'Cartes'} ${de(nom(qui))}`;
      mode.textContent = retrait ? `Touche ${objet[0]} pour ${objet[1]}` : `Touche ${objet[0]} pour l’ajouter`;
      retirer.setAttribute('aria-pressed', String(retrait));
      for (const { c, bouton, aide, compte: pastille } of cartes) {
        const valeur = n(mes, c.cle);
        const ligne = valeur && PART[c.cle] ? ligneDe(PART[c.cle]) : null;
        const points = !valeur ? null : SUSHI[c.cle] ? pts(valeur * SUSHI[c.cle]) : ligne ? `${pts(ligne[1])}${ligne[2] && ligne[2].length < 16 ? ` : ${ligne[2]}` : ''}` : null;
        ecrireCompteur(pastille, !valeur ? '' : c.places ? PLACES[c.places.indexOf(valeur)] : String(valeur));
        aide.textContent = points ?? c.indice ?? AIDES[c.cle];
        bouton.hidden = Boolean(c.derniere) && atelier.vue.m !== regles.nbManches - 1;
        aide.classList.toggle('vif', points !== null);
        bouton.setAttribute('aria-label', `${c.nom}${c.aide ? ` (${c.aide})` : ''} : ${c.places ? PLACES[c.places.indexOf(valeur)] || 'pas de place' : valeur}. Toucher pour ${c.places ? 'changer' : retrait ? 'retirer' : 'ajouter'}`);
      }
      const desserts = regles.desserts(atelier.partie())[qui];
      resultat.ecrire({
        titre: `Manche ${atelier.vue.m + 1} ${de(nom(qui))} : ${pts(compte.total).replace('pt', 'point')}`,
        lignes: [
          compte.parts.map(([libelle, v, precision]) => `${libelle} ${String(v).replace('-', '−')}${precision ? ` (${precision})` : ''}`).join(', ') || (des ? 'Aucun dé qui rapporte dans cette manche.' : 'Aucune carte qui rapporte dans cette manche.'),
          des && `Puddings : ${desserts.pudding} en tout. À la fin, le plus de puddings gagne 6 points, le moins en perd 6.`,
          des && atelier.vue.m === regles.nbManches - 1 && `Jetons restants : ${desserts.jetons}, soit ${pts(Math.floor(desserts.jetons / 2)).replace('pt', 'point')} à la fin.`,
          menu.includes('flan') && `Flans : ${desserts.flan} en tout. À la fin, le plus de flans gagne 6 points, le moins en perd 6.`,
          menu.includes('glace') && `Glaces matcha : ${desserts.glace} en tout. À la fin, 12 points par quatre.`,
          menu.includes('fruits') && `Fruits en tout : pastèque ${desserts.pasteque}, ananas ${desserts.ananas}, orange ${desserts.orange}. Comptés à la fin, par sorte.`,
        ],
        manque: atelier.manqueA(),
      });
    }, () => { qui = ids[0]; retrait = false; });
    atelier.repeindre();

    const options = party && !correction ? { actions: [{ icone: 'crayon', libelle: 'Changer le menu', precision: 'Les cartes déjà comptées sont gardées', agir: changerMenu }] } : {};
    return [
      enteteComptage(jeu, idPartie, correction, options),
      tete.bloc, titre.bloc,
      h('main', { class: 'le-corps' },
        h('div', { class: 'le-legende' }, legende, mode),
        h('div', { class: `su-cartes${cartes.length > 15 ? ' serre' : ''}` }, cartes.map((x) => x.bouton), retirer),
        resultat.bloc,
        blocNotes),
      barre.bloc,
    ];
  }

  function monter() { racine.replaceChildren(...(party && !detail.menuFixe && !correction ? ecranDuMenu() : ecranDeComptage()).flat().filter(Boolean)); }

  return {
    partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
    rendre() { monter(); return racine; },
  };
}

export const pageComptageSushiGo = (idPartie, options) => pageComptageSushi(sushiGo, 'jeu-sushi-go', idPartie, options);
export const pageComptageSushiGoParty = (idPartie, options) => pageComptageSushi(sushiGoParty, 'jeu-sushi-go-party', idPartie, options);
export const pageComptageSushiRoll = (idPartie, options) => pageComptageSushi(sushiRoll, 'jeu-sushi-roll', idPartie, options);

// Détail d'une partie passée : une ligne par manche, les desserts comptés à la fin, les totaux ; pour Party, le menu joué.
export const detailSushiGo = (partie) => detailDeDonnes(partie, sushiGo, { classe: 'jeu-sushi jeu-sushi-go' });
export const detailSushiRoll = (partie) => detailDeDonnes(partie, sushiRoll, { classe: 'jeu-sushi jeu-sushi-roll' });
export const detailSushiGoParty = (partie) => h('div', { class: 'su-detail' },
  h('p', { class: 'su-menu-joue' }, `Menu : ${sushiGoParty.menu(partie.detail).map((t) => TUILES[t].nom).join(', ')}`),
  detailDeDonnes(partie, sushiGoParty, { classe: 'jeu-sushi jeu-sushi-go-party' }));
