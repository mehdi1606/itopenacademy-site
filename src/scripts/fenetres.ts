// Fenêtres du site (menu, recherche) : <dialog> natif. Le navigateur gère Échap, le focus
// et le geste « retour » d'Android.
document.addEventListener('click', (e) => {
  const cible = e.target as Element;
  const ouvre = cible.closest<HTMLElement>('[data-ouvre]');
  if (ouvre) {
    const d = document.getElementById(ouvre.dataset.ouvre!);
    if (d instanceof HTMLDialogElement && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = 'hidden';
    }
    return;
  }
  const d = cible.closest('dialog');
  if (!d) return;
  // Le fond, le bouton de fermeture ou un lien vers la même page ferment la fenêtre.
  const lien = cible.closest('a');
  if (cible === d || cible.closest('[data-ferme]') || lien?.pathname === location.pathname) d.close();
});
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
  });
}
// Retour par l'historique : la page revient sans fenêtre ouverte.
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  for (const d of document.querySelectorAll('dialog')) if (d.open) d.close();
});
