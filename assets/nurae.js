/* NURAE by Nimra — storefront behaviour for the custom sections.
   Talks to Shopify's AJAX cart and to Dawn's cart drawer. */
(function () {
  if (window.Nurae) return;
  const root = (window.Shopify && Shopify.routes && Shopify.routes.root) || '/';
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

  function toast(msg) {
    let t = $('.n-toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'n-toast nurae';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove('is-on'), 2600);
  }

  function cartDrawer() {
    const d = document.querySelector('cart-drawer');
    return d && typeof d.renderContents === 'function' && !onCartPage() ? d : null;
  }
  function onCartPage() { return !!document.getElementById('main-cart-items'); }

  async function addToCart(items, opts) {
    opts = opts || {};
    const drawer = opts.checkout ? null : cartDrawer();
    const body = { items };
    if (drawer) {
      body.sections = drawer.getSectionsToRender().map((s) => s.id);
      body.sections_url = window.location.pathname;
    }
    const res = await fetch(root + 'cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok || data.status) throw new Error(data.description || data.message || 'Could not add to cart');
    if (opts.checkout) { window.location.href = root + 'checkout'; return data; }
    if (drawer) {
      drawer.classList.remove('is-empty');
      drawer.renderContents(data);
      if (typeof publish === 'function' && typeof PUB_SUB_EVENTS !== 'undefined') {
        publish(PUB_SUB_EVENTS.cartUpdate, { source: 'nurae', productVariantId: items[0] && items[0].id, cartData: data });
      }
    } else if (onCartPage()) {
      window.location.reload();
    } else {
      window.location.href = root + 'cart';
    }
    document.dispatchEvent(new CustomEvent('nurae:added', { detail: data }));
    return data;
  }

  async function handleAdd(btn, variantId, qty, checkout) {
    if (!variantId) { toast(btn.dataset.unavailable || 'This product is unavailable right now'); return; }
    btn.classList.add('is-loading');
    try {
      await addToCart([{ id: Number(variantId), quantity: Math.max(1, qty || 1) }], { checkout });
    } catch (e) {
      toast(e.message);
    } finally {
      btn.classList.remove('is-loading');
    }
  }

  /* Any element with data-n-add="VARIANT_ID" adds one unit (hero, buy bar…).
     data-n-add="" with data-n-target="#form-id" defers to that product form's current variant + qty. */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-n-add]');
    if (!btn) return;
    e.preventDefault();
    const target = btn.dataset.nTarget && document.querySelector(btn.dataset.nTarget);
    if (target && target.nurae) {
      handleAdd(btn, target.nurae.variantId(), btn.dataset.nUseQty ? target.nurae.qty() : 1, false);
    } else {
      handleAdd(btn, btn.dataset.nAdd, 1, false);
    }
  });

  /* ---------- header ---------- */
  function initHeader(scope) {
    $$('[data-n-menu-btn]', scope).forEach((mb) => {
      if (mb.dataset.bound) return; mb.dataset.bound = 1;
      const nav = document.getElementById(mb.getAttribute('aria-controls'));
      if (!nav) return;
      mb.addEventListener('click', () => {
        const o = nav.classList.toggle('is-open');
        mb.setAttribute('aria-expanded', o);
      });
      nav.addEventListener('click', (e) => {
        if (e.target.tagName === 'A') { nav.classList.remove('is-open'); mb.setAttribute('aria-expanded', 'false'); }
      });
    });
  }

  /* ---------- homepage hero image slider ---------- */
  function initHeroSlider(slider) {
    if (slider.dataset.bound) return;
    slider.dataset.bound = 'true';
    const slides = $$('[data-n-hero-slide]', slider);
    const dots = $$('[data-n-hero-dot]', slider);
    if (slides.length < 2) return;

    let active = slides.findIndex((slide) => slide.getAttribute('aria-hidden') === 'false');
    let timer = null;
    let inView = true;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const autoplay = slider.dataset.autoplay === 'true' && !reducedMotion;
    const interval = Math.max(3000, Number(slider.dataset.interval) || 5000);

    function show(index) {
      active = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => slide.setAttribute('aria-hidden', i === active ? 'false' : 'true'));
      dots.forEach((dot, i) => dot.setAttribute('aria-current', i === active ? 'true' : 'false'));
    }

    function stop() {
      if (timer) window.clearInterval(timer);
      timer = null;
    }

    function start() {
      stop();
      if (autoplay && inView && !document.hidden) {
        timer = window.setInterval(() => show(active + 1), interval);
      }
    }

    const previous = $('[data-n-hero-prev]', slider);
    const next = $('[data-n-hero-next]', slider);
    if (previous) previous.addEventListener('click', () => { show(active - 1); start(); });
    if (next) next.addEventListener('click', () => { show(active + 1); start(); });
    dots.forEach((dot, index) => dot.addEventListener('click', () => { show(index); start(); }));

    slider.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { show(active - 1); start(); }
      if (event.key === 'ArrowRight') { show(active + 1); start(); }
    });

    let touchStartX = null;
    slider.addEventListener('touchstart', (event) => {
      touchStartX = event.changedTouches[0].clientX;
      stop();
    }, { passive: true });
    slider.addEventListener('touchend', (event) => {
      if (touchStartX === null) return;
      const deltaX = event.changedTouches[0].clientX - touchStartX;
      if (Math.abs(deltaX) > 40) show(active + (deltaX < 0 ? 1 : -1));
      touchStartX = null;
      start();
    }, { passive: true });

    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    slider.addEventListener('focusin', stop);
    slider.addEventListener('focusout', (event) => {
      if (!slider.contains(event.relatedTarget)) start();
    });
    const visibilityHandler = start;
    document.addEventListener('visibilitychange', visibilityHandler);

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        start();
      });
      observer.observe(slider);
      slider.nuraeObserver = observer;
    }
    slider.nuraeStop = stop;
    slider.nuraeVisibilityHandler = visibilityHandler;
    start();
  }

  /* ---------- product (gallery, variants, qty, buy bar) ---------- */
  function initProduct(sec) {
    if (sec.dataset.bound) return; sec.dataset.bound = 1;
    const form = $('[data-n-form]', sec);
    const jsonEl = $('[data-n-product-json]', sec);
    const product = jsonEl ? JSON.parse(jsonEl.textContent) : null;

    // gallery
    const stage = $('[data-n-stage-img]', sec);
    const thumbs = $$('[data-n-thumb]', sec);
    const counter = $('[data-n-count]', sec);
    let gi = 0;
    function show(i) {
      if (!thumbs.length || !stage) return;
      gi = (i + thumbs.length) % thumbs.length;
      const t = thumbs[gi];
      thumbs.forEach((x, n) => x.setAttribute('aria-current', n === gi ? 'true' : 'false'));
      try { t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {}
      if (counter) counter.textContent = (gi + 1) + ' / ' + thumbs.length;
      stage.style.opacity = .2;
      setTimeout(() => {
        stage.src = t.dataset.src;
        if (t.dataset.srcset) stage.srcset = t.dataset.srcset; else stage.removeAttribute('srcset');
        stage.alt = t.dataset.alt || '';
        stage.style.opacity = 1;
      }, 150);
    }
    thumbs.forEach((t, i) => t.addEventListener('click', () => show(i)));
    const prev = $('[data-n-prev]', sec), next = $('[data-n-next]', sec);
    if (prev) prev.addEventListener('click', () => show(gi - 1));
    if (next) next.addEventListener('click', () => show(gi + 1));
    const stageWrap = $('.n-stage', sec);
    if (stageWrap) {
      stageWrap.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(gi - 1); if (e.key === 'ArrowRight') show(gi + 1); });
      let tx = null;
      stageWrap.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
      stageWrap.addEventListener('touchend', (e) => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) show(gi + (dx < 0 ? 1 : -1)); tx = null; });
    }

    // quantity
    let q = 1;
    const qOut = $('[data-n-qty]', sec);
    const minus = $('[data-n-minus]', sec), plus = $('[data-n-plus]', sec);
    if (minus) minus.addEventListener('click', () => { q = Math.max(1, q - 1); qOut.textContent = q; });
    if (plus) plus.addEventListener('click', () => { q = Math.min(99, q + 1); qOut.textContent = q; });

    // variants
    let current = product ? (product.variants.find((v) => v.id === product.selected) || product.variants[0]) : null;
    const bar = $('[data-n-buybar]', sec);
    const both = (sel) => $$(sel, sec).concat(bar ? $$(sel, bar) : []);
    const priceEl = both('[data-n-price]'), compareEl = both('[data-n-compare]'), saveEl = both('[data-n-save]'), saleEl = both('[data-n-sale]');
    const barBtn = bar ? $('[data-n-bar-add]', bar) : null;
    const addBtn = $('[data-n-add-main]', sec), nowBtn = $('[data-n-buy-now]', sec);
    function paint() {
      if (!current) return;
      priceEl.forEach((el) => (el.textContent = current.price));
      compareEl.forEach((el) => { el.textContent = current.compare || ''; el.hidden = !current.compare; });
      saveEl.forEach((el) => { el.hidden = !current.save; el.textContent = (el.dataset.label || 'Save') + ' ' + current.save + '%'; });
      saleEl.forEach((el) => { el.hidden = !current.save; el.textContent = current.save ? current.save + '% OFF' : ''; });
      if (addBtn) {
        addBtn.disabled = !current.available;
        addBtn.textContent = current.available ? addBtn.dataset.label : addBtn.dataset.soldout;
      }
      if (nowBtn) nowBtn.disabled = !current.available;
      if (barBtn) barBtn.disabled = !current.available;
      if (current.media_index > -1 && thumbs[current.media_index]) show(current.media_index);
      if (sec.dataset.history === 'true' && product.url) {
        try { history.replaceState({}, '', product.url + '?variant=' + current.id); } catch (_) {}
      }
    }
    $$('[data-n-option]', sec).forEach((inp) => inp.addEventListener('change', () => {
      const chosen = $$('[data-n-option]:checked', sec).sort((a, b) => a.dataset.pos - b.dataset.pos).map((x) => x.value);
      const match = product.variants.find((v) => v.options.every((o, i) => o === chosen[i]));
      if (match) { current = match; paint(); } else { toast(sec.dataset.unavailable || 'Unavailable'); }
    }));

    const api = { variantId: () => current && current.available ? current.id : null, qty: () => q };
    if (form) form.nurae = api;
    sec.nurae = api;

    if (form) form.addEventListener('submit', (e) => { e.preventDefault(); handleAdd(addBtn || form, api.variantId(), q, false); });
    if (nowBtn) nowBtn.addEventListener('click', (e) => { e.preventDefault(); handleAdd(nowBtn, api.variantId(), q, true); });

    // sticky buy bar: shows once the hero and the main button are both off-screen
    if (bar && addBtn && 'IntersectionObserver' in window) {
      document.body.appendChild(bar); // escape any transformed ancestor
      const hero = document.querySelector('.n-hero');
      let heroVis = !!hero, mainVis = false;
      const upd = () => bar.classList.toggle('is-on', !heroVis && !mainVis);
      if (hero) new IntersectionObserver(([en]) => { heroVis = en.isIntersecting; upd(); }).observe(hero);
      new IntersectionObserver(([en]) => { mainVis = en.isIntersecting; upd(); }).observe(addBtn);
      if (barBtn) barBtn.addEventListener('click', (e) => { e.preventDefault(); handleAdd(barBtn, api.variantId(), 1, false); });
    }
  }

  /* ---------- formula bars grow into view ---------- */
  function initBars(scope) {
    const bars = $$('.n-active .n-bar i', scope);
    if (!bars.length) return;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    bars.forEach((b) => (b.style.transform = 'scaleX(0)'));
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.style.transform = 'scaleX(1)'; io.unobserve(en.target); }
    }), { threshold: .4 });
    bars.forEach((b) => io.observe(b));
  }

  function init(scope) {
    initHeader(scope);
    $$('[data-n-hero-slider]', scope).forEach(initHeroSlider);
    $$('[data-n-product-section]', scope).forEach(initProduct);
    initBars(scope);
  }

  window.Nurae = { addToCart, toast, init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init(document));
  else init(document);

  // Theme editor support
  document.addEventListener('shopify:section:load', (e) => init(e.target));
  document.addEventListener('shopify:section:unload', (e) => {
    $$('[data-n-hero-slider]', e.target).forEach((slider) => {
      if (slider.nuraeStop) slider.nuraeStop();
      if (slider.nuraeObserver) slider.nuraeObserver.disconnect();
      if (slider.nuraeVisibilityHandler) document.removeEventListener('visibilitychange', slider.nuraeVisibilityHandler);
    });
    $$('[data-n-buybar]').forEach((b) => { if (e.target.contains(b) || b.dataset.section === e.detail.sectionId) b.remove(); });
  });
})();
