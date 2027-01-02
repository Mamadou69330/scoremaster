// Une partie : comptage (compteur d'essai « Total de fin de partie »), fin de partie
// (maquette « A · Podium »), consultation d'une partie passée, correction.
// Ces écrans prennent un thème provisoire tiré de la couleur de la tuile du jeu.
import { feteVoulue } from '../socle/fete.js';
import { lancerFete, arreterFete, preparerFete } from './fete.js';
import { app, jeuDe, phraseSens } from '../contexte.js';
import { nav } from '../navigation.js';
import { h, icone, pastilles, ouvrirFeuille, confirmer, dire, pluriel, nomAffiche } from '../ui.js';
import { appuyer, valeur, versSaisie } from '../socle/pave.js';
import { formePodium, rangEcrit, scoreEcrit } from '../socle/classement.js';
import { jourCourt, duree } from '../socle/dates.js';
import { total } from '../gabarits/total.js';
import { departDuJeu, optionsDe, moduleDe } from '../jeux/index.js';
import { themeDuJeu } from '../jeux/themes.js';
import { classementEnLignes, participantsClasses } from './lignes.js';
import { enteteJeu, paveNumerique, clavierDeSaisie, ouvrirMenuJeu } from './commun-jeu.js';
import { pageComptageSkyjo, detailSkyjo } from './skyjo.js';
import { pageComptageChateau, detailChateau } from './chateau-combo.js';
import { pageComptageSkull, detailSkull } from './skull-king.js';
import { pageComptageWizard, detailWizard } from './wizard.js';
import { pageComptageRenard, detailRenard } from './renard-des-bois.js';
import { pageComptageCat, detailCat } from './cat-in-the-box.js';
import { pageComptageNonMerci, detailNonMerci } from './non-merci.js';
import { pageComptageColoretto, detailColoretto } from './coloretto.js';
import { pageComptageScout, detailScout } from './scout.js';
import { pageComptagePhase10, detailPhase10 } from './phase-10.js';
import { pageComptageCites, detailCites } from './les-cites-perdues.js';
import { pageComptage7Wonders, detail7Wonders } from './7-wonders.js';
import { pageComptageKingdomino, detailKingdomino } from './kingdomino.js';
import { pageComptageAventuriers, detailAventuriers } from './aventuriers-du-rail.js';
import { pageComptageCitadelles, detailCitadelles } from './citadelles.js';
import { pageComptageDominion, detailDominion } from './dominion.js';
import { pageComptageKing, detailKing } from './king-of-tokyo.js';
import { pageComptageYams, detailYams } from './yams.js';
import { pageComptageQwixx, detailQwixx } from './qwixx.js';
import { pageComptageQwinto, detailQwinto } from './qwinto.js';
import { pageComptageEncore, detailEncore } from './encore.js';
import { pageComptageNextStation, detailNextStation } from './next-station-london.js';
import { pageComptageThreeSisters, detailThreeSisters } from './three-sisters.js';
import { pageComptageFleetDes, detailFleetDes } from './fleet-the-dice-game.js';
import { pageComptageFliptown, detailFliptown } from './fliptown.js';
import { pageComptagePaperDungeons, detailPaperDungeons } from './paper-dungeons.js';
import { pageComptageTwilightInscription, detailTwilightInscription } from './twilight-inscription.js';
import { pageComptageVraimentTresFute, detailVraimentTresFute } from './vraiment-tres-fute.js';
import { pageComptageCleverCubed, detailCleverCubed } from './clever-cubed.js';
import { pageComptageBourgogneDes, detailBourgogneDes } from './chateaux-de-bourgogne-des.js';
import { pageComptageTresFute, detailTresFute } from './tres-fute.js';
import { pageComptageTichu, detailTichu } from './tichu.js';
import { pageComptageRummikub, detailRummikub } from './rummikub.js';
import { pageComptageMilleBornes, detailMilleBornes } from './mille-bornes.js';
import { pageComptageSushiGo, detailSushiGo, pageComptageSushiGoParty, detailSushiGoParty, pageComptageSushiRoll, detailSushiRoll } from './sushi-go.js';
import { pageComptageBelote, detailBelote } from './belote-coinche.js';
import { pageComptageBridge, detailBridge } from './bridge.js';
import { pageComptageTarot, detailTarot } from './tarot.js';
import { pageComptageTwilight, detailTwilight } from './twilight-struggle.js';
import { pageComptageRajas, detailRajas } from './rajas-of-the-ganges.js';
import { ECRANS_GABARITS, pageCategories, detailCategories } from './gabarits.js';
import { welcomeToTheMoon } from '../jeux/welcome-to-the-moon.js';
import { pageComptagePortefeuille, detailPortefeuille } from './portefeuille.js';
import { PORTEFEUILLES } from '../jeux/portefeuilles.js';
import { VALEURS_COMMUNES } from '../jeux/valeurs-communes.js';
import { pageComptageBareme, detailBareme } from './bareme.js';
import { BAREMES } from '../jeux/baremes.js';
import { PARTAGES } from '../jeux/partages.js';
import { SINGULIERS } from '../jeux/singuliers.js';
import { pageComptage1960, detail1960 } from './1960.js';

