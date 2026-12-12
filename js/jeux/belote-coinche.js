// Belote et Coinche : logique de score. Fonctions pures, testées dans tests/lot-e.test.js ; les écrans sont dans
// js/ecrans/belote-coinche.js. Une seule fiche du catalogue (« Belote / Coinche ») : le jeu se choisit au lancement.
//
// Règles (vérifiées, voir le journal de bord ; choix de Yanis du 12 décembre 2026 : belote-rebelote seule, sans
// autres annonces ; à la coinche, marque « points faits + contrat ») : deux équipes de deux, 162 points par donne
// (152 de cartes et 10 de der). Belote et rebelote : 20 points, toujours acquis à l'équipe qui les a.
//
// Belote : les preneurs doivent faire plus de points que la défense, belote comprise. S'ils y arrivent, chaque
// équipe marque ses points. Sinon (égalité comprise) ils sont dedans : la défense marque 162, les preneurs ne
// gardent que leur belote. Capot (tous les plis) : 252 points.
//
// Coinche : les preneurs annoncent un contrat de 80 à 160, ou capot (250). Le contrat est réussi si leurs points,
// belote comprise, l'atteignent. Réussi : ils marquent leurs points faits, arrondis à la dizaine, plus le contrat ;
// la défense marque les siens. Chuté : la défense marque 160 plus le contrat. Coinché : le camp qui gagne la donne
// marque seul (160 + contrat) × 2 ; surcoinché : × 4. La belote ne se multiplie pas.
//
// Détail enregistré : { jeu: 'coinche', seuil: 1000, donnes: [{ preneurs: 'p1', contrat: 100, coinche: 0, points: 112,
// capot: false, belote: 'p1' }, …] }. « points » : ceux des preneurs, sans la belote ; « capot » : ils ont fait tous
// les plis ; « contrat » et « coinche » n'existent qu'à la coinche (contrat : 80 à 160, ou 'capot').
import { jeuDeDonnes, nombre, adversaire, de } from './donnes.js';

export const JEUX_BELOTE = ['belote', 'coinche'];
export const SEUILS_BELOTE = [501, 1000, 1500, 2000];
export const CONTRATS_COINCHE = [80, 90, 100, 110, 120, 130, 140, 150, 160, 'capot'];
export const POINTS_DONNE = 162;
const BELOTE = 20;
const jeuDe = (x) => (JEUX_BELOTE.includes(x) ? x : 'belote');
const seuilDe = (x) => (SEUILS_BELOTE.includes(x) ? x : 1000);
const estCoinche = (partie) => jeuDe(partie.detail?.jeu) === 'coinche';
const valeurDe = (contrat) => (contrat === 'capot' ? 250 : contrat);
export const arrondiCoinche = (points) => Math.floor((points + 5) / 10) * 10;
const MOTS_COINCHE = ['', ' coinché', ' surcoinché'];

