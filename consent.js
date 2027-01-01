// Google Analytics, with cookies, only after the visitor accepts. Not loaded on the account page.
(function () {
  var ID = 'G-4823V3DQ6S'; // GA4 Measurement ID for the frontlinestudiousa.com stream.
  if (!ID) return;

  var KEY = 'cookie-choice';
  var loaded = false;
  var banner;

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(value) { try { localStorage.setItem(KEY, value); } catch (e) {} }
  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    window['ga-disable-' + ID] = false;
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag('js', new Date());
    gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(script);
  }

  function stop() {
    window['ga-disable-' + ID] = true;
    document.cookie.split(';').forEach(function (cookie) {
      var name = cookie.split('=')[0].trim();
      if (name !== '_ga' && name.indexOf('_ga_') !== 0) return;
      ['', '; domain=.' + location.hostname, '; domain=' + location.hostname].forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/' + domain;
      });
    });
  }

  function close() { if (banner) { banner.remove(); banner = null; } }

  function ask() {
    if (banner) return;
    banner = document.createElement('section');
    banner.className = 'consent';
    banner.setAttribute('aria-label', 'Cookie choice');
    banner.innerHTML = '<p>We’d like to use cookies to see how visitors use this site. <a href="/privacy/">Privacy policy</a></p>' +
      '<div><button type="button" data-choice="no">Decline</button><button type="button" data-choice="yes">Accept</button></div>';
    banner.addEventListener('click', function (event) {
      var choice = event.target.getAttribute('data-choice');
      if (!choice) return;
      save(choice);
      if (choice === 'yes') start(); else stop();
      close();
    });
    document.body.appendChild(banner);
  }

  // A visitor's browser-level "do not sell or share" signal counts as a decline until they choose here.
  var choice = read();
  if (choice === 'yes') start();
  else if (choice !== 'no' && navigator.globalPrivacyControl !== true) ask();

  var footer = document.querySelector('footer .foot');
  if (footer) {
    var settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'cookie-settings';
    settings.textContent = 'Cookie settings';
    settings.addEventListener('click', function () { ask(); banner.querySelector('button').focus(); });
    footer.appendChild(settings);
  }

  // The page's own events, such as a photo tried on /try/.
  document.addEventListener('frontline', function (event) {
    if (loaded && !window['ga-disable-' + ID]) gtag('event', event.detail);
  });

  // The actions that show a dealer is interested.
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link || !loaded || window['ga-disable-' + ID]) return;
    var href = link.getAttribute('href');
    if (href.indexOf('/account.html?new') === 0) gtag('event', 'sign_up_click');
    else if (href.indexOf('/demo/') === 0 || link.dataset.mail === 'Frontline AI demo') gtag('event', 'demo_click');
    else if (link.dataset.mail) gtag('event', 'contact_click');
  });
})();
