"""Contrôle dans de vrais moteurs : portable (Chromium), iPhone (WebKit), Android (Chromium).
Lancer : npm run build, npm run preview, puis  python tests/navigateur/pages.py [dossier des captures]
Pour chaque page : erreurs, débordement, petites cibles, contraste, images sans texte, titres."""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = os.environ.get('SITE', 'http://localhost:4322')
SORTIE = sys.argv[1] if len(sys.argv) > 1 else None
PAGES = [
    '/', '/formations/', '/formations/frontend/', '/formations/reseaux-cisco-ccna/',
    '/formations/e-iatf-16949-iso-9001/', '/parcours/', '/parcours/developpeur-full-stack/', '/packs/',
    '/orientation/', '/entreprises/', '/certifications/', '/langues/', '/kids-club/', '/le-centre/',
    '/contact/', '/mentions-legales/', '/confidentialite/', '/page-absente/',
]
MESURE = r"""() => {
  const r = {};
  const L = document.documentElement.clientWidth;
  r.deborde = document.documentElement.scrollWidth > L + 1 ? document.documentElement.scrollWidth - L : 0;
  const vu = e => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 1 && b.height > 1 && s.visibility !== 'hidden' && (!e.checkVisibility || e.checkVisibility({opacityProperty: true})) };
  const nom = e => (e.tagName + '.' + (e.className?.baseVal ?? e.className) + ' « ' + (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40) + ' »').replace(/\s+/g, ' ');
  r.sortent = [...document.querySelectorAll('main *, footer *, header *')].filter(e => { if (!vu(e) || e.closest('.glisse, .fenetre, .cache, svg, dialog, [popover]')) return false; const b = e.getBoundingClientRect(); return b.right > L + 1 || b.left < -1 }).slice(0, 4).map(nom);
  r.petites = [...document.querySelectorAll('a, button, select, input, summary')].filter(e => { if (!vu(e) || e.matches('.evitement, .cache *')) return false; const b = e.getBoundingClientRect(); return b.height < 40 && !(e.closest('p, .credits') && getComputedStyle(e).display.startsWith('inline')) }).map(e => nom(e) + ' ' + Math.round(e.getBoundingClientRect().height)).slice(0, 6);
  const lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2] };
  const rgb = s => { const m = s.match(/[\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m };
  const fond = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > .9) return c; } return [255, 255, 255, 1] };
  const faible = new Map();
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !vu(e) || e.closest('.fenetre, .cache, script, style')) continue;
    const s = getComputedStyle(e), a = lum(rgb(s.color)), b = lum(fond(e));
    const k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), t = parseFloat(s.fontSize);
    const min = t >= 24 || (t >= 18.6 && +s.fontWeight >= 700) ? 3 : 4.5;
    if (k < min) faible.set(nom(e), k.toFixed(2));
    if (t < 11) faible.set('petit ' + nom(e), t);
  }
  r.contraste = [...faible].slice(0, 6);
  r.sansAlt = [...document.images].filter(i => !i.hasAttribute('alt')).length;
  r.h1 = document.querySelectorAll('h1').length;
  let p = 0; r.titres = [];
  for (const h of document.querySelectorAll('main h1, main h2, main h3, main h4')) { if (!vu(h)) continue; const n = +h.tagName[1]; if (n > p + 1) r.titres.push(nom(h)); p = n; }
  return r;
}"""
ATTENDU = {'deborde': 0, 'sortent': [], 'petites': [], 'contraste': [], 'sansAlt': 0, 'h1': 1, 'titres': []}


async def une(ctx, nom, chemin, sem, bilan):
    async with sem:
        page = await ctx.new_page()
        fautes = []
        page.on('console', lambda m: fautes.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: fautes.append(str(e)))
        page.on('requestfailed', lambda r: fautes.append('échec ' + r.url))
        rep = await page.goto(BASE + chemin, wait_until='load')
        await page.evaluate('document.fonts.ready.then(() => 1)')
        pb = {k: v for k, v in (await page.evaluate(MESURE)).items() if v != ATTENDU[k]}
        absente = chemin == '/page-absente/'
        if rep.status != (404 if absente else 200):
            pb['statut'] = rep.status
        fautes = [f for f in fautes if not (absente and '404' in f)]
        if fautes:
            pb['erreurs'] = fautes[:4]
        bilan.append((nom, chemin, pb))
        if SORTIE:
            await page.evaluate("document.querySelectorAll('img').forEach(i => i.loading = 'eager')")
            await page.wait_for_function('[...document.images].every(i => i.complete)', timeout=10000)
            await page.screenshot(path=f"{SORTIE}/{nom}{chemin.replace('/', '_')}.png", full_page=True, scale='css', clip={'x': 0, 'y': 0, 'width': page.viewport_size['width'], 'height': min(9000, await page.evaluate('document.documentElement.scrollHeight'))})
        await page.close()


async def main():
    async with async_playwright() as p:
        chromium, webkit = await asyncio.gather(p.chromium.launch(), p.webkit.launch(executable_path=os.environ.get('WEBKIT') or None))
        iphone = {k: v for k, v in p.devices['iPhone 15'].items() if k != 'default_browser_type'}
        android = {k: v for k, v in p.devices['Pixel 7'].items() if k != 'default_browser_type'}
        android['viewport'] = {'width': 360, 'height': 740}
        ctxs = {
            'portable': await chromium.new_context(viewport={'width': 1366, 'height': 768}, reduced_motion='reduce'),
            'iphone': await webkit.new_context(**iphone, reduced_motion='reduce'),
            'android': await chromium.new_context(**android, reduced_motion='reduce'),
        }
        if SORTIE:
            os.makedirs(SORTIE, exist_ok=True)
        bilan, sem = [], asyncio.Semaphore(6)
        await asyncio.gather(*(une(c, n, u, sem, bilan) for n, c in ctxs.items() for u in PAGES))
        await chromium.close()
        await webkit.close()
    mauvais = [b for b in bilan if b[2]]
    for n, u, pb in sorted(mauvais, key=lambda b: b[:2]):
        print(n, u, json.dumps(pb, ensure_ascii=False))
    print(f'{len(bilan)} pages contrôlées, {len(mauvais)} avec un problème')
    sys.exit(bool(mauvais))


asyncio.run(main())
