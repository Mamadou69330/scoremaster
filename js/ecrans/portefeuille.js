// Portefeuilles : l'écran commun aux dix jeux de la famille 4 de l'étape 12 (1830, 1846, Shikoku 1889, 1862,
// 18Chesapeake, Imperial, Skymines, Stockpile, Chicago 1875, Panamax), aux jeux à valeur commune de la famille 5
// (Reef Encounter, Arkadia, Dogs of War, Merchants Cove, Les Basses Terres), et le détail d'une partie.
// La logique de score est dans js/jeux/portefeuille.js, la description de chaque jeu dans js/jeux/portefeuilles.js
// et js/jeux/valeurs-communes.js.
// Un jeu par manches (Botswana, « portefeuilleParManches ») garde le même écran : chaque manche a sa feuille, un
// bandeau dit où l'on en est et laisse revenir en arrière, les onglets portent le total de la partie.
// Rialto classe les joueurs dans chaque quartier (« rangs ») : la tuile d'un quartier dit la place et les points,
// la tuile « Doge » ouvre les places de la piste, et à deux le joueur virtuel a son onglet, après les joueurs.
// Wyatt Earp et Startups partagent la valeur d'un titre par une règle à eux (« partage ») : la tuile d'un joueur dit sa
// part, celle de la table ce qui reste (« surTable »). Startups n'a pas de valeur commune (« cours.fixe ») : pas
// d'onglet de table. Wyatt Earp finit à un seuil et tranche l'égalité par une question (le duel).
// QE, Cléopâtre et New Angeles (js/jeux/singuliers.js) : des lignes muettes ou à barème, un jeton seul par joueur (sa
// société, sa carte Rival), des primes calculées et le sort de chacun écrits sous ses tuiles (« bonus », « sort »),
// l'onglet d'un joueur éliminé barré (« hors »), et des vainqueurs que le plus gros total ne désigne pas (« gagnants »).
// Fire in the Lake et Liberty or Death (série COIN, même fichier) : les valeurs du plateau dans l'onglet de la table,
// chacune avec son plafond (« max » du titre), le traité écrit Oui ou Non (« ecrit » du titre) ; sous les tuiles, la
// marge de chaque faction et qui la mène (« tableau ») ; chaque joueur a une tuile, ses factions, en jetons.
//
// Dans la lignée de Dominion (lot D) : des tuiles qu'on touche, puis un nombre au pavé. Le premier onglet est celui
// de la table (la Bourse, les Puissances, les Stations, le Marché) : la valeur commune de chaque titre s'y saisit une
// seule fois. Puis un onglet par joueur : ses lignes (argent...), ses parts de chaque titre, et ce qu'elles valent.
// Une tuile à jetons (compagnies privées, primes, obligations d'une nation) remplace le pavé par ses jetons : un
// jeton unique quitte son porteur quand un autre joueur le prend.
// Préfixe des classes : « pf- ».
import { app, jeuDe } from '../contexte.js';
import { h, icone, dire, ouvrirFeuille, action, confirmer } from '../ui.js';
import { themeDuJeu } from '../jeux/themes.js';
import { rangEcrit } from '../socle/classement.js';
import { de } from '../jeux/donnes.js';
import { clavierDeSaisie, paveNumerique } from './commun-jeu.js';
import { copie, enteteComptage, ongletsJoueurs, conclure, teteDeJoueur, duPremierAuDernier } from './lot-c-commun.js';
import { saisieAuPave } from './lot-d-commun.js';
import { pavePlis, signe, moins } from './plis-a-paris.js';
import { preparerFete } from './fete.js';

const TABLE = 'table';
const couleur = (c) => (c ? { '--c': c } : null);
const points = (n) => (n ? signe(n) : '0');

