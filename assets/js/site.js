/* Black/white switch in the header. Black is the default; a saved "light" choice
   is applied early, in each page's <head>. */
(function () {
  'use strict';
  var root = document.documentElement;
  var btn = document.getElementById('themeToggle');
  if (!btn) return;
  function isLight() { return root.dataset.theme === 'light'; }
  function label() {
    btn.textContent = isLight() ? 'Dark' : 'Light';
    btn.setAttribute('aria-label', isLight() ? 'Switch to black background' : 'Switch to white background');
  }
  btn.addEventListener('click', function () {
    var next = isLight() ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
    label();
  });
  label();
})();

/* The header stays at the top while scrolling. Its height depends on how the menu
   wraps, so publish it for the CSS offsets, and draw a line once content is under it. */
(function () {
  'use strict';
  var header = document.querySelector('.site-header');
  if (!header) return;
  function measure() {
    document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  }
  function mark() { header.classList.toggle('is-scrolled', window.scrollY > 0); }
  measure();
  mark();
  if (window.ResizeObserver) new ResizeObserver(measure).observe(header);
  window.addEventListener('scroll', mark, { passive: true });
})();
