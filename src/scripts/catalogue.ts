// Filtres du catalogue. Les cartes sont déjà dans la page : on montre ou on cache, avec un fondu natif.
import { CRITERES_VIDES, correspond, ecrireCriteres, lireCriteres, estVide, type Criteres, type Entree } from '../lib/recherche.ts';

const $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const cartes = [...document.querySelectorAll<HTMLLIElement>('#grille > li')].map((li) => ({
  li,
  e: { id: li.dataset.id, pub: li.dataset.pub, texte: li.dataset.texte, domaine: li.dataset.domaine, niveau: li.dataset.niveau, duree: li.dataset.duree } as Entree,
}));
const form = $<HTMLFormElement>('#filtres');
const q = $<HTMLInputElement>('#q');
const niveau = $<HTMLSelectElement>('#niveau');
const duree = $<HTMLSelectElement>('#duree');
const groupes = [...document.querySelectorAll<HTMLElement>('[data-domaines]')];
const connus = [...new Set(cartes.map((c) => c.e.domaine))];
let c: Criteres = { ...CRITERES_VIDES };

function peindre() {
  const equipe = c.pub === 'e';
  // Les formations pour entreprises n'ont ni niveau ni durée en heures.
  if (equipe) c = { ...c, niveau: '', duree: '' };
  if (c.domaine && !cartes.some((x) => x.e.pub === c.pub && x.e.domaine === c.domaine)) c = { ...c, domaine: '' };
  let n = 0;
  for (const x of cartes) {
    const ok = correspond(x.e, c);
    x.li.hidden = !ok;
    if (ok) n++;
  }
  $('#compte').textContent = `${n} formation${n > 1 ? 's' : ''}`;
  $('#vide').hidden = n > 0;
  $('#effacer').hidden = estVide(c);
  if (q.value.trim() !== c.q) q.value = c.q;
  niveau.value = c.niveau;
  duree.value = c.duree;
  $('[data-niveau]').hidden = $('[data-duree]').hidden = equipe;
  for (const b of form.querySelectorAll<HTMLElement>('[data-pub]')) b.setAttribute('aria-pressed', String(b.dataset.pub === c.pub));
  for (const g of groupes) {
    g.hidden = g.dataset.domaines !== c.pub;
    for (const b of g.querySelectorAll<HTMLElement>('[data-domaine]')) b.setAttribute('aria-pressed', String(b.dataset.domaine === c.domaine));
  }
}

function changer(neuf: Partial<Criteres>, doux = true) {
  c = { ...c, ...neuf };
  const adresse = location.pathname + ecrireCriteres(c);
  if (doux && 'startViewTransition' in document && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(peindre);
  else peindre();
  history.replaceState(history.state, '', adresse);
}

const centrer = (b: HTMLElement) => b.parentElement!.scrollTo({ left: b.offsetLeft - b.parentElement!.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });

document.getElementById('catalogue')!.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('button');
  if (!b) return;
  if (b.dataset.pub) changer({ pub: b.dataset.pub, domaine: '' });
  else if (b.dataset.domaine !== undefined) {
    changer({ domaine: b.dataset.domaine });
    centrer(b);
  } else if (b.id === 'effacer' || 'effacer' in b.dataset) {
    changer({ ...CRITERES_VIDES, pub: c.pub });
    q.focus({ preventScroll: true });
  }
});
let attente = 0;
q.addEventListener('input', () => {
  clearTimeout(attente);
  attente = window.setTimeout(() => changer({ q: q.value.trim() }, false), 120);
});
niveau.addEventListener('change', () => changer({ niveau: niveau.value }));
duree.addEventListener('change', () => changer({ duree: duree.value }));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearTimeout(attente);
  changer({ q: q.value.trim() }, false);
  q.blur();
});

const lire = () => {
  c = lireCriteres(location.search, connus);
  peindre();
  const b = groupes.find((g) => !g.hidden)?.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (b && c.domaine) b.parentElement!.scrollLeft = b.offsetLeft - b.parentElement!.clientWidth / 2 + b.offsetWidth / 2;
};
lire();
addEventListener('popstate', lire);