const themeDe = (idJeu) => themeDuJeu(jeuDe(idJeu));

// Écrans par module de partie : les jeux sur mesure, puis les compteurs génériques (js/ecrans/gabarits.js).
// Une partie jouée au « Total de fin de partie » garde le compteur ci-dessous.
const SUR_MESURE = {
  ...ECRANS_GABARITS,
  // Welcome to the Moon : la feuille à catégories, avec les lignes de l'aventure choisie et le départage du jeu.
  'welcome-to-the-moon': { comptage: (id, o = {}) => pageCategories(id, { ...o, module: welcomeToTheMoon }), detail: (partie) => detailCategories(partie, welcomeToTheMoon) },
  skyjo: { comptage: pageComptageSkyjo, detail: detailSkyjo },
  'chateau-combo': { comptage: pageComptageChateau, detail: detailChateau },
  'skull-king': { comptage: pageComptageSkull, detail: detailSkull },
  wizard: { comptage: pageComptageWizard, detail: detailWizard },
  'le-renard-des-bois': { comptage: pageComptageRenard, detail: detailRenard },
  'cat-in-the-box': { comptage: pageComptageCat, detail: detailCat },
  'non-merci': { comptage: pageComptageNonMerci, detail: detailNonMerci },
  coloretto: { comptage: pageComptageColoretto, detail: detailColoretto },
  scout: { comptage: pageComptageScout, detail: detailScout },
  'phase-10': { comptage: pageComptagePhase10, detail: detailPhase10 },
  'les-cites-perdues': { comptage: pageComptageCites, detail: detailCites },
  '7-wonders': { comptage: pageComptage7Wonders, detail: detail7Wonders },
  kingdomino: { comptage: pageComptageKingdomino, detail: detailKingdomino },
  'kingdomino-origins': { comptage: pageComptageKingdomino, detail: detailKingdomino },
  'les-aventuriers-du-rail': { comptage: pageComptageAventuriers, detail: detailAventuriers },
  'les-aventuriers-du-rail-europe': { comptage: pageComptageAventuriers, detail: detailAventuriers },
  'les-aventuriers-du-rail-scandinavie': { comptage: pageComptageAventuriers, detail: detailAventuriers },
  'les-aventuriers-du-rail-marklin': { comptage: pageComptageAventuriers, detail: detailAventuriers },
  'les-aventuriers-du-rail-autour-du-monde': { comptage: pageComptageAventuriers, detail: detailAventuriers },
  'les-aventuriers-du-rail-londres': { comptage: pageComptageAventuriers, detail: detailAventuriers },
  'les-aventuriers-du-rail-new-york': { comptage: pageComptageAventuriers, detail: detailAventuriers },
  'les-aventuriers-du-rail-allemagne': { comptage: pageComptageAventuriers, detail: detailAventuriers },
  citadelles: { comptage: pageComptageCitadelles, detail: detailCitadelles },
  dominion: { comptage: pageComptageDominion, detail: detailDominion },
  'yam-s-yahtzee': { comptage: pageComptageYams, detail: detailYams },
  qwixx: { comptage: pageComptageQwixx, detail: detailQwixx },
  'tres-fute': { comptage: pageComptageTresFute, detail: detailTresFute },
  'king-of-tokyo': { comptage: pageComptageKing, detail: detailKing },
  'king-of-new-york': { comptage: pageComptageKing, detail: detailKing },
  tichu: { comptage: pageComptageTichu, detail: detailTichu },
  rummikub: { comptage: pageComptageRummikub, detail: detailRummikub },
  'mille-bornes': { comptage: pageComptageMilleBornes, detail: detailMilleBornes },
  'sushi-go': { comptage: pageComptageSushiGo, detail: detailSushiGo },
  'sushi-go-party': { comptage: pageComptageSushiGoParty, detail: detailSushiGoParty },
  'sushi-roll': { comptage: pageComptageSushiRoll, detail: detailSushiRoll },
  'belote-coinche': { comptage: pageComptageBelote, detail: detailBelote },
  bridge: { comptage: pageComptageBridge, detail: detailBridge },
  tarot: { comptage: pageComptageTarot, detail: detailTarot },
  'twilight-struggle': { comptage: pageComptageTwilight, detail: detailTwilight },
  ...Object.fromEntries(['paths-of-glory', 'combat-commander', 'imperial-struggle', '1989-l-aube-de-la-liberte', '13-days', 'wilderness-war', 'no-retreat'].map((id) => [id, { comptage: pageComptageTwilight, detail: detailTwilight }])),
  1960: { comptage: pageComptage1960, detail: detail1960 },
  'rajas-of-the-ganges': { comptage: pageComptageRajas, detail: detailRajas },
  qwinto: { comptage: pageComptageQwinto, detail: detailQwinto },
  encore: { comptage: pageComptageEncore, detail: detailEncore },
  'next-station-london': { comptage: pageComptageNextStation, detail: detailNextStation },
  'les-chateaux-de-bourgogne-le-jeu-de-des': { comptage: pageComptageBourgogneDes, detail: detailBourgogneDes },
  'three-sisters': { comptage: pageComptageThreeSisters, detail: detailThreeSisters },
  'fleet-the-dice-game': { comptage: pageComptageFleetDes, detail: detailFleetDes },
  fliptown: { comptage: pageComptageFliptown, detail: detailFliptown },
  'paper-dungeons': { comptage: pageComptagePaperDungeons, detail: detailPaperDungeons },
  'twilight-inscription': { comptage: pageComptageTwilightInscription, detail: detailTwilightInscription },
  'vraiment-tres-fute': { comptage: pageComptageVraimentTresFute, detail: detailVraimentTresFute },
  'clever-cubed': { comptage: pageComptageCleverCubed, detail: detailCleverCubed },
  // Les dix jeux à portefeuille et les jeux à valeur commune : un seul écran, réglé par la description de chaque jeu.
  ...Object.fromEntries([...PORTEFEUILLES, ...VALEURS_COMMUNES, ...PARTAGES, ...SINGULIERS].map((j) => [j.id, { comptage: pageComptagePortefeuille(j), detail: detailPortefeuille(j) }])),
  // Les manches à barème (famille 6 de l'étape 12) : un seul écran aussi, réglé par les champs de chaque jeu.
  ...Object.fromEntries(BAREMES.map((j) => [j.id, { comptage: pageComptageBareme(j), detail: detailBareme(j) }])),
};

