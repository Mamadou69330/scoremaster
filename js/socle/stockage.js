// Magasin du téléphone : là où le dépôt (depot.js) écrit réellement.
// Trois niveaux, du plus solide au dernier recours : la base du navigateur (IndexedDB),
// le petit stockage local, puis la mémoire seule (rien n'est alors gardé à la fermeture).
// Même interface que magasin-memoire.js : tout(), ecrire(), supprimer(), remplacer().
import { magasinMemoire } from './magasin-memoire.js';

const NOM = 'scoremaster';
const TABLE = 'donnees';
const PREFIXE = 'scoremaster/';

const attendre = (requete) => new Promise((ok, echec) => {
  requete.onsuccess = () => ok(requete.result);
  requete.onerror = () => echec(requete.error);
});
const finDe = (transaction) => new Promise((ok, echec) => {
  transaction.oncomplete = () => ok();
  transaction.onerror = () => echec(transaction.error);
  transaction.onabort = () => echec(transaction.error ?? new Error('écriture interrompue'));
});

async function magasinBase() {
  const ouverture = indexedDB.open(NOM, 1);
  ouverture.onupgradeneeded = () => ouverture.result.createObjectStore(TABLE);
  const base = await attendre(ouverture);
  const table = (mode) => base.transaction(TABLE, mode).objectStore(TABLE);
  await attendre(table('readonly').count()); // la base répond vraiment
  return {
    genre: 'base',
    async tout() {
      const t = table('readonly');
      const [cles, valeurs] = await Promise.all([attendre(t.getAllKeys()), attendre(t.getAll())]);
      return cles.map((cle, i) => [cle, valeurs[i]]);
    },
    async ecrire(cle, valeur) {
      const t = base.transaction(TABLE, 'readwrite');
      t.objectStore(TABLE).put(valeur, cle);
      await finDe(t);
    },
    async supprimer(cle) {
      const t = base.transaction(TABLE, 'readwrite');
      t.objectStore(TABLE).delete(cle);
      await finDe(t);
    },
    async remplacer(entrees) { // tout ou rien : une seule transaction
      const t = base.transaction(TABLE, 'readwrite');
      t.objectStore(TABLE).clear();
      for (const [cle, valeur] of entrees) t.objectStore(TABLE).put(valeur, cle);
      await finDe(t);
    },
  };
}

function magasinLocal() {
  const essai = `${PREFIXE}essai`;
  localStorage.setItem(essai, '1');
  localStorage.removeItem(essai);
  const cles = () => Object.keys(localStorage).filter((c) => c.startsWith(PREFIXE));
  return {
    genre: 'local',
    async tout() { return cles().map((c) => [c.slice(PREFIXE.length), JSON.parse(localStorage.getItem(c))]); },
    async ecrire(cle, valeur) { localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur)); },
    async supprimer(cle) { localStorage.removeItem(PREFIXE + cle); },
    async remplacer(entrees) {
      for (const c of cles()) localStorage.removeItem(c);
      for (const [cle, valeur] of entrees) localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur));
    },
  };
}

export async function ouvrirMagasin() {
  try { return await magasinBase(); } catch { /* base refusée : on descend d'un niveau */ }
  try { return magasinLocal(); } catch { /* stockage local refusé aussi */ }
  return magasinMemoire();
}

// Demande au navigateur de ne pas effacer les données de lui-même. Rend true si c'est acquis.
export async function demanderStockageDurable() {
  try {
    if (!navigator.storage?.persist) return false;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch { return false; }
}

// Favoris de l'étape 2, gardés dans l'ancien stockage : lus une fois, puis effacés.
export function reprendreAncienStockage() {
  try {
    const favoris = JSON.parse(localStorage.getItem('scoremaster.favoris') ?? '[]');
    localStorage.removeItem('scoremaster.favoris');
    localStorage.removeItem('scoremaster.demoEnCours');
    return Array.isArray(favoris) ? favoris.filter((x) => typeof x === 'string') : [];
  } catch { return []; }
}
