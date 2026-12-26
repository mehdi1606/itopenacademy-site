// Tests du site construit (dist/). Lancer d'abord : npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formations } from '../src/lib/data.ts';
import { fill } from '../src/lib/format.ts';
import { P } from '../src/lib/textes.ts';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const existe = fs.existsSync(path.join(dist, 'index.html'));

function fichiers(dossier) {
  return fs.readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dossier, e.name);
    return e.isDirectory() ? fichiers(p) : [p];
  });
}

const decoder = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, '\u00A0')
    .replace(/&amp;/g, '&');

/** Texte visible d'une page : sans scripts, styles ni balises. */
function texteVisible(html) {
  return decoder(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ');
}

function attributs(html, nom) {
  const re = new RegExp(`\\s${nom}=(?:"([^"]*)"|'([^']*)')`, 'gi');
  return [...html.matchAll(re)].map((m) => decoder(m[1] ?? m[2] ?? ''));
}

/** Une adresse interne mène-t-elle à un fichier de dist/ ? */
function resout(adresse) {
  const chemin = decodeURIComponent(adresse.split('#')[0].split('?')[0]);
  if (chemin === '') return true;
  const cible = path.join(dist, chemin);
  if (chemin.endsWith('/')) return fs.existsSync(path.join(cible, 'index.html'));
  return fs.existsSync(cible) && fs.statSync(cible).isFile();
}

const pages = existe ? fichiers(dist).filter((f) => f.endsWith('.html')) : [];
const lire = (f) => fs.readFileSync(f, 'utf8');
const nom = (f) => '/' + path.relative(dist, f).replaceAll('\\', '/');

const PAGES_LEGALES = ['/mentions-legales/index.html', '/confidentialite/index.html'];

test('pages légales : les informations manquantes sont exactement celles des données, et bien signalées', { skip: !existe }, () => {
  for (const [page, textes] of [
    [PAGES_LEGALES[0], P.mentions.sections],
    [PAGES_LEGALES[1], P.confidentialite.sections],
  ]) {
    const attendues = textes.flatMap((x) => x.paragraphs).filter((x) => x.includes('[À CONFIRMER]')).length;
    const html = lire(path.join(dist, page));
    assert.equal(html.split('[À CONFIRMER]').length - 1, attendues, `${page} : nombre de marques`);
    assert.equal((html.match(/<p class="a-confirmer/g) ?? []).length, attendues, `${page} : marques signalées`);
  }
});

test('dist/ existe (npm run build a été lancé)', () => {
  assert.ok(existe, 'dist/index.html est absent : lancez « npm run build » avant « npm test »');
});

test('les 75 fiches existent, chacune avec son nom en titre', { skip: !existe }, () => {
  const dossier = path.join(dist, 'formations');
  const fiches = fs
    .readdirSync(dossier, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(dossier, e.name, 'index.html')));
  assert.equal(fiches.length, 75);
  for (const f of formations) {
    const fichier = path.join(dossier, f.id, 'index.html');
    assert.ok(fs.existsSync(fichier), `fiche absente : ${f.id}`);
    const html = lire(fichier);
    const h1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)];
    assert.equal(h1.length, 1, `${f.id} : un seul h1`);
    assert.equal(texteVisible(h1[0][1]).trim(), f.name, `${f.id} : h1`);
    const texte = texteVisible(html);
    assert.ok(texte.includes(f.txt), `${f.id} : texte court`);
    for (const ligne of f.prog) assert.ok(texte.includes(ligne), `${f.id} : programme « ${ligne} »`);
    for (const o of f.outils) assert.ok(texte.includes(o), `${f.id} : outil « ${o} »`);
  }
});

test('aucune page ne montre « undefined », « null », « [object Object] », « NaN » ou une mention interne', { skip: !existe }, () => {
  assert.ok(pages.length >= 76, `pages trouvées : ${pages.length}`);
  for (const f of pages) {
    const html = lire(f);
    const texte = texteVisible(html);
    assert.doesNotMatch(texte, /\bundefined\b/, `${nom(f)} : undefined`);
    assert.doesNotMatch(texte, /\bnull\b/, `${nom(f)} : null`);
    assert.doesNotMatch(texte, /\bNaN\b/, `${nom(f)} : NaN`);
    assert.ok(!html.includes('[object Object]'), `${nom(f)} : [object Object]`);
    // Seules les deux pages légales gardent la marque « [À CONFIRMER] » (PROMPT.md, 5.10) : voir le test « pages légales ».
    if (!PAGES_LEGALES.includes(nom(f))) assert.doesNotMatch(texte, /CONFIRMER/, `${nom(f)} : mention interne`);
    for (const a of ['href', 'src', 'srcset', 'content', 'alt', 'aria-label', 'title']) {
      for (const v of attributs(html, a)) {
        assert.doesNotMatch(v, /\bundefined\b|\[object Object\]|\bNaN\b/, `${nom(f)} : ${a}="${v}"`);
        assert.notEqual(v.trim(), 'null', `${nom(f)} : ${a}="null"`);
      }
    }
  }
});

test('aucun bloc vide : pas de titre, liste, paragraphe ou section sans contenu', { skip: !existe }, () => {
  for (const f of pages) {
    // Exception voulue : une zone d'annonce (aria-live) doit être vide au chargement, sinon elle ne sera pas lue.
    const html = lire(f).replace(/<p\b[^>]*\saria-live="polite"[^>]*><\/p>/g, '')
      // Même exception : listes et messages remplis par le navigateur.
      .replace(/<(ul|p)\b[^>]*\srole="(?:listbox|alert)"[^>]*><\/\1>/g, '');
    const vide = html.match(/<(h[1-6]|p|ul|ol|dl|dd|dt|li|section|aside)\b[^>]*>\s*<\/\1>/i);
    assert.equal(vide, null, `${nom(f)} : bloc vide ${vide?.[0]}`);
  }
});

test('chaque lien interne et chaque image mène à un fichier de dist/', { skip: !existe }, () => {
  let liens = 0;
  for (const f of pages) {
    const html = lire(f);
    const adresses = [
      ...attributs(html, 'href'),
      ...attributs(html, 'src'),
      ...attributs(html, 'srcset').flatMap((s) => s.split(',').map((x) => x.trim().split(/\s+/)[0])),
    ];
    for (const a of adresses) {
      if (!a.startsWith('/') || a.startsWith('//')) {
        assert.match(a, /^(https:\/\/|mailto:|tel:|#)/, `${nom(f)} : adresse inattendue « ${a} »`);
        continue;
      }
      liens++;
      assert.ok(resout(a), `${nom(f)} : lien cassé « ${a} »`);
      // Les pages internes s'écrivent toujours avec la barre finale.
      if (!path.extname(a.split(/[?#]/)[0])) assert.ok(a.split(/[?#]/)[0].endsWith('/'), `${nom(f)} : « ${a} » sans barre finale`);
    }
    // Toute ancre doit exister dans la page visée.
    for (const a of adresses.filter((x) => /^(\/(?!.*\.svg)[^#]*)?#./.test(x))) {
      const [chemin, ancre] = a.split('#');
      const cible = chemin ? path.join(dist, chemin.split('?')[0], 'index.html') : f;
      assert.ok(lire(cible).includes(`id="${ancre}"`), `${nom(f)} : ancre absente « ${a} »`);
    }
  }
  assert.ok(liens > 75 * 10);
});

test('chaque page a un titre et une description uniques, une adresse canonique et une image de partage', { skip: !existe }, () => {
  const titres = new Map();
  const descriptions = new Map();
  for (const f of pages) {
    const html = lire(f);
    const titre = html.match(/<title>([^<]*)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
    assert.ok(titre, `${nom(f)} : titre`);
    assert.ok(description, `${nom(f)} : description`);
    assert.ok(!titres.has(titre), `titre en double : ${nom(f)} et ${titres.get(titre)}`);
    assert.ok(!descriptions.has(description), `description en double : ${nom(f)} et ${descriptions.get(description)}`);
    titres.set(titre, nom(f));
    descriptions.set(description, nom(f));
    assert.match(html, /<link rel="canonical" href="https:\/\/[^"]+\/"/, `${nom(f)} : canonical`);
    const og = html.match(/<meta property="og:image" content="([^"]*)"/)?.[1];
    assert.ok(og, `${nom(f)} : og:image`);
    assert.ok(resout(new URL(og).pathname), `${nom(f)} : image de partage absente`);
    assert.match(html, /<html lang="fr"/);
  }
});

test('données structurées valides : organisme partout, Course sur chaque fiche, sans prix ni dates', { skip: !existe }, () => {
  for (const f of pages) {
    const html = lire(f);
    const blocs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
      JSON.parse(m[1]),
    );
    const org = blocs.find((b) => b['@type'] === 'EducationalOrganization');
    assert.ok(org, `${nom(f)} : EducationalOrganization`);
    assert.equal(org.name, 'IT Open Academy');
    assert.equal(org.address.addressLocality, 'Tanger');
    assert.deepEqual(org.sameAs, ['https://www.instagram.com/ioacademy22/']);
    const m = nom(f).match(/^\/formations\/([^/]+)\/index\.html$/);
    if (!m) continue;
    const cours = blocs.find((b) => b['@type'] === 'Course');
    const fiche = formations.find((x) => x.id === m[1]);
    assert.ok(cours, `${nom(f)} : Course`);
    assert.equal(cours.name, fiche.name);
    assert.equal(cours.description, fiche.txt);
    assert.equal(cours.provider.name, 'IT Open Academy');
    for (const cle of ['offers', 'price', 'startDate', 'endDate', 'hasCourseInstance', 'aggregateRating', 'review']) {
      assert.ok(!(cle in cours), `${nom(f)} : champ interdit ${cle}`);
    }
  }
});

test('chaque fiche a son bouton WhatsApp, avec le bon numéro et le bon message', { skip: !existe }, () => {
  for (const f of formations) {
    const html = lire(path.join(dist, 'formations', f.id, 'index.html'));
    const attendu = fill(f.pub === 'e' ? P.fiche.message_entreprise : P.fiche.message_particulier, { nom: f.name });
    const liens = attributs(html, 'href').filter((h) => h.includes('wa.me'));
    assert.ok(liens.length >= 2, `${f.id} : liens WhatsApp`);
    for (const l of liens) {
      const u = new URL(l);
      assert.equal(u.origin + u.pathname, 'https://wa.me/212708081543', `${f.id} : numéro`);
    }
    assert.ok(
      liens.some((l) => new URL(l).searchParams.get('text') === attendu),
      `${f.id} : message`,
    );
  }
});

test('polices locales : aucune requête vers Google ni vers un autre site', { skip: !existe }, () => {
  const tout = fichiers(dist);
  const polices = tout.filter((f) => f.endsWith('.woff2'));
  assert.equal(polices.length, 2, `polices woff2 : ${polices.length}`);
  for (const f of tout.filter((x) => /\.(html|css|js)$/.test(x))) {
    const c = lire(f);
    assert.doesNotMatch(c, /fonts\.(googleapis|gstatic)\.com/, `${nom(f)} : police Google`);
    if (f.endsWith('.css')) assert.doesNotMatch(c, /url\(\s*["']?https?:/, `${nom(f)} : ressource externe`);
  }
  for (const f of pages) {
    const html = lire(f);
    for (const s of [...attributs(html, 'src'), ...html.matchAll(/<link[^>]+rel="(?:stylesheet|preload)"[^>]*>/g)].map(String)) {
      assert.doesNotMatch(s, /https?:\/\//, `${nom(f)} : ressource externe ${s}`);
    }
    assert.equal((html.match(/rel="preload"[^>]*as="font"/g) ?? []).length, 2, `${nom(f)} : 2 polices préchargées`);
  }
});

test('plan du site et robots.txt', { skip: !existe }, () => {
  assert.ok(fs.existsSync(path.join(dist, 'sitemap-index.xml')));
  const robots = lire(path.join(dist, 'robots.txt'));
  assert.match(robots, /Sitemap: https:\/\/.+\/sitemap-index\.xml/);
  const plan = fichiers(dist)
    .filter((f) => /sitemap-\d+\.xml$/.test(f))
    .map(lire)
    .join('');
  for (const f of formations) assert.ok(plan.includes(`/formations/${f.id}/`), `plan du site : ${f.id}`);
});

test('certifications : alertes datées, contrôle partiel dit tel quel, Six Sigma sans promesse', () => {
  const page = (p) => fs.readFileSync(new URL(`../dist/${p}/index.html`, import.meta.url), 'utf8');
  const c = page('certifications');
  for (const [date, cours] of [
    ['3 février 2027', ['reseaux-cisco-ccna', 'e-reseaux-cisco-ccna']],
    ['31 décembre 2027', ['itil-4-foundation', 'e-itil-4-foundation']],
    ['a changé le nom', ['salesforce-administrator']],
  ]) {
    assert.ok(c.includes(date), `certifications : ${date}`);
    for (const id of cours) assert.ok(page(`formations/${id}`).includes(date), `${id} : ${date}`);
  }
  assert.equal(c.split('Informations relevées le').length - 1, 3);
  const six = page('formations/e-lean-six-sigma');
  assert.ok(six.includes('Demandez au centre quel organisme'));
  assert.ok(!six.includes('IT Open Academy · Yellow Belt'));
  for (const x of ['reseaux-cisco-ccna']) assert.match(page(`formations/${x}`), /certifications\/#ccna-200-301/);
  assert.ok(!page('formations/arduino-initiation').includes('Métiers visés'));
});