export function pageComptagePortefeuille(entier) {
  // Un jeu par manches confie chaque manche à son portefeuille : « module » est toujours celui d'une feuille.
  const module = entier.manches ? entier.feuille : entier;
  const textes = module.regles.textes;
  const nomSorte = (s) => (module.sortes.length > 1 ? `${s.nom}${s.precision ? ` · ${s.precision}` : ''}` : textes.parts ?? (module.obligations ? 'Obligations' : 'Actions'));

  return function pageComptage(idPartie, { correction = false } = {}) {
    const depot = app.depot;
    const depart = depot.partie(idPartie);
    const jeu = jeuDe(depart.jeu);
    const ids = depart.participants.map((p) => p.id);
    // Par manches : « tout » est le détail de la partie, « detail » la feuille de la manche « m » (la dernière à la reprise).
    let tout = entier.manches ? { ...entier.depart(), ...copie(depart.detail) } : null;
    let m = tout ? entier.feuilles(tout).length - 1 : 0;
    const feuilleDe = (k) => ({ cours: {}, mains: {}, ...copie(entier.feuilles(tout)[k]) });
    let detail = tout ? feuilleDe(m) : { ...module.depart(), ...copie(depart.detail) };
    detail.cours ??= {};
    detail.mains ??= {};
    if (module.selonTablee) detail.tablee ??= ids.length; // une partie d'avant ce réglage : la tablée se relit
    const titres = module.titres(detail);
    const partie = () => ({ ...depot.partie(idPartie), detail });
    const entiere = () => ({ ...depot.partie(idPartie), detail: entier.ecrire(tout, m, detail) });
    // Le joueur virtuel, quand la tablée l'appelle : il a son onglet, sa place sur la piste, et ne marque rien.
    const fantome = module.rivaux(depart).find((id) => !ids.includes(id)) ?? null;
    const rivaux = fantome ? [...ids, fantome] : ids;
    const nom = (id) => (id === fantome ? module.regles.virtuel.nom : depot.nomParticipant(depart.participants.find((p) => p.id === id)));
    const nomCourt = (id) => (id === fantome ? module.regles.virtuel.court : nom(id));
    const enregistrer = () => {
      if (tout) tout = entier.ecrire(tout, m, detail);
      return correction ? null : depot.enregistrerSaisie(idPartie, tout ?? detail);
    };
    const cotes = () => titres.filter((t) => module.cours(detail, t.id) !== null).length;
    // Sans valeur commune à saisir, pas d'onglet de table : on commence par le premier joueur.
    const sansTable = typeof module.coursRegle.fixe === 'number';
    const ACCUEIL = sansTable ? ids[0] : TABLE;

    // Les tuiles d'un onglet, dans l'ordre de l'écran. « groupe » : la grille où la tuile se range.
    function tuilesDe(onglet) {
      if (onglet === TABLE) return titres.map((titre) => ({ cle: `cours:${titre.id}`, type: 'cours', titre, groupe: 'titres' }));
      const lignes = module.lignes.filter((ligne) => onglet !== fantome || ligne.ordre)
        .map((ligne) => ({ cle: `ligne:${ligne.id}`, type: ligne.jetons || ligne.appui || ligne.ordre ? 'jetons' : 'ligne', ligne, jetons: ligne.id, groupe: 'lignes' }));
      const montres = module.regles.filtre ? module.enJeu(partie()) : titres;
      if (module.obligations) return [...lignes, ...montres.map((titre) => ({ cle: `titre:${titre.id}`, type: 'jetons', titre, jetons: titre.id, groupe: 'parts' }))];
      return [...lignes, ...module.sortes.flatMap((sorte) => montres.filter((titre) => module.sortesDe(titre.id).includes(sorte))
        .map((titre) => ({ cle: `parts:${sorte.id}:${titre.id}`, type: 'parts', sorte, titre, groupe: sorte.id })))];
    }
    function vide(onglet, t) {
      if (t.type === 'cours') return module.cours(detail, t.titre.id) === null;
      if (t.type === 'ligne') return module.nombre(detail, onglet, t.ligne.id) === null;
      if (t.type === 'parts') return module.parts(detail, onglet, t.sorte.id, t.titre.id) === null;
      return module.jetons(detail, onglet, t.jetons).length === 0;
    }
    const premiere = (onglet) => { const tuiles = tuilesDe(onglet); return (tuiles.find((t) => vide(onglet, t)) ?? tuiles[0])?.cle ?? null; };

    const sansRien = ids.find((id) => !module.saisi(detail, id));
    const vue = { onglet: cotes() > 0 && sansRien ? sansRien : ACCUEIL, cle: null };
    vue.cle = premiere(vue.onglet);
    const pave = saisieAuPave();
    let peindre = () => {};

    const active = () => tuilesDe(vue.onglet).find((t) => t.cle === vue.cle) ?? null;
    function choisir(onglet, cle = premiere(onglet)) { Object.assign(vue, { onglet, cle }); pave.commencer(); peindre(); }
    const ordre = sansTable ? rivaux : [TABLE, ...rivaux];
    const ongletSuivant = () => choisir(ordre[(ordre.indexOf(vue.onglet) + 1) % ordre.length]);
    // « Suivant » (touche Entrée) : la tuile d'après, puis l'onglet d'après.
    function suivant() {
      const tuiles = tuilesDe(vue.onglet);
      const i = tuiles.findIndex((t) => t.cle === vue.cle);
      if (i >= 0 && i < tuiles.length - 1) choisir(vue.onglet, tuiles[i + 1].cle);
      else ongletSuivant();
    }

    async function taper(touche) {
      const t = active();
      if (!t || t.type === 'jetons') return;
      const max = t.type === 'cours' ? module.maxCours(detail, t.titre.id) : t.type === 'parts' ? module.partsRegle.max : t.ligne.max ?? 99999;
      const min = t.type === 'cours' ? module.coursRegle.min : 0;
      const n = pave.taper(touche, { max, min, signe: min < 0 });
      if (n === undefined) { if (/^[0-9]$/.test(touche)) dire(min ? `De ${moins(min)} à ${max}.` : `Pas plus de ${max}.`); return; }
      if (t.type === 'cours') detail = module.fixerCours(detail, t.titre.id, n);
      else if (t.type === 'parts') detail = module.fixerParts(detail, vue.onglet, t.sorte.id, t.titre.id, n);
      else detail = module.fixerLigne(detail, vue.onglet, t.ligne.id, n);
      peindre();
      await enregistrer();
    }
    async function prendre(idJeton) {
      const t = active();
      if (!t || t.type !== 'jetons') return;
      const { detail: suite, repris } = module.basculer(detail, rivaux, vue.onglet, t.jetons, idJeton);
      detail = suite;
      if (repris) dire(repris === fantome ? 'Repris au joueur virtuel.' : `Repris à ${nom(repris)}.`);
      peindre();
      await enregistrer();
    }

    // Égalité en tête, quand la règle la départage par une question (l'ordre du tour final à Panamax).
    function demanderDepartage(egaux, q = module.question) {
      return new Promise((resoudre) => {
        let reponse = null;
        const feuille = ouvrirFeuille({
          titre: q.titre,
          contenu: [
            h('p', { class: 'aide' }, q.question),
            ...egaux.map((id) => action('joueur', nom(id), { precision: q.gagne, onclick: () => { reponse = id; feuille.fermer(); } })),
            action('couronne', 'On ne sait plus', { precision: 'La victoire est partagée', onclick: () => { reponse = 'egal'; feuille.fermer(); } }),
          ],
          surFermeture: () => resoudre(reponse),
        });
      });
    }

    // La feuille en cours est-elle complète (égalité mise à part) ? Sinon le dit, et mène à ce qui manque.
    function verifier() {
      const p = partie();
      const manque = module.blocage({ ...p, detail: { ...detail, departage: 'egal' } });
      if (!manque) return true;
      const sans = module.sansSaisie(p);
      const [sansCours] = module.sansCours(p);
      const [sansLigne] = module.sansLigne(p);
      if (sans.length) { dire(sans.length === 1 ? `Il manque ${module.mainRegle.manque} ${de(nom(sans[0]))}.` : manque); choisir(sans[0]); }
      else if (sansLigne) { dire(`Il manque ${sansLigne.ligne.manque ?? sansLigne.ligne.nom} ${de(nom(sansLigne.id))}.`); choisir(sansLigne.id, `ligne:${sansLigne.ligne.id}`); }
      else if (sansCours) { dire(manque); choisir(TABLE, `cours:${sansCours.id}`); }
      else if (typeof module.coursRegle.somme === 'number' && module.sommeCours(detail) !== module.coursRegle.somme) { dire(manque); choisir(TABLE, vue.onglet === TABLE ? vue.cle : `cours:${titres[0].id}`); }
      else if (module.sansRang(p).length) { dire(manque); choisir(module.sansRang(p)[0], `ligne:${module.regles.rangs.ligne}`); }
      else dire(manque);
      return false;
    }

    // --- Par manches ---
    function allerA(k) {
      tout = entier.ecrire(tout, m, detail);
      m = k;
      detail = feuilleDe(m);
      choisir(vue.onglet);
    }
    async function nouvelleManche() {
      if (!verifier()) return;
      tout = entier.ouvrir(entier.ecrire(tout, m, detail));
      m = entier.feuilles(tout).length - 1;
      detail = feuilleDe(m);
      choisir(ACCUEIL);
      await enregistrer();
    }
    // Égalité en tête à la fin : la règle fait jouer une manche de plus à tous.
    function proposerManche() {
      return new Promise((resoudre) => {
        let reponse = null;
        const feuille = ouvrirFeuille({
          titre: 'Égalité en tête',
          contenu: [
            h('p', { class: 'aide' }, 'La règle fait jouer une manche de plus, à tous les joueurs.'),
            action('plus', 'Jouer une manche de plus', { precision: 'Puis on recompte', onclick: () => { reponse = 'jouer'; feuille.fermer(); } }),
            action('couronne', 'S’arrêter là', { precision: 'La victoire est partagée', onclick: () => { reponse = 'partager'; feuille.fermer(); } }),
          ],
          surFermeture: () => resoudre(reponse),
        });
      });
    }
    async function terminerParManches() {
      preparerFete(jeu);
      // Une manche tout juste ouverte, encore vide, ne compte pas ; sinon elle doit être complète.
      if (!entier.vide(detail) && !verifier()) return;
      tout = entier.ecrire(tout, m, detail);
      const p = { ...depot.partie(idPartie), detail: tout };
      const manque = entier.blocage(p);
      if (manque) { dire(manque); return; }
      const enTete = entier.enTete(p);
      if (enTete.length > 1 && entier.question) {
        // La règle tranche l'égalité hors de l'app (un duel) : on demande qui l'emporte, sauf si c'est déjà dit.
        if (!enTete.includes(tout.departage) && tout.departage !== 'egal') {
          const reponse = await demanderDepartage(enTete, entier.question);
          if (!reponse) return;
          tout = { ...tout, departage: reponse };
          await enregistrer();
        }
      } else if (!correction && enTete.length > 1) {
        const choix = await proposerManche();
        if (choix === 'jouer') { await nouvelleManche(); return; }
        if (!choix) return;
      }
      await conclure({ idPartie, detail: tout, resultat: entier.resultat({ ...p, detail: tout }), correction });
    }
    async function finirAvant() {
      const jouees = entier.jouees(entier.ecrire(tout, m, detail)).length;
      const prevues = entier.prevues(depart);
      const texte = prevues === null ? `Après ${jouees} manche${jouees > 1 ? 's' : ''}. La règle : ${textes.seuil}.` : `Après ${jouees} manche${jouees > 1 ? 's' : ''} sur ${prevues}.`;
      const oui = await confirmer({ titre: 'Finir la partie ici ?', texte, action: 'Terminer', danger: false });
      if (oui) await terminerParManches();
    }

    async function terminer() {
      if (tout) { await terminerParManches(); return; }
      preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
      let p = partie();
      // D'abord ce qui manque, égalité mise à part ; la question du départage ne vient qu'ensuite.
      if (!verifier()) return;
      const egaux = module.aDepartager(p);
      if (egaux.length && !module.departageValable(p)) {
        const reponse = await demanderDepartage(egaux);
        if (!reponse) return;
        detail = { ...detail, departage: reponse };
        await enregistrer();
        p = partie();
      }
      await conclure({ idPartie, detail, resultat: module.resultat(p), correction });
    }

    const clavier = clavierDeSaisie(taper, suivant);

    // Ce qu'une tuile affiche : nom, ligne de règle, nombre, et la pastille de ce que cela vaut.
    function contenu(onglet, t) {
      if (t.type === 'cours') {
        const v = module.cours(detail, t.titre.id);
        // Un partage : dès que quelqu'un détient le titre, sa tuile dit ce qu'il advient de sa valeur (ce qui reste), à
        // la place du nom long : une pastille de plus ne tient pas à côté d'un nombre à deux chiffres.
        const sort = v !== null && textes.surTable && module.detenu(partie(), t.titre.id) ? textes.surTable(v, module.bilan(partie(), t.titre.id)) : null;
        return { nom: t.titre.court, regle: sort ?? t.titre.regle ?? (t.titre.nom !== t.titre.court ? t.titre.nom : ''), nombre: v, texte: v !== null && t.titre.ecrit ? t.titre.ecrit(v) : null, pastille: v !== null && textes.facteur ? textes.facteur(v, module.facteur(detail, t.titre.id)) : null, couleur: t.titre.couleur };
      }
      if (t.type === 'ligne') {
        const n = module.nombre(detail, onglet, t.ligne.id);
        return { nom: t.ligne.nom, regle: t.ligne.regle ?? '', nombre: n, texte: n !== null && t.ligne.ecrit ? t.ligne.ecrit(n) : null,
          pastille: n && !t.ligne.muet && ((t.ligne.fois ?? 1) !== 1 || t.ligne.par || t.ligne.bareme) ? points(module.pointsLigne(detail, onglet, t.ligne.id)) : null };
      }
      if (t.type === 'jetons' && t.ligne?.ordre) {
        const r = module.rang(detail, onglet);
        return { nom: t.ligne.nom, regle: t.ligne.regle ?? '', nombre: r === null ? null : rangEcrit(r), pastille: null };
      }
      if (t.type === 'jetons' && t.ligne?.appui) {
        // Une carte d'appui : le titre soutenu, ce qu'elle compte de parts, et ce qu'elle rapporte.
        const [soutenu] = module.jetons(detail, onglet, t.jetons);
        const titre = soutenu ? module.titre(detail, soutenu) : null;
        return { nom: t.ligne.nom, regle: titre ? titre.court : t.ligne.regle ?? '', nombre: titre ? t.ligne.appui : null, texte: titre && module.regles.partage ? `+${t.ligne.appui}` : null,
          pastille: !titre || module.regles.partage ? null : module.cours(detail, soutenu) === null ? '?' : points(module.appui(detail, onglet, t.ligne.id)), couleur: titre?.couleur };
      }
      if (t.type === 'jetons' && t.ligne?.seul) {
        // Un jeton seul (sa société, sa carte Rival) : la tuile l'écrit en grand, par son nom court.
        const pris = t.ligne.jetons.find((j) => module.jetons(detail, onglet, t.jetons).includes(j.id)) ?? null;
        return { nom: t.ligne.nom, regle: pris ? pris.nom : t.ligne.regle ?? '', nombre: pris ? 1 : null, texte: pris ? pris.court ?? '✓' : null,
          pastille: pris && !t.ligne.muet ? points(module.pointsLigne(detail, onglet, t.ligne.id)) : null };
      }
      if (t.type === 'jetons' && t.ligne?.muet) {
        // Des jetons qui ne marquent rien (ses factions) : la tuile les écrit par leur nom court, leur nom entier dessous.
        const pris = t.ligne.jetons.filter((j) => module.jetons(detail, onglet, t.jetons).includes(j.id));
        return { nom: t.ligne.nom, regle: pris.length ? pris.map((j) => j.long ?? j.nom).join(', ') : t.ligne.regle ?? '', nombre: pris.length || null,
          texte: pris.length ? pris.map((j) => j.court ?? j.nom).join(' + ') : null, pastille: null };
      }
      if (t.type === 'jetons' && t.ligne) {
        const n = module.jetons(detail, onglet, t.jetons).length;
        return { nom: t.ligne.nom, regle: t.ligne.regle ?? '', nombre: n || null, pastille: n ? points(module.pointsLigne(detail, onglet, t.ligne.id)) : null };
      }
      // Un titre dans le portefeuille d'un joueur : ses parts (ou l'intérêt de ses obligations) et leur valeur.
      const v = module.cours(detail, t.titre.id);
      const prix = v === null ? textes.sansPrix : textes.prix(v, module.facteur(detail, t.titre.id), t.titre, t.sorte);
      const unites = t.type === 'parts' ? module.parts(detail, onglet, t.sorte.id, t.titre.id) : module.unites(detail, onglet, t.titre.id) || null;
      const valeur = (unites ?? 0) * (t.sorte?.poids ?? 1) * module.facteur(detail, t.titre.id) * module.signe(t.titre.id, detail);
      // Un classement par titre : la place du joueur et ce qu'elle lui rapporte (rien pour le joueur virtuel).
      const place = module.regles.rangs && unites ? module.places(partie(), t.titre.id)[onglet] : null;
      const pastille = !unites ? null : v === null ? '?' : module.regles.partage ? points(module.gain(partie(), onglet, t.titre.id))
        : place ? (onglet === fantome ? rangEcrit(place.place) : `${rangEcrit(place.place)} · ${place.points}`) : points(valeur);
      return { nom: t.sorte?.tuile ?? t.titre.court, regle: prix, nombre: unites, pastille, couleur: t.titre.couleur, sansCours: v === null };
    }

    return {
      partie: idPartie, onglets: false, theme: themeDuJeu(jeu),
      quitter() { clavier.debrancher(); },
      rendre() {
        clavier.brancher();
        const onglets = h('div', { class: 'pf-onglets' });
        const bandeau = tout ? h('div', { class: 'pf-manche' }) : null;
        const titre = h('span', { class: 'ld-titre' });
        const aide = h('span', {});
        const defile = h('div', { class: 'pf-defile' });
        const saisie = h('div', { class: 'pf-saisie' });
        const clavierPave = pavePlis(taper);
        const clavierSigne = module.coursRegle.min < 0 ? paveNumerique(taper) : null; // une valeur commune négative : la touche +/−
        let surPrincipal = terminer; // par manches, le bouton mène d'abord à la manche d'après
        const principal = h('button', { class: 'bouton-plein grand', type: 'button', onclick: () => surPrincipal() });

        // Garde à l'écran l'onglet choisi et la tuile choisie quand leur rangée défile.
        function montrer() {
          const o = onglets.querySelector('[aria-pressed="true"]');
          if (o) {
            const gauche = o.offsetLeft - 16;
            const droite = o.offsetLeft + o.offsetWidth + 16 - onglets.clientWidth;
            if (onglets.scrollLeft > gauche) onglets.scrollLeft = gauche; else if (onglets.scrollLeft < droite) onglets.scrollLeft = droite;
          }
          const t = defile.querySelector('.pf-tuile.actif');
          if (t) {
            const haut = t.offsetTop - 4;
            const bas = t.offsetTop + t.offsetHeight + 4 - defile.clientHeight;
            if (defile.scrollTop > haut) defile.scrollTop = haut; else if (defile.scrollTop < bas) defile.scrollTop = bas;
          }
        }

        function tuile(t) {
          const c = contenu(vue.onglet, t);
          const actif = t.cle === vue.cle;
          return h('button', { class: `pf-tuile${actif ? ' actif' : ''}${c.nombre === null ? ' vide' : ''}${c.sansCours ? ' sans-cours' : ''}`, type: 'button', 'data-cle': t.cle,
            'aria-pressed': String(actif), 'aria-label': `${t.titre?.nom ?? t.ligne.nom} : ${c.nombre ?? 'rien'}`, onclick: () => choisir(vue.onglet, t.cle) },
          h('span', { class: 'pf-lisere', 'aria-hidden': 'true', style: couleur(c.couleur) }),
          h('span', { class: 'pf-nom' }, c.nom),
          h('span', { class: 'pf-regle' }, c.regle),
          h('span', { class: `pf-nombre num${c.texte ? ' pf-ecrit' : ''}` }, c.nombre === null ? '·' : c.texte ?? moins(c.nombre)),
          c.pastille === null ? null : h('span', { class: 'pf-points num' }, c.pastille));
        }

        function jetonsDe(t) {
          const autres = rivaux.filter((id) => id !== vue.onglet);
          const appui = Boolean(t.ligne?.appui);
          const piste = Boolean(t.ligne?.ordre);
          // Le prix d'un titre, sous son jeton, quand la carte d'appui le désigne.
          const prixDe = (idTitre) => { const v = module.cours(detail, idTitre); return v === null ? textes.sansPrix : textes.prix(v, module.facteur(detail, idTitre), module.titre(detail, idTitre)); };
          return h('div', { class: `pf-jetons${appui ? ' pf-appui' : ''}` }, module.jetonsDe(t.jetons, detail, piste ? rivaux.length : undefined).map((j) => {
            const mien = module.jetons(detail, vue.onglet, t.jetons).includes(j.id);
            const chez = mien || appui || !(t.ligne?.unique || piste || module.obligations) ? null : module.porteur(detail, autres, t.jetons, j.id);
            const sous = chez ? (t.ligne?.chez ? `${t.ligne.chez} ${de(nomCourt(chez))}` : `chez ${nomCourt(chez)}`) : piste ? (j.id === 'r1' ? 'le plus haut' : '') : appui ? prixDe(j.id) : textes.sousJeton ? textes.sousJeton(j) : String(j.valeur);
            return h('button', { class: `pf-jeton${chez ? ' pris' : ''}`, type: 'button', 'aria-pressed': String(mien), 'aria-label': `${j.long ?? j.nom} : ${sous}`, onclick: () => prendre(j.id) },
              h('span', { class: 'pf-jeton-nom num' }, textes.jeton ? textes.jeton(j) : j.nom),
              h('span', { class: 'pf-jeton-sous' }, sous));
          }));
        }

        peindre = () => {
          const p = partie();
          // Par manches, l'onglet d'un joueur porte son total de la partie.
          const feuilles = tout ? entier.feuilles(entier.ecrire(tout, m, detail)) : [detail];
          const totaux = tout ? entier.totaux(entiere()) : module.totaux(p);
          const saisis = ids.filter((id) => feuilles.some((f) => module.saisi(f, id)));
          const maxi = saisis.length ? Math.max(...saisis.map((id) => totaux[id])) : null;
          const surTable = vue.onglet === TABLE;
          const texteTotal = (id) => (saisis.includes(id) ? moins(totaux[id]) : '·');
          // Une règle qui élimine ou désigne ses vainqueurs : elle dit qui mène, et l'onglet d'un éliminé est barré.
          const singulier = Boolean(module.regles.hors || module.regles.gagnants);
          const meneurs = singulier ? module.enTete(p) : null;
          const hors = singulier ? module.hors(p) : [];
          const mene = (id) => saisis.length > 1 && saisis.includes(id) && (meneurs ? meneurs.includes(id) : totaux[id] === maxi);

          onglets.replaceChildren(
            ...(sansTable ? [] : [h('button', { class: 'lc-onglet pf-table', type: 'button', 'aria-pressed': String(surTable), 'aria-label': `${textes.table} : ${cotes()} sur ${titres.length}`, onclick: () => choisir(TABLE) },
              h('span', { class: 'lc-qui' }, h('span', { class: 'ell' }, textes.table)),
              h('span', { class: 'pf-compte num' }, `${cotes()}/${titres.length}`))]),
            ...ongletsJoueurs({ participants: depart.participants, choisi: vue.onglet, texte: texteTotal, enTete: mene, surChoix: (id) => choisir(id) }),
            ...(fantome ? [h('button', { class: 'lc-onglet pf-virtuel', type: 'button', 'aria-pressed': String(vue.onglet === fantome), 'aria-label': nom(fantome), onclick: () => choisir(fantome) },
              h('span', { class: 'lc-qui' }, h('span', { class: 'ell' }, nomCourt(fantome))),
              h('span', { class: 'pf-compte num' }, module.rang(detail, fantome) === null ? '·' : rangEcrit(module.rang(detail, fantome))))] : []));
          for (const o of onglets.querySelectorAll('.lc-total')) o.classList.toggle('pf-long', o.textContent.length > 4);
          [...onglets.querySelectorAll('.lc-onglet:not(.pf-table):not(.pf-virtuel)')].forEach((o, i) => o.classList.toggle('pf-hors', hors.includes(ids[i])));
          onglets.classList.toggle('serre', ids.length >= 5); // au-delà de cinq onglets, la pastille seule
          onglets.classList.toggle('pf-quatre', ids.length === 4); // à quatre joueurs, la pastille seule sur un écran étroit

          const tuiles = tuilesDe(vue.onglet);
          const t = active();
          titre.textContent = surTable ? textes.titreTable : vue.onglet === fantome ? nom(fantome) : `${module.mainRegle.titre} ${de(nom(vue.onglet))}`;
          aide.textContent = surTable ? textes.aideTable : t?.type === 'jetons' ? t.ligne?.titre ?? textes.titreJetons?.(t.titre) ?? textes.aideMain
            : vue.onglet === fantome ? module.regles.virtuel.aide
            : t?.type === 'ligne' && t.ligne.aide ? t.ligne.aide(module.nombre(detail, vue.onglet, t.ligne.id))
            : tout && module.saisi(detail, vue.onglet) ? `Cette manche : ${moins(module.total(p, vue.onglet))}` : textes.aideMain;

          if (tout) {
            const prevues = entier.prevues(depart); // null : la partie finit à un seuil
            const atteint = prevues === null && entier.atteint(entiere());
            const derniere = feuilles.length - 1;
            const fleche = (sens, libelle, k, ok) => h('button', { class: 'pf-fleche', type: 'button', 'aria-label': libelle, disabled: !ok, onclick: () => allerA(k) }, icone(sens, 20, 2.4));
            bandeau.replaceChildren(...[
              fleche('retour', 'Manche précédente', m - 1, m > 0),
              h('span', { class: 'pf-manche-titre' }, prevues !== null && m < prevues ? `Manche ${m + 1} sur ${prevues}` : `Manche ${m + 1}`),
              fleche('suite', 'Manche d’après', m + 1, m < derniere),
              // Sur la dernière manche ouverte : finir avant le nombre prévu, ou en jouer une de plus.
              // Au seuil : on peut finir avant de l'atteindre ; une fois atteint, le bouton du bas termine.
              correction || m < derniere || atteint ? null
                : prevues === null || m + 1 < prevues ? h('button', { class: 'pf-autre', type: 'button', onclick: finirAvant }, 'Finir ici')
                  : h('button', { class: 'pf-autre', type: 'button', onclick: nouvelleManche }, 'Une de plus'),
            ].filter(Boolean));
          }

          // Six colonnes : des tuiles étroites, la pastille passe en haut (css/jeux.css).
          // Une grille dont aucune tuile n'a de ligne de règle (« pf-sans-regle ») est moins haute.
          const grille = (groupe, colonnes) => {
            const g = tuiles.filter((x) => x.groupe === groupe);
            if (!g.length) return null;
            const nue = g.every((x) => !contenu(vue.onglet, x).regle);
            return h('div', { class: `pf-tuiles${colonnes >= 6 ? ' pf-etroit' : ''}${nue ? ' pf-sans-regle' : ''}`, style: { '--colonnes': String(colonnes) } }, g.map(tuile));
          };
          const colonnes = module.regles.colonnes ?? 4;
          if (surTable) defile.replaceChildren(...[grille('titres', module.regles.colonnesTable ?? colonnes), ...ligneDeTableau(module, p, nomCourt, 'pf-bilan pf-marge')].filter(Boolean));
          else {
            const nbLignes = module.lignes.length;
            const groupes = module.obligations ? [{ id: 'parts', nom: nomSorte(null) }] : module.sortes.map((s) => ({ id: s.id, nom: nomSorte(s) }));
            const aDesTitres = tuiles.some((x) => x.titre);
            const majorites = Object.entries(module.majorites(p)).filter(([, m]) => m.ids.includes(vue.onglet));
            const primes = module.bonus(p, vue.onglet);
            const sort = module.sort(p, vue.onglet);
            // Jamais de null dans replaceChildren : il s'écrirait en toutes lettres.
            defile.replaceChildren(...[
              grille('lignes', module.regles.colonnesLignes ?? Math.min(nbLignes, 4)),
              ...(aDesTitres ? groupes.filter((g) => tuiles.some((x) => x.groupe === g.id)).flatMap((g) => [h('p', { class: 'pf-intertitre' }, g.nom), grille(g.id, colonnes)])
                : groupes.length ? [h('p', { class: 'pf-vide' }, `Rien à détenir pour l’instant : commence par l’onglet ${textes.table}.`)] : []),
              primes.length ? h('p', { class: 'pf-bilan' }, primes.map((b, i) => [i ? ', ' : null, h('b', { class: 'num' }, `${b.nom} ${points(b.points)}`)])) : null,
              sort ? h('p', { class: `pf-bilan pf-sort${hors.includes(vue.onglet) ? ' pf-perdu' : ''}` }, sort) : null,
              majorites.length ? h('p', { class: 'pf-bilan' }, 'Majorités : ',
                majorites.map(([idTitre, m], i) => [i ? ', ' : null, h('b', { class: 'num' }, `${titres.find((x) => x.id === idTitre).court} +${m.prime}`)])) : null,
            ].filter(Boolean));
          }
          saisie.replaceChildren(t?.type === 'jetons' ? jetonsDe(t) : t?.type === 'cours' && clavierSigne ? clavierSigne : clavierPave);

          // Par manches : le bouton mène à la manche d'après tant que le nombre prévu n'est pas atteint.
          const prevues = tout ? entier.prevues(depart) : null;
          const suite = tout && !correction && (m < feuilles.length - 1 || (prevues === null ? !entier.atteint(entiere()) : m + 1 < prevues));
          principal.textContent = correction ? 'Enregistrer la correction' : suite ? 'Manche suivante' : 'Terminer la partie';
          surPrincipal = suite ? () => (m < feuilles.length - 1 ? allerA(m + 1) : nouvelleManche()) : terminer;
          principal.classList.toggle('en-attente', module.blocage({ ...p, detail: { ...detail, departage: 'egal' } }) !== null);
          montrer();
        };
        peindre();
        requestAnimationFrame(montrer);

        return h('div', { class: 'ecran-fixe jeu-portefeuille', 'data-pf': module.id },
          enteteComptage(jeu, idPartie, correction),
          onglets,
          bandeau,
          h('main', { class: 'ld-corps pf-corps' },
            h('div', { class: 'ld-consigne' }, titre, aide),
            defile),
          saisie,
          h('footer', { class: 'barre-action' },
            h('button', { class: 'bouton-contour grand', type: 'button', onclick: ongletSuivant }, 'Suivant'),
            principal));
      },
    };
  };
}

