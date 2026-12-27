// The page's own words (menus, buttons) in its language: _data/i18n/<code>.json, put on the page by _layouts/base.html
var T = window.PHMN_T || {};

// Language: a click in the picker is remembered; a visitor whose phone speaks another language the page exists in gets one
// line at the top with a link to it (never a forced redirect). Closing the line or picking a language ends it.
(function () {
  var P = window.PHMN_L, KEY = 'phmn-lang';
  if (!P) return;
  function keep(code) { try { localStorage.setItem(KEY, code); } catch (e) {} }
  document.querySelectorAll('a[data-lang]').forEach(function (a) { a.addEventListener('click', function () { keep(a.dataset.lang); }); });
  var picked = null;
  try { picked = localStorage.getItem(KEY); } catch (e) {}
  if (picked) return;
  function code(tag) {
    tag = tag.toLowerCase();
    if (tag.indexOf('zh') === 0) return /hant|tw|hk|mo/.test(tag) ? 'zh-tw' : 'zh-cn';
    return tag.split('-')[0].replace(/^in$/, 'id');
  }
  var want = null, list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
  for (var i = 0; i < list.length && !want; i++) { var c = code(list[i]); if (P.alts.indexOf(c) >= 0) want = c; }
  var bar = document.querySelector('.lang-hint');
  if (!want || want === P.code || !P.hints[want] || !bar) return;
  var a = document.createElement('a'), x = document.createElement('button');
  a.href = (want === 'en' ? '' : '/' + want) + P.bare; a.lang = want; a.textContent = P.hints[want];
  a.addEventListener('click', function () { keep(want); });
  x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', T.close);
  x.addEventListener('click', function () { keep(P.code); bar.hidden = true; });
  bar.appendChild(a); bar.appendChild(x); bar.hidden = false;
})();

// Header: dropdowns (hover on desktop, tap anywhere) and the phone menu
(function () {
  var dds = document.querySelectorAll('.dd');
  function closeAll(except) {
    dds.forEach(function (dd) {
      if (dd === except) return;
      dd.classList.remove('open');
      dd.querySelector('.dd-btn').setAttribute('aria-expanded', 'false');
    });
  }
  dds.forEach(function (dd) {
    var btn = dd.querySelector('.dd-btn');
    var timer;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !dd.classList.contains('open');
      closeAll(dd);
      if (mnav && !mnav.hidden) setMenu(false);
      dd.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
    dd.addEventListener('mouseenter', function () {
      if (!window.matchMedia('(hover: hover)').matches) return;
      clearTimeout(timer); closeAll(dd);
      dd.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
    });
    dd.addEventListener('mouseleave', function () {
      if (!window.matchMedia('(hover: hover)').matches) return;
      timer = setTimeout(function () { dd.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }, 160);
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.dd')) closeAll(); });

  var burger = document.querySelector('.burger');
  var mnav = document.getElementById('mnav');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? T.close_menu : T.open_menu);
    mnav.hidden = !open;
    document.body.classList.toggle('menu-open', open);
  }
  if (burger && mnav) {
    burger.addEventListener('click', function () { setMenu(mnav.hidden); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900 && !mnav.hidden) setMenu(false); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeAll();
    if (mnav && !mnav.hidden) { setMenu(false); burger.focus(); }
  });
})();

// Game page trailer: muted autoplay loop while on screen; the button turns sound on and off
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.phone').forEach(function (phone) {
    var v = phone.querySelector('video.trailer');
    var btn = phone.querySelector('.sound');
    if (!v) return;
    if ('IntersectionObserver' in window && !reduce) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
      }, { threshold: 0.35 }).observe(v);
    } else {
      v.controls = true;
    }
    if (btn) btn.addEventListener('click', function () {
      v.muted = !v.muted;
      if (!v.muted) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      btn.textContent = v.muted ? '🔇' : '🔊';
      btn.setAttribute('aria-label', v.muted ? T.sound_on : T.sound_off);
    });
  });
})();

