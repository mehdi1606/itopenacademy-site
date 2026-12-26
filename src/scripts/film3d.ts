// Icônes 3D : un seul tour, 0,9 s, puis la pose fixe. Moins de 5 s : pas de bouton pause à prévoir (WCAG 2.2.2).
// Rien ne bouge et rien ne se charge si le visiteur réduit les animations ou économise ses données.
const IMAGES = 20;
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const economie = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

async function jouer(e: HTMLElement): Promise<void> {
  if (calme.matches || economie || 'joue' in e.dataset || 'attend' in e.dataset) return;
  e.dataset.attend = '';
  const film = new Image();
  film.className = 'film';
  film.alt = '';
  film.src = `/3d/${e.dataset.i3d}-film.webp`;
  try {
    await film.decode();
    e.append(film);
    e.dataset.joue = '';
    const fin = `translateX(${(-100 * (IMAGES - 1)) / IMAGES}%)`;
    await film.animate({ transform: ['none', fin] }, { duration: 900, easing: `steps(${IMAGES - 1})`, fill: 'forwards' }).finished;
  } catch {
    // Image absente ou animation coupée : la pose fixe reste.
  } finally {
    delete e.dataset.joue;
    delete e.dataset.attend;
    film.remove();
  }
}

// À l'arrivée à l'écran, l'une après l'autre.
const vues = new IntersectionObserver(
  (entrees) => {
    let rang = 0;
    for (const x of entrees) {
      if (!x.isIntersecting) continue;
      vues.unobserve(x.target);
      setTimeout(() => void jouer(x.target as HTMLElement), 70 * rang++);
    }
  },
  { threshold: 0.6 },
);
for (const e of document.querySelectorAll('[data-i3d][data-auto]')) vues.observe(e);

// Au survol à la souris de la carte ou de la ligne qui porte l'icône.
document.addEventListener('pointerover', (ev) => {
  if (ev.pointerType !== 'mouse') return;
  const zone = (ev.target as Element).closest('a, button, li, summary');
  if (!zone || (ev.relatedTarget instanceof Node && zone.contains(ev.relatedTarget))) return;
  const e = zone.querySelector<HTMLElement>('[data-i3d]');
  if (e) void jouer(e);
});