// Ce que la règle tire des valeurs de la table (« tableau ») : une ligne par faction, sa marge, qui la mène, une note.
function ligneDeTableau(module, partie, nom, classe) {
  return module.tableau(partie).map((l) => h('p', { class: classe }, h('b', { class: 'num' }, `${l.nom} ${points(l.points)}`),
    ` · ${l.id ? nom(l.id) : 'sans joueur'}${l.note ? ` · ${l.note}` : ''}`));
}

// Détail d'une partie passée : les cours de la table, puis le portefeuille de chacun, du premier au dernier.
export function detailPortefeuille(entier) {
  if (entier.manches) return detailParManches(entier);
  const module = entier;
  const textes = module.regles.textes;
  return function detailDePartie(partie) {
    const detail = { ...module.depart(), ...(partie.detail ?? {}) };
    const p = { ...partie, detail };
    const titres = module.titres(detail);
    const gagnants = partie.resultat?.vainqueurs ?? [];
    const majorites = module.majorites(p);
    const departage = module.aDepartager(p).includes(detail.departage) ? detail.departage : null;
    const rang = (puce, libelle, valeur) => h('div', {}, h('span', { class: 'pf-puce', style: couleur(puce) }), h('span', { class: 'ell' }, libelle), h('span', { class: 'num' }, valeur));
    const marges = ligneDeTableau(module, p, (id) => app.depot.nomParticipant(partie.participants.find((x) => x.id === id)), 'pf-marge');
    const cote = (t) => { const v = module.cours(detail, t.id); return `${t.court} ${t.ecrit ? t.ecrit(v) : moins(v)}${textes.facteur ? ` ${textes.facteur(v, module.facteur(detail, t.id))}` : ''}`; };

    return h('div', { class: 'jeu-portefeuille detail-lc detail-pf' },
      typeof module.coursRegle.fixe === 'number' ? null : h('div', { class: 'pf-cotes' }, titres.filter((t) => module.cours(detail, t.id) !== null).map((t) => h('span', { class: 'pf-cote num', style: couleur(t.couleur) }, cote(t)))),
      marges.length ? h('div', { class: 'pf-manches-detail' }, marges) : null,
      duPremierAuDernier(partie).map((joueur) => {
        const id = joueur.id;
        const lignes = module.lignes.flatMap((l) => {
          if (l.ordre) { const r = module.rang(detail, id); return r === null ? [] : [rang(null, `${l.nom} : ${rangEcrit(r)} sur la piste`, '')]; }
          if (l.appui) {
            const soutenus = module.jetons(detail, id, l.id).map((t) => module.titre(detail, t)).filter(Boolean);
            // Un partage : le jeton compte avec son titre, il n'a pas de valeur à lui.
            if (module.regles.partage) return soutenus.length ? [rang(soutenus[0].couleur, `${l.nom} : ${soutenus.map((t) => t.nom).join(', ')}`, '')] : [];
            return soutenus.length ? [rang(soutenus[0].couleur, `${l.nom} : ${soutenus.map((t) => t.court).join(', ')} × ${l.appui}`, moins(module.appui(detail, id, l.id)))] : [];
          }
          if (l.jetons) {
            const pris = l.jetons.filter((j) => module.jetons(detail, id, l.id).includes(j.id));
            if (l.muet) return pris.length ? [rang(null, `${l.nom} : ${pris.map((j) => j.nom).join(', ')}`, '')] : [];
            return pris.length ? [rang(null, `${l.titre ?? l.nom} : ${pris.map((j) => j.nom).join(', ')}`, moins(module.pointsLigne(detail, id, l.id)))] : [];
          }
          const n = module.nombre(detail, id, l.id);
          if (!n) return [];
          // Une ligne muette ne marque rien : on écrit ce qui a été saisi (en entier pour un très grand nombre).
          if (l.muet) return [rang(null, `${l.nom} : ${l.clair ? l.clair(n) : n}`, '')];
          return [rang(null, (l.fois ?? 1) !== 1 || l.par || l.bareme ? `${l.nom} × ${n}` : l.nom, moins(module.pointsLigne(detail, id, l.id)))];
        });
        const bonus = module.bonus(p, id).map((b) => rang(null, b.nom, points(b.points)));
        const sort = module.sort(p, id);
        const parts = titres.flatMap((t) => {
          const v = module.cours(detail, t.id);
          const prixDe = (sorte) => (v === null ? textes.sansPrix.toLowerCase() : textes.prix(v, module.facteur(detail, t.id), t, sorte).toLowerCase());
          const prix = prixDe(null);
          if (module.regles.partage) {
            // Un partage : ce que le joueur détient, et sa part (en plus ou en moins).
            const n = module.unites(detail, id, t.id);
            return n ? [rang(t.couleur, `${t.court} × ${n}`, points(module.gain(p, id, t.id)))] : [];
          }
          if (module.regles.rangs) {
            const place = module.places(p, t.id)[id];
            return place ? [rang(t.couleur, `${t.court} × ${module.unites(detail, id, t.id)} · ${rangEcrit(place.place)} ${prix}`, moins(place.points))] : [];
          }
          if (module.obligations) {
            const prises = module.obligations.filter((o) => module.jetons(detail, id, t.id).includes(o.id));
            return prises.length ? [rang(t.couleur, `${t.nom} : ${prises.map((o) => (textes.jeton ? textes.jeton(o) : o.nom)).join(', ')} (${prix})`, moins(module.valeur(detail, id, t.id)))] : [];
          }
          return module.sortesDe(t.id).flatMap((s) => {
            const n = module.parts(detail, id, s.id, t.id);
            return n ? [rang(t.couleur, `${s.tuile ?? t.court} × ${n}${s.court && !s.tuile ? ` ${s.court}` : ''} ${prixDe(s)}`, moins(n * (s.poids ?? 1) * module.facteur(detail, t.id) * module.signe(t.id, detail)))] : [];
          });
        });
        const primes = Object.entries(majorites).filter(([, m]) => m.ids.includes(id))
          .map(([idTitre, m]) => rang(titres.find((t) => t.id === idTitre).couleur, `Majorité ${titres.find((t) => t.id === idTitre).court}`, `+${m.prime}`));
        return h('div', { class: `lc-fiche${gagnants.includes(id) ? ' gagne' : ''}` },
          teteDeJoueur(partie, joueur, module.total(p, id)),
          h('div', { class: 'pf-lignes-detail' }, lignes, parts, primes, bonus),
          sort ? h('p', { class: 'pied' }, `${sort}.`) : null,
          departage === id ? h('p', { class: 'pied' }, 'Gagne l’égalité.') : null);
      }),
      virtuelDe(module, p, titres),
      h('p', { class: 'aide petit' }, module.rappel.at(-1)));
  };
}