const partieAbsente = (id) => ({
  partie: id, onglets: false,
  rendre: () => [enteteJeu({ gauche: 'retour', libelleGauche: 'Retour', surGauche: () => nav.fermer(), titre: 'Partie' }), h('main', { class: 'corps-page' }, h('p', { class: 'aide' }, 'Cette partie n’existe plus.'))],
});

// --- Comptage ---

export function pageComptage(idPartie, { correction = false } = {}) {
  const depot = app.depot;
  const depart = depot.partie(idPartie);
  if (!depart) return partieAbsente(idPartie);
  if (SUR_MESURE[depart.module]) return SUR_MESURE[depart.module].comptage(idPartie, { correction });
  const jeu = jeuDe(depart.jeu);
  let detail = JSON.parse(JSON.stringify(depart.detail?.scores ? depart.detail : total.depart()));
  const partie = () => ({ ...depot.partie(idPartie), detail });
  const lignes = total.lignes(depart);
  let choix = (lignes.find((l) => typeof detail.scores[l.id] !== 'number') ?? lignes[0]).id;
  let saisie = versSaisie(detail.scores[choix]);
  let frais = true; // le premier chiffre tapé remplace le score affiché
  let peindre = () => {};

  function choisir(id) {
    choix = id;
    saisie = versSaisie(detail.scores[id]);
    frais = true;
    peindre();
  }

  async function taper(touche) {
    saisie = frais && /^[0-9]$/.test(touche) ? appuyer('', touche) : appuyer(saisie, touche);
    frais = false;
    const v = valeur(saisie);
    if (v === null) delete detail.scores[choix]; else detail.scores[choix] = v;
    peindre();
    if (!correction) await depot.enregistrerSaisie(idPartie, detail);
  }

  function suivant() {
    const i = lignes.findIndex((l) => l.id === choix);
    choisir(lignes[(i + 1) % lignes.length].id);
  }

  async function conclure() {
    preparerFete(jeu); // ce toucher autorise le son de la fête et charge celui de ce jeu
    const manque = total.manquants(partie());
    if (manque) { dire(manque > 1 ? `Encore ${manque} scores à saisir.` : 'Encore un score à saisir.'); return; }
    const resultat = total.resultat(partie());
    if (correction) {
      await depot.corrigerPartie(idPartie, detail, resultat);
      dire('Correction enregistrée : le classement et les statistiques sont à jour.');
      nav.fermer();
    } else {
      await depot.terminerPartie(idPartie, resultat);
      nav.remplacer(pageFin(idPartie, { fete: true }));
    }
  }

  const clavier = clavierDeSaisie(taper, suivant);

  return {
    partie: idPartie, onglets: false, theme: themeDe(depart.jeu),
    quitter() { clavier.debrancher(); },
    rendre() {
      clavier.brancher();
      const zone = h('div', { class: 'scores' });
      const terminer = h('button', { class: 'bouton-plein grand', type: 'button', onclick: conclure }, correction ? 'Enregistrer la correction' : 'Terminer la partie');

      peindre = () => {
        zone.replaceChildren(...lignes.map((l) => {
          const p = depart.participants.find((x) => x.id === l.id);
          const score = detail.scores[l.id];
          const actif = l.id === choix;
          const affiche = actif && !frais ? (saisie === '' ? '-' : saisie) : typeof score === 'number' ? String(score) : '-';
          return h('button', { class: `score-ligne${actif ? ' actif' : ''}`, type: 'button', 'aria-pressed': String(actif), onclick: () => choisir(l.id) },
            p ? pastilles(p, 40) : h('span', { class: 'pastilles' }, depart.participants.slice(0, 3).map((x) => pastilles(x, 28))),
            h('span', { class: 'ell nom' }, p ? depot.nomParticipant(p) : 'Score commun'),
            h('span', { class: `valeur num${typeof score === 'number' || (actif && saisie) ? '' : ' vide'}` }, affiche));
        }));
        const manque = total.manquants(partie());
        terminer.classList.toggle('en-attente', manque > 0);
        zone.querySelector('.actif')?.scrollIntoView({ block: 'nearest' });
      };
      peindre();

      return h('div', { class: 'ecran-fixe' },
        enteteJeu(correction
          ? { gauche: 'fermer', libelleGauche: 'Annuler la correction', surGauche: () => nav.fermer(), titre: `Correction · ${nomAffiche(jeu.nom)}` }
          : { gauche: 'retour', libelleGauche: 'Quitter : la partie reste en cours', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom), menu: () => ouvrirMenuJeu(idPartie) }),
        h('p', { class: 'bandeau-essai' }, depart.sens === 'commun' ? 'Compteur d’essai · jeu coopératif, un score commun' : `Compteur d’essai · un total par joueur · ${phraseSens(depart.sens)}`),
        zone,
        paveNumerique(taper),
        h('footer', { class: 'barre-action' },
          lignes.length > 1 && h('button', { class: 'bouton-contour grand', type: 'button', onclick: suivant }, 'Suivant'),
          terminer));
    },
  };
}

