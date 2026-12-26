// Icônes : une seule planche, public/icones.svg. Logos : un petit fichier chacun, public/logos/*.svg,
// pour qu'une page ne charge que les logos qu'elle montre.
// Lancer après avoir ajouté ou retiré un fichier : node scripts/icones.mjs
import fs from 'node:fs';

const D = 'src/assets/icones/';
function planche(dossier, sortie, attributs) {
  const symboles = fs
    .readdirSync(D + dossier)
    .filter((f) => f.endsWith('.svg'))
    .sort()
    .map((f) => {
      const dedans = fs
        .readFileSync(`${D}${dossier}/${f}`, 'utf8')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/^[\s\S]*?<svg[^>]*>/, '')
        .replace(/<\/svg>\s*$/, '')
        .replace(/<title>[\s\S]*?<\/title>/, '')
        .replaceAll('class="lampe"', 'fill="var(--lampe, currentColor)" stroke="none"')
        .replace(/\s*\n\s*/g, '');
      return `<symbol id="${f.slice(0, -4)}" viewBox="0 0 24 24" ${attributs}>${dedans}</symbol>`;
    });
  fs.writeFileSync(sortie, `<svg xmlns="http://www.w3.org/2000/svg">${symboles.join('')}</svg>\n`);
  console.log(sortie, symboles.length, 'icônes,', fs.statSync(sortie).size, 'octets');
}
planche(
  'lignes',
  'public/icones.svg',
  'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"',
);
fs.mkdirSync('public/logos', { recursive: true });
for (const f of fs.readdirSync(D + 'logos').filter((x) => x.endsWith('.svg'))) {
  const s = fs.readFileSync(`${D}logos/${f}`, 'utf8');
  fs.writeFileSync(
    `public/logos/${f}`,
    s
      .replace(/<svg[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g id="l" fill="currentColor">')
      .replace(/<title>[\s\S]*?<\/title>/, '')
      .replace(/<\/svg>\s*$/, '</g></svg>\n'),
  );
}
