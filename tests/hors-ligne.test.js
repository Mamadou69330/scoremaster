// Le service worker met en cache une liste de fichiers écrite à la main dans sw.js.
// Ce test vérifie qu'elle correspond exactement aux fichiers de l'app : un fichier oublié manquerait hors ligne.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const DOSSIERS = ['css', 'js', 'donnees', 'img', 'polices', 'sons'];

function fichiersDe(dossier) {
  return readdirSync(join(racine, dossier)).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(join(racine, chemin)).isDirectory() ? fichiersDe(chemin) : [chemin];
  });
}

const sw = readFileSync(join(racine, 'sw.js'), 'utf8');
const liste = [...sw.match(/const FICHIERS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('tous les fichiers de l’app sont dans la liste du service worker', () => {
  const attendus = ['./', 'index.html', 'manifest.json', ...DOSSIERS.flatMap(fichiersDe).map((f) => relative('.', f).split('\\').join('/'))]
    .filter((f) => !f.endsWith('.txt'));
  assert.deepEqual([...liste].sort(), attendus.sort());
});

test('aucun chemin de la liste n’est absolu : l’app vit dans un sous-dossier sur GitHub Pages', () => {
  for (const f of liste) assert.ok(!f.startsWith('/') && !f.includes('://'), f);
});

test('le service worker porte un numéro de version', () => {
  assert.match(sw, /const VERSION = 'scoremaster-\d{4}-\d{2}-\d{2}-\d+';/);
});

test('le manifeste et la page n’utilisent que des chemins relatifs', () => {
  const manifeste = JSON.parse(readFileSync(join(racine, 'manifest.json'), 'utf8'));
  assert.equal(manifeste.start_url, '.');
  assert.equal(manifeste.scope, '.');
  for (const icone of manifeste.icons) assert.ok(!icone.src.startsWith('/'));
  const page = readFileSync(join(racine, 'index.html'), 'utf8');
  assert.equal([...page.matchAll(/(?:href|src)="(\/|https?:)/g)].length, 0);
});
