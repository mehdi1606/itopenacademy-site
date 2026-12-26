// Sert le dossier dist/ en local, comme le ferait un hébergeur statique.
// Lancer : npm run preview   (après npm run build)
// Pourquoi ce script : sous Windows, « astro preview » (Astro 7.5.3) renvoie 404
// pour les fichiers statiques (CSS, polices, images). Ce serveur n'a aucune dépendance.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const arg = process.argv.indexOf('--port');
const port = Number(arg > -1 ? process.argv[arg + 1] : process.env.PORT) || 4322;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/ est vide : lancez d’abord « npm run build ».');
  process.exit(1);
}

function envoyer(res, code, fichier, tete) {
  const type = types[path.extname(fichier).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  if (tete) return res.end();
  fs.createReadStream(fichier).pipe(res);
}

const serveur = http.createServer((req, res) => {
  const tete = req.method === 'HEAD';
  if (req.method !== 'GET' && !tete) {
    res.writeHead(405).end();
    return;
  }
  let chemin;
  try {
    chemin = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('Bad Request');
    return;
  }
  const cible = path.join(dist, chemin);
  // Jamais en dehors de dist/.
  if (cible !== dist && !cible.startsWith(dist + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  const fichier = chemin.endsWith('/') ? path.join(cible, 'index.html') : cible;
  if (fs.existsSync(fichier) && fs.statSync(fichier).isFile()) return envoyer(res, 200, fichier, tete);
  // Comme un hébergeur : /page → /page/ quand le dossier existe.
  if (!chemin.endsWith('/') && fs.existsSync(path.join(cible, 'index.html'))) {
    res.writeHead(301, { Location: `${chemin}/` }).end();
    return;
  }
  const page404 = path.join(dist, '404.html');
  if (fs.existsSync(page404)) return envoyer(res, 404, page404, tete);
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404');
});

serveur.listen(port, () => {
  console.log(`Aperçu du site : http://localhost:${port}/`);
});
