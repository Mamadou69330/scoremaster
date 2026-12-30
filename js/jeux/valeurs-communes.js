// Les jeux à valeur commune de l'étape 12 (famille 5), décrits pour le socle js/jeux/portefeuille.js : ce que chacun
// possède est multiplié par une valeur qui est la même pour toute la table, saisie une seule fois.
// Tests : tests/valeurs-communes.test.js. Écran commun : js/ecrans/portefeuille.js.
//
// Règles lues sur rulespal.com (étape 11, relues en séance 69, 30 décembre 2026). Ce qui n'a pas pu être vérifié
// est listé dans le document du projet « non vérifié ».
//
// - Reef Encounter : polypes mangés fois la valeur de leur couleur (de 1 à 5, 15 pour les cinq couleurs).
// - Arkadia : or déjà gagné, plus chaque sceau restant fois les cases de sa couleur visibles du dessus du château.
// - Dogs of War : jetons de points, pièces par deux, cartes, puis chaque jeton d'influence à la valeur de sa maison
//   (de -1 au départ) ; la carte Soutien compte pour deux jetons.
// - Merchants Cove : or, plus chaque icône de faction fois les aventuriers de sa halle, moins chaque icône de
//   corruption fois les aventuriers du repaire.
// - Les Basses Terres : points de digue et moutons fois leur valeur, blasons, pièces, cartes par deux ; un jeton de
//   brèche coûte un mouton, ou sa valeur en pièces, ou autant de points : dans tous les cas la valeur d'un mouton.
// - Botswana : manche par manche, chaque figurine vaut la dernière carte posée sur son espèce (de 0 à 5).
// - Rialto : piste, moitié de la réserve, bâtiments ; puis chaque quartier classe ses joueurs au nombre de conseillers
//   (à égalité, la piste du Doge) : le premier prend la somme des ponts et des gondoles, chaque suivant la moitié.
import { portefeuille, portefeuilleParManches } from './portefeuille.js';

const ecrit = (n) => String(n).replace('-', '−');
const pluriel = (n, mot) => `${ecrit(n)} ${mot}${Math.abs(n) > 1 ? 's' : ''}`;
const QUESTION = { par: 'question', titre: 'Égalité en tête', gagne: 'Passe devant : gagne la partie', manque: 'Égalité en tête : indique qui l’emporte au départage.' };

// --- Reef Encounter ---

export const reefEncounter = portefeuille({
  id: 'reef-encounter', nom: 'Reef Encounter', joueurs: [2, 4],
  cours: { nom: 'Valeur', min: 1, max: 5, somme: 15, manque: 'la valeur d’une couleur' },
  parts: { nom: 'polype', max: 99 },
  main: { titre: 'Polypes', manque: 'les polypes' },
  colonnes: 3,
  titres: [
    { id: 'gris', court: 'Gris', nom: 'Gris', couleur: '#9AA3AB' },
    { id: 'orange', court: 'Orange', nom: 'Orange', couleur: '#F28A2E' },
    { id: 'rose', court: 'Rose', nom: 'Rose', couleur: '#F27A9E' },
    { id: 'blanc', court: 'Blanc', nom: 'Blanc', couleur: '#F4EFE2' },
    { id: 'jaune', court: 'Jaune', nom: 'Jaune', couleur: '#F2CE3A' },
  ],
  lignes: [],
  departage: { ...QUESTION, question: 'Qui a le plus de polypes mangés devant son écran ? Sinon le plus de cubes Larve, puis de polypes non joués, puis de polypes d’un corail gardé par sa crevette.' },
  textes: { table: 'Récif', titreTable: 'Valeur des couleurs', aideTable: 'De 1 à 5, 15 en tout', aideMain: 'Dans son poisson-perroquet', parts: 'Polypes mangés',
    sansPrix: 'Sans valeur', prix: (v) => pluriel(v, 'point') },
  rappel: [
    'La fin vient quand toutes les tuiles Corail portent une algue, ou quand un joueur a fait manger ses quatre crevettes par son poisson-perroquet ; les autres jouent encore un tour, pour manger un seul corail.',
    'Seuls comptent les polypes mangés par son poisson-perroquet. Une couleur vaut 1, plus 1 par tuile Corail où elle domine : de 1 à 5, et 15 pour les cinq couleurs réunies.',
    'Dans l’onglet Récif, tape une fois la valeur de chaque couleur. Puis, pour chaque joueur, ses polypes de chaque couleur : l’app multiplie.',
    'Égalité : le plus de polypes mangés devant son écran, puis de cubes Larve, puis de polypes non joués, puis de polypes d’un corail gardé par une crevette ; l’app le demande dans ce cas.',
  ],
});

