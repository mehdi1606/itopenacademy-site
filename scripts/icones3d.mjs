// Icônes 3D : lit src/assets/icones/lignes/*.svg, en fait des objets avec Three.js, les filme dans Chromium,
// puis écrit public/3d/<nom>-film.webp (une bande de 20 images) et public/3d/<nom>.webp (la pose de repos).
// Le visiteur ne charge que ces images, jamais Three.js. Usage : node scripts/icones3d.mjs [nom…]
// Il faut Python avec Playwright (scripts/icones3d.py ouvre la scène et rend les images).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import readline from 'node:readline';
import sharp from 'sharp';

const D = 'src/assets/icones/lignes';
const SANS = ['check', 'chevron', 'dehors', 'fermer', 'fleche', 'instagram', 'menu', 'pause', 'play', 'plus'];
const tous = fs.readdirSync(D).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).filter((n) => !SANS.includes(n));
const noms = process.argv.length > 2 ? process.argv.slice(2) : tous;
const TYPES = { '.js': 'text/javascript', '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8' };
const serveur = http.createServer((q, r) => {
  const f = path.join('.', path.normalize(decodeURIComponent(q.url.split('?')[0])));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f));
});
await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
fs.mkdirSync('public/3d', { recursive: true });
const page = `http://127.0.0.1:${serveur.address().port}/scripts/icones3d.html`;
const p = spawn('python', ['scripts/icones3d.py', page, ...noms], { stdio: ['ignore', 'pipe', 'inherit'] });
const fini = new Promise((ok) => p.on('close', ok));
const travaux = [];
for await (const l of readline.createInterface({ input: p.stdout })) {
    const [nom, b64] = l.trim().split(' ');
    const film = Buffer.from(b64, 'base64');
    const { width, height } = await sharp(film).metadata();
    const repos = { left: width - height, top: 0, width: height, height };
    travaux.push(
      sharp(film).webp({ quality: 72, alphaQuality: 80, effort: 6 }).toFile(`public/3d/${nom}-film.webp`),
      sharp(film).extract(repos).webp({ quality: 84, effort: 6 }).toFile(`public/3d/${nom}.webp`),
    );
}
const poids = (await Promise.all(travaux)).reduce((n, i) => n + i.size, 0);
console.log(noms.length, 'icônes,', Math.round(poids / 1024), 'Ko en tout');
const code = await fini;
serveur.close();
process.exitCode = code;
