"""Contrôle des gestes d'un visiteur, sur portable, iPhone (WebKit) et Android. Aucun message n'est envoyé.
Lancer : npm run build, npm run preview, puis  python tests/navigateur/gestes.py [dossier des captures]"""
import asyncio
import os
import sys
from urllib.parse import parse_qs, urlparse

from playwright.async_api import async_playwright

BASE = os.environ.get('SITE', 'http://localhost:4322')
SORTIE = sys.argv[1] if len(sys.argv) > 1 else None
bilan = []


async def scenario(ctx, app, nom, f):
    page = await ctx.new_page()
    page.set_default_timeout(8000)
    fautes = []
    page.on('pageerror', lambda e: fautes.append(str(e)))
    page.on('console', lambda m: fautes.append(m.text) if m.type == 'error' else None)
    try:
        await f(page, app)
        assert not fautes, fautes
        bilan.append((app, nom, ''))
    except Exception as e:  # noqa: BLE001 : on veut la liste complète
        bilan.append((app, nom, f'{type(e).__name__} : {str(e)[:300]}'))
    if SORTIE:
        await page.screenshot(path=f'{SORTIE}/g-{app}-{nom}.png', scale='css')
    await page.close()


def texte_wa(href):
    return parse_qs(urlparse(href).query)['text'][0]


async def menu(page, app):
    await page.goto(BASE + '/')
    if app == 'portable':
        await page.click('.nav button')
        await page.wait_for_selector('#panneau:popover-open')
        assert await page.locator('.panneau__domaines a').count() == 10
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(500)
        assert not await page.locator('#panneau').is_visible()
        await page.click('.nav button')
        await page.click('.panneau__domaines a >> nth=1')
        await page.wait_for_url('**/formations/?domaine=data-intelligence-artificielle')
        assert await page.locator('#compte').inner_text() == '5 formations'
    else:
        await page.click('.entete__menu')
        await page.wait_for_selector('#menu[open]')
        await page.wait_for_timeout(500)
        boite = await page.locator('#menu').bounding_box()
        assert boite['height'] <= page.viewport_size['height'] + 1, boite
        await page.click('#menu [data-ferme]')
        await page.locator('#menu').wait_for(state='hidden', timeout=1500)
        assert await page.evaluate("getComputedStyle(document.documentElement).overflowY") != 'hidden'
        await page.click('.entete__menu')
        await page.wait_for_timeout(400)
        await page.click('#menu a[href="/entreprises/"]')
        await page.wait_for_url('**/entreprises/')


async def menu_vue(page, app):
    await page.goto(BASE + '/')
    await page.click('.nav button' if app == 'portable' else '.entete__menu')
    await page.wait_for_timeout(700)


async def recherche(page, app):
    await page.goto(BASE + '/')
    await page.click('main [data-ouvre="recherche"]')
    await page.wait_for_selector('#recherche[open]')
    assert await page.evaluate("document.activeElement.id") == 'q-site'
    await page.keyboard.type('securite')
    await page.wait_for_selector('.res')
    noms = await page.locator('.res b').all_inner_texts()
    assert any('ybersécurité' in n or 'yberse' in n.lower() for n in noms), noms
    await page.fill('#q-site', 'zzzz')
    await page.wait_for_selector('#r-vide:not([hidden])')
    await page.fill('#q-site', 'linux')
    await page.wait_for_function("document.querySelector('.res b')?.textContent.includes('Linux')")
    await page.keyboard.press('Enter')
    await page.wait_for_url('**/formations/linux/')


async def recherche_vue(page, app):
    await page.goto(BASE + '/')
    await page.click('main [data-ouvre="recherche"]')
    await page.keyboard.type('python')
    await page.wait_for_selector('.res')
    await page.wait_for_timeout(500)


