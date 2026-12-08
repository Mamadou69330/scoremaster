// Magasin en mémoire : même interface que le stockage du téléphone (stockage.js).
// Sert aux tests, et de dernier recours quand le navigateur refuse tout stockage.
// Les valeurs sont recopiées à l'écriture et à la lecture, comme le ferait un vrai stockage.

const copie = (valeur) => JSON.parse(JSON.stringify(valeur));

export function magasinMemoire(depart = []) {
  const donnees = new Map(depart.map(([cle, valeur]) => [cle, copie(valeur)]));
  return {
    genre: 'memoire',
    async tout() { return [...donnees].map(([cle, valeur]) => [cle, copie(valeur)]); },
    async ecrire(cle, valeur) { donnees.set(cle, copie(valeur)); },
    async supprimer(cle) { donnees.delete(cle); },
    async remplacer(entrees) {
      donnees.clear();
      for (const [cle, valeur] of entrees) donnees.set(cle, copie(valeur));
    },
  };
}
