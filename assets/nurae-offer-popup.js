(() => {
  const popup = document.querySelector('[data-nurae-offer-popup]');
  if (!popup || typeof popup.showModal !== 'function' || (window.Shopify && Shopify.designMode)) return;

  popup.querySelectorAll('[data-offer-close]').forEach((button) => {
    button.addEventListener('click', () => popup.close());
  });
  popup.addEventListener('click', (event) => {
    if (event.target === popup) popup.close();
  });

  window.setTimeout(() => {
    if (popup.open) return;
    popup.showModal();
    const closeButton = popup.querySelector('[data-offer-close]');
    if (closeButton) closeButton.focus();
  }, Number(popup.dataset.delay) || 8000);
})();
