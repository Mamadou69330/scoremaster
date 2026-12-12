// Tarot : logique de score. Fonctions pures, testées dans tests/lot-e.test.js ; l'écran est js/ecrans/tarot.js.
//
// Règle (règlement de la Fédération française de tarot, vérifiée, voir le journal de bord ; choix de Yanis du
// 12 décembre 2026 : règle officielle seule, pas de misère) : à 3, 4 ou 5 joueurs. Le preneur doit faire 56 points
// sans bout, 51 avec un bout, 41 avec deux, 36 avec trois. La donne vaut 25 points plus l'écart avec les points à
// faire, multipliés par le contrat : prise × 1, garde × 2, garde sans le chien × 4, garde contre le chien × 6.
// Petit au bout : 10 points, multipliés eux aussi, pour le camp qui fait le dernier pli avec le petit.
// Poignée : 20, 30 ou 40 points (simple, double, triple), non multipliés, pour le camp qui gagne la donne.
// Chelem : annoncé et réussi +400, réussi sans annonce +200, annoncé et manqué -200 ; un chelem de la défense
// coûte 200 au preneur. Chaque défenseur marque l'opposé du total ; à quatre, le preneur marque trois fois le total,
// à trois deux fois ; à cinq, le preneur deux fois et son partenaire une fois (seul, le preneur marque quatre fois).
// À trois et à cinq, un demi-point va au camp qui gagne la donne.
//
// Détail enregistré : { donnes: [{ preneur: 'p4', contrat: 'garde', appele: null, bouts: 2, points: 49,
// petit: 'attaque', poignee: 'simple', chelem: null }, …] }. « points » : ceux du camp du preneur ; « appele » (à cinq) :
// le partenaire, ou 'seul' ; « petit » : 'attaque' ou 'defense' ; « chelem » : 'annonce', 'reussi', 'manque', 'defense'.
import { jeuDeDonnes, nombre, signe, moins, de } from './donnes.js';

export const POINTS_A_FAIRE = [56, 51, 41, 36]; // selon le nombre de bouts du preneur
export const POINTS_DU_JEU = 91;
export const CONTRATS_TAROT = {
  prise: { nom: 'Prise', fois: 1 }, garde: { nom: 'Garde', fois: 2 }, sans: { nom: 'Garde sans', fois: 4 }, contre: { nom: 'Garde contre', fois: 6 },
};
export const POIGNEES = { simple: 20, double: 30, triple: 40 };
// Nombre d'atouts d'une poignée simple, double, triple, selon le nombre de joueurs.
export const ATOUTS_POIGNEE = { 3: [13, 15, 18], 4: [10, 13, 15], 5: [8, 10, 13] };
export const CHELEMS = {
  annonce: { nom: 'Annoncé, réussi', points: 400, texte: 'de chelem annoncé' },
  reussi: { nom: 'Réussi', points: 200, texte: 'de chelem' },
  manque: { nom: 'Annoncé, manqué', points: -200, texte: 'de chelem manqué' },
  defense: { nom: 'De la défense', points: -200, texte: 'de chelem de la défense' },
};
const propre = (table, cle) => (Object.hasOwn(table, cle ?? '') ? table[cle] : null);
const AUTRES = { 1: 'l’autre', 2: 'les deux autres', 3: 'les trois autres', 4: 'les quatre autres' };

