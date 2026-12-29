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
