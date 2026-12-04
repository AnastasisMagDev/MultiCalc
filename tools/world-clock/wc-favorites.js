/* =====================================================================
   MODULE-13 · World Clock — wc-favorites.js
   Feature 01 · Favorite Cities (Global City Dashboard)

   The user builds a personal dashboard of cities. Each card shows, live:
     · city and country
     · local time (ticks every second) and date
     · UTC offset, with a DST badge when daylight saving is in force
     · the difference from the device's own time, and whether the city's
       calendar day is today / tomorrow / yesterday relative to the user
     · a day / dawn / dusk / night indicator computed from the REAL
       position of the Sun at the city's coordinates (wc-solar.js)
     · how far through its own local day the city is

   Offsets and DST are never stored: they are re-derived from the browser's
   IANA database every minute (the core does the maths), so a city that
   crosses a daylight-saving change while the app is open updates itself.

   Persistence: localStorage key `multicalc_worldclock_favorites`
   ({v:1, ids:[...]}). The `multicalc_` prefix means the .mcx Backup/Restore
   system includes it automatically. Ids are unique; duplicates are
   rejected. Order = array order; reordering is done in "Edit" mode with
   pin-to-top / move up / move down, animated (FLIP).
   ===================================================================== */
(function(){
  "use strict";

  var KEY = 'multicalc_worldclock_favorites';
  var QUICK = ['athens', 'london', 'new-york', 'tokyo', 'dubai', 'sydney'];

  var DICT = {
    el: { eyebrow:'ΠΡΟΣΩΠΙΚΟΣ ΠΙΝΑΚΑΣ ΩΡΑΣ · ΖΩΝΤΑΝΟ', title:'Αγαπημένες Πόλεις', add:'Προσθήκη πόλης',
          edit:'Επεξεργασία', done:'Τέλος', c1:'1 πόλη', cn:'{n} πόλεις',
          empty_t:'Φτιάξε τον δικό σου πίνακα ωρών', empty_p:'Πρόσθεσε τις πόλεις που σε ενδιαφέρουν και δες ζωντανά την ώρα, την ημερομηνία και αν εκεί είναι μέρα ή νύχτα.',
          quick:'Γρήγορη προσθήκη', same:'Ίδια ώρα', vs:'από εσένα', h:'ω', m:'λ',
          ahead:'{x} μπροστά από την ώρα της συσκευής σου', behind:'{x} πίσω από την ώρα της συσκευής σου', sametip:'Ίδια ώρα με τη συσκευή σου',
          day:'Ημέρα', dawn:'Αυγή', dusk:'Σούρουπο', night:'Νύχτα', suntip:'Ύψος Ήλιου: {e}° πάνω από τον ορίζοντα', suntip_neg:'Ύψος Ήλιου: {e}° κάτω από τον ορίζοντα',
          nosun:'Χωρίς συντεταγμένες', up:'Μετακίνηση πιο πάνω', down:'Μετακίνηση πιο κάτω', pin:'Καρφίτσωμα στην κορυφή', remove:'Αφαίρεση από τα αγαπημένα',
          dst:'DST', dsttip:'Θερινή ώρα σε ισχύ', today:'Σήμερα', tomorrow:'Αύριο', yesterday:'Χθες', dayprog:'Πρόοδος της τοπικής ημέρας' },
    en: { eyebrow:'PERSONAL TIME DASHBOARD · LIVE', title:'Favorite Cities', add:'Add city',
          edit:'Edit', done:'Done', c1:'1 city', cn:'{n} cities',
          empty_t:'Build your own world dashboard', empty_p:'Add the cities you care about and watch their time, date and whether it is day or night there, live.',
          quick:'Quick add', same:'Same time', vs:'vs you', h:'h', m:'m',
          ahead:'{x} ahead of your device time', behind:'{x} behind your device time', sametip:'Same time as your device',
          day:'Day', dawn:'Dawn', dusk:'Dusk', night:'Night', suntip:'Sun altitude: {e}° above the horizon', suntip_neg:'Sun altitude: {e}° below the horizon',
          nosun:'No coordinates', up:'Move up', down:'Move down', pin:'Pin to top', remove:'Remove from favorites',
          dst:'DST', dsttip:'Daylight saving time in effect', today:'Today', tomorrow:'Tomorrow', yesterday:'Yesterday', dayprog:'Progress of the local day' },
    es: { eyebrow:'PANEL HORARIO PERSONAL · EN VIVO', title:'Ciudades favoritas', add:'Añadir ciudad',
          edit:'Editar', done:'Listo', c1:'1 ciudad', cn:'{n} ciudades',
          empty_t:'Crea tu propio panel horario', empty_p:'Añade las ciudades que te interesan y mira en vivo su hora, su fecha y si allí es de día o de noche.',
          quick:'Añadir rápido', same:'Misma hora', vs:'vs. tú', h:'h', m:'min',
          ahead:'{x} por delante de la hora de tu dispositivo', behind:'{x} por detrás de la hora de tu dispositivo', sametip:'Misma hora que tu dispositivo',
          day:'Día', dawn:'Amanecer', dusk:'Atardecer', night:'Noche', suntip:'Altura del Sol: {e}° sobre el horizonte', suntip_neg:'Altura del Sol: {e}° bajo el horizonte',
          nosun:'Sin coordenadas', up:'Subir', down:'Bajar', pin:'Fijar arriba', remove:'Quitar de favoritos',
          dst:'DST', dsttip:'Horario de verano en vigor', today:'Hoy', tomorrow:'Mañana', yesterday:'Ayer', dayprog:'Progreso del día local' }
  };

  function svg(inner, w){ return '<svg viewBox="0 0 24 24" width="' + (w || 18) + '" height="' + (w || 18) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>'; }
  var ICON = {
    day:   svg('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>'),
    dawn:  svg('<path d="M3 18.5h18M7.5 18.5a4.5 4.5 0 0 1 9 0M12 4v6M9.3 6.7L12 4l2.7 2.7M4.6 13.4l1.4 1.1M19.4 13.4L18 14.5"/>'),
    dusk:  svg('<path d="M3 18.5h18M7.5 18.5a4.5 4.5 0 0 1 9 0M12 10V4M9.3 7.3L12 10l2.7-2.7M4.6 13.4l1.4 1.1M19.4 13.4L18 14.5"/>'),
    night: svg('<path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z"/>'),
    up:    svg('<polyline points="6 15 12 9 18 15"/>', 16),
    down:  svg('<polyline points="6 9 12 15 18 9"/>', 16),
    pin:   svg('<line x1="6" y1="4" x2="18" y2="4"/><polyline points="6 14 12 8 18 14"/><line x1="12" y1="8" x2="12" y2="20"/>', 16),
    close: svg('<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>', 16),
    edit:  svg('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><line x1="13.5" y1="6.5" x2="17.5" y2="10.5"/>', 16),
    done:  svg('<polyline points="5 12.5 10 17.5 19 7"/>', 16)
  };

  var core = null, catalog = null, L = function(k){ return k; };
  var panel, grid, emptyEl, countEl, editBtn, picker, headEl;
  var favIds = [], cards = {}, editing = false, memoryOnly = false;
  var fmtCache = {};

  function el(tag, cls){ var e = document.createElement(tag); if (cls) e.className = cls; return e; }

  /* ---------- storage ---------- */
  function load(){
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return [];
      var o = JSON.parse(raw), out = [];
      if (o && Array.isArray(o.ids)) o.ids.forEach(function(id){
        if (typeof id === 'string' && out.indexOf(id) === -1 && catalog.find(id) && catalog.find(id).id !== 'local') out.push(id);
      });
      return out;
    } catch(e){ return []; }
  }
  function save(){
    try { window.localStorage.setItem(KEY, JSON.stringify({ v: 1, ids: favIds })); }
    catch(e){ memoryOnly = true; }
  }

  /* ---------- small formatters ---------- */
  function dateFmt(lang){
    if (!fmtCache[lang]){
      try { fmtCache[lang] = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { weekday:'short', day:'numeric', month:'short', year:'numeric', timeZone:'UTC' }); }
      catch(e){ fmtCache[lang] = null; }
    }
    return fmtCache[lang];
  }
  function fmtDate(ms, off){
    var f = dateFmt(core.lang()), d = new Date(ms + off * 1000);
    if (f) return f.format(d);
    return d.getUTCFullYear() + '-' + core.pad(d.getUTCMonth() + 1, 2) + '-' + core.pad(d.getUTCDate(), 2);
  }
  function dayIndex(ms, off){ return Math.floor((ms + off * 1000) / 86400000); }
  function cap(s){ return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function relDay(n){
    if (n === 0) return L('today'); if (n === 1) return L('tomorrow'); if (n === -1) return L('yesterday');
    try {
      var r = new Intl.RelativeTimeFormat(core.lang() === 'en' ? 'en-GB' : core.lang(), { numeric: 'auto' });
      return cap(r.format(n, 'day'));
    } catch(e){ return (n > 0 ? '+' : '\u2212') + Math.abs(n) + ' d'; }
  }
  function fmtDiff(sec){
    if (!sec) return L('same');
    var a = Math.abs(sec), h = Math.floor(a / 3600), m = Math.round((a % 3600) / 60);
    if (m === 60){ h++; m = 0; }
    return (sec > 0 ? '+' : '\u2212') + (h ? h + L('h') : '') + (m ? (h ? ' ' : '') + m + L('m') : '');
  }
  function diffTip(sec){
    if (!sec) return L('sametip');
    var a = Math.abs(sec), h = Math.floor(a / 3600), m = Math.round((a % 3600) / 60);
    var x = (h ? h + ' ' + L('h') : '') + (m ? (h ? ' ' : '') + m + ' ' + L('m') : '');
    return L(sec > 0 ? 'ahead' : 'behind').replace('{x}', x);
  }
  function num1(x){
    var s = (Math.round(Math.abs(x) * 10) / 10).toFixed(1);
    return core.lang() === 'en' ? s : s.replace('.', ',');
  }

  /* ---------- cards ---------- */
  function buildCard(c){
    var card = { id: c.id, city: c, minute: null, off: 0, hm: '', ss: '', txt: {} };
    var a = el('article', 'wc-fav-card'); a.setAttribute('data-city', c.id);

    var top = el('div', 'wc-fav-top');
    var nm = el('div', 'wc-fav-name'); card.nameEl = el('b'); card.countryEl = el('span');
    nm.appendChild(card.nameEl); nm.appendChild(card.countryEl);
    card.sunEl = el('div', 'wc-fav-sun');
    card.sunIc = el('span', 'wc-fav-sun-ic'); card.sunLb = el('span', 'wc-fav-sun-lb');
    card.sunEl.appendChild(card.sunIc); card.sunEl.appendChild(card.sunLb);
    top.appendChild(nm); top.appendChild(card.sunEl);

    var tm = el('div', 'wc-fav-time');
    card.hmEl = el('span', 'wc-fav-hm'); card.ssEl = el('span', 'wc-fav-ss');
    tm.appendChild(card.hmEl); tm.appendChild(card.ssEl);

    card.dateEl = el('div', 'wc-fav-date');
    var bar = el('div', 'wc-fav-bar'); card.barEl = el('i'); bar.appendChild(card.barEl);
    bar.setAttribute('role', 'presentation');
    card.sparkEl = el('div', 'wc-fav-spark'); card.sparkEl.style.display = 'none';

    var meta = el('div', 'wc-fav-meta');
    card.offEl = el('span', 'wc-chip wc-chip-off');
    card.dstEl = el('span', 'wc-chip wc-chip-dst'); card.dstEl.style.display = 'none';
    card.dayEl = el('span', 'wc-chip wc-chip-day');
    card.diffEl = el('span', 'wc-chip wc-chip-diff');
    meta.appendChild(card.offEl); meta.appendChild(card.dstEl); meta.appendChild(card.dayEl); meta.appendChild(card.diffEl);

    var ctl = el('div', 'wc-fav-ctl');
    card.pinBtn = el('button', 'wc-fav-ib'); card.upBtn = el('button', 'wc-fav-ib');
    card.downBtn = el('button', 'wc-fav-ib'); card.rmBtn = el('button', 'wc-fav-ib wc-fav-ib-rm');
    card.pinBtn.innerHTML = ICON.pin; card.upBtn.innerHTML = ICON.up; card.downBtn.innerHTML = ICON.down; card.rmBtn.innerHTML = ICON.close;
    [card.pinBtn, card.upBtn, card.downBtn, card.rmBtn].forEach(function(b){ b.type = 'button'; ctl.appendChild(b); });
    card.pinBtn.addEventListener('click', function(){ moveTo(c.id, 0); });
    card.upBtn.addEventListener('click', function(){ moveBy(c.id, -1); });
    card.downBtn.addEventListener('click', function(){ moveBy(c.id, 1); });
    card.rmBtn.addEventListener('click', function(){ removeFav(c.id); });

    a.appendChild(top); a.appendChild(tm); a.appendChild(card.dateEl); a.appendChild(card.sparkEl); a.appendChild(bar); a.appendChild(meta); a.appendChild(ctl);
    card.el = a;
    labelCard(card);
    return card;
  }

  function labelCard(card){
    var c = card.city, lang = core.lang();
    card.nameEl.textContent = catalog.nameOf(c, lang);
    var cn = c.cc ? core.regionName(c.cc, lang) : '';
    card.countryEl.textContent = cn || c.zone;
    card.el.title = c.zone;
    card.pinBtn.setAttribute('aria-label', L('pin')); card.pinBtn.title = L('pin');
    card.upBtn.setAttribute('aria-label', L('up')); card.upBtn.title = L('up');
    card.downBtn.setAttribute('aria-label', L('down')); card.downBtn.title = L('down');
    card.rmBtn.setAttribute('aria-label', L('remove')); card.rmBtn.title = L('remove');
    card.dstEl.textContent = L('dst'); card.dstEl.title = L('dsttip');
    card.barEl.parentNode.title = L('dayprog'); card.sparkEl.title = L('dayprog');
    card.minute = null; card.txt = {};
  }

  function setText(card, key, el_, v){ if (card.txt[key] !== v){ card.txt[key] = v; el_.textContent = v; } }

  /* Sun height through the city's local day (every 30 min), with a dot for "now".
     Same Sun engine as the day/night badge: amber area = Sun above the horizon. */
  var SP = { W: 120, H: 34 };
  function renderSpark(card, ms, off){
    var c = card.city, S_ = window.WCSolar;
    var dayIdx = Math.floor((ms + off * 1000) / 86400000), key = c.id + ':' + dayIdx, start = dayIdx * 86400000 - off * 1000;
    if (card.sparkKey !== key){
      card.sparkKey = key; card.sparkPts = [];
      for (var i = 0; i <= 48; i++) card.sparkPts.push(S_.position(start + i * 1800000, c.lat, c.lon).elev);
    }
    var Y = function(e){ return 2 + (90 - Math.max(-30, Math.min(90, e))) / 120 * (SP.H - 4); }, X = function(i){ return (i / 48) * SP.W; };
    var yb = Y(S_.HORIZON), path = card.sparkPts.map(function(e, i){ return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(e).toFixed(1); }).join('');
    var nowE = S_.position(ms, c.lat, c.lon).elev, nx = ((ms - start) / 86400000 * SP.W);
    var s = '<svg viewBox="0 0 ' + SP.W + ' ' + SP.H + '" preserveAspectRatio="none" class="wc-fav-spark-svg" aria-hidden="true">' +
      '<defs><clipPath id="wcSpClip' + c.id.replace(/[^a-z0-9]/gi, '') + '"><rect x="0" y="0" width="' + SP.W + '" height="' + yb.toFixed(1) + '"/></clipPath></defs>' +
      '<line x1="0" y1="' + yb.toFixed(1) + '" x2="' + SP.W + '" y2="' + yb.toFixed(1) + '" class="wc-sp-base"/>' +
      [6, 12, 18].map(function(h){ return '<line x1="' + (h / 24 * SP.W) + '" y1="0" x2="' + (h / 24 * SP.W) + '" y2="' + SP.H + '" class="wc-sp-tick"/>'; }).join('') +
      '<path d="' + path + 'L' + SP.W + ' ' + yb.toFixed(1) + 'L0 ' + yb.toFixed(1) + 'Z" class="wc-sp-area" clip-path="url(#wcSpClip' + c.id.replace(/[^a-z0-9]/gi, '') + ')"/>' +
      '<path d="' + path + '" class="wc-sp-line"/>' +
      '<circle cx="' + nx.toFixed(1) + '" cy="' + Y(nowE).toFixed(1) + '" r="2.6" class="wc-sp-dot"/></svg>';
    card.sparkEl.innerHTML = s;
  }

  function refreshMeta(card, ms, minute){
    var c = card.city, off = core.offsetSec(c.zone, ms);
    card.minute = minute;
    if (off === null){ card.off = 0; setText(card, 'off', card.offEl, '?'); return; }
    card.off = off;
    setText(card, 'off', card.offEl, core.fmtOffset(off));
    var dst = core.isDST(c.zone, ms, off);
    if (card.dst !== dst){ card.dst = dst; card.dstEl.style.display = dst ? '' : 'none'; }

    var localOff = -new Date(ms).getTimezoneOffset() * 60;
    var dd = dayIndex(ms, off) - dayIndex(ms, localOff);
    setText(card, 'date', card.dateEl, fmtDate(ms, off));
    setText(card, 'day', card.dayEl, relDay(dd));
    card.dayEl.className = 'wc-chip wc-chip-day' + (dd > 0 ? ' is-next' : dd < 0 ? ' is-prev' : '');
    setText(card, 'diff', card.diffEl, fmtDiff(off - localOff));
    card.diffEl.title = diffTip(off - localOff);

    // share of the local day already elapsed
    var secOfDay = (((ms + off * 1000) % 86400000) + 86400000) % 86400000 / 1000;
    card.barEl.style.width = (secOfDay / 864).toFixed(2) + '%';
    var hasSun = c.lat !== null && c.lon !== null && !!window.WCSolar;
    card.sparkEl.style.display = hasSun ? '' : 'none'; card.barEl.parentNode.style.display = hasSun ? 'none' : '';
    if (hasSun) renderSpark(card, ms, off);

    // day / night from the real Sun
    var name = 'none';
    if (c.lat !== null && c.lon !== null && window.WCSolar){
      var ph = window.WCSolar.phase(ms, c.lat, c.lon);
      name = ph.name;
      var e = num1(ph.elev);
      var tip = L(ph.elev >= 0 ? 'suntip' : 'suntip_neg').replace('{e}', e);
      card.sunEl.title = tip;
      setText(card, 'sunlb', card.sunLb, L(name));
      if (card.sunName !== name){ card.sunIc.innerHTML = ICON[name]; }
    } else {
      card.sunEl.title = L('nosun');
      setText(card, 'sunlb', card.sunLb, '\u2014');
      if (card.sunName !== 'none') card.sunIc.innerHTML = '';
    }
    if (card.sunName !== name){
      card.sunName = name;
      card.el.className = card.el.className.replace(/\bis-(day|dawn|dusk|night|none)\b/g, '').replace(/\s+/g, ' ').trim() + ' is-' + name;
    }
  }

  function tickCard(card, ms){
    var minute = Math.floor(ms / 60000);
    if (card.minute !== minute) refreshMeta(card, ms, minute);
    var t = new Date(ms + card.off * 1000);
    var hm = core.pad(t.getUTCHours(), 2) + ':' + core.pad(t.getUTCMinutes(), 2);
    var ss = ':' + core.pad(t.getUTCSeconds(), 2);
    if (card.hm !== hm){ card.hm = hm; card.hmEl.textContent = hm; }
    if (card.ss !== ss){ card.ss = ss; card.ssEl.textContent = ss; }
  }

  /* ---------- list management ---------- */
  function updateChrome(){
    var n = favIds.length;
    countEl.textContent = n === 1 ? L('c1') : L('cn').replace('{n}', n);
    emptyEl.style.display = n ? 'none' : '';
    grid.style.display = n ? '' : 'none';
    editBtn.style.display = n ? '' : 'none';
    if (!n && editing) setEditing(false);
    favIds.forEach(function(id, i){
      var cd = cards[id]; if (!cd) return;
      cd.pinBtn.disabled = cd.upBtn.disabled = (i === 0);
      cd.downBtn.disabled = (i === favIds.length - 1);
    });
  }

  function measure(){
    var m = {};
    favIds.forEach(function(id){ var cd = cards[id]; if (cd && cd.el.getBoundingClientRect){ var r = cd.el.getBoundingClientRect(); m[id] = { x: r.left, y: r.top }; } });
    return m;
  }
  function reducedMotion(){ try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } }
  function play(first){
    if (reducedMotion()) return;
    favIds.forEach(function(id){
      var cd = cards[id]; if (!cd || !first[id] || !cd.el.animate || !cd.el.getBoundingClientRect) return;
      var r = cd.el.getBoundingClientRect(), dx = first[id].x - r.left, dy = first[id].y - r.top;
      if (!dx && !dy) return;
      cd.el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }
  function applyOrder(){ favIds.forEach(function(id){ if (cards[id]) grid.appendChild(cards[id].el); }); }

  function reorder(mutator){
    var first = measure();
    mutator(); save(); applyOrder(); updateChrome(); play(first);
  }
  function moveBy(id, delta){
    var i = favIds.indexOf(id), j = i + delta;
    if (i < 0 || j < 0 || j >= favIds.length) return;
    reorder(function(){ favIds.splice(i, 1); favIds.splice(j, 0, id); });
  }
  function moveTo(id, pos){
    var i = favIds.indexOf(id);
    if (i < 0 || i === pos) return;
    reorder(function(){ favIds.splice(i, 1); favIds.splice(pos, 0, id); });
  }

  function addFav(c, animate){
    if (!c || c.isLocal || favIds.indexOf(c.id) !== -1) return false; // no duplicates
    favIds.push(c.id);
    var card = cards[c.id] = buildCard(c);
    if (animate !== false) card.el.className += ' wc-card-in';
    grid.appendChild(card.el);
    tickCard(card, core.nowMs());
    save(); updateChrome();
    if (picker) picker.syncSelection();
    return true;
  }
  function removeFav(id){
    var i = favIds.indexOf(id);
    if (i < 0) return false;
    favIds.splice(i, 1);
    var card = cards[id]; delete cards[id];
    save();
    if (card){
      var el_ = card.el;
      if (reducedMotion()){ if (el_.parentNode) el_.parentNode.removeChild(el_); }
      else { el_.className += ' wc-card-out'; setTimeout(function(){ if (el_.parentNode) el_.parentNode.removeChild(el_); }, 230); }
    }
    updateChrome();
    if (picker) picker.syncSelection();
    return true;
  }
  function toggleFav(c){
    if (favIds.indexOf(c.id) !== -1){ removeFav(c.id); return false; }
    return addFav(c);
  }

  function setEditing(on){
    editing = !!on;
    var cls = panel.className.replace(/\bis-editing\b/g, '').replace(/\s+/g, ' ').trim();
    panel.className = editing ? cls + ' is-editing' : cls;
    editBtn.innerHTML = (editing ? ICON.done : ICON.edit) + '<span>' + (editing ? L('done') : L('edit')) + '</span>';
    editBtn.setAttribute('aria-pressed', editing ? 'true' : 'false');
  }

  /* ---------- build / language ---------- */
  function build(){
    panel.innerHTML = '';
    headEl = el('div', 'wc-eyebrow');
    var dot = el('span', 'wc-dot'); headEl.appendChild(dot);
    headEl._lbl = el('span'); headEl.appendChild(headEl._lbl);
    var title = el('h2', 'section-title'); title.id = 'wc-fav-title';
    panel.setAttribute('aria-labelledby', 'wc-fav-title');
    panel._title = title;

    var bar = el('div', 'wc-fav-bar-row');
    var pickMount = el('div', 'wc-fav-pickmount');
    editBtn = el('button', 'wc-btn wc-btn-ghost'); editBtn.type = 'button';
    editBtn.addEventListener('click', function(){ setEditing(!editing); });
    countEl = el('span', 'wc-fav-count');
    bar.appendChild(pickMount); bar.appendChild(editBtn); bar.appendChild(countEl);

    grid = el('div', 'wc-fav-grid');
    emptyEl = el('div', 'wc-fav-empty');
    emptyEl._t = el('b'); emptyEl._p = el('p'); emptyEl._q = el('div', 'wc-fav-quick'); emptyEl._chips = el('div', 'wc-fav-quick-chips');
    emptyEl.appendChild(emptyEl._t); emptyEl.appendChild(emptyEl._p); emptyEl.appendChild(emptyEl._q); emptyEl.appendChild(emptyEl._chips);

    panel.appendChild(headEl); panel.appendChild(title); panel.appendChild(bar); panel.appendChild(grid); panel.appendChild(emptyEl);

    picker = window.WCPicker.create({
      core: core, catalog: catalog, mount: pickMount, mode: 'toggle',
      buttonText: function(){ return L('add'); },
      isSelected: function(id){ return favIds.indexOf(id) !== -1; },
      onToggle: function(c){ return toggleFav(c); }
    });
    panel._pickMount = pickMount;
  }

  function labelAll(){
    headEl._lbl.textContent = L('eyebrow');
    panel._title.textContent = L('title');
    emptyEl._t.textContent = L('empty_t'); emptyEl._p.textContent = L('empty_p'); emptyEl._q.textContent = L('quick');
    emptyEl._chips.innerHTML = '';
    QUICK.forEach(function(id){
      var c = catalog.find(id); if (!c) return;
      var b = el('button', 'wc-chip wc-chip-quick'); b.type = 'button'; b.textContent = catalog.nameOf(c, core.lang());
      b.addEventListener('click', function(){ addFav(c); });
      emptyEl._chips.appendChild(b);
    });
    setEditing(editing);
    Object.keys(cards).forEach(function(id){ labelCard(cards[id]); tickCard(cards[id], core.nowMs()); });
    if (picker) picker.refreshLang();
    updateChrome();
  }

  function init(coreApi, panelEl){
    core = coreApi; panel = panelEl;
    catalog = window.WCCities.build(core);
    core.catalog = catalog;
    L = function(k){ var d = DICT[core.lang()] || DICT.en; return d[k] === undefined ? k : d[k]; };
    panel.className = (panel.className + ' wc-fav').trim();
    build();
    favIds = load();
    favIds.forEach(function(id, i){
      var card = cards[id] = buildCard(catalog.find(id));
      card.el.className += ' wc-card-in'; card.el.style.animationDelay = (i * 45) + 'ms';
      grid.appendChild(card.el);
    });
    labelAll();
    core.onSecond(function(ms){ favIds.forEach(function(id){ if (cards[id]) tickCard(cards[id], ms); }); });
    core.onLang(function(){ catalogLangChanged(); });
    panel.hidden = false;
  }
  function catalogLangChanged(){ labelAll(); }

  window.WCFavorites = {
    init: init,
    getIds: function(){ return favIds.slice(); },
    /* test hooks (also handy for other World Clock features) */
    _add: function(id){ return addFav(catalog.find(id)); },
    _remove: removeFav, _moveBy: moveBy, _moveTo: moveTo, _toggle: function(id){ return toggleFav(catalog.find(id)); },
    _KEY: KEY
  };
})();