async def filtres(page, app):
    await page.goto(BASE + '/formations/')
    compte = page.locator('#compte')
    await page.fill('#q', 'python')
    await page.wait_for_function("document.querySelector('#compte').textContent !== '40 formations'")
    n = int((await compte.inner_text()).split()[0])
    assert n == await page.locator('#grille > li:visible').count() > 1
    await page.select_option('#niveau', 'debutant')
    await page.wait_for_url('**/formations/?q=python&niveau=debutant')
    await page.wait_for_timeout(500)
    await page.click('#effacer')
    await page.wait_for_function("document.querySelector('#compte').textContent === '40 formations'")
    await page.wait_for_timeout(500)
    await page.click('[data-pub="e"]')
    await page.wait_for_function("document.querySelector('#compte').textContent === '35 formations'")
    await page.wait_for_timeout(500)
    assert not await page.locator('#niveau').is_visible()
    await page.click('[data-domaines="e"] [data-domaine="qualite-hse"]')
    await page.wait_for_function("document.querySelector('#compte').textContent === '5 formations'")
    await page.wait_for_timeout(600)
    await page.click('#grille > li:visible a')
    await page.wait_for_url('**/formations/e-*/')
    await page.go_back()
    await page.wait_for_function("document.querySelector('#compte').textContent === '5 formations'")
    assert 'pour=entreprises&domaine=qualite-hse' in page.url
    await page.fill('#q', 'zzzz')
    await page.wait_for_selector('#vide:not([hidden])')


async def besoin(page, app):
    await page.goto(BASE + '/orientation/')
    await page.click('[data-mode="besoin"]')
    assert await page.locator('[data-besoin]').count() == 8
    await page.click('[data-besoin="7"]')
    await page.click('#scene .choix button >> nth=0')
    await page.wait_for_selector('.reponse')
    lien = await page.locator('.reponse a >> nth=0').get_attribute('href')
    nom = await page.locator('.reponse h3').inner_text()
    assert nom in texte_wa(await page.locator('.reponse a >> nth=1').get_attribute('href'))
    await page.click('[data-retour]')
    assert await page.locator('.reponse').count() == 0
    await page.click('[data-retour]')
    await page.click('[data-retour]')
    assert not await page.locator('[data-retour]').is_visible()
    await page.wait_for_selector('[data-mode="metier"]')
    assert (await page.request.get(BASE + lien)).ok


async def metier(page, app):
    await page.goto(BASE + '/orientation/')
    await page.click('[data-mode="metier"]')
    for i in range(5):
        await page.wait_for_selector(f'text=Question {i + 1} sur 5')
        await page.wait_for_timeout(100)
        await page.click('#scene .choix button >> nth=0')
    await page.wait_for_selector('.reponse')
    await page.wait_for_timeout(500)
    boite = await page.locator('.reponse').bounding_box()
    assert boite['y'] < page.viewport_size['height'], boite


async def devis(page, app):
    await page.goto(BASE + '/entreprises/?besoin=qualite-hse#devis')
    assert await page.locator('[name=besoin]:checked').count() == 1
    await page.click('.besoins label:has([data-cle="erp"])')
    await page.fill('#nb', 'douze')
    await page.click('#envoyer')
    assert 'chiffres' in await page.locator('#nb-e').inner_text()
    await page.fill('#nb', '12')
    await page.fill('#soc', 'Essai')
    await page.select_option('#lieu', index=1)
    message = await page.locator('#bulle').text_content()
    for x in ('Qualité & HSE', 'ERP', '12', 'Essai'):
        assert x in message, message
    href = await page.locator('#envoyer').get_attribute('href')
    assert href.startswith('https://wa.me/212708081543?') and texte_wa(href) == message
    await page.locator('.besoins label:has(:checked) >> nth=0').click()
    await page.locator('.besoins label:has(:checked) >> nth=0').click()
    await page.click('#envoyer')
    assert 'au moins un' in await page.locator('#envoi-e').inner_text()


