/* Runs in <head> before first paint: applies the saved theme, else the
   visitor's system setting, so the page never flashes the wrong colours.
   Kept as a file rather than inline so the Content-Security-Policy can
   forbid inline script entirely (see vercel.json). */
(function () {
  var d = document.documentElement, t = null;
  d.classList.add('js');
  try { t = localStorage.getItem('theme'); } catch (e) {}
  if (t !== 'light' && t !== 'dark') {
    t = (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  d.setAttribute('data-theme', t);
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', t === 'dark' ? '#0B1120' : '#F8FAFC');
})();
