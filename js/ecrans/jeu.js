// Page d'un jeu (partie en cours, records, qui gagne le plus, dernières parties) et lancement d'une partie.
import { app, jeuDe, phraseSens } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, pastille, vignette, confirmer, dire, entetePage, titreSection, barre, pluriel, nomAffiche } from '../ui.js';
import { recordsJeu, filtrerParties } from '../socle/statistiques.js';
import { jourCourt } from '../socle/dates.js';
import { departDuJeu, moduleDe, blocage, rappelDuJeu, refusTablee, optionsDuJeu, optionsDe, parEquipes as jeuParEquipes } from '../jeux/index.js';
import { tableDesEquipes } from '../socle/hasard.js';
import { lignePartie } from './lignes.js';
import { feuilleJoueur } from './joueurs.js';
import { pageComptage, pageFin, pageConsultation } from './partie.js';
import { preparerFete } from './fete.js';

const virgule = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
export const COULEURS_EQUIPES = ['#5AA6F0', '#F2C14E', '#4CC79A', '#F07A95'];

// --- Page d'un jeu ---

export function pageJeu(idJeu) {
  return {
    onglets: true,
    rendre() {
      const depot = app.depot;
      const jeu = jeuDe(idJeu);
      const enCours = depot.partieEnCours(idJeu);
      const parties = depot.parties();
      const records = recordsJeu(parties, idJeu, jeu.sens);
      const dernieres = filtrerParties(parties, { jeu: idJeu }).slice(0, 3);
      const favori = depot.favoris().includes(idJeu);

      const etoile = h('button', { class: `action-entete${favori ? ' actif' : ''}`, type: 'button', 'aria-pressed': String(favori), onclick: async () => {
        const ajoute = await depot.basculerFavori(idJeu);
        dire(ajoute ? `${jeu.nom} ajouté aux favoris.` : `${jeu.nom} retiré des favoris.`);
        nav.rafraichir();
      } }, icone('etoile', 20, 1.8), 'Favori');

      const corps = [
        h('div', { class: 'identite' }, vignette(idJeu, 72),
          h('div', {}, h('h1', {}, nomAffiche(jeu.nom)),
            h('p', {}, [jeu.categorie, jeu.annee, phraseSens(jeu.sens)].filter(Boolean).join(' · ')))),
      ];

      if (enCours) {
        const abandonner = h('button', { class: 'bouton-danger', type: 'button' }, h('span', { class: 'libelle' }, 'Abandonner'));
        abandonner.addEventListener('click', async () => {
          if (!await confirmer({ titre: 'Abandonner cette partie ?', texte: 'Elle reste dans l’historique, sans vainqueur.', action: 'Abandonner' })) return;
          await depot.abandonnerPartie(enCours.id);
          dire('Partie abandonnée : elle reste dans l’historique, sans vainqueur.');
          nav.rafraichir();
        });
        corps.push(h('section', { class: 'carte en-cours-carte' },
          h('span', { class: 'en-cours statique' }, 'En cours'),
          h('p', { class: 'fort' }, `Commencée ${jourCourt(enCours.debut)}`),
          h('p', { class: 'aide' }, enCours.participants.map((p) => depot.nomParticipant(p)).join(', ')),
          h('button', { class: 'bouton-plein large', type: 'button', onclick: () => nav.ouvrir(pageComptage(enCours.id)) }, 'Reprendre la partie'),
          h('div', { class: 'rangee egale' },
            h('button', { class: 'bouton-contour', type: 'button', onclick: async () => {
              preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
              const manque = blocage(enCours);
              if (manque) { dire(manque); nav.ouvrir(pageComptage(enCours.id)); return; }
              await depot.terminerPartie(enCours.id, moduleDe(enCours).resultat(enCours));
              nav.ouvrir(pageFin(enCours.id, { fete: true }));
            } }, 'Terminer'),
            abandonner)));
      } else {
        corps.push(h('button', { class: 'bouton-plein large grand', type: 'button', onclick: () => nav.ouvrir(pageLancement(idJeu)) }, 'Nouvelle partie'));
      }

      const rappel = rappelDuJeu(jeu);
      corps.push(h('section', {}, titreSection('Décompte'), rappel.verifie
        ? rappel.lignes.map((ligne) => h('p', { class: 'aide' }, ligne))
        : [h('p', { class: 'aide' }, jeu.decompte ? `${jeu.decompte}.`.replace(/\.\.$/, '.') : 'Un total par joueur, en fin de partie.'),
          h('p', { class: 'aide petit' }, 'Compteur d’essai : pour l’instant, on saisit un total par joueur à la fin. Le vrai compteur de ce jeu arrive dans une prochaine étape.')]));

      if (!records.terminees) {
        corps.push(h('section', {}, titreSection('Records'), h('p', { class: 'aide' }, records.parties ? 'Aucune partie terminée sur ce jeu pour l’instant.' : 'Aucune partie sur ce jeu pour l’instant.')));
      } else {
        const detenteurs = (r) => r.joueurs.map((id) => depot.joueur(id)?.nom ?? 'Joueur retiré').join(', ');
        corps.push(h('section', {}, titreSection('Records', h('span', { class: 'compte num' }, pluriel(records.parties, 'partie'))),
          h('div', { class: 'chiffres' },
            h('div', {}, h('span', { class: 'num' }, String(records.meilleur.score)), h('span', {}, 'Meilleur'), h('small', { class: 'ell' }, detenteurs(records.meilleur))),
            h('div', {}, h('span', { class: 'num' }, virgule(records.moyenne)), h('span', {}, 'Moyenne')),
            h('div', {}, h('span', { class: 'num' }, String(records.pire.score)), h('span', {}, 'Pire'), h('small', { class: 'ell' }, detenteurs(records.pire))))));
        const gagnants = records.gagnants.filter((g) => depot.joueur(g.joueur));
        if (jeu.sens !== 'commun' && gagnants.length) {
          corps.push(h('section', {}, titreSection('Qui gagne le plus'), gagnants.slice(0, 6).map((g) => h('div', { class: 'ligne-barre' },
            pastille(depot.joueur(g.joueur), 36),
            h('div', { class: 'corps' },
              h('div', { class: 'haut' }, h('span', { class: 'ell nom' }, depot.joueur(g.joueur).nom), h('span', { class: 'compte num' }, h('b', {}, String(g.victoires)), ` sur ${g.parties}`)),
              barre(g.victoires / g.parties))))));
        }
      }
      if (dernieres.length) {
        corps.push(h('section', {}, titreSection('Dernières parties'),
          h('div', { class: 'journal' }, dernieres.map((p) => lignePartie(p, (x) => nav.ouvrir(pageConsultation(x.id))))),
          h('button', { class: 'bouton-contour large', type: 'button', onclick: () => app.ouvrirHistorique({ jeu: idJeu }) }, 'Tout l’historique de ce jeu')));
      }
      return [entetePage({ retour: 'Jeux', surRetour: () => nav.fermer(), droite: etoile }), h('main', { class: 'corps-page fiche' }, corps)];
    },
  };
}