// Game page video picker: swaps the trailer in the phone frame (keeps sound on or off as it was)
(function () {
  document.querySelectorAll('.player').forEach(function (pl) {
    var v = pl.querySelector('video.trailer');
    var tabs = pl.querySelectorAll('.vtab');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        if (t.classList.contains('on')) return;
        tabs.forEach(function (o) { o.classList.toggle('on', o === t); o.setAttribute('aria-pressed', String(o === t)); });
        v.poster = t.dataset.poster; v.src = t.dataset.src;
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      });
    });
  });
})();

// Tablet showcase: thumbnails and arrows pick the big screen
(function () {
  document.querySelectorAll('.tablet-show').forEach(function (box) {
    var main = box.querySelector('.tablet-main'), img = main.querySelector('img');
    var thumbs = Array.prototype.slice.call(box.querySelectorAll('.tthumb')), at = 0;
    function show(i) {
      at = (i + thumbs.length) % thumbs.length;
      var t = thumbs[at];
      thumbs.forEach(function (o) { o.classList.toggle('on', o === t); o.setAttribute('aria-pressed', String(o === t)); });
      img.src = t.dataset.full; img.alt = T.on_tablet.replace('{screen}', t.dataset.alt);
      main.href = t.dataset.full; main.dataset.alt = t.dataset.alt;
    }
    thumbs.forEach(function (t, i) { t.addEventListener('click', function () { show(i); }); });
    box.querySelector('.tnav.prev').addEventListener('click', function () { show(at - 1); });
    box.querySelector('.tnav.next').addEventListener('click', function () { show(at + 1); });
    box._items = function () { return thumbs.map(function (t) { return { src: t.dataset.full, alt: t.dataset.alt }; }); };
    box._at = function () { return at; };
  });
})();

// Screen viewer: tap a screen to see the whole of it, then step through its set (arrows, keys, swipe)
(function () {
  var groups = document.querySelectorAll('[data-lb]');
  if (!groups.length) return;
  var lb = document.createElement('div');
  lb.className = 'lb'; lb.hidden = true;
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', T.viewer);
  lb.innerHTML = '<img alt=""><p></p><button class="lb-x" type="button">✕</button><button class="lb-prev" type="button">‹</button><button class="lb-next" type="button">›</button>';
  lb.querySelector('.lb-x').setAttribute('aria-label', T.close);
  lb.querySelector('.lb-prev').setAttribute('aria-label', T.prev);
  lb.querySelector('.lb-next').setAttribute('aria-label', T.next);
  document.body.appendChild(lb);
  var img = lb.querySelector('img'), cap = lb.querySelector('p'), items = [], at = 0, back = null;
  function show(i) { at = (i + items.length) % items.length; img.src = items[at].src; img.alt = items[at].alt; cap.textContent = items[at].alt + '  (' + (at + 1) + '/' + items.length + ')'; }
  function open(list, i, from) { items = list; back = from; show(i); lb.hidden = false; document.body.classList.add('lb-open'); lb.querySelector('.lb-x').focus(); }
  function close() { lb.hidden = true; document.body.classList.remove('lb-open'); img.removeAttribute('src'); if (back) back.focus(); }
  groups.forEach(function (g) {
    g.addEventListener('click', function (e) {
      var a = e.target.closest('[data-lb-item]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (g._items) return open(g._items(), g._at(), a);
      var all = Array.prototype.slice.call(g.querySelectorAll('[data-lb-item]'));
      open(all.map(function (x) { return { src: x.getAttribute('href'), alt: x.dataset.alt }; }), all.indexOf(a), a);
    });
  });
  lb.querySelector('.lb-x').addEventListener('click', close);
  lb.querySelector('.lb-prev').addEventListener('click', function () { show(at - 1); });
  lb.querySelector('.lb-next').addEventListener('click', function () { show(at + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(at - 1);
    else if (e.key === 'ArrowRight') show(at + 1);
  });
  var x0 = null;
  lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1));
  });
})();

