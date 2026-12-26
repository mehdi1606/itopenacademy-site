// Fabrique public/og.png (image de partage, 1200 × 630) et les icônes de l'écran d'accueil.
// Lancer : npm run og   (à refaire seulement si le dessin change ; les PNG sont gardés dans le dépôt).
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const public_ = (f) => path.join(racine, 'public', f);
const NUIT = '#12233F';
const ORANGE = '#E86F1A';
const marque = `<rect x="2" y="3" width="24" height="101" rx="2" fill="${ORANGE}"/>
<circle cx="14" cy="122" r="12" fill="${NUIT}"/>
<path d="M56 2H94A66 66 0 0 1 94 134H56V115H94A40 47 0 0 0 94 21H56Z" fill="${NUIT}"/>
<circle cx="79" cy="68" r="30" fill="none" stroke="${ORANGE}" stroke-width="22"/>
<path d="M51.8 55.3A30 30 0 0 1 86.8 39" fill="none" stroke="${NUIT}" stroke-width="22"/>`;

// Image de partage : le « i », et le « D » comme fenêtre sur une photo du site.
const L = 560;
const H = 470;
const forme = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}"><path d="M14 0H${L - H / 2}A${H / 2} ${H / 2} 0 0 1 ${L - H / 2} ${H}H14A14 14 0 0 1 0 ${H - 14}V14A14 14 0 0 1 14 0Z" fill="#fff"/></svg>`;
const photo = await sharp(path.join(racine, 'src/assets/etage-5.jpg'))
  .resize(L, H, { fit: 'cover', position: 'attention' })
  .composite([{ input: Buffer.from(forme), blend: 'dest-in' }])
  .png()
  .toBuffer();
const police = "font-family=\"'Red Hat Display','Segoe UI',Arial,sans-serif\"";
const fond = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#fff"/>
<g transform="translate(72 80) scale(.62)">${marque}</g>
<text x="186" y="133" ${police} font-weight="700" font-size="30" fill="${NUIT}">IT Open Academy</text>
<text ${police} font-weight="800" font-size="66" letter-spacing="-2" fill="${NUIT}"><tspan x="70" y="330">Centre de</tspan><tspan x="70" dy="76">formation</tspan><tspan x="70" dy="76">à Tanger</tspan></text>
<rect x="488" y="80" width="56" height="378" rx="6" fill="${ORANGE}"/>
<circle cx="516" cy="516" r="34" fill="${NUIT}"/>
</svg>`;
await sharp(Buffer.from(fond)).composite([{ input: photo, left: 580, top: 80 }]).png({ compressionLevel: 9, palette: true }).toFile(public_('og.png'));

for (const t of [180, 192, 512]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="-52 -45 268 226"><rect x="-80" y="-80" width="400" height="400" fill="#fff"/>${marque}</svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(public_(`icone-${t}.png`));
}
console.log('og.png et icônes : fait');