async def lecteur(page, app):
    await page.goto(BASE + '/')
    actif = "[...document.querySelectorAll('[data-vue]')].findIndex(v => v.hasAttribute('data-actif'))"
    await page.locator('[data-lecteur]').scroll_into_view_if_needed()
    await page.wait_for_function(f'{actif} === 1', timeout=15000)
    await page.click('.point')
    assert 'Lancer' in await page.locator('.point').get_attribute('aria-label')
    n = await page.evaluate(actif)
    await page.wait_for_timeout(6500)
    assert await page.evaluate(actif) == n, 'la pause ne tient pas'
    href = await page.locator('.legende:visible').get_attribute('href')
    await page.click('.legende:visible')
    await page.wait_for_url(BASE + href)


async def ancres(page, app):
    await page.goto(BASE + '/certifications/#itil-4-foundation')
    await page.wait_for_selector('#itil-4-foundation[open]')
    await page.goto(BASE + '/le-centre/')
    await page.click('.faq summary >> nth=0')
    await page.wait_for_timeout(500)
    await page.click('.faq summary >> nth=1')
    await page.wait_for_timeout(500)
    if app != 'iphone':
        assert await page.locator('.faq details[open]').count() == 1


async def fiche(page, app):
    await page.goto(BASE + '/formations/linux/')
    if app == 'portable':
        await page.mouse.wheel(0, 900)
        await page.wait_for_timeout(500)
        y = (await page.locator('.fiche').bounding_box())['y']
        assert 60 < y < 160, f'la fiche ne reste pas à l’écran : {y}'
    else:
        b = await page.locator('.action').bounding_box()
        assert abs(b['y'] + b['height'] - page.viewport_size['height']) < 2, b
        await page.evaluate('scrollTo({top: 1e6, behavior: "instant"})')
        await page.wait_for_timeout(300)
        bas = await page.locator('.pied__bas').bounding_box()
        b = await page.locator('.action').bounding_box()
        assert bas['y'] + bas['height'] <= b['y'] + 1, 'la barre cache le pied de page'


async def sans_js(p, navigateur):
    ctx = await navigateur.new_context(java_script_enabled=False, viewport={'width': 390, 'height': 800})
    page = await ctx.new_page()
    await page.goto(BASE + '/formations/')
    ok = await page.locator('#grille a').count() == 75
    bilan.append(('sans JavaScript', 'catalogue', '' if ok else 'cartes absentes'))
    await ctx.close()


async def main():
    async with async_playwright() as p:
        chromium, webkit = await asyncio.gather(p.chromium.launch(), p.webkit.launch(executable_path=os.environ.get('WEBKIT') or None))
        net = lambda n: {k: v for k, v in p.devices[n].items() if k != 'default_browser_type'}  # noqa: E731
        ctxs = {
            'portable': await chromium.new_context(viewport={'width': 1366, 'height': 768}),
            'iphone': await webkit.new_context(**net('iPhone 15')),
            'android': await chromium.new_context(**net('Pixel 7')),
        }
        if SORTIE:
            os.makedirs(SORTIE, exist_ok=True)
        for c in ctxs.values():
            await c.route('https://wa.me/**', lambda r: r.abort())
        tous = [menu, menu_vue, recherche, recherche_vue, filtres, besoin, metier, devis, ancres, fiche]

        async def appareil(app, c):
            for f in tous:
                await scenario(c, app, f.__name__, f)

        await asyncio.gather(*(appareil(a, c) for a, c in ctxs.items()), sans_js(p, chromium))
        # Seul, car il mesure du temps.
        await asyncio.gather(*(scenario(c, a, 'lecteur', lecteur) for a, c in ctxs.items()))
        await chromium.close()
        await webkit.close()
    rates = [b for b in bilan if b[2]]
    for b in rates:
        print(' | '.join(b))
    print(f'{len(bilan)} parcours joués, {len(rates)} en échec')
    sys.exit(bool(rates))


asyncio.run(main())
