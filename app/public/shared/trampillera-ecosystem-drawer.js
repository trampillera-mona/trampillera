/* TRAMPILLERA MEDIA — global portal service drawer */
(() => {
  const launcher = document.getElementById('ecosystem-launcher');
  const drawer = document.getElementById('ecosystem-drawer');
  const backdrop = document.getElementById('ecosystem-backdrop');
  const closeButton = document.getElementById('ecosystem-close');
  if (!launcher || !drawer || !backdrop || !closeButton) return;

  let previousFocus = null;
  const open = () => {
    previousFocus = document.activeElement;
    backdrop.hidden = false;
    drawer.inert = false;
    drawer.setAttribute('aria-hidden', 'false');
    launcher.setAttribute('aria-expanded', 'true');
    drawer.classList.add('is-open');
    document.body.classList.add('ecosystem-drawer-active');
    closeButton.focus();
  };
  const close = () => {
    drawer.classList.remove('is-open');
    launcher.setAttribute('aria-expanded', 'false');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.inert = true;
    backdrop.hidden = true;
    document.body.classList.remove('ecosystem-drawer-active');
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
  };

  launcher.addEventListener('click', () => {
    if (launcher.getAttribute('aria-expanded') === 'true') close();
    else open();
  });
  closeButton.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && launcher.getAttribute('aria-expanded') === 'true') close();
    if (event.key === 'Tab' && launcher.getAttribute('aria-expanded') === 'true') {
      const focusable = [...drawer.querySelectorAll('a[href],button:not([disabled]),summary')].filter(el => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  drawer.addEventListener('click', event => {
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const name = action.dataset.action;
    if (name === 'game' && window.RealmRouter && typeof window.RealmRouter.switchRealm === 'function') {
      event.preventDefault(); close(); window.RealmRouter.switchRealm('fui');
    } else if (name === 'search' || name === 'archive') {
      event.preventDefault();
      const target = name === 'search'
        ? document.querySelector('#classic-search, [data-action="search"], input[type="search"]')
        : document.querySelector('#classic-archive, [data-action="archive"]');
      if (target && typeof target.click === 'function') { close(); target.click(); }
      else { action.setAttribute('aria-label', name === 'search' ? 'Search is not available on this page yet' : 'Archive is not available on this page yet'); }
    }
  });
  drawer.addEventListener('click', event => {
    if (event.target.closest('a[href]')) close();
  });
})();
