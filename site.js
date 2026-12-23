// Quote assistant: a scripted chat that asks seven questions and builds a tooling estimate.
// It is a guided form, not an AI model. Config arrives in window.MDP = { home, lines:[{n,u}], pricePerFt?:{lineName:[low,high]} }.
(function () {
  var C = window.MDP || { home: './', lines: [] }, KEY = 'mdpQuote';
  var el = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // On the homepage, drop a saved estimate into the quote form.
  var saved = null; try { saved = sessionStorage.getItem(KEY); } catch (_) {}
  var field = document.querySelector('.quote-form textarea[name=details]');
  if (saved && field && !field.value) { field.value = saved; try { sessionStorage.removeItem(KEY); } catch (_) {} }

  var launch = el('button', 'qa-launch', 'Get an estimate'); launch.type = 'button'; launch.setAttribute('aria-expanded', 'false');
  var panel = el('section', 'qa'); panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Quote assistant');
  var head = el('header', 'qa-head'), title = el('strong', '', 'Quote assistant'), close = el('button', 'qa-x', 'Close'); close.type = 'button';
  head.append(title, close);
  var log = el('div', 'qa-log'); log.setAttribute('aria-live', 'polite');
  var chips = el('div', 'qa-chips');
  var form = el('form', 'qa-form'), input = el('input'), send = el('button', '', 'Send'); input.type = 'text'; input.setAttribute('aria-label', 'Your answer'); send.type = 'submit';
  form.append(input, send); panel.append(head, log, chips, form); document.body.append(launch, panel);

  var say = function (who, node) { var m = el('div', 'qa-m qa-' + who); if (typeof node === 'string') m.textContent = node; else m.append(node); log.append(m); log.scrollTop = log.scrollHeight; return m; };
  var setChips = function (list) { chips.textContent = ''; list.forEach(function (c) { var b = el('button', '', c); b.type = 'button'; b.addEventListener('click', function () { answer(c); }); chips.append(b); }); log.scrollTop = log.scrollHeight; };

  var A = {}, step = -1, joint = 20;
  var STEPS = [
    { k: 'type', q: 'What type of drilling are you doing?', ph: 'Or describe the job', chips: function () { return C.lines.map(function (l) { return l.n; }).concat(['Not sure']); } },
    { k: 'rig', q: 'What type of drill rig do you operate?', ph: 'Make and model, for example Schramm T130XD', chips: function () { return ['Top head drive', 'Table drive', 'Sonic rig', 'Not sure']; } },
    { k: 'depth', q: 'What is your desired depth?', ph: 'Depth in feet, or add m for meters', chips: function () { return ['250 ft', '500 ft', '1,000 ft', '2,500 ft', '5,000 ft']; },
      check: function (v) { return feet(v) ? '' : 'I need a number for depth, for example 800 ft or 250 m.'; } },
    { k: 'dia', q: 'What hole diameter do you need? Type it in, in inches or mm.', ph: 'For example 6 1/2 in. or 165 mm', chips: function () { return []; },
      check: function (v) { return inches(v) > 0 ? '' : 'I need a number for the hole diameter, for example 6 1/2 in. or 165 mm.'; } },
    { k: 'bit', q: 'Are you using a hammer, tri-cone or PDC bit?', ph: 'Or type the bit you run', chips: function () { return ['Hammer', 'Tri-cone', 'PDC', 'Not sure']; } },
    { k: 'stab', q: 'Do you need stabilization?', ph: 'Or add details', chips: function () { return ['Yes', 'No', 'Not sure']; } },
    { k: 'collar', q: 'Do you need drill collars for weight on bit?', ph: 'Or type the weight you want on the bit', chips: function () { return ['Yes', 'No', 'Not sure']; } }
  ];
  var num = function (v) { var m = String(v).replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? parseFloat(m[0]) : 0; };
  var feet = function (v) { var n = num(v); return /\d\s*(m|meters?|metres?)\b/i.test(v) ? Math.round(n * 3.281) : n; };
  // reads "6", "6.5", "6 1/2", "9-5/8" and "165 mm"
  var inches = function (v) { v = String(v); var m = v.match(/(\d+(?:\.\d+)?)(?:[\s-]+(\d+)\/(\d+))?/), f = v.match(/^\s*(\d+)\/(\d+)/); if (!m) return 0; var n = f ? f[1] / f[2] : parseFloat(m[1]) + (m[2] ? m[2] / m[3] : 0); return isFinite(n) ? (/\d\s*mm\b/i.test(v) ? n / 25.4 : /\d\s*cm\b/i.test(v) ? n / 2.54 : n) : 0; };
  var hole = function (v) { return /mm|cm/i.test(v) ? v + ' (' + (Math.round(inches(v) * 100) / 100) + ' in.)' : /in|"|″/i.test(v) ? v : v + ' in.'; };
  var said = function (v) { return /^no\b(?! *t)/i.test(v) ? 'no' : /^not sure/i.test(v) ? 'unsure' : 'yes'; };
  // tooling lines that depend on the answers; quantities for collars and stabilizers are left to Matrix
  var extras = function () { var d = hole(A.dia), o = [], b = /^not sure/i.test(A.bit) ? 'Bit connection, ' + d + ' hole, bit type to be confirmed' : A.bit + (/bit|hammer/i.test(A.bit) ? '' : ' bit') + ' connection, ' + d + ' hole'; o.push(b);
    var det = function (v) { return /^yes\.?$/i.test(v) ? '' : ' (' + v + ')'; };
    if (said(A.stab) === 'yes') o.push('Stabilizers, ' + d + ' hole, quantity to be confirmed' + det(A.stab)); if (said(A.stab) === 'unsure') o.push('Stabilizers: Matrix to advise');
    if (said(A.collar) === 'yes') o.push('Drill collars for weight on bit, quantity to be confirmed' + det(A.collar)); if (said(A.collar) === 'unsure') o.push('Drill collars: Matrix to advise'); return o; };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };

  var ask = function () { var s = STEPS[step]; title.textContent = 'Question ' + (step + 1) + ' of ' + STEPS.length; say('bot', s.q); setChips(s.chips()); input.placeholder = s.ph; form.hidden = false; input.focus(); };
  var answer = function (v) {
    v = String(v).trim(); if (!v || step < 0 || step >= STEPS.length) return;
    var s = STEPS[step], bad = s.check ? s.check(v) : '';
    say('me', v); input.value = '';
    if (bad) { say('bot', bad); return; }
    A[s.k] = v; step++;
    if (step < STEPS.length) ask(); else estimate();
  };

  var text = function () {
    var ft = feet(A.depth), rods = Math.ceil(ft / joint);
    return ['Estimate request from the quote assistant', 'Drilling type: ' + A.type, 'Drill rig: ' + A.rig, 'Depth: ' + fmt(ft) + ' ft', 'Hole diameter: ' + hole(A.dia), 'Bit: ' + A.bit, 'Stabilization: ' + A.stab, 'Drill collars for weight on bit: ' + A.collar,
      'Tooling: ' + rods + ' x ' + joint + ' ft drill rod (' + fmt(rods * joint) + ' ft of string); 1 saver sub; ' + extras().join('; '), 'Please price this string.'].join('\n');
  };
  var card;
  var estimate = function () {
    title.textContent = 'Quote assistant'; chips.textContent = ''; form.hidden = true;
    var ft = feet(A.depth), rods = Math.ceil(ft / joint), line = C.lines.filter(function (l) { return l.n === A.type; })[0];
    var box = el('div', 'qa-est'); box.append(el('h3', '', 'Your tooling estimate'));
    var dl = el('dl'); [['Drilling', A.type], ['Rig', A.rig], ['Depth', fmt(ft) + ' ft'], ['Hole diameter', hole(A.dia)], ['Bit', A.bit], ['Stabilization', A.stab], ['Drill collars', A.collar]].forEach(function (r) { dl.append(el('dt', '', r[0]), el('dd', '', r[1])); }); box.append(dl);
    var ul = el('ul');
    [rods + ' joints of drill rod, ' + joint + ' ft each (' + fmt(rods * joint) + ' ft of string)', '1 saver sub, threaded to your rig'].concat(extras()).forEach(function (t) { ul.append(el('li', '', t)); }); box.append(ul);
    var jl = el('p', 'qa-j', 'Rod length: '); [10, 20, 30].forEach(function (n) { var b = el('button', n === joint ? 'on' : '', n + ' ft'); b.type = 'button'; b.addEventListener('click', function () { joint = n; var old = card; estimate(); old.remove(); }); jl.append(b); }); box.append(jl);
    var band = C.pricePerFt && C.pricePerFt[A.type];
    box.append(el('p', 'qa-price', band ? 'Budget range: $' + fmt(band[0] * rods * joint) + ' to $' + fmt(band[1] * rods * joint) + ' for the rod string.' : 'Price: Matrix builds every string to order, so sales will confirm pricing, rod size and thread for your rig.'));
    if (line) { var a = el('a', '', 'See ' + line.n + ' tools'); a.href = line.u; box.append(a); }
    var go = el('button', 'qa-go', 'Send this to Matrix for pricing'); go.type = 'button';
    go.addEventListener('click', function () { var t = text(); if (field) { field.value = t; panel.hidden = true; launch.setAttribute('aria-expanded', 'false'); field.scrollIntoView({ block: 'center' }); var f = document.querySelector('.quote-form input[name=first]'); if (f) f.focus({ preventScroll: true }); } else { try { sessionStorage.setItem(KEY, t); } catch (_) {} location.href = C.home + '#contact'; } });
    var again = el('button', 'qa-again', 'Start over'); again.type = 'button'; again.addEventListener('click', start);
    var call = el('a', 'qa-call', 'Or call (931) 359-6564'); call.href = 'tel:+19313596564';
    box.append(go, again, call); card = say('bot', box);
  };
  var start = function () { A = {}; step = 0; joint = 20; log.textContent = ''; say('bot', 'Seven quick questions and I will put together a tooling estimate you can send to Matrix sales.'); ask(); };

  form.addEventListener('submit', function (e) { e.preventDefault(); answer(input.value); });
  var toggle = function (open) { panel.hidden = !open; launch.setAttribute('aria-expanded', String(open)); if (open) { if (step < 0) start(); else input.focus(); } else launch.focus(); };
  launch.addEventListener('click', function () { toggle(panel.hidden); });
  close.addEventListener('click', function () { toggle(false); });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
})();

