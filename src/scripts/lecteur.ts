// Lecteur « IO » : la fin de l'animation de la tige fait passer à l'image suivante.
// Aucun minuteur : en pause ou hors de l'écran, l'animation CSS s'arrête et tout s'arrête avec elle.
const r = document.querySelector<HTMLElement>('[data-lecteur]');
if (r) {
  const vues = [...r.querySelectorAll<HTMLElement>('[data-vue]')];
  const legendes = [...r.querySelectorAll<HTMLElement>('[data-legende]')];
  const tige = r.querySelector<HTMLElement>('.tige span')!;
  const point = r.querySelector<HTMLButtonElement>('.point')!;
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  let n = 0;
  let voulue = calme.matches;
  let visible = true;

  const regler = () => {
    const pause = voulue || !visible;
    r.toggleAttribute('data-pause', pause);
    if (visible) point.setAttribute('aria-label', voulue ? 'Lancer le défilement des images' : 'Mettre les images en pause');
  };

  // Les autres photos arrivent après le chargement, pour ne pas ralentir la première.
  const preparer = (i: number) => {
    const t = vues[i]!.querySelector('template');
    if (t) t.replaceWith(t.content);
    return vues[i]!.querySelector('img');
  };

  const montrer = async (i: number) => {
    const img = preparer(i);
    await img?.decode().catch(() => undefined);
    const avant = n;
    n = i;
    r.setAttribute('data-bouge', '');
    vues.forEach((v, k) => {
      v.toggleAttribute('data-actif', k === n);
      v.toggleAttribute('data-avant', k === avant);
      if (k === n) v.removeAttribute('aria-hidden');
      else v.setAttribute('aria-hidden', 'true');
    });
    legendes.forEach((l, k) => (l.hidden = k !== n));
    r.removeAttribute('data-marche');
    void r.offsetWidth;
    r.setAttribute('data-marche', '');
    preparer((n + 1) % vues.length);
  };

  tige.addEventListener('animationend', () => {
    if (!calme.matches) void montrer((n + 1) % vues.length);
  });
  point.addEventListener('click', () => {
    // Animations réduites : le bouton passe à l'image suivante, sans défilement automatique.
    if (calme.matches) void montrer((n + 1) % vues.length);
    else {
      voulue = !voulue;
      regler();
    }
  });
  // Le visiteur lit ou vise la légende : on ne change rien sous sa main.
  const legende = r.querySelector('.legendes')!;
  let avantSurvol = false;
  legende.addEventListener('pointerenter', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse') return;
    avantSurvol = voulue;
    voulue = true;
    regler();
  });
  legende.addEventListener('pointerleave', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse') return;
    voulue = avantSurvol;
    regler();
  });
  new IntersectionObserver(
    ([e]) => {
      visible = e!.isIntersecting;
      regler();
    },
    { threshold: 0.25 },
  ).observe(r);

  const partir = () => {
    preparer(1);
    regler();
    if (calme.matches) point.setAttribute('aria-label', 'Image suivante');
    else r.setAttribute('data-marche', '');
  };
  if (document.readyState === 'complete') partir();
  else addEventListener('load', partir, { once: true });
}