// Détail d'une partie par manches : la valeur des titres manche par manche, puis ce que chacun a pris et marqué.
function detailParManches(entier) {
  const module = entier.feuille;
  return function detailDePartie(partie) {
    const titres = module.titres(module.depart());
    const gagnants = partie.resultat?.vainqueurs ?? [];
    const jouees = entier.jouees(partie.detail);
    const feuille = (m) => entier.feuilles(partie.detail)[m];
    const pris = (m, id) => titres.flatMap((t) => { const n = module.unites(feuille(m), id, t.id); return n ? [`${t.court} × ${n}`] : []; }).join(', ');
    // La question qui a tranché l'égalité finale (le duel de Wyatt Earp), si elle désigne bien un ex æquo de tête.
    const enTete = entier.question && jouees.length ? entier.enTete(partie) : [];
    const duel = enTete.length > 1 && enTete.includes(partie.detail?.departage) ? partie.detail.departage : null;
    return h('div', { class: 'jeu-portefeuille detail-lc detail-pf' },
      h('div', { class: 'pf-manches-detail' }, jouees.map((m) => h('p', {}, h('b', {}, `Manche ${m + 1}`),
        titres.filter((t) => module.cours(feuille(m), t.id) !== null).map((t) => ` · ${t.court} ${moins(module.cours(feuille(m), t.id))}`)))),
      duPremierAuDernier(partie).map((joueur) => h('div', { class: `lc-fiche${gagnants.includes(joueur.id) ? ' gagne' : ''}` },
        teteDeJoueur(partie, joueur, entier.total(partie, joueur.id)),
        h('div', { class: 'pf-lignes-detail' }, jouees.map((m) => h('div', {}, h('span', { class: 'pf-puce num' }, String(m + 1)),
          h('span', { class: 'ell' }, pris(m, joueur.id) || 'Rien'), h('span', { class: 'num' }, moins(entier.totalManche(partie, m, joueur.id)))))),
        duel === joueur.id ? h('p', { class: 'pied' }, `${entier.question.gagne}.`) : null)),
      h('p', { class: 'aide petit' }, entier.rappel.at(-1)));
  };
}

// Le joueur virtuel d'une partie, en une ligne : sa place sur la piste et ce qu'il tenait.
function virtuelDe(module, partie, titres) {
  const id = module.rivaux(partie).find((r) => !partie.participants.some((p) => p.id === r));
  if (!id) return null;
  const r = module.rang(partie.detail, id);
  const tenus = titres.flatMap((t) => { const n = module.unites(partie.detail, id, t.id); return n ? [`${t.court} × ${n}`] : []; });
  return h('p', { class: 'aide petit' }, `${module.regles.virtuel.nom} : ${[r === null ? null : `${rangEcrit(r)} sur la piste`, ...tenus].filter(Boolean).join(', ') || 'rien'}.`);
}