export const beloteCoinche = jeuDeDonnes({
  id: 'belote-coinche',
  nom: 'Belote / Coinche',
  joueurs: [4, 4],
  enEquipes: true,

  options: [
    { id: 'jeu', nom: 'Jeu', defaut: 'belote', choix: [{ valeur: 'belote', nom: 'Belote', precision: 'Classique' }, { valeur: 'coinche', nom: 'Coinche', precision: 'Avec enchères' }] },
    { id: 'seuil', nom: 'Partie', defaut: 1000, choix: SEUILS_BELOTE.map((s) => ({ valeur: s, nom: String(s), precision: 'points' })) },
  ],
  optionsDe: (detail) => ({ jeu: jeuDe(detail?.jeu), seuil: seuilDe(detail?.seuil) }),
  reglage: ({ jeu, seuil } = {}) => ({ jeu: jeuDe(jeu), seuil: seuilDe(seuil) }),
  seuil: (detail) => seuilDe(detail?.seuil),
  coinche: (detail) => jeuDe(detail?.jeu) === 'coinche',

  nouvelleDonne: () => ({ preneurs: null, contrat: null, coinche: 0, points: null, capot: false, belote: null }),
  vide: (donne) => !donne.preneurs && !donne.contrat && !donne.coinche && !nombre(donne.points) && !donne.capot && !donne.belote,

  // Premier temps de la coinche : l'enchère. Rien à demander à la belote.
  manqueContrat(donne, partie) {
    if (!estCoinche(partie)) return null;
    if (!donne.preneurs) return 'Indique les preneurs.';
    if (!CONTRATS_COINCHE.includes(donne.contrat)) return 'Indique le contrat demandé.';
    return null;
  },
  manque(donne, partie) {
    if (!partie.participants.some((p) => p.id === donne.preneurs)) return 'Indique les preneurs.';
    const contrat = this.manqueContrat(donne, partie);
    if (contrat) return contrat;
    if (donne.capot) return null;
    if (!nombre(donne.points)) return 'Saisis les points des preneurs.';
    if (donne.points < 0 || donne.points > POINTS_DONNE) return `Une donne compte ${POINTS_DONNE} points au plus.`;
    return null;
  },

  // Belote : points que les preneurs doivent faire (sans leur belote) pour ne pas être dedans.
  aFaire(donne) {
    const ecart = donne.belote ? (donne.belote === donne.preneurs ? -BELOTE : BELOTE) : 0;
    return Math.floor((POINTS_DONNE + ecart) / 2) + 1;
  },

  marque(donne, partie, nom = (id) => id) {
    const preneurs = donne.preneurs;
    const defense = adversaire(partie, preneurs);
    const belote = (id) => (donne.belote === id ? BELOTE : 0);
    const avecBelote = (texte, id) => (belote(id) ? `${texte} + ${BELOTE} de belote` : texte);
    return estCoinche(partie) ? marqueCoinche() : marqueBelote();

    function marqueBelote() {
      const faits = donne.capot ? POINTS_DONNE : donne.points;
      const capotDefense = !donne.capot && faits === 0;
      const reussi = donne.capot || faits + belote(preneurs) > POINTS_DONNE - faits + belote(defense);
      const base = donne.capot ? [252, 0] : capotDefense ? [0, 252] : reussi ? [faits, POINTS_DONNE - faits] : [0, POINTS_DONNE];
      const points = { [preneurs]: base[0] + belote(preneurs), [defense]: base[1] + belote(defense) };
      const aFaire = beloteCoinche.aFaire(donne);
      return {
        points, reussi,
        titre: donne.capot ? `Capot : ${points[preneurs]} pour ${nom(preneurs)}`
          : capotDefense ? `Capot de la défense : ${points[defense]} pour ${nom(defense)}`
            : reussi ? `Réussi : ${points[preneurs]} pour ${nom(preneurs)}` : `Dedans : ${points[defense]} pour ${nom(defense)}`,
        lignes: [
          `${nom(reussi ? defense : preneurs)} : ${points[reussi ? defense : preneurs]}`,
          donne.capot || capotDefense ? 'Tous les plis : 252 points, le dix de der compris'
            : `Il faut ${aFaire} points pour ne pas être dedans${donne.belote ? ' (la belote compte)' : ''}`,
        ],
        court: `Prise ${de(nom(preneurs))}${donne.capot ? ', capot' : reussi ? '' : ', dedans'}`,
      };
    }

    function marqueCoinche() {
      const valeur = valeurDe(donne.contrat);
      const fois = [1, 2, 4][donne.coinche] ?? 1;
      const faits = donne.capot ? POINTS_DONNE : donne.points;
      const reussi = donne.contrat === 'capot' ? Boolean(donne.capot) : faits + belote(preneurs) >= valeur;
      const gagnant = reussi ? preneurs : defense;
      const perdant = reussi ? defense : preneurs;
      const points = { [preneurs]: belote(preneurs), [defense]: belote(defense) };
      let calcul;
      if (fois > 1) {
        points[gagnant] += (160 + valeur) * fois;
        calcul = `(160 + ${valeur} de contrat) × ${fois}`;
      } else if (reussi) {
        const arrondi = donne.capot ? 250 : arrondiCoinche(faits);
        points[preneurs] += arrondi + valeur;
        points[defense] += donne.capot ? 0 : 160 - arrondi;
        calcul = `${arrondi} de ${donne.capot ? 'capot' : 'points faits'} + ${valeur} de contrat`;
      } else {
        points[defense] += 160 + valeur;
        calcul = `160 + ${valeur} de contrat`;
      }
      const demande = donne.contrat === 'capot' ? 'Capot' : String(donne.contrat);
      return {
        points, reussi,
        titre: `Contrat ${reussi ? 'réussi' : 'chuté'} : ${points[gagnant]} pour ${nom(gagnant)}`,
        lignes: [avecBelote(calcul, gagnant), `${nom(perdant)} : ${points[perdant]}`],
        court: `${demande}${MOTS_COINCHE[donne.coinche] ?? ''}, ${nom(preneurs)}${reussi ? '' : ', chuté'}`,
      };
    }
  },

  rappel: [
    'Une donne compte 162 points : 152 de cartes et 10 pour le dernier pli. Belote et rebelote : 20 points, toujours acquis à l’équipe qui les a.',
    'Belote : les preneurs doivent faire plus de points que la défense, belote comprise (82 sans belote). Sinon ils sont dedans : la défense marque 162 et ils ne gardent que leur belote. Capot : 252 points.',
    'Coinche : le contrat est réussi si les points des preneurs, belote comprise, atteignent l’enchère. Ils marquent alors leurs points faits, arrondis à la dizaine, plus le contrat ; la défense marque les siens.',
    'Coinche, contrat chuté : la défense marque 160 plus le contrat. Coinché, le camp qui gagne la donne marque seul le double de 160 plus le contrat ; surcoinché, le quadruple. Capot demandé et réussi : 500.',
    'Seule la belote-rebelote est comptée : ni tierce, ni cinquante, ni cent, ni carré. La partie s’arrête au seuil choisi au lancement.',
  ],
});