// --- Arkadia ---

export const arkadia = portefeuille({
  id: 'arkadia', nom: 'Arkadia', joueurs: [2, 4],
  cours: { nom: 'Cases', max: 10, manque: 'le nombre de cases visibles' },
  parts: { nom: 'sceau', max: 88 },
  main: { titre: 'Compte', manque: 'le compte' },
  titres: [
    { id: 'rouge', court: 'Rouge', nom: 'Drapiers', couleur: '#C8323E' },
    { id: 'olive', court: 'Olive', nom: 'Épiciers', couleur: '#8A8F3A' },
    { id: 'noir', court: 'Noir', nom: 'Charpentiers', couleur: '#2B2B2E' },
    { id: 'argent', court: 'Argent', nom: 'Orfèvres', couleur: '#C9CED6' },
  ],
  lignes: [{ id: 'or', nom: 'Or', regle: 'Déjà gagné', max: 999 }],
  textes: { table: 'Château', titreTable: 'Cases visibles', aideTable: 'Vues du dessus, par couleur', aideMain: 'Les sceaux qui lui restent', parts: 'Sceaux restants',
    sansPrix: 'Sans cases', prix: (v) => pluriel(v, 'case') },
  rappel: [
    'La fin s’annonce quand la dernière pièce du château est posée au deuxième étage : chacun joue encore un tour, et qui l’a annoncée joue en dernier.',
    'Or : les pièces déjà gagnées en échangeant ses sceaux, quatre fois au plus dans la partie (une bannière à chaque fois). Les ouvriers restés en réserve ne rapportent rien.',
    'Sceaux restants : chaque sceau vaut le nombre de cases de sa couleur qui se voient du dessus du château. Dans l’onglet Château, tape ce nombre une fois par couleur ; puis, pour chaque joueur, ses sceaux : l’app multiplie. Exemple : 7 sceaux rouges et 3 cases rouges font 21.',
    'Le plus d’or gagne ; à égalité, la victoire est partagée.',
  ],
});

// --- Dogs of War ---

export const dogsOfWar = portefeuille({
  id: 'dogs-of-war', nom: 'Dogs of War', joueurs: [3, 5],
  cours: { nom: 'Valeur', min: -1, max: 9, manque: 'la valeur d’une maison' },
  parts: { nom: 'jeton', max: 12 },
  main: { titre: 'Compte', manque: 'le compte' },
  colonnes: 3,
  titres: ['Harlow', 'Tornborn', 'Bastiani', 'Hackett', 'Talbot', 'Mallory'].map((nom) => ({ id: nom.toLowerCase(), court: nom, nom })),
  lignes: [
    { id: 'points', nom: 'Points', regle: 'En jetons', max: 999 },
    { id: 'pieces', nom: 'Pièces', regle: '1 point par 2', par: 2, max: 99 },
    { id: 'cartes', nom: 'Cartes', regle: '1 point l’une', max: 99 },
    { id: 'soutien', nom: 'Soutien', regle: 'Vaut 2 jetons', appui: 2, titre: 'Carte Soutien : sa maison' },
  ],
  textes: { table: 'Maisons', titreTable: 'Piste des maisons', aideTable: 'La case de chaque maison', aideMain: 'Une tuile, puis le nombre', parts: 'Jetons d’influence',
    sansPrix: 'Sans valeur', prix: (v) => `à ${ecrit(v)}` },
  rappel: [
    'Quatre années. On additionne ses jetons de points (de 1, 3 et 6), 1 point par 2 pièces et 1 point par carte Tactique ou Soldat encore en réserve.',
    'Puis les maisons : chaque jeton d’influence vaut la case de sa maison sur la piste des maisons, la même pour tous ; toutes partent de −1. Dans l’onglet Maisons, tape cette valeur une fois par maison (la touche +/− donne −1).',
    'Pour chaque joueur : ses jetons d’influence de chaque maison, et sa carte Soutien, qui compte pour deux jetons de sa maison : touche « Soutien », puis la maison.',
    'Le plus de points gagne ; la règle lue ne donne pas de départage.',
  ],
});

