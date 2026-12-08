// Photo choisie sur le téléphone (joueur, boîte de jeu) : recadrée en carré sur son centre
// et allégée, pour ménager le stockage. Rend une image « data:image/jpeg… » prête à enregistrer.

export async function photoCarree(fichier, cote = 256, qualite = 0.82) {
  if (!fichier || !/^image\//.test(fichier.type)) throw new Error('Ce fichier n’est pas une image.');
  const image = await chargerImage(fichier);
  const source = Math.min(image.width, image.height);
  const toile = document.createElement('canvas');
  toile.width = cote;
  toile.height = cote;
  const dessin = toile.getContext('2d');
  dessin.fillStyle = '#FFFFFF';
  dessin.fillRect(0, 0, cote, cote);
  dessin.drawImage(image, (image.width - source) / 2, (image.height - source) / 2, source, source, 0, 0, cote, cote);
  image.close?.();
  return toile.toDataURL('image/jpeg', qualite);
}

async function chargerImage(fichier) {
  try {
    return await createImageBitmap(fichier, { imageOrientation: 'from-image' }); // respecte le sens de la prise de vue
  } catch {
    const adresse = URL.createObjectURL(fichier);
    try {
      const img = new Image();
      img.src = adresse;
      await img.decode();
      return img;
    } finally { URL.revokeObjectURL(adresse); }
  }
}

// Ouvre le choix d'une image (appareil photo ou photothèque sur iPhone) et rend le fichier choisi, ou null.
export function choisirFichier(accept) {
  return new Promise((resoudre) => {
    const champ = document.createElement('input');
    champ.type = 'file';
    champ.accept = accept;
    champ.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    document.body.append(champ);
    const fin = (fichier) => { champ.remove(); resoudre(fichier ?? null); };
    champ.addEventListener('change', () => fin(champ.files?.[0]), { once: true });
    champ.addEventListener('cancel', () => fin(null), { once: true });
    champ.click();
  });
}
