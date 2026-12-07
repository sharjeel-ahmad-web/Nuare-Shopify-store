(() => {
  const root = document.documentElement;
  root.classList.add('nurae-home-effects-enabled');

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    return;
  }

  const selector = [
    '.n-hero__content',
    '.n-hero__visual',
    '.collection__title',
    '.n-community-video__header',
    '.n-community-video__card',
    '.nurae-value-sets__bar',
    '.nurae-value-sets__intro',
    '.nurae-value-sets__card',
    '.n-routine-builder__heading',
    '.n-routine-builder__sidebar',
    '.n-routine-builder__product',
    '.n-customer-reviews__header',
    '.n-blog-posts__heading',
    '.n-blog-posts__card',
    '.n-trust .n-ti',
    '.n-brand .n-wrap',
    '.n-news .n-wrap',
  ].join(',');

  const targets = Array.from(document.querySelectorAll(selector));
  if (!targets.length) return;

  root.classList.add('nurae-home-effects-ready');
  targets.forEach((element, index) => {
    element.classList.add('nurae-home-reveal');
    element.style.setProperty('--n-home-delay', `${(index % 4) * 80}ms`);
  });

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });

  targets.forEach((element) => observer.observe(element));
})();
