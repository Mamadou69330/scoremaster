// Aucun tiret long (cadratin ou demi-cadratin) dans l'app ni dans ses outils : Yanis n'en veut nulle part.
// Quand un tiret est nécessaire, on écrit « - ». Les deux caractères interdits sont fabriqués par leur code,
// pour que ce fichier n'en contienne pas lui-même.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const RACINE = new URL('..', import.meta.url).pathname;
const LONGS = new RegExp(`[${String.fromCharCode(0x2014, 0x2013)}]`);
const TEXTES = new Set(['.js', '.css', '.html', '.json', '.md', '.py', '.txt']);
const DOSSIERS = ['js', 'css', 'donnees', 'atelier', 'tests', 'verif', 'sons'];
const FICHIERS = ['index.html', 'planche.html', 'sw.js', 'manifest.json', 'LISEZ-MOI.md', 'package.json'];

function fichiersDe(dossier) {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return fichiersDe(chemin);
    return TEXTES.has(extname(nom)) ? [chemin] : [];
  });
}

test('aucun tiret long dans les textes de l’app, ses styles, ses données, ses tests ni ses outils', () => {
  const tous = [...DOSSIERS.flatMap((d) => fichiersDe(join(RACINE, d))), ...FICHIERS.map((f) => join(RACINE, f)).filter((f) => { try { return statSync(f).isFile(); } catch { return false; } })];
  assert.ok(tous.length > 150, `${tous.length} fichiers relus`);
  const fautifs = [];
  for (const chemin of tous) {
    readFileSync(chemin, 'utf8').split('\n').forEach((ligne, i) => { if (LONGS.test(ligne)) fautifs.push(`${chemin.slice(RACINE.length)}:${i + 1}`); });
  }
  assert.deepEqual(fautifs.slice(0, 12), [], `${fautifs.length} ligne(s) avec un tiret long`);
});
