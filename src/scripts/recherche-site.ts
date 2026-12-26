// Recherche globale : l'index (/recherche.json) n'est chargé qu'à la première ouverture.
import { normalise } from '../lib/format.ts';
import { mots } from '../lib/recherche.ts';

interface Ligne {
  /** nom, adresse, type, détail, icône, texte cherché */
  n: string;
  u: string;
  t: string;
  d: string;
  i: string;
  x: string;
}
const boite = document.getElementById('recherche') as HTMLDialogElement;
const champ = document.getElementById('q-site') as HTMLInputElement;
const liste = document.getElementById('r-liste')!;
const idees = document.getElementById('r-idees')!;
const vide = document.getElementById('r-vide')!;
const etat = document.getElementById('r-etat')!;
let index: Promise<Ligne[]> | undefined;
let choix = -1;

const charger = () =>
  (index ??= fetch('/recherche.json')
    .then((r) => (r.ok ? (r.json() as Promise<Ligne[]>) : Promise.reject(new Error(String(r.status)))))
    .catch((): Ligne[] => {
      index = undefined;
      return [];
    }));

function note(l: Ligne, q: string, m: string[]): number {
  const n = normalise(l.n);
  if (!m.every((w) => l.x.includes(w))) return 0;
  if (n.startsWith(q)) return 5;
  if (new RegExp(`(^|[^a-z0-9])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(n)) return 4;
  if (m.every((w) => n.includes(w))) return 3;
  return m.every((w) => (' ' + l.x).includes(' ' + w)) ? 2 : 1;
}

function element(l: Ligne, k: number): HTMLLIElement {
  const li = document.createElement('li');
  li.setAttribute('role', 'presentation');
  const a = document.createElement('a');
  a.className = 'res';
  a.href = l.u;
  a.id = `r-${k}`;
  a.setAttribute('role', 'option');
  a.setAttribute('aria-selected', 'false');
  a.tabIndex = -1;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `/icones.svg#${l.i}`);
  svg.append(use);
  const corps = document.createElement('span');
  const nom = document.createElement('b');
  nom.textContent = l.n;
  const type = document.createElement('small');
  type.textContent = l.t;
  corps.append(nom, type);
  const detail = document.createElement('em');
  detail.textContent = l.d;
  a.append(svg, corps, detail);
  li.append(a);
  return li;
}

function viser(k: number) {
  const tous = [...liste.querySelectorAll<HTMLAnchorElement>('.res')];
  choix = tous.length ? (k + tous.length) % tous.length : -1;
  tous.forEach((a, i) => a.setAttribute('aria-selected', String(i === choix)));
  if (choix >= 0) {
    champ.setAttribute('aria-activedescendant', `r-${choix}`);
    tous[choix]!.scrollIntoView({ block: 'nearest' });
  } else champ.removeAttribute('aria-activedescendant');
}

async function chercher() {
  const q = normalise(champ.value);
  const m = mots(q);
  idees.hidden = m.length > 0;
  const lignes = m.length ? await charger() : [];
  if (normalise(champ.value) !== q) return;
  const res = lignes
    .map((l, i) => ({ l, i, s: note(l, q, m) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, 12);
  liste.replaceChildren(...res.map((r, k) => element(r.l, k)));
  vide.hidden = m.length === 0 || res.length > 0;
  champ.setAttribute('aria-expanded', String(res.length > 0));
  etat.textContent = m.length ? (res.length ? `${res.length} résultat${res.length > 1 ? 's' : ''}` : 'Aucun résultat') : '';
  viser(res.length ? 0 : -1);
}

champ.addEventListener('input', chercher);
champ.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    viser(choix + (e.key === 'ArrowDown' ? 1 : -1));
  }
  if (e.key === 'Enter' && choix >= 0) {
    e.preventDefault();
    liste.querySelectorAll<HTMLAnchorElement>('.res')[choix]?.click();
  }
});
idees.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-idee]');
  if (!b) return;
  champ.value = b.dataset.idee!;
  champ.focus();
  void chercher();
});
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (!boite.open) document.querySelector<HTMLElement>('[data-ouvre="recherche"]')?.click();
  }
});
new MutationObserver(() => {
  if (!boite.open) return;
  void charger();
  champ.focus();
  champ.select();
}).observe(boite, { attributes: true, attributeFilter: ['open'] });