// --- Fin de partie ---

function titreFin(partie) {
  const depot = app.depot;
  if (partie.sens === 'commun') return `Score commun : ${partie.resultat.scores[partie.participants[0].id]}`;
  const gagnants = partie.participants.filter((p) => partie.resultat.vainqueurs.includes(p.id));
  if (!gagnants.length) return 'Défaite'; // le jeu a gagné (contre une IA)
  if (gagnants.length === 1) return `${depot.nomParticipant(gagnants[0])} ${gagnants[0].joueurs.length > 1 ? 'gagnent' : 'gagne'}`;
  const noms = gagnants.map((p) => depot.nomParticipant(p));
  const liste = `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`;
  // Un jeu où plusieurs joueurs gagnent chacun de leur côté (New Angeles) : ce n'est pas une égalité.
  return moduleDe(partie).fin?.plusieurs ? `${liste} gagnent` : `Égalité : ${liste}`;
}
// La règle en bref, sous le titre : celle du jeu quand le plus gros total ne dit pas tout, sinon le sens du score.
const phraseFin = (partie) => moduleDe(partie).fin?.phrase ?? phraseSens(partie.sens);

function marche(partie, participant, place) {
  return h('div', { class: `marche m${place}` },
    place === 1 && h('span', { class: 'couronne' }, icone('couronne', 26)),
    pastilles(participant, place === 1 ? 84 : 60),
    h('span', { class: 'ell nom' }, app.depot.nomParticipant(participant)),
    h('div', { class: 'socle' },
      h('span', { class: 'num score' }, scoreEcrit(partie.resultat.scores[participant.id])),
      h('span', { class: 'rang' }, rangEcrit(place))));
}

