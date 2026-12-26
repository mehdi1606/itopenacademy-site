// Packs, scénarios, logos et crédits. Lancer : npm test (après npm run build pour la partie « pages »).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { formation, formations } from '../src/lib/data.ts';
import { bornes, courtes, miniPacks, packsEntreprises } from '../src/lib/packs.ts';
import { LOGOS, iconeDe } from '../src/lib/icones.ts';
import { P } from '../src/lib/textes.ts';

const lire = (f) => fs.readFileSync(f, 'utf8');

test('packs courts : heures du catalogue, de 21 à 40 h pour une formation, moins de 60 h pour deux', () => {
  assert.deepEqual(bornes(courtes.map((f) => f.h)), { min: 21, max: 40 });
  for (const p of miniPacks) {
    assert.equal(p.fiches.length, 2, p.id);
    assert.equal(p.total, p.fiches.reduce((s, f) => s + formation(f.id).h, 0), p.id);
    assert.ok(p.total <= 60, `${p.id} : ${p.total} h`);
  }
  assert.equal(new Set(miniPacks.map((p) => p.id)).size, miniPacks.length);
  assert.equal(miniPacks.filter((p) => p.accueil).length, 4);
});

test('packs entreprises : totaux du guide, et jours compatibles avec le catalogue', () => {
  const totaux = Object.fromEntries(packsEntreprises.map((p) => [p.nom, p.total]));
  assert.deepEqual(totaux, {
    'Démarrage d’usine': 5,
    'Base maintenance': 12,
    'Qualité automobile': 7,
    'Équipe IT protégée': 7,
    'Bureau plus rapide': 3,
  });
  for (const p of packsEntreprises)
    for (const l of p.lignes) {
      const n = l.fiche.duree.match(/\d+/g).map(Number);
      assert.ok(l.jours >= n[0] && l.jours <= n.at(-1), `${l.fiche.id} : ${l.jours} j, catalogue « ${l.fiche.duree} »`);
    }
});

test('packs : ni prix, ni date, ni promesse', () => {
  for (const s of [lire('data/packs.json').replace(/"_note".*\n/, ''), JSON.stringify(P.packs)])
    assert.doesNotMatch(s, /\d\s*(dh|mad|€)|garanti|diplôm|20\d\d|embauche|certifié/i);
});

test('logos et icônes : chaque fichier existe, chaque logo sert à un outil du catalogue', () => {
  const outils = new Set(formations.flatMap((f) => f.outils));
  for (const [outil, [fichier]] of Object.entries(LOGOS)) {
    assert.ok(outils.has(outil), `outil absent du catalogue : ${outil}`);
    assert.ok(fs.existsSync(`public/logos/${fichier}.svg`), fichier);
  }
  const planche = lire('public/icones.svg');
  for (const i of [...formations.map(iconeDe)]) assert.ok(planche.includes(`id="${i}"`), i);
  for (const interdit of ['cisco', 'microsoft', 'servicenow', 'peoplecert', 'pecb'])
    assert.ok(!fs.existsSync(`public/logos/${interdit}.svg`), `logo sans accord : ${interdit}`);
});

const existe = fs.existsSync('dist/packs/index.html');
test('page Packs : tous les packs, et un message WhatsApp qui nomme le bon pack', { skip: !existe }, () => {
  const html = lire('dist/packs/index.html');
  const equipes = lire('dist/entreprises/index.html');
  for (const p of packsEntreprises) {
    assert.ok(equipes.includes(p.nom), p.nom);
    assert.ok(equipes.includes(encodeURIComponent(p.nom)), `message : ${p.nom}`);
  }
  for (const p of miniPacks) {
    assert.ok(html.includes(p.nom), p.nom);
    assert.ok(html.includes(encodeURIComponent(p.nom)), `message : ${p.nom}`);
  }
  for (const f of courtes) assert.ok(html.includes(`href="/formations/${f.id}/"`), f.id);
});

test('chaque vraie photo du site a son auteur dans les crédits', { skip: !existe }, () => {
  const credits = lire('dist/mentions-legales/index.html');
  assert.equal((credits.match(/href="https:\/\/unsplash\.com\/photos\//g) ?? []).length, fs.readdirSync('src/assets/web').filter((f) => f.endsWith('.jpg')).length);
});

test('une icône ou un logo appelé par une page existe', { skip: !existe }, () => {
  const planche = lire('public/icones.svg');
  for (const f of fs.readdirSync('dist', { recursive: true }).map(String).filter((x) => x.endsWith('.html'))) {
    const html = lire(`dist/${f}`);
    for (const m of html.matchAll(/href="\/icones\.svg#([^"]+)"/g)) assert.ok(planche.includes(`id="${m[1]}"`), `${f} : ${m[1]}`);
    for (const m of html.matchAll(/data-i3d="([^"]+)"/g)) for (const s of ['', '-film']) assert.ok(fs.existsSync(`dist/3d/${m[1]}${s}.webp`), `${f} : 3d ${m[1]}${s}`);
    for (const m of html.matchAll(/href="\/logos\/([^"#]+)#l"/g)) assert.ok(fs.existsSync(`dist/logos/${m[1]}`), `${f} : ${m[1]}`);
  }
});

test('prix : seulement ceux de data/prix.json, sur les cartes et sur les fiches', { skip: !fs.existsSync('dist/packs/index.html') }, () => {
  const prix = JSON.parse(fs.readFileSync('data/prix.json', 'utf8')).particuliers;
  const ids = JSON.parse(fs.readFileSync('data/packs.json', 'utf8'));
  const lire = (f) => fs.readFileSync(f, 'utf8').replace(/&nbsp;|&#160;|&#xa0;|\u00a0/gi, ' ');
  const montants = (h) => [...h.matchAll(/(\d[\d ]*) DH/g)].map((m) => Number(m[1].replace(/ /g, '')));
  const sommes = ids.mini.filter((m) => m.formations.every((f) => prix[f])).map((m) => m.formations.reduce((s, f) => s + prix[f], 0));
  assert.deepEqual(montants(lire('dist/packs/index.html')), [...ids.courtes.map((id) => prix[id]), ...sommes]);
  for (const dossier of fs.readdirSync('dist/formations', { withFileTypes: true })) {
    if (!dossier.isDirectory()) continue;
    const html = lire(`dist/formations/${dossier.name}/index.html`);
    // Les cartes voisines portent le prix de leur propre formation ; tout le reste de la page, celui de la fiche.
    const cartes = [...html.matchAll(/<a class="carte"[^>]*href="\/formations\/([^/]+)\/"[\s\S]*?<\/a>/g)];
    assert.ok(cartes.length > 0, dossier.name);
    for (const [bloc, id] of cartes) assert.deepEqual(montants(bloc), prix[id] ? [prix[id]] : [], `${dossier.name} → ${id}`);
    const vus = montants(cartes.reduce((h, [bloc]) => h.replace(bloc, ''), html));
    assert.deepEqual([...new Set(vus)], prix[dossier.name] ? [prix[dossier.name]] : [], dossier.name);
  }
});

test('aucune page ne parle de l’origine des images, sauf les mentions légales', { skip: !existe }, () => {
  for (const f of fs.readdirSync('dist', { recursive: true }).map(String)) {
    if (!f.endsWith('.html') || f.startsWith('mentions-legales')) continue;
    assert.doesNotMatch(lire(`dist/${f}`), /Unsplash|créées? avec l[’']IA/, f);
  }
});
