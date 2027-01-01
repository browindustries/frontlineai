// The "get a free demo" form. The person check loads only once someone starts typing, so it never slows a page down.
(function () {
  var API = 'https://studio-234455723503.us-central1.run.app/v1/demo/request';
  var SITEKEY = '0x4AAAAAAG11wBLMya3_hSGj';
  var forms = document.querySelectorAll('.demo-form');
  if (!forms.length) return;

  forms.forEach(function (form) {
    var status = form.querySelector('.status'), button = form.querySelector('button'), token = '', widget = null, asked = false, waiting = false, busy = false, failed = false, timer;
    form.hidden = false;
    form.parentNode.querySelector('.demo-plain').hidden = true;

    function say(text) { status.textContent = text; }
    function stuck() { clearTimeout(timer); waiting = false; say('The person check didn’t load. Please email us with the link below.'); }

    function check() {
      if (asked) return;
      asked = true;
      function draw() {
        widget = turnstile.render(form.querySelector('.human'), { sitekey: SITEKEY, theme: 'dark', appearance: 'interaction-only',
          callback: function (value) { token = value; if (waiting) send(); },
          'expired-callback': function () { token = ''; },
          'error-callback': function () { failed = true; if (waiting) stuck(); } });
      }
      if (window.turnstile) return draw();
      var script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = draw;
      script.onerror = function () { asked = false; if (waiting) stuck(); };
      document.head.appendChild(script);
    }
    form.addEventListener('focusin', check);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy || waiting) return;
      check();
      send();
    });

    function send() {
      if (!token) {
        if (failed && widget !== null) { failed = false; turnstile.reset(widget); }
        waiting = true; say('Checking you’re a person…');
        clearTimeout(timer); timer = setTimeout(stuck, 30000);
        return;
      }
      clearTimeout(timer); waiting = false; busy = true; button.disabled = true;
      say('Sending…');
      var body = new FormData(form), from = '';
      try { if (document.referrer && new URL(document.referrer).hostname !== location.hostname) from = ' from ' + new URL(document.referrer).hostname; } catch (e) {}
      body.append('token', token);
      body.append('page', (location.pathname + from).slice(0, 120));
      fetch(API, { method: 'POST', body: body }).then(function (response) {
        if (response.ok) return done();
        return response.json().catch(function () { return {}; }).then(function (error) {
          say(typeof error.message === 'string' ? error.message : 'That didn’t go through. Try again, or email us with the link below.');
        });
      }).catch(function () {
        say('We couldn’t send that. Check your connection and try again, or email us with the link below.');
      }).then(function () {
        busy = false; button.disabled = false; token = '';
        if (!form.isConnected) return;
        button.focus();
        if (widget !== null) turnstile.reset(widget);
      });
    }

    function done() {
      var thanks = document.createElement('div'), title = document.createElement('h3'), text = document.createElement('p'), more = document.createElement('p');
      thanks.className = 'demo-done'; thanks.tabIndex = -1;
      title.textContent = 'We have your request.';
      text.textContent = 'We’ll reply to ' + form.elements.email.value + ' to set a time. Want a look before then?';
      var link = document.createElement('a');
      link.className = 'btn'; link.href = '/try/'; link.textContent = 'Try one photo now';
      more.append(link);
      thanks.append(title, text, more);
      form.replaceWith(thanks);
      thanks.focus();
      document.dispatchEvent(new CustomEvent('frontline', { detail: 'demo_request' }));
    }
  });
})();
