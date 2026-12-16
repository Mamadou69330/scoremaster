// Tri de A à Z et recherche de l'accueil. Fonctions pures, testées dans tests/tri.test.js.
//
// Règles décidées par Yanis (journal de bord, 8 décembre 2026) :
// - l'article français (le, la, les, l') et « The » sont ignorés pour le classement ;
// - les titres qui commencent par un chiffre vont dans un groupe « # » placé avant A, triés par valeur ;
// - la recherche ignore la casse, les accents et les articles, et cherche aussi dans le titre anglais.

const ARTICLE = /^(?:(?:les|le|la|the)\s+|l['’]\s*)(?=\S)/i;
const NOMBRE_EN_TETE = /^\d+(?:[\s  ]\d{3})*(?!\d)/;

// Minuscules, sans accents ni ponctuation, espaces simples : « L’Âge de Pierre » → « l age de pierre ».
export function normaliser(texte) {
  return String(texte ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const memoCles = new Map();

// Clé de classement d'un titre : groupe (« # » ou une lettre), valeur du nombre de tête, clé de comparaison.
export function cleDeTri(nom) {
  const connu = memoCles.get(nom);
  if (connu) return connu;
  const sansArticle = String(nom).trim().replace(ARTICLE, '');
  let nombre = null;
  let suite = sansArticle;
  const tete = sansArticle.match(NOMBRE_EN_TETE);
  if (tete) {
    nombre = Number(tete[0].replace(/\D/g, ''));
    suite = sansArticle.slice(tete[0].length);
  }
  const mots = normaliser(suite);
  const complet = normaliser(sansArticle);
  const cle = {
    groupe: tete ? '#' : (/^[a-z]/.test(complet) ? complet[0].toUpperCase() : '#'),
    nombre,
    mots,                              // avec espaces, pour départager
    compact: mots.replace(/ /g, ''),   // sans espaces : ordre lettre par lettre
    complet,                           // titre sans article, pour la recherche
  };
  memoCles.set(nom, cle);
  return cle;
}

const ordre = (x, y) => (x < y ? -1 : x > y ? 1 : 0);

// Comparateur de deux jeux ({ nom }) pour la liste de A à Z.
export function comparerJeux(a, b) {
  const ka = cleDeTri(a.nom);
  const kb = cleDeTri(b.nom);
  if (ka.groupe !== kb.groupe) {
    if (ka.groupe === '#') return -1;
    if (kb.groupe === '#') return 1;
  }
  if (ka.nombre !== null && kb.nombre !== null && ka.nombre !== kb.nombre) return ka.nombre - kb.nombre;
  return ordre(ka.compact, kb.compact) || ordre(ka.mots, kb.mots) || ordre(a.nom, b.nom);
}

// Liste triée puis découpée par lettre : [{ lettre: '#', jeux: [...] }, { lettre: 'A', jeux: [...] }, ...].
export function grouperParLettre(jeux) {
  const groupes = [];
  for (const jeu of [...jeux].sort(comparerJeux)) {
    const lettre = cleDeTri(jeu.nom).groupe;
    const dernier = groupes[groupes.length - 1];
    if (dernier && dernier.lettre === lettre) dernier.jeux.push(jeu);
    else groupes.push({ lettre, jeux: [jeu] });
  }
  return groupes;
}

const memoFoin = new WeakMap();

function foin(element) {
  let f = memoFoin.get(element);
  if (!f) {
    const texte = normaliser([element.nom, element.en, element.alias].filter(Boolean).join(' '));
    f = { texte, mots: texte.split(' ') };
    memoFoin.set(element, f);
  }
  return f;
}

// Rang d'un élément pour une saisie : 0 le titre commence par la saisie, 1 chaque mot saisi
// commence un mot du titre, 2 la saisie est seulement contenue, -1 pas de correspondance.
function rang(element, saisie, jetons) {
  const f = foin(element);
  if (!jetons.every((j) => f.texte.includes(j))) return -1;
  if (normaliser(element.nom).startsWith(saisie) || cleDeTri(element.nom).complet.startsWith(saisie)) return 0;
  if (jetons.every((j) => f.mots.some((m) => m.startsWith(j)))) return 1;
  return 2;
}

function filtrer(liste, saisie, jetons) {
  return liste
    .map((element, i) => ({ element, i, r: rang(element, saisie, jetons) }))
    .filter((x) => x.r >= 0)
    .sort((x, y) => x.r - y.r || x.i - y.i)
    .map((x) => x.element);
}

// Recherche : rend null si la saisie est vide, sinon { jeux, outils } dans l'ordre d'affichage.
// « jeux » doit être fourni déjà trié de A à Z : cet ordre est conservé à rang égal.
export function chercher(jeux, outils, requete) {
  const saisie = normaliser(requete);
  if (!saisie) return null;
  const jetons = saisie.split(' ');
  return { jeux: filtrer(jeux, saisie, jetons), outils: filtrer(outils, saisie, jetons) };
}

// Découpe n éléments en tranches [début, fin[ : une première tranche courte (ce que l'écran montre
// d'emblée), puis des tranches régulières posées au fil des images suivantes. Sert à l'accueil quand
// une recherche ou la liste complète compte des centaines de tuiles.
export function tranches(n, premiere, taille) {
  const t = [];
  for (let debut = 0; debut < n;) {
    const fin = Math.min(n, debut + (debut === 0 ? premiere : taille));
    t.push([debut, fin]);
    debut = fin;
  }
  return t;
}