// --- Merchants Cove ---

export const merchantsCove = portefeuille({
  id: 'merchants-cove', nom: 'Merchants Cove', joueurs: [1, 4],
  cours: { nom: 'Aventuriers', max: 40, manque: 'un nombre d’aventuriers' },
  parts: { nom: 'icône', max: 40 },
  main: { titre: 'Compte', manque: 'le compte' },
  colonnes: 3,
  titres: [
    { id: 'guerriers', court: 'Guerriers', nom: 'Halle des guerriers', couleur: '#C8322E' },
    { id: 'bardes', court: 'Bardes', nom: 'Halle des bardes', couleur: '#3F8F4A' },
    { id: 'mages', court: 'Mages', nom: 'Halle des mages', couleur: '#2F6FB5' },
    { id: 'nobles', court: 'Nobles', nom: 'Halle des nobles', couleur: '#E3C53A' },
    { id: 'repaire', court: 'Repaire', nom: 'Repaire des voleurs', couleur: '#6A5A7A', signe: -1 },
  ],
  lignes: [{ id: 'or', nom: 'Or', regle: 'Sur la piste', max: 999 }],
  departage: { ...QUESTION, question: 'Qui a le plus de marchandises invendues sur son étal ? Sinon, le moins de cartes Corruption.' },
  textes: { table: 'Halles', titreTable: 'Aventuriers présents', aideTable: 'Par halle, puis au repaire', aideMain: 'Icônes de ses cartes', parts: 'Icônes',
    sansPrix: 'Sans nombre', prix: (v, f, titre) => `${titre.signe === -1 && v ? '−' : ''}${v} par icône` },
  rappel: [
    'Trois jours, puis le décompte final. L’or fait le score : reprends ton total sur la piste (la gemme reçue en passant 100 vaut 100), avec ce que le livret de ton propre marchand rapporte à la fin.',
    'Chacun révèle ses cartes Corruption. Chaque icône de faction à bord rond, sur ses cartes Habitant et Corruption, rapporte 1 or par aventurier présent dans la halle de cette faction. Chaque icône de corruption coûte 1 or par aventurier du repaire.',
    'Dans l’onglet Halles, tape une fois le nombre d’aventuriers de chaque halle et du repaire. Puis, pour chaque joueur : son or et ses icônes ; l’app multiplie.',
    'Égalité : le plus de marchandises invendues sur son étal, puis le moins de cartes Corruption, sinon victoire partagée ; l’app le demande dans ce cas.',
  ],
});

// --- Les Basses Terres ---

