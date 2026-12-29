/* Dark mode switch in the header. The saved choice is applied early, in each page's <head>. */
(function () {
  'use strict';
  var root = document.documentElement;
  var btn = document.getElementById('themeToggle');
  if (!btn) return;
  function label() {
    btn.textContent = root.dataset.theme === 'dark' ? 'Light' : 'Dark';
    btn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to white background' : 'Switch to black background');
  }
  btn.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
    label();
  });
  label();
})();
