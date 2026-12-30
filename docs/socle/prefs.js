/* Langue et thème appliqués avant l'affichage, pour éviter un flash. Rien n'est envoyé :
   le choix reste dans le navigateur (localStorage). ?lang=en ouvre directement la version anglaise. */
(function () {
  var d = document.documentElement, s = null;
  try { s = window.localStorage; } catch (e) { /* stockage bloqué : valeurs par défaut */ }
  var q = /[?&]lang=(fr|en)\b/.exec(location.search);
  var lang = q ? q[1] : (s && s.getItem('lang')) || 'fr';
  var theme = (s && s.getItem('theme')) || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  d.setAttribute('data-lang', lang === 'en' ? 'en' : 'fr');
  d.setAttribute('lang', lang === 'en' ? 'en' : 'fr');
  d.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
})();