export const bassesTerres = portefeuille({
  id: 'les-basses-terres', nom: 'Les Basses Terres', joueurs: [2, 4],
  cours: { nom: 'Valeur', max: 9, manque: 'une valeur' },
  parts: { nom: 'point', max: 99 },
  main: { titre: 'Ferme', manque: 'la ferme' },
  colonnes: 2,
  colonnesLignes: 3,
  sortes: [
    { id: 'parts', nom: 'Digue et moutons', poids: 1 },
    { id: 'breches', nom: 'Jetons de brèche', precision: 'si la digue a cédé', court: 'brèches', tuile: 'Brèches', poids: -1, titres: ['mouton'] },
  ],
  titres: [
    { id: 'digue', court: 'Digue', nom: 'Digue, rangée du haut', couleur: '#9A7A4E' },
    { id: 'mouton', court: 'Moutons', nom: 'Moutons, rangée du bas', couleur: '#F2EFE6' },
  ],
  lignes: [
    { id: 'exclamation', nom: 'Tuiles « ! »', regle: 'Comptées d’abord', max: 99 },
    { id: 'blasons', nom: 'Blasons', regle: 'Bâtiments et autres', max: 199 },
    { id: 'pieces', nom: 'Pièces', regle: '1 point chacune', max: 99 },
    { id: 'ressources', nom: 'Ressources', regle: '1 point par 2', par: 2, max: 99 },
    { id: 'bonus', nom: 'Bonus', regle: 'Ligne du bloc', max: 99 },
  ],
  departage: { par: 'unites', titre: 'digue', puis: { titre: 'Égalité en tête', question: 'Même total et même case sur la piste de la digue : quel marqueur est au-dessus ?',
    gagne: 'Marqueur du dessus : gagne la partie', manque: 'Égalité en tête : indique le marqueur du dessus sur la piste de la digue.' } },
  textes: { table: 'Valeurs', titreTable: 'Piste des valeurs', aideTable: 'Là où le marqueur s’est arrêté', aideMain: 'Bout de la piste : 20 de plus',
    sansPrix: 'Sans valeur', prix: (v, f, titre, sorte) => (sorte?.id === 'breches' ? `${v ? '−' : ''}${v} chacun` : titre.id === 'digue' ? `${v} par point` : `${v} par mouton`) },
  rappel: [
    'Après trois marées hautes, une dernière tempête, puis le décompte. On applique d’abord les tuiles marquées d’un point d’exclamation : leurs points vont dans « Tuiles ! ».',
    'Dans l’onglet Valeurs, tape la valeur finale de la digue (rangée du haut) et celle du mouton (rangée du bas), les mêmes pour tous. Puis, pour chaque joueur, ses points de digue et ses moutons : l’app multiplie. Au-delà du bout de la piste de la digue, ajoute 20 à ses points ; un jeton de trois moutons compte pour trois.',
    'Si la digue cède à la tempête, chaque jeton de brèche fait perdre un mouton ; faute de mouton, on paie sa valeur en pièces, et chaque pièce qui manque coûte 1 point. Tape les moutons et les pièces d’avant la tempête, puis le nombre de jetons de brèche : l’app fait le compte. Si la digue tient, laisse cette tuile vide.',
    'Blasons : les points des bâtiments et des aménagements. 1 point par pièce, 1 par 2 cartes Ressource. La ligne Bonus reprend celle du bloc de score.',
    'Égalité : le plus loin sur la piste de la digue, puis le marqueur du dessus ; l’app le demande dans ce cas.',
  ],
});

// --- Botswana : le même portefeuille, manche par manche ---

export const botswana = portefeuilleParManches({
  id: 'botswana', nom: 'Botswana', joueurs: [2, 5],
  cours: { nom: 'Valeur', max: 5, manque: 'la dernière carte d’une espèce' },
  parts: { nom: 'figurine', max: 5, total: 5 },
  main: { titre: 'Figurines', manque: 'les figurines' },
  colonnes: 3,
  titres: [
    { id: 'girafe', court: 'Girafe', nom: 'Girafe', couleur: '#E8B040' },
    { id: 'hippopotame', court: 'Hippopotame', nom: 'Hippopotame', couleur: '#8E7FA6' },
    { id: 'elephant', court: 'Éléphant', nom: 'Éléphant', couleur: '#8A93A0' },
    { id: 'suricate', court: 'Suricate', nom: 'Suricate', couleur: '#C88A5A' },
    { id: 'lion', court: 'Lion', nom: 'Lion', couleur: '#D8782E' },
  ],
  lignes: [],
  textes: { table: 'Cartes', titreTable: 'Dernière carte posée', aideTable: 'De 0 à 5, par espèce', aideMain: 'Ses figurines de la manche', parts: 'Figurines',
    sansPrix: 'Sans carte', prix: (v) => pluriel(v, 'point') },
  rappel: [
    'Autant de manches que de joueurs, ou le nombre que l’on choisit ensemble. Le plus de points au total l’emporte.',
    'À son tour on pose une carte sur son espèce, puis on prend une figurine de son choix. La manche s’arrête dès qu’une sixième carte est posée sur une même espèce ; ce joueur prend encore sa figurine.',
    'La dernière carte posée sur chaque espèce, de 0 à 5, donne la valeur de chacune de ses figurines. Dans l’onglet Cartes, tape cette valeur une fois par espèce ; puis, pour chaque joueur, ses figurines : l’app multiplie, et additionne les manches.',
    'Exemple : deux girafes à 1, deux éléphants à 3 et deux suricates à 5 font 18.',
    'Égalité : une manche de plus, jouée par tous, puis victoire partagée ; l’app la propose dans ce cas.',
  ],
});

