(() => {
  document.querySelectorAll('[data-nurae-product-tabs]').forEach((tabList) => {
    const tabs = Array.from(tabList.querySelectorAll('[data-product-tab]'));
    const panels = Array.from(tabList.querySelectorAll('[data-product-panel]'));

    const activate = (activeTab, moveFocus) => {
      tabs.forEach((tab, index) => {
        const isActive = tab === activeTab;
        tab.setAttribute('aria-selected', String(isActive));
        tab.tabIndex = isActive ? 0 : -1;
        tab.classList.toggle('is-active', isActive);
        panels[index].hidden = !isActive;
        panels[index].classList.toggle('is-active', isActive);
      });

      if (moveFocus) activeTab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab, false));
      tab.addEventListener('keydown', (event) => {
        let nextIndex = index;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else return;

        event.preventDefault();
        activate(tabs[nextIndex], true);
      });
    });
  });
})();
