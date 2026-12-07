/* Lit & More — site scripts */
(function () {
  // Mobile menu
  var header = document.querySelector('.hdr');
  var toggle = document.querySelector('.menu');
  if (header && toggle) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
  }

  // Contact form: sends to the HubSpot form "Lit & More - Sales Intake - Contact Form"
  // (portal 243506781, form 9d8b84c4) with the HubSpot Forms API.
  // Input names are HubSpot internal property names.
  var form = document.getElementById('project-form');
  if (!form) return;
  var HS_URL = 'https://api.hsforms.com/submissions/v3/integration/submit/243506781/9d8b84c4-e2d3-401b-bd36-c894b95740f2';
  var thanks = document.getElementById('form-thanks');
  var again = document.getElementById('form-again');
  var service = document.getElementById('c-service');
  var part2 = form.querySelector('.fstep[data-step="2"]');
  var sendErr = document.getElementById('err-send');
  var sendBtn = document.getElementById('form-send');

  // Show the questions for the chosen service; hidden questions are disabled so they are not sent
  function showService() {
    var v = service.value;
    part2.hidden = !v;
    form.querySelectorAll('.svc').forEach(function (box) {
      var on = !!v && box.getAttribute('data-for').split('|').indexOf(v) !== -1;
      box.hidden = !on;
      box.querySelectorAll('input, select, textarea').forEach(function (el) { el.disabled = !on; });
    });
  }
  service.addEventListener('change', showService);
  showService();

  function valid(part) {
    var ok = true;
    part.querySelectorAll('[required]').forEach(function (el) {
      var v = el.value.trim();
      var bad = !v || (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
      if (bad) { el.setAttribute('aria-invalid', 'true'); ok = false; }
      else { el.removeAttribute('aria-invalid'); }
    });
    var err = part.querySelector('.form-error');
    if (err) err.hidden = ok;
    return ok;
  }

  ['input', 'change'].forEach(function (evt) {
    form.addEventListener(evt, function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') e.target.removeAttribute('aria-invalid');
    });
  });

  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  // Collect enabled fields; checkboxes with the same name are joined with ";" (HubSpot's format)
  // and dates are sent as midnight UTC in milliseconds.
  function collect() {
    var data = {};
    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      if (el.disabled || !el.name || el.name === 'website') return;
      if ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) return;
      var v = el.value.trim();
      if (!v) return;
      if (el.type === 'date') v = String(Date.parse(v + 'T00:00:00Z'));
      data[el.name] = data[el.name] ? data[el.name] + ';' + v : v;
    });
    return Object.keys(data).map(function (k) { return { objectTypeId: '0-1', name: k, value: data[k] }; });
  }

  // Same thank-you page as the HubSpot form, so conversion tracking on that page still counts
  var THANK_YOU = 'https://www.litnmore.com/thank-you/';
  function done() {
    location.href = THANK_YOU;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    sendErr.hidden = true;
    if (!valid(form.querySelector('.fstep[data-step="1"]'))) {
      var firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad) firstBad.focus();
      return;
    }
    if (document.getElementById('c-website').value) { done(); return; } // spam trap
    var context = { pageUri: location.href, pageName: document.title };
    var hutk = cookie('hubspotutk');
    if (hutk) context.hutk = hutk;
    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending…';
    fetch(HS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: collect(), context: context })
    }).then(function (r) {
      if (!r.ok) throw new Error('HubSpot ' + r.status);
      return r.json().catch(function () { return {}; });
    }).then(function (res) {
      if (res && res.redirectUri) THANK_YOU = res.redirectUri;
      done();
    }).catch(function () {
      sendErr.hidden = false;
    }).then(function () {
      sendBtn.disabled = false;
      sendBtn.textContent = 'Send request';
    });
  });

  if (again) {
    again.addEventListener('click', function () {
      form.reset();
      form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      form.querySelectorAll('.form-error').forEach(function (el) { el.hidden = true; });
      showService();
      thanks.hidden = true;
      form.hidden = false;
    });
  }
})();