function feuilleNote(partie, apres) {
  const champ = h('textarea', { class: 'champ zone', rows: '4', maxlength: '400', placeholder: 'Un mot sur cette partie…' });
  champ.value = partie.note ?? '';
  const feuille = ouvrirFeuille({
    titre: partie.note ? 'Modifier la note' : 'Ajouter une note', fermer: 'Annuler',
    contenu: [champ, h('button', { class: 'bouton-plein large', type: 'button', onclick: async () => { await app.depot.noter(partie.id, champ.value); feuille.fermer(); apres(); } }, 'Enregistrer la note')],
  });
  champ.focus();
}

// « fete » : la partie vient d'être terminée, la fête du jeu part une fois (règles : js/socle/fete.js).
export function pageFin(idPartie, { fete = false } = {}) {
  const depot = app.depot;
  const connue = depot.partie(idPartie);
  if (!connue) return partieAbsente(idPartie);
  let aFeter = fete;
  return {
    partie: idPartie, onglets: false, theme: themeDe(connue.jeu),
    quitter() { arreterFete(); },
    rendre() {
      const partie = depot.partie(idPartie);
      if (!partie || partie.etat !== 'terminee') return partieAbsente(idPartie).rendre();
      if (feteVoulue(partie, { vientDeFinir: aFeter })) { aFeter = false; lancerFete(themeDe(partie.jeu)); }
      const jeu = jeuDe(partie.jeu);
      const classes = participantsClasses(partie);
      const forme = formePodium({ rangs: partie.resultat.rangs, ordre: classes.map((p) => p.id) });

      let resultat;
      if (forme === 'podium') {
        const suivants = classes.slice(3);
        resultat = [
          h('div', { class: 'podium' }, marche(partie, classes[1], 2), marche(partie, classes[0], 1), marche(partie, classes[2], 3)),
          suivants.length ? h('div', { class: 'suivants' }, suivants.map((p) => h('div', { class: 'rang-ligne' },
            h('span', { class: 'rang num' }, rangEcrit(partie.resultat.rangs[p.id])),
            pastilles(p, 32),
            h('span', { class: 'ell nom' }, depot.nomParticipant(p)),
            h('span', { class: 'score num' }, scoreEcrit(partie.resultat.scores[p.id]))))) : null,
        ];
      } else if (forme === 'commun') {
        resultat = h('div', { class: 'commun' },
          h('span', { class: 'num grand-score' }, String(partie.resultat.scores[partie.participants[0].id])),
          h('div', { class: 'equipe-commune' }, partie.participants.map((p) => h('span', { class: 'membre' }, pastilles(p, 44), h('span', { class: 'ell' }, depot.nomParticipant(p))))));
      } else {
        resultat = classementEnLignes(partie);
      }

      const rejouer = async () => {
        try {
          const { module, detail } = departDuJeu(jeu, partie.participants.length, optionsDe(partie));
          const nouvelle = await depot.lancerPartie({ jeu: partie.jeu, sens: jeu.sens, module: module.id, detail, participants: partie.participants.map((p) => ({ joueurs: p.joueurs, nom: p.nom })) });
          nav.remplacer(pageComptage(nouvelle.id));
        } catch (e) { dire(e.code === 'partie-en-cours' ? 'Une partie est déjà en cours sur ce jeu.' : 'La partie n’a pas pu être relancée : un joueur n’existe plus.'); }
      };

      return h('div', { class: 'ecran-fin' },
        enteteJeu({ gauche: 'fermer', libelleGauche: 'Fermer', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom) }),
        h('main', { class: 'fin-corps' },
          h('div', { class: 'fin-tete' },
            h('span', { class: 'surtitre' }, 'Partie terminée'),
            h('h1', {}, titreFin(partie)),
            h('p', {}, [jourCourt(partie.fin), duree(partie.debut, partie.fin), phraseFin(partie)].join(' · '))),
          resultat,
          partie.note && h('p', { class: 'note-partie' }, partie.note)),
        h('footer', { class: 'fin-actions' },
          h('button', { class: 'bouton-texte avec-icone centre', type: 'button', onclick: () => { arreterFete(); feuilleNote(partie, () => nav.rafraichir()); } }, icone('note', 18, 1.8), partie.note ? 'Modifier la note' : 'Ajouter une note'),
          h('button', { class: 'bouton-plein grand avec-icone', type: 'button', onclick: rejouer }, icone('rejouer', 20, 2.2), 'Rejouer avec les mêmes joueurs'),
          h('div', { class: 'rangee egale' },
            h('button', { class: 'bouton-contour', type: 'button', onclick: () => { arreterFete(); nav.ouvrir(pageConsultation(idPartie)); } }, 'Voir le détail'),
            h('button', { class: 'bouton-contour', type: 'button', onclick: () => { arreterFete(); nav.ouvrir(pageComptage(idPartie, { correction: true })); } }, 'Corriger'))));
    },
  };
}

