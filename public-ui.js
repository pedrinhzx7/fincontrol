(() => {
  'use strict';
  const root = document.documentElement;
  let navigating = false;
  window.addEventListener('pageshow', () => { navigating = false; root.classList.remove('public-leave52'); });
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('a[data-public-link52]');
    if (!link || link.target && link.target !== '_self' || link.hasAttribute('download') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname && url.hash) return;
    event.preventDefault();
    if (navigating) return;
    navigating = true;
    root.classList.add('public-leave52');
    setTimeout(() => location.assign(url.href), 180);
  });
})();
