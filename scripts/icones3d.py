"""Ouvre la scène 3D dans Chromium et écrit une ligne par icône : son nom, puis sa bande PNG en base64."""
import asyncio
import sys

from playwright.async_api import async_playwright


async def main():
    url, noms = sys.argv[1], sys.argv[2:]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])

        async def lot(noms_du_lot):
            if not noms_du_lot:
                return
            g = await b.new_page()
            g.on('pageerror', lambda e: print(e, file=sys.stderr))
            await g.goto(url)
            await g.wait_for_function('window.filmer')
            for n in noms_du_lot:
                d = await g.evaluate('n => filmer(n)', n)
                print(n, d.split(',')[1], flush=True)

        await asyncio.gather(*(lot(noms[i::3]) for i in range(3)))
        await b.close()


asyncio.run(main())