// --- Rialto : un rang par quartier ---

export const rialto = portefeuille({
  id: 'rialto', nom: 'Rialto', joueurs: [2, 5],
  cours: { nom: 'Somme', max: 40, manque: 'la somme des ponts et des gondoles' },
  parts: { nom: 'conseiller', max: 30 },
  main: { titre: 'Compte', manque: 'le compte' },
  colonnes: 3,
  rangs: { ligne: 'doge' },
  virtuel: { id: 'virtuel', nom: 'Joueur virtuel', court: 'Virtuel', aide: 'Il ne marque rien', si: (n) => n === 2 },
  titres: ['San Polo', 'Santa Croce', 'Dorsoduro', 'Cannaregio', 'San Marco', 'Castello'].map((nom) => ({ id: nom.toLowerCase().replace(' ', '-'), court: nom, nom })),
  lignes: [
    { id: 'piste', nom: 'Piste', regle: 'Points en jeu', max: 199 },
    { id: 'reserve', nom: 'Réserve', regle: 'Or, conseillers', par: 2, arrondi: 'haut', max: 99 },
    { id: 'batiments', nom: 'Bâtiments', regle: 'Leurs valeurs', max: 99 },
    { id: 'doge', nom: 'Doge', regle: 'Sa place', ordre: true, titre: 'Piste du Doge : sa place', manque: 'la place d’un joueur sur la piste du Doge' },
  ],
  departage: { par: 'ordre', ligne: 'doge' },
  textes: { table: 'Venise', titreTable: 'Ponts et gondoles', aideTable: 'Leur somme, par quartier', aideMain: 'Conseillers par quartier', parts: 'Conseillers',
    sansPrix: 'Sans somme', prix: (v) => `sur ${v}` },
  rappel: [
    'On compte après la sixième manche. Piste : les points marqués en cours de partie. Réserve : additionne tes pièces d’or et les conseillers restés devant toi ; l’app en prend la moitié, arrondie au-dessus. Bâtiments : la somme des valeurs imprimées.',
    'Quartiers : dans l’onglet Venise, tape une fois pour chaque quartier la somme des ponts et des gondoles qui le touchent (pour un pont, la valeur tournée vers le quartier ; une gondole vaut 1). Puis, pour chaque joueur, ses conseillers dans chaque quartier et sa place sur la piste du Doge.',
    'L’app classe chaque quartier : le plus de conseillers d’abord et, à égalité, le plus haut sur la piste du Doge. Le premier prend toute la somme, chacun des suivants la moitié du précédent, arrondie au plancher. Exemple : des ponts à 5 et 4 et deux gondoles font 11, puis 5, 2 et 1.',
    'À deux, le joueur virtuel a son onglet : ses conseillers et sa place sur la piste du Doge comptent dans les classements, mais il ne marque rien.',
    'Égalité finale : le plus haut sur la piste du Doge ; l’app le sait déjà.',
  ],
});

export const VALEURS_COMMUNES = [reefEncounter, arkadia, dogsOfWar, merchantsCove, bassesTerres, botswana, rialto];
