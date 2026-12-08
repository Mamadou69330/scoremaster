// Fichier de sauvegarde et schéma des données. Fonctions pures, testées dans tests/depot.test.js.
//
// SCHEMA est le numéro de version des données enregistrées sur le téléphone. Toute évolution
// de leur forme ajoute une entrée à MIGRATIONS (de la version n à n + 1) et son test :
// une mise à jour ne doit jamais faire perdre l'historique.

export const SCHEMA = 1;
export const FORMAT = 'scoremaster-sauvegarde';
const MIGRATIONS = {}; // { 1: (donnees) => donnees au schéma 2, … }
const ETATS = new Set(['en-cours', 'terminee', 'abandonnee']);
const UN_MOIS = 31 * 86400000;

export class ErreurSocle extends Error {
  constructor(code, message = code) { super(message); this.code = code; }
}

export function migrer(donnees, de, vers, migrations = MIGRATIONS) {
  let resultat = donnees;
  for (let version = de; version < vers; version++) {
    const etape = migrations[version];
    if (!etape) throw new ErreurSocle('migration-absente', `Pas de migration depuis le schéma ${version}.`);
    resultat = etape(resultat);
  }
  return resultat;
}

export function versSauvegarde(donnees, date) {
  return { format: FORMAT, schema: SCHEMA, exporteLe: date.toISOString(), donnees };
}

const estObjet = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const texte = (x) => typeof x === 'string' && x !== '';

function verifier(d) {
  const ok = estObjet(d)
    && Array.isArray(d.joueurs) && d.joueurs.every((j) => estObjet(j) && texte(j.id) && texte(j.nom))
    && Array.isArray(d.parties) && d.parties.every((p) => estObjet(p) && texte(p.id) && texte(p.jeu) && ETATS.has(p.etat)
      && Array.isArray(p.participants) && p.participants.every((x) => estObjet(x) && texte(x.id) && Array.isArray(x.joueurs)))
    && Array.isArray(d.favoris) && d.favoris.every(texte)
    && estObjet(d.images) && Object.values(d.images).every(texte)
    && estObjet(d.reglages);
  if (!ok) throw new ErreurSocle('fichier-abime', 'Le fichier de sauvegarde est incomplet ou abîmé.');
}

// Contrôle un fichier de sauvegarde lu sur le téléphone et rend ses données au schéma courant.
export function lireSauvegarde(fichier) {
  if (!estObjet(fichier) || fichier.format !== FORMAT || !Number.isInteger(fichier.schema)) {
    throw new ErreurSocle('fichier-inconnu', 'Ce fichier n’est pas une sauvegarde ScoreMaster.');
  }
  if (fichier.schema > SCHEMA) throw new ErreurSocle('version-trop-recente', 'Cette sauvegarde vient d’une version plus récente de ScoreMaster.');
  if (!estObjet(fichier.donnees)) throw new ErreurSocle('fichier-inconnu', 'Ce fichier n’est pas une sauvegarde ScoreMaster.');
  const donnees = migrer(fichier.donnees, fichier.schema, SCHEMA);
  verifier(donnees);
  return donnees;
}

// Rappel discret : la dernière sauvegarde (ou, à défaut, la première donnée) date de plus d'un mois.
export function rappelSauvegarde({ derniereSauvegarde, premiereDonnee }, maintenant = new Date()) {
  const repere = derniereSauvegarde ?? premiereDonnee;
  return repere ? maintenant - new Date(repere) > UN_MOIS : false;
}
