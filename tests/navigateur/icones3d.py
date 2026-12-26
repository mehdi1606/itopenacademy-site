"""Bandes de logos : défilent seules, pause au bouton. Icônes 3D : jouent une fois à l'arrivée et au survol, s'arrêtent, et restent fixes si le visiteur le demande.
Usage : python tests/navigateur/icones3d.py (site ouvert avec npm run preview ; WEBKIT = chemin du moteur Safari, facultatif)"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = 'http://localhost:4322'
COMPTE = "() => { window.films = 0; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => n.className === 'film' && films++))).observe(document, {childList: true, subtree: true}); }"


async def essai(nom, navigateur, **options):
    c = await navigateur.new_context(**options)
    p = await c.new_page()
    demandes = []
    p.on('request', lambda r: demandes.append(r.url) if '-film' in r.url else None)
    await p.add_init_script(f'({COMPTE})()')
    await p.goto(BASE + '/')
    erreurs = []
    if await p.evaluate('films') or demandes:
        erreurs.append('un film est chargé avant que les icônes soient visibles')
    await p.locator('.tuiles').scroll_into_view_if_needed()
    await p.evaluate("document.querySelector('.tuiles').scrollIntoView({block: 'start', behavior: 'instant'})")
    await p.wait_for_timeout(3200)
    joues = await p.evaluate('films')
    calme = options.get('reduced_motion') == 'reduce'
    if calme and (joues or demandes):
        erreurs.append('mouvement ou film chargé malgré « réduire les animations »')
    if not calme and not joues:
        erreurs.append('aucune icône ne joue')
    if await p.locator('.film, [data-joue]').count():
        erreurs.append('une icône ne revient pas à la pose fixe')
    vides = await p.evaluate("[...document.querySelectorAll('.tuiles .i3d img')].filter(i => { const b = i.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0 && !i.naturalWidth }).length")
    if vides:
        erreurs.append(f'{vides} image(s) absente(s)')
    if not calme and not options.get('has_touch'):
        await p.hover('.tuiles li:nth-child(2) a')
        await p.wait_for_timeout(1500)
        if await p.evaluate('films') <= joues:
            erreurs.append('le survol ne rejoue pas')
    # Bandes de logos : elles avancent seules, en boucle sans vide, et le bouton les arrête.
    await p.evaluate("document.querySelector('.defile').scrollIntoView({block: 'center', behavior: 'instant'})")
    await p.wait_for_timeout(500)
    lire = "[...document.querySelectorAll('.bande')].map(b => new DOMMatrix(getComputedStyle(b).transform).e)"

    async def avance():
        x = await p.evaluate(lire)
        await p.wait_for_timeout(600)
        y = await p.evaluate(lire)
        return [round(b - a, 1) for a, b in zip(x, y)]
    d = await avance()
    bouton = p.locator('.defile button')
    if calme:
        if any(d) or await bouton.is_visible():
            erreurs.append('les logos bougent malgré « réduire les animations »')
    else:
        if not (d[0] < 0 < d[1]):
            erreurs.append(f'les bandes de logos ne défilent pas : {d}')
        if not await p.evaluate("[...document.querySelectorAll('.bande')].every(b => b.scrollWidth / 2 >= innerWidth)"):
            erreurs.append('bande trop courte : un vide apparaîtrait')
        await bouton.click()
        if any(await avance()):
            erreurs.append('le bouton pause ne les arrête pas')
        await bouton.click()
        if not all(await avance()):
            erreurs.append('le bouton ne les relance pas')
    print('ok ' if not erreurs else 'NON', nom, joues, 'jouées', *erreurs)
    await c.close()
    return bool(erreurs)


async def main():
    async with async_playwright() as p:
        c = await p.chromium.launch()
        w = await p.webkit.launch(executable_path=os.environ.get('WEBKIT'))
        tel = {'viewport': {'width': 390, 'height': 800}, 'has_touch': True, 'is_mobile': True}
        r = await asyncio.gather(
            essai('portable', c, viewport={'width': 1366, 'height': 768}),
            essai('portable, animations réduites', c, viewport={'width': 1366, 'height': 768}, reduced_motion='reduce'),
            essai('Android', c, **tel),
            essai('iPhone', w, **tel),
        )
        await c.close()
        await w.close()
        sys.exit(any(r))


asyncio.run(main())