// --- Consultation d'une partie passée ---

export function pageConsultation(idPartie) {
  const depot = app.depot;
  const connue = depot.partie(idPartie);
  if (!connue) return partieAbsente(idPartie);
  return {
    partie: idPartie, onglets: false, theme: themeDe(connue.jeu),
    rendre() {
      const partie = depot.partie(idPartie);
      if (!partie) return partieAbsente(idPartie).rendre();
      const jeu = jeuDe(partie.jeu);
      const finie = partie.etat === 'terminee';
      const supprimer = h('button', { class: 'bouton-danger', type: 'button' }, h('span', { class: 'libelle' }, 'Supprimer la partie'));
      supprimer.addEventListener('click', async () => {
        if (!await confirmer({ titre: 'Supprimer cette partie ?', texte: 'Elle disparaît de l’historique et des statistiques. C’est définitif.', action: 'Supprimer' })) return;
        await depot.supprimerPartie(idPartie);
        dire('Partie supprimée. Les statistiques sont recalculées.');
        while (nav.sommet()?.partie === idPartie) nav.fermer();
      });
      return h('div', { class: 'ecran-fin' },
        enteteJeu({ gauche: 'retour', libelleGauche: 'Retour', surGauche: () => nav.fermer(), titre: nomAffiche(jeu.nom) }),
        h('main', { class: 'fin-corps' },
          h('div', { class: 'fin-tete' },
            h('span', { class: 'surtitre' }, finie ? 'Détail de la partie' : partie.etat === 'abandonnee' ? 'Partie abandonnée' : 'Partie en cours'),
            h('h1', {}, finie ? titreFin(partie) : 'Sans vainqueur'),
            h('p', {}, [jourCourt(partie.fin ?? partie.debut), partie.fin ? duree(partie.debut, partie.fin) : null, phraseFin(partie)].filter(Boolean).join(' · '))),
          SUR_MESURE[partie.module]
            ? SUR_MESURE[partie.module].detail(partie)
            : [finie && partie.sens === 'commun'
              ? h('p', { class: 'aide centre' }, partie.participants.map((p) => depot.nomParticipant(p)).join(', '))
              : classementEnLignes(partie, finie ? partie.resultat.scores : partie.detail?.scores ?? {}),
            h('p', { class: 'aide petit centre' }, `${pluriel(partie.participants.length, 'participant')} · compteur d’essai : seuls les totaux sont gardés.`)],
          partie.note && h('p', { class: 'note-partie' }, partie.note)),
        h('footer', { class: 'fin-actions' },
          h('button', { class: 'bouton-texte avec-icone centre', type: 'button', onclick: () => { arreterFete(); feuilleNote(partie, () => nav.rafraichir()); } }, icone('note', 18, 1.8), partie.note ? 'Modifier la note' : 'Ajouter une note'),
          h('div', { class: 'rangee egale' },
            finie && h('button', { class: 'bouton-contour', type: 'button', onclick: () => nav.ouvrir(pageComptage(idPartie, { correction: true })) }, 'Corriger'),
            supprimer)));
    },
  };
}
