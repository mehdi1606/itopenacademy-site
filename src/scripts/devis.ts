// Demande de devis : le message se construit sous les yeux du visiteur. Rien n'est envoyé ni enregistré.
import { lienDevis, messageDevis, nombrePersonnes, type ReglesMessage } from '../lib/devis.ts';

const form = document.getElementById('f-devis') as HTMLFormElement;
const regles: ReglesMessage = JSON.parse(form.dataset.regles!);
const bulle = document.getElementById('bulle')!;
const envoyer = document.getElementById('envoyer') as HTMLAnchorElement;
const nb = document.getElementById('nb') as HTMLInputElement;
const cases = [...form.querySelectorAll<HTMLInputElement>('[name="besoin"]')];
const eNb = document.getElementById('nb-e')!;
const eEnvoi = document.getElementById('envoi-e')!;

const demande = () => {
  const d = new FormData(form);
  return {
    entreprise: String(d.get('entreprise') ?? ''),
    besoins: d.getAll('besoin').map(String),
    nombre: d.get('nombre'),
    lieu: String(d.get('lieu') ?? ''),
  };
};
const nombreFaux = () => nb.value.trim() !== '' && nombrePersonnes(nb.value) === null;

function peindre() {
  const d = demande();
  bulle.textContent = messageDevis(regles, d);
  envoyer.href = lienDevis(regles, d);
  if (d.besoins.length) eEnvoi.textContent = '';
  if (!nombreFaux()) {
    eNb.textContent = '';
    nb.removeAttribute('aria-invalid');
  }
}
function verifierNombre() {
  if (!nombreFaux()) return true;
  eNb.textContent = 'Écrivez un nombre en chiffres, par exemple 12.';
  nb.setAttribute('aria-invalid', 'true');
  return false;
}
form.addEventListener('input', peindre);
nb.addEventListener('blur', verifierNombre);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  envoyer.click();
});
envoyer.addEventListener('click', (e) => {
  if (!demande().besoins.length) {
    e.preventDefault();
    eEnvoi.textContent = 'Choisissez au moins un besoin.';
    cases[0]!.focus();
  } else if (!verifierNombre()) {
    e.preventDefault();
    nb.focus();
  }
});

// Lien depuis l'accueil : /entreprises/?besoin=qualite-hse#devis
const voulu = new URLSearchParams(location.search).get('besoin');
const c = cases.find((x) => x.dataset.cle === voulu);
if (c) c.checked = true;
peindre();