export const tarot = jeuDeDonnes({
  id: 'tarot',
  nom: 'Tarot',
  joueurs: [3, 5],

  nouvelleDonne: () => ({ preneur: null, contrat: null, appele: null, bouts: null, points: null, petit: null, poignee: null, chelem: null }),
  vide: (donne) => !donne.preneur && !donne.contrat && !nombre(donne.bouts) && !nombre(donne.points),

  // Premier temps : qui prend, quel contrat, et à cinq joueurs qui est appelé.
  manqueContrat(donne, partie) {
    const ids = partie.participants.map((p) => p.id);
    if (!ids.includes(donne.preneur)) return 'Indique le preneur.';
    if (!propre(CONTRATS_TAROT, donne.contrat)) return 'Indique le contrat.';
    if (ids.length === 5 && donne.appele !== 'seul' && (!ids.includes(donne.appele) || donne.appele === donne.preneur)) return 'Indique le joueur appelé, ou « Seul » si le preneur joue seul.';
    return null;
  },
  manque(donne, partie) {
    const contrat = this.manqueContrat(donne, partie);
    if (contrat) return contrat;
    if (![0, 1, 2, 3].includes(donne.bouts)) return 'Indique le nombre de bouts du preneur.';
    if (!nombre(donne.points)) return 'Saisis les points du preneur.';
    if (donne.points < 0 || donne.points > POINTS_DU_JEU) return `Le jeu compte ${POINTS_DU_JEU} points.`;
    if (!Number.isInteger(donne.points) && (partie.participants.length === 4 || (donne.points * 2) % 1)) return 'Pas de demi-point à quatre joueurs.';
    return null;
  },

  aFaire: (donne) => POINTS_A_FAIRE[donne.bouts] ?? null,

  marque(donne, partie, nom = (id) => id) {
    const ids = partie.participants.map((p) => p.id);
    const { nom: nomContrat, fois } = CONTRATS_TAROT[donne.contrat];
    const aFaire = POINTS_A_FAIRE[donne.bouts];
    // Le demi-point (à trois et à cinq) va au camp qui gagne la donne.
    const faits = donne.points >= aFaire ? Math.ceil(donne.points) : Math.floor(donne.points);
    const ecart = faits - aFaire;
    const sens = ecart >= 0 ? 1 : -1;
    const petit = donne.petit === 'attaque' ? 1 : donne.petit === 'defense' ? -1 : 0;
    const poignee = propre(POIGNEES, donne.poignee) ?? 0;
    const chelem = propre(CHELEMS, donne.chelem);
    // « valeur » : ce que chaque défenseur perd (ou gagne, si elle est négative).
    const valeur = sens * (25 + Math.abs(ecart)) * fois + petit * 10 * fois + sens * poignee + (chelem?.points ?? 0);

    const seul = ids.length === 5 && donne.appele === 'seul';
    const appele = ids.length === 5 && !seul ? donne.appele : null;
    const defenseurs = ids.filter((id) => id !== donne.preneur && id !== appele);
    const points = Object.fromEntries(defenseurs.map((id) => [id, -valeur]));
    if (appele) points[appele] = valeur;
    points[donne.preneur] = valeur * (defenseurs.length - (appele ? 1 : 0));

    // Le calcul, écrit du côté du camp qui gagne le contrat.
    const terme = (n, texte) => `${n < 0 ? '-' : '+'} ${Math.abs(n)} ${texte}`;
    const dans = [`25 + ${Math.abs(ecart)}`];
    if (petit) dans.push(terme(sens * petit * 10, sens * petit > 0 ? 'de petit au bout' : 'de petit au bout adverse'));
    const suite = [];
    if (poignee) suite.push(terme(poignee, 'de poignée'));
    if (chelem) suite.push(terme(sens * chelem.points, chelem.texte));
    const calcul = [fois > 1 || petit ? `(${dans.join(' ')}) × ${fois}` : dans.join(' '), ...suite].join(' ');
    const issue = ecart === 0 ? 'juste faite' : `${sens > 0 ? 'réussie' : 'chutée'} de ${Math.abs(ecart)}`;
    const partage = [`${nom(donne.preneur)} ${signe(points[donne.preneur])}`, appele ? `${nom(appele)} ${signe(valeur)}` : null,
      `${AUTRES[defenseurs.length]} ${signe(-valeur)}${defenseurs.length > 1 ? ' chacun' : ''}`].filter(Boolean).join(', ');
    return {
      points, valeur, ecart, reussi: sens > 0,
      titre: `${nomContrat} ${issue} : ${moins(Math.abs(valeur))} points${valeur < 0 ? ' pour la défense' : ''}`,
      lignes: [calcul, partage],
      court: `${nomContrat} ${de(nom(donne.preneur))}${sens > 0 ? '' : ', chute'}`,
    };
  },

  rappel: [
    'Le jeu compte 91 points. Le preneur doit en faire 56 sans bout, 51 avec un bout, 41 avec deux, 36 avec trois.',
    'La donne vaut 25 points plus l’écart avec les points à faire, multipliés par le contrat : prise × 1, garde × 2, garde sans × 4, garde contre × 6.',
    'Petit au bout : 10 points, multipliés par le contrat, pour le camp qui fait le dernier pli avec le petit. Poignée : 20, 30 ou 40 points, non multipliés, pour le camp qui gagne la donne.',
    'Chelem : 400 points s’il est annoncé et réussi, 200 s’il est réussi sans annonce, 200 de moins s’il est annoncé et manqué. Un chelem de la défense coûte 200 points au preneur.',
    'Chaque défenseur marque l’opposé du total. À quatre, le preneur marque trois fois le total ; à trois, deux fois. À cinq, le preneur marque deux fois le total et son partenaire une fois ; seul, il marque quatre fois.',
    'À trois et à cinq joueurs, un demi-point va au camp qui gagne la donne : touche « ½ » après le nombre. La misère n’est pas comptée, et un petit sec annule la donne.',
    'Pas de fin fixée : touche « Terminer » quand vous arrêtez. Le joueur qui a le plus de points gagne.',
  ],
});