// Quote form delivery. Set FORM_ENDPOINT to a form handler or CRM URL that accepts a POST with JSON.
// While it is empty, the form opens the visitor's own email app with the request filled in.
(function () {
  var FORM_ENDPOINT = '', MAILTO = 'sales@matrixdrillingproducts.com';
  document.querySelectorAll('.quote-form').forEach(function (f) {
    var note = document.createElement('p'); note.className = 'form-note'; note.setAttribute('role', 'status'); f.append(note);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var d = {}; new FormData(f).forEach(function (v, k) { d[k] = v; });
      if (FORM_ENDPOINT) {
        var b = f.querySelector('button[type=submit]'); b.disabled = true; note.textContent = 'Sending your request.';
        fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
          .then(function (r) { if (!r.ok) throw 0; f.reset(); note.textContent = 'Quote request sent. Matrix customer care will reply promptly.'; })
          .catch(function () { note.textContent = 'The request did not go through. Call (931) 359-6564 or email ' + MAILTO + '.'; })
          .then(function () { b.disabled = false; });
        return;
      }
      var body = 'Name: ' + d.first + ' ' + d.last + '\nCompany: ' + (d.company || '') + '\nPhone: ' + (d.phone || '') + '\nEmail: ' + d.email + '\n\n' + d.details;
      location.href = 'mailto:' + MAILTO + '?subject=' + encodeURIComponent('Quote request from ' + d.first + ' ' + d.last) + '&body=' + encodeURIComponent(body);
      note.textContent = 'Your email app should open with the request filled in. Press send there to finish. If nothing opens, email ' + MAILTO + ' or call (931) 359-6564.';
    });
  });
  // close the mobile menu after a choice
  document.querySelectorAll('.mnav a').forEach(function (a) { a.addEventListener('click', function () { a.closest('details').open = false; }); });
})();