// --- Lancement d'une partie ---

// « depart » vient d'un tirage au sort : { equipes: [[ids], …] } ou { tablee: [ids] } (le premier joueur en tête).
export function pageLancement(idJeu, depart = null) {
  const depot = app.depot;
  const jeu = jeuDe(idJeu);
  // Dernière tablée de ce jeu, déjà cochée et dans le même ordre.
  const derniere = depot.derniereTablee(idJeu) ?? [];
  let tablee = derniere.flatMap((p) => p.joueurs);
  let parEquipes = derniere.length ? derniere.some((p) => p.joueurs.length > 1) : jeuParEquipes(jeu);
  let nbEquipes = Math.min(4, Math.max(2, parEquipes && derniere.length ? derniere.length : 2));
  const equipeDe = new Map(); // id du joueur → numéro d'équipe (0, 1, …)
  // Options du jeu (la longueur de la partie au Renard des Bois) : celles de la dernière partie, sinon celles par défaut.
  const options = optionsDuJeu(jeu);
  const precedente = depot.parties().find((p) => p.jeu === idJeu && p.etat !== 'en-cours');
  const choisies = { ...Object.fromEntries(options.map((o) => [o.id, o.defaut])), ...(precedente ? optionsDe(precedente) : {}) };
  derniere.forEach((p, i) => p.joueurs.forEach((id) => equipeDe.set(id, i)));

  const repartir = () => tablee.forEach((id, i) => equipeDe.set(id, i % nbEquipes));
  if (parEquipes && !derniere.some((p) => p.joueurs.length > 1)) repartir();
  if (depart?.equipes?.length) {
    const equipes = depart.equipes.slice(0, 4);
    parEquipes = true;
    nbEquipes = Math.max(2, equipes.length);
    tablee = tableDesEquipes(equipes);
    equipeDe.clear();
    equipes.forEach((equipe, i) => equipe.forEach((id) => equipeDe.set(id, i)));
  } else if (depart?.tablee?.length) {
    tablee = [...depart.tablee];
    parEquipes = jeuParEquipes(jeu);
    nbEquipes = 2;
    equipeDe.clear();
    if (parEquipes) repartir();
  }

  function participants() {
    if (!parEquipes) return tablee.map((id) => ({ joueurs: [id] }));
    return Array.from({ length: nbEquipes }, (_, e) => ({ joueurs: tablee.filter((id) => (equipeDe.get(id) ?? 0) % nbEquipes === e) })).filter((p) => p.joueurs.length);
  }

  function ajouter(id) {
    if (tablee.includes(id)) return;
    tablee.push(id);
    if (parEquipes) {
      const effectifs = Array.from({ length: nbEquipes }, (_, e) => tablee.filter((x) => x !== id && equipeDe.get(x) === e).length);
      equipeDe.set(id, effectifs.indexOf(Math.min(...effectifs)));
    }
    nav.rafraichir();
  }

  // Glisser une ligne par sa poignée : la ligne suit le doigt, les autres s'écartent.
  function rendreGlissable(liste) {
    liste.addEventListener('pointerdown', (e) => {
      const poignee = e.target.closest('.poignee-ligne');
      if (!poignee) return;
      e.preventDefault();
      const lignes = [...liste.children];
      const ligne = poignee.closest('.table-ligne');
      const depart = lignes.indexOf(ligne);
      const pas = lignes.length > 1 ? lignes[1].offsetTop - lignes[0].offsetTop : ligne.offsetHeight;
      const y0 = e.clientY;
      let cible = depart;
      ligne.classList.add('glisse');
      try { poignee.setPointerCapture(e.pointerId); } catch { /* capture facultative */ }
      const bouger = (ev) => {
        const dy = Math.min((lignes.length - 1 - depart) * pas, Math.max(-depart * pas, ev.clientY - y0)); // la ligne ne sort pas de la liste
        cible = Math.min(lignes.length - 1, Math.max(0, Math.round(depart + dy / pas)));
        ligne.style.transform = `translateY(${dy}px)`;
        lignes.forEach((l, k) => {
          if (l === ligne) return;
          l.style.transform = depart < k && k <= cible ? `translateY(${-pas}px)` : cible <= k && k < depart ? `translateY(${pas}px)` : '';
        });
      };
      const lacher = () => {
        poignee.removeEventListener('pointermove', bouger);
        poignee.removeEventListener('pointerup', lacher);
        poignee.removeEventListener('pointercancel', lacher);
        const [deplace] = tablee.splice(depart, 1);
        tablee.splice(cible, 0, deplace);
        nav.rafraichir();
      };
      poignee.addEventListener('pointermove', bouger);
      poignee.addEventListener('pointerup', lacher);
      poignee.addEventListener('pointercancel', lacher);
    });
  }

  async function commencer() {
    const tablee = participants();
    const { module, detail } = departDuJeu(jeu, tablee.length, choisies);
    const refus = refusTablee(jeu, tablee);
    if (refus) { dire(refus); return; }
    try {
      const partie = await depot.lancerPartie({ jeu: idJeu, sens: jeu.sens, module: module.id, participants: tablee, detail });
      nav.remplacer(pageComptage(partie.id));
    } catch (e) {
      dire(e.code === 'partie-en-cours' ? 'Une partie est déjà en cours sur ce jeu.' : 'La partie n’a pas pu être lancée.');
    }
  }

  return {
    onglets: false,
    rendre() {
      tablee = tablee.filter((id) => depot.joueur(id) && !depot.joueur(id).archiveLe);
      const autres = depot.joueurs().filter((j) => !tablee.includes(j.id));
      const liste = h('div', { class: 'table-liste' }, tablee.map((id, i) => {
        const j = depot.joueur(id);
        const e = (equipeDe.get(id) ?? 0) % nbEquipes;
        return h('div', { class: 'table-ligne' },
          h('span', { class: 'place num' }, String(i + 1)),
          pastille(j, 36),
          h('span', { class: 'ell nom' }, j.nom),
          parEquipes && h('button', { class: 'puce-equipe', type: 'button', style: { '--c': COULEURS_EQUIPES[e] }, 'aria-label': `Équipe ${e + 1} : toucher pour changer`, onclick: () => { equipeDe.set(id, (e + 1) % nbEquipes); nav.rafraichir(); } }, `Éq. ${e + 1}`),
          h('button', { class: 'bouton-icone', type: 'button', 'aria-label': `Retirer ${j.nom} de la table`, onclick: () => { tablee = tablee.filter((x) => x !== id); nav.rafraichir(); } }, icone('fermer', 18)),
          h('span', { class: 'poignee-ligne', role: 'img', 'aria-label': 'Glisser pour changer la place' }, icone('poignee', 20)));
      }));
      rendreGlissable(liste);

      const equipes = participants();
      const pret = parEquipes ? equipes.length >= 2 : tablee.length >= 1;
      const manque = !tablee.length ? 'Choisis au moins un joueur.' : parEquipes && equipes.length < 2 ? 'Il faut au moins deux équipes avec un joueur.' : '';

      const corps = [
        h('h1', {}, 'Qui joue ?'),
        h('div', { class: 'ligne-reglage' },
          h('span', { class: 'libelle', id: 'lib-equipes' }, 'Par équipes', h('small', {}, 'Le résultat d’une équipe compte pour chacun de ses membres')),
          h('button', { class: 'bascule', type: 'button', role: 'switch', 'aria-checked': String(parEquipes), 'aria-labelledby': 'lib-equipes', onclick: () => { parEquipes = !parEquipes; if (parEquipes) repartir(); nav.rafraichir(); } })),
        parEquipes && h('div', { class: 'ligne-reglage' },
          h('span', { class: 'libelle' }, `${nbEquipes} équipes`, h('small', {}, 'Touche « Éq. » sur un joueur pour le changer d’équipe')),
          h('span', { class: 'pas-a-pas' },
            h('button', { type: 'button', 'aria-label': 'Une équipe de moins', disabled: nbEquipes <= 2, onclick: () => { nbEquipes -= 1; repartir(); nav.rafraichir(); } }, '−'),
            h('button', { type: 'button', 'aria-label': 'Une équipe de plus', disabled: nbEquipes >= 4, onclick: () => { nbEquipes += 1; repartir(); nav.rafraichir(); } }, '+'))),
        options.map((o) => h('section', { class: 'option-jeu' },
          titreSection(o.nom),
          h('div', { class: o.choix.length > 4 ? 'segments segments-grille' : 'segments', role: 'group', 'aria-label': o.nom }, o.choix.map((c) => h('button', { type: 'button', 'aria-pressed': String(choisies[o.id] === c.valeur), onclick: () => { choisies[o.id] = c.valeur; nav.rafraichir(); } },
            h('span', { class: 'fort' }, c.nom), c.precision ? h('small', {}, c.precision) : null))))),
        h('section', {},
          titreSection(`À table${tablee.length ? ` · ${tablee.length}` : ''}`, tablee.length > 1 && h('button', { class: 'bouton-texte avec-icone', type: 'button', onclick: () => {
            for (let i = tablee.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [tablee[i], tablee[k]] = [tablee[k], tablee[i]]; }
            nav.rafraichir();
          } }, icone('melanger', 18), 'Mélanger')),
          tablee.length ? liste : h('p', { class: 'aide' }, 'Personne pour l’instant : touche un joueur ci-dessous. L’ordre des touchers donne l’ordre de table.')),
        h('section', {},
          titreSection(tablee.length ? 'Ajouter' : 'Joueurs'),
          h('div', { class: 'puces' },
            autres.map((j) => h('button', { class: 'puce-joueur', type: 'button', onclick: () => ajouter(j.id) }, pastille(j, 30), h('span', { class: 'ell' }, j.nom))),
            h('button', { class: 'puce-joueur nouveau', type: 'button', onclick: () => feuilleJoueur({ apres: (j) => ajouter(j.id) }) }, h('span', { class: 'rond-plus' }, icone('plus', 16, 2.4)), 'Nouveau joueur'))),
      ];
      return [
        entetePage({ retour: nomAffiche(jeu.nom), surRetour: () => nav.fermer() }),
        h('main', { class: 'corps-page lancement' }, corps),
        h('footer', { class: 'barre-bas' },
          manque && h('p', { class: 'aide petit centre' }, manque),
          h('button', { class: 'bouton-plein large grand', type: 'button', disabled: !pret, onclick: commencer }, 'Commencer la partie')),
      ];
    },
  };
}