// The visit so far, in this tab (sessionStorage: no cookie, gone when the tab closes): where it came from, the labelled
// link it came by, the pages seen and when, the trailer played, the links tapped. A tab quiet for 30 minutes starts a new
// visit. It is sent to our own server (window.PHMN_VISITS; never from the owner's browser, ?me=1) as a page opens, as it is
// left and with a tapped link, under a random number that belongs to this one visit, so its steps stay together.
(function () {
  var KEY = 'phmnVisit', MAX = 20, now = Date.now(), v = null;
  try { v = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!v || !v.t || !v.id || now - (v.last || v.t) > 30 * 60 * 1000) {
    var q = new URLSearchParams(location.search), from = '';
    try { var r = document.referrer ? new URL(document.referrer) : null; if (r && r.host !== location.host) from = r.host; } catch (e) {}
    var u = function (k) { return (q.get('utm_' + k) || '').slice(0, 60); };
    var id = '';
    try { crypto.getRandomValues(new Uint8Array(8)).forEach(function (b) { id += (b + 256).toString(16).slice(1); }); } catch (e) {}
    v = { id: id, t: now, from: from, utm: { source: u('source'), medium: u('medium'), campaign: u('campaign'), content: u('content') }, steps: [] };
  }
  var secs = function () { return Math.round((Date.now() - v.t) / 1000); };
  var save = function () { v.last = Date.now(); try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  var step = function (what) {
    if (v.steps.length >= (what ? MAX : MAX - 5)) return; // room kept for the taps
    var st = { p: location.pathname, s: secs() };
    if (what) st.e = what;
    v.steps.push(st);
    save();
  };
  var send = function () {
    if (!window.PHMN_VISITS || window.PHMN_ME || !v.id || navigator.webdriver || !navigator.sendBeacon) return;
    try {
      navigator.sendBeacon(window.PHMN_VISITS, JSON.stringify({ id: v.id, lang: (navigator.language || '').slice(0, 12), from: v.from, utm: v.utm, steps: v.steps, secs: secs() }));
    } catch (e) {}
  };
  step();
  save();
  send();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { save(); send(); } });
  var played = false;
  document.addEventListener('play', function (e) {
    if (played || !e.target || e.target.tagName !== 'VIDEO') return;
    played = true;
    step('video');
  }, true);
  // A tapped link that leaves the site: a store button with its game, a beta step, else the site it leads to. Runs after the
  // store buttons' own listener below, so a store tap carries the visit up to it
  function leads(a) {
    if (a.dataset.store) return a.dataset.store + ':' + ((a.closest('[data-game]') || { dataset: {} }).dataset.game || '');
    if (!/^https?:$/.test(a.protocol) || a.host === location.host) return '';
    if (a.host === 'testflight.apple.com') return 'testflight';
    if (a.host === 'groups.google.com') return 'testergroup';
    if (a.host === 'play.google.com' && a.pathname.indexOf('/apps/testing/') === 0) return 'tester';
    return a.host.replace(/^www\./, '').slice(0, 50);
  }
  window.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'), to = a ? leads(a) : '';
    if (to) { step('go:' + to); send(); }
  });

  window.PHMN_VISIT = { get: function () { return { from: v.from, utm: v.utm, steps: v.steps, secs: secs() }; } };
})();

// Store buttons: each tap goes to its game's server (never in the owner's browser, ?me=1) with the visit above, the page
// and the browser's language; the server adds the country and the kind of phone, and keeps nothing that names the
// person (no address, no id). Then the store opens as usual.
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-store]');
    var box = a && a.closest('[data-taps]');
    if (!box || !navigator.sendBeacon || window.PHMN_ME) return;
    var visit = window.PHMN_VISIT ? window.PHMN_VISIT.get() : {};
    try {
      navigator.sendBeacon(box.dataset.taps, JSON.stringify({ store: a.dataset.store, page: location.pathname, lang: (navigator.language || '').slice(0, 12),
        from: visit.from || '', utm: visit.utm || {}, steps: visit.steps || [], secs: visit.secs || 0 }));
    } catch (err) {}
  });
})();
