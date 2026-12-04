/* =====================================================================
   MODULE-13 · World Clock — wc-converter.js
   Feature 02 · Time Zone Converter

   Converts a wall-clock date + time in one city's time zone to the
   corresponding date + time in another city's time zone, for ANY zone
   in the browser's IANA database (not only favorites).

   Correctness rules this file is built around:
   · No fixed offsets anywhere. Every UTC offset is asked of the IANA
     database for the exact instant in question (core.offsetSec), so the
     result is right for any date, past or future, DST or not.
   · A wall-clock time is not always a single instant. Around a clock
     change it can NOT EXIST (spring forward) or happen TWICE (fall back).
     resolveLocal() finds every instant that really has that wall time by
     testing the candidate offsets; the UI then explains the situation and
     lets the user choose, instead of silently picking one.
   · The destination's own wall time can also fall in a repeated hour; that
     is detected and labelled (1st / 2nd occurrence).
   · Inputs are parsed from their year / month / day / hour / minute
     fields, never through Date string parsing (which would read
     "YYYY-MM-DD" as UTC and be off by a day west of Greenwich).
   Dates 1970–2100 are supported: tzdata is authoritative since 1970, and
   future dates assume today's rules.

   The conversion logic (resolveLocal / convert / parseInputs) is pure and
   exported as WCConverter.logic so it can be tested without a DOM.
   ===================================================================== */
(function(){
  "use strict";

  var KEY = 'multicalc_worldclock_converter';
  var MIN_Y = 1970, MAX_Y = 2100;

  /* ===================== pure logic ===================== */

  function fieldsOf(utc, off){
    var d = new Date(utc + off * 1000);
    return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() };
  }
  function naiveOf(f){ return Date.UTC(f.y, f.mo - 1, f.d, f.h, f.mi, f.s); }
  function dayIdx(f){ return Math.floor(Date.UTC(f.y, f.mo - 1, f.d) / 86400000); }

  function parseInputs(dateStr, timeStr){
    var dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || ''), tm = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeStr || '');
    if (!dm || !tm) return { ok: false, reason: 'empty' };
    var f = { y: +dm[1], mo: +dm[2], d: +dm[3], h: +tm[1], mi: +tm[2], s: tm[3] ? +tm[3] : 0 };
    var chk = new Date(Date.UTC(f.y, f.mo - 1, f.d, f.h, f.mi, f.s));
    if (chk.getUTCFullYear() !== f.y || chk.getUTCMonth() !== f.mo - 1 || chk.getUTCDate() !== f.d || f.h > 23 || f.mi > 59 || f.s > 59)
      return { ok: false, reason: 'bad' };
    if (f.y < MIN_Y || f.y > MAX_Y) return { ok: false, reason: 'range' };
    return { ok: true, f: f };
  }

  /* First instant at which the zone's offset differs from its offset at `lo`.
     Requires offset(lo) !== offset(hi). Resolution: 1 ms. */
  function findTransition(core, zone, lo, hi){
    var oa = core.offsetSec(zone, lo);
    if (oa === null || oa === core.offsetSec(zone, hi)) return null;
    var a = lo, b = hi;
    while (b - a > 1){
      var m = Math.floor((a + b) / 2);
      if (core.offsetSec(zone, m) === oa) a = m; else b = m;
    }
    return { utc: b, before: oa, after: core.offsetSec(zone, b) };
  }

  /* Every instant whose wall-clock reading in `zone` equals the fields `f`.
     status: 'ok' (exactly one) | 'overlap' (two: the clock repeats) |
             'gap' (none: the clock skips it) | 'error' (unknown zone)
     options[0] is always the default interpretation:
       ok       the only instant
       overlap  the 1st occurrence (earlier instant)
       gap      "forward": wall time interpreted with the offset in force
                before the jump, which lands after the jump (what JS Temporal
                calls "compatible"); options[1] is "back" (offset after the jump). */
  function resolveLocal(core, zone, f){
    var naive = naiveOf(f), offs = [], k, o;
    for (k = -4; k <= 4; k++){
      o = core.offsetSec(zone, naive + k * 6 * 3600000);
      if (o === null) return { status: 'error', naive: naive, options: [], transition: null };
      if (offs.indexOf(o) === -1) offs.push(o);
    }
    var cands = [];
    offs.forEach(function(off){
      var t = naive - off * 1000;
      if (core.offsetSec(zone, t) === off && cands.indexOf(t) === -1) cands.push(t);
    });
    cands.sort(function(a, b){ return a - b; });
    var lo = naive - 86400000, hi = naive + 86400000;
    if (cands.length === 1) return { status: 'ok', naive: naive, options: [{ utc: cands[0], kind: 'exact' }], transition: null };
    if (cands.length >= 2){
      return { status: 'overlap', naive: naive, transition: findTransition(core, zone, lo, hi),
               options: cands.map(function(t, i){ return { utc: t, kind: i === 0 ? 'first' : 'second' }; }) };
    }
    var o1 = core.offsetSec(zone, lo), o2 = core.offsetSec(zone, hi);
    return { status: 'gap', naive: naive, transition: findTransition(core, zone, lo, hi),
             options: [{ utc: naive - o1 * 1000, kind: 'forward' }, { utc: naive - o2 * 1000, kind: 'back' }] };
  }

  function describe(core, srcZone, dstZone, utc){
    var so = core.offsetSec(srcZone, utc), dof = core.offsetSec(dstZone, utc);
    return { utc: utc, srcOff: so, dstOff: dof, srcF: fieldsOf(utc, so), dstF: fieldsOf(utc, dof) };
  }

  function convert(core, srcZone, dstZone, f, choice){
    var r = resolveLocal(core, srcZone, f);
    if (r.status === 'error') return { status: 'error' };
    var ci = Math.max(0, Math.min(choice || 0, r.options.length - 1));
    var opts = r.options.map(function(o){ var d = describe(core, srcZone, dstZone, o.utc); d.kind = o.kind; return d; });
    var cur = opts[ci];
    // does the destination wall time itself repeat?
    var dr = resolveLocal(core, dstZone, cur.dstF), occ = null;
    if (dr.status === 'overlap'){
      for (var i = 0; i < dr.options.length; i++) if (dr.options[i].utc === cur.utc) occ = i + 1;
    }
    return {
      status: r.status, resolution: r, choice: ci, options: opts, utc: cur.utc,
      src: { zone: srcZone, off: cur.srcOff, f: cur.srcF, dst: core.isDST(srcZone, cur.utc, cur.srcOff) },
      dst: { zone: dstZone, off: cur.dstOff, f: cur.dstF, dst: core.isDST(dstZone, cur.utc, cur.dstOff), ambiguous: dr.status === 'overlap', occurrence: occ, transition: dr.status === 'overlap' ? dr.transition : null },
      diffSec: cur.dstOff - cur.srcOff,
      dayDiff: dayIdx(cur.dstF) - dayIdx(cur.srcF)
    };
  }

  /* ===================== UI ===================== */

  var DICT = {
    el: { eyebrow:'ΜΕΤΑΤΡΟΠΗ ΩΡΑΣ · IANA', title:'Μετατροπέας Ζωνών Ώρας', from:'ΑΠΟ', to:'ΠΡΟΣ', date:'Ημερομηνία', time:'Ώρα', now:'Τώρα',
          swap:'Αντιμετάθεση πόλεων', convert:'Μετατροπή', reset:'Επαναφορά',
          hint:'Διάλεξε ημερομηνία και ώρα για να δεις τη μετατροπή.', bad:'Η ημερομηνία ή η ώρα δεν είναι έγκυρη.', range:'Υποστηρίζονται ημερομηνίες από το 1970 έως το 2100.',
          same:'Ίδια ημέρα', next:'Επόμενη ημέρα', prev:'Προηγούμενη ημέρα', nextn:'{n} ημέρες μετά', prevn:'{n} ημέρες πριν',
          k_src:'Αφετηρία', k_dst:'Προορισμός', k_diff:'Διαφορά ώρας', k_utc:'Στιγμή σε UTC', dst:'DST', dsttip:'Θερινή ώρα σε ισχύ',
          d_same:'Προορισμός ({dst}) και αφετηρία ({src}) έχουν την ίδια ώρα εκείνη τη στιγμή.',
          d_ahead:'Προορισμός ({dst}): {x} μπροστά από την αφετηρία ({src}), με τους κανόνες της συγκεκριμένης ημερομηνίας.',
          d_behind:'Προορισμός ({dst}): {x} πίσω από την αφετηρία ({src}), με τους κανόνες της συγκεκριμένης ημερομηνίας.',
          h1:'ώρα', hn:'ώρες', m1:'λεπτό', mn:'λεπτά',
          gap_t:'Αυτή η ώρα δεν υπάρχει', gap_p:'Στις {date} ({city}) το ρολόι προχωρά από {from} σε {to} λόγω αλλαγής ώρας, οπότε η ώρα {wall} δεν υπάρχει.',
          gap_c:'Διάλεξε πώς να ερμηνευτεί:', gap_fwd:'Μετά το άλμα (προεπιλογή)', gap_back:'Πριν το άλμα',
          ov_t:'Αυτή η ώρα εμφανίζεται δύο φορές', ov_p:'Στις {date} ({city}) το ρολόι γυρίζει πίσω από {from} σε {to}, οπότε η ώρα {wall} συμβαίνει δύο φορές, κάθε φορά με διαφορετικό UTC offset.',
          ov_c:'Διάλεξε ποια φορά εννοείς:', ov_1:'1η φορά', ov_2:'2η φορά',
          amb:'Η τοπική ώρα του προορισμού ({wall}) εμφανίζεται δύο φορές εκείνη την ημέρα. Εδώ είναι η {occ} φορά (UTC offset {off}).', occ1:'1η', occ2:'2η',
          tl_cap:'Οι δύο τοπικές ημέρες στον ίδιο άξονα UTC (±12 ώρες γύρω από τη στιγμή). Χρώμα = ύψος του Ήλιου: μέρα, λυκόφως, νύχτα.', tl_none:'χωρίς συντεταγμένες',
          foot:'Οι κανόνες ώρας προέρχονται από τη βάση IANA του browser σου. Για μελλοντικές ημερομηνίες ισχύουν οι σημερινοί κανόνες· οι κυβερνήσεις μπορεί να τους αλλάξουν.' },
    en: { eyebrow:'TIME CONVERSION · IANA', title:'Time Zone Converter', from:'FROM', to:'TO', date:'Date', time:'Time', now:'Now',
          swap:'Swap cities', convert:'Convert', reset:'Reset',
          hint:'Pick a date and time to see the conversion.', bad:'The date or time is not valid.', range:'Dates from 1970 to 2100 are supported.',
          same:'Same day', next:'Next day', prev:'Previous day', nextn:'{n} days later', prevn:'{n} days earlier',
          k_src:'Source', k_dst:'Destination', k_diff:'Time difference', k_utc:'Instant in UTC', dst:'DST', dsttip:'Daylight saving time in effect',
          d_same:'Destination ({dst}) and source ({src}) show the same time at that instant.',
          d_ahead:'Destination ({dst}): {x} ahead of the source ({src}), using the rules for that exact date.',
          d_behind:'Destination ({dst}): {x} behind the source ({src}), using the rules for that exact date.',
          h1:'hour', hn:'hours', m1:'minute', mn:'minutes',
          gap_t:'This time does not exist', gap_p:'On {date} ({city}) the clock jumps from {from} to {to} for a clock change, so {wall} does not exist.',
          gap_c:'Choose how to interpret it:', gap_fwd:'After the jump (default)', gap_back:'Before the jump',
          ov_t:'This time happens twice', ov_p:'On {date} ({city}) the clock goes back from {from} to {to}, so {wall} happens twice, each time with a different UTC offset.',
          ov_c:'Choose which one you mean:', ov_1:'1st time', ov_2:'2nd time',
          amb:'The destination local time ({wall}) happens twice that day. This is the {occ} occurrence (UTC offset {off}).', occ1:'1st', occ2:'2nd',
          tl_cap:'Both local days on one UTC axis (±12 hours around the moment). Colour = Sun height: day, twilight, night.', tl_none:'no coordinates',
          foot:'Time rules come from your browser\'s IANA database. For future dates today\'s rules are assumed; governments may change them.' },
    es: { eyebrow:'CONVERSIÓN HORARIA · IANA', title:'Conversor de zonas horarias', from:'DE', to:'A', date:'Fecha', time:'Hora', now:'Ahora',
          swap:'Intercambiar ciudades', convert:'Convertir', reset:'Restablecer',
          hint:'Elige una fecha y una hora para ver la conversión.', bad:'La fecha o la hora no es válida.', range:'Se admiten fechas de 1970 a 2100.',
          same:'Mismo día', next:'Día siguiente', prev:'Día anterior', nextn:'{n} días después', prevn:'{n} días antes',
          k_src:'Origen', k_dst:'Destino', k_diff:'Diferencia horaria', k_utc:'Instante en UTC', dst:'DST', dsttip:'Horario de verano en vigor',
          d_same:'El destino ({dst}) y el origen ({src}) marcan la misma hora en ese instante.',
          d_ahead:'Destino ({dst}): {x} por delante del origen ({src}), con las reglas de esa fecha exacta.',
          d_behind:'Destino ({dst}): {x} por detrás del origen ({src}), con las reglas de esa fecha exacta.',
          h1:'hora', hn:'horas', m1:'minuto', mn:'minutos',
          gap_t:'Esta hora no existe', gap_p:'El {date} ({city}) el reloj salta de {from} a {to} por un cambio de hora, así que la hora {wall} no existe.',
          gap_c:'Elige cómo interpretarla:', gap_fwd:'Después del salto (predeterminado)', gap_back:'Antes del salto',
          ov_t:'Esta hora ocurre dos veces', ov_p:'El {date} ({city}) el reloj retrocede de {from} a {to}, así que la hora {wall} ocurre dos veces, cada una con un UTC offset distinto.',
          ov_c:'Elige cuál quieres decir:', ov_1:'1.ª vez', ov_2:'2.ª vez',
          amb:'La hora local del destino ({wall}) ocurre dos veces ese día. Esta es la {occ} vez (UTC offset {off}).', occ1:'1.ª', occ2:'2.ª',
          tl_cap:'Los dos días locales en un mismo eje UTC (±12 horas alrededor del momento). Color = altura del Sol: día, crepúsculo, noche.', tl_none:'sin coordenadas',
          foot:'Las reglas horarias vienen de la base IANA de tu navegador. Para fechas futuras se suponen las reglas actuales; los gobiernos pueden cambiarlas.' }
  };

  var SVG_SWAP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="7 4 7 20"/><polyline points="3.5 7.5 7 4 10.5 7.5"/><polyline points="17 20 17 4"/><polyline points="13.5 16.5 17 20 20.5 16.5"/></svg>';

  var core, catalog, panel, L = function(k){ return k; };
  var picSrc, picDst, dateIn, timeIn, swapBtn, outTime, outDate, outChip, resBox, msgEl, noticeEl, footEl;
  var state = { srcId: null, dstId: null, date: '', time: '', choice: 0, angle: 0, last: null };
  var fmtCache = {};

  function el(tag, cls){ var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function pad(n, l){ return core.pad(n, l || 2); }

  function dfmt(){
    var lang = core.lang();
    if (!fmtCache[lang]){
      try { fmtCache[lang] = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { weekday:'short', day:'numeric', month:'short', year:'numeric', timeZone:'UTC' }); }
      catch(e){ fmtCache[lang] = null; }
    }
    return fmtCache[lang];
  }
  function fmtDate(f){
    var d = new Date(Date.UTC(f.y, f.mo - 1, f.d)), fm = dfmt();
    return fm ? fm.format(d) : (f.y + '-' + pad(f.mo) + '-' + pad(f.d));
  }
  var fmtCacheNoWd = {};
  function fmtDateShort(f){ // "29 Mar 2026": reads naturally inside a sentence
    var lang = core.lang();
    if (!fmtCacheNoWd[lang]){
      try { fmtCacheNoWd[lang] = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' }); }
      catch(e){ fmtCacheNoWd[lang] = null; }
    }
    var fm = fmtCacheNoWd[lang];
    return fm ? fm.format(new Date(Date.UTC(f.y, f.mo - 1, f.d))) : (f.y + '-' + pad(f.mo) + '-' + pad(f.d));
  }
  function fmtClock(f, withSec){ return pad(f.h) + ':' + pad(f.mi) + ((withSec || f.s) ? ':' + pad(f.s) : ''); }
  function cityName(id){ var c = catalog.find(id); return c ? (c.isLocal ? core.cityName(c.zone, core.lang(), false) : catalog.nameOf(c, core.lang())) : ''; }
  function zoneOf(id){ var c = catalog.find(id); return c ? c.zone : null; }
  function duration(sec){
    var a = Math.abs(sec), h = Math.floor(a / 3600), m = Math.round((a % 3600) / 60);
    if (m === 60){ h++; m = 0; }
    var parts = [];
    if (h) parts.push(h + ' ' + L(h === 1 ? 'h1' : 'hn'));
    if (m) parts.push(m + ' ' + L(m === 1 ? 'm1' : 'mn'));
    return parts.join(' ');
  }

  /* ---------- persistence ---------- */
  function loadState(){
    try {
      var o = JSON.parse(window.localStorage.getItem(KEY) || 'null');
      if (o && catalog.find(o.src) && catalog.find(o.dst)){ state.srcId = o.src; state.dstId = o.dst; }
    } catch(e){}
  }
  function saveState(){
    try { window.localStorage.setItem(KEY, JSON.stringify({ v: 1, src: state.srcId, dst: state.dstId })); } catch(e){}
  }

  function defaults(){
    var src = catalog.local ? 'local' : 'athens';
    var srcZone = zoneOf(src), dst = null;
    var favs = (window.WCFavorites && window.WCFavorites.getIds) ? window.WCFavorites.getIds() : [];
    for (var i = 0; i < favs.length; i++){ var c = catalog.find(favs[i]); if (c && core.canon(c.zone) !== core.canon(srcZone)){ dst = c.id; break; } }
    if (!dst) dst = core.canon(srcZone) === core.canon('America/New_York') ? 'tokyo' : 'new-york';
    return { src: src, dst: dst };
  }

  function nowInputs(){
    var z = zoneOf(state.srcId), ms = core.nowMs(), off = core.offsetSec(z, ms) || 0, f = fieldsOf(ms, off);
    state.date = f.y + '-' + pad(f.mo) + '-' + pad(f.d);
    state.time = pad(f.h) + ':' + pad(f.mi);
  }

  /* ---------- result rendering ---------- */
  function showMessage(key){
    resBox.style.display = 'none'; noticeEl.style.display = 'none';
    msgEl.style.display = ''; msgEl.textContent = L(key);
    outTime.textContent = '\u2014'; outDate.textContent = ''; outChip.textContent = ''; outChip.className = 'wc-conv-daychip';
  }

  function row(k, valueNodes, sub){
    var r = el('div', 'wc-conv-row'), kk = el('span', 'k'), vv = el('span', 'v');
    kk.textContent = k;
    valueNodes.forEach(function(n){ vv.appendChild(n); });
    r.appendChild(kk); r.appendChild(vv);
    if (sub){ var s = el('span', 'sub'); s.textContent = sub; r.appendChild(s); }
    return r;
  }
  function txt(tag, cls, t){ var e = el(tag, cls); e.textContent = t; return e; }

  function sideRow(label, name, zone, f, off, isDst){
    var nodes = [txt('b', 'wc-conv-time', fmtClock(f)), txt('span', 'wc-conv-date', fmtDate(f)), txt('span', 'wc-chip wc-chip-off', core.fmtOffset(off))];
    if (isDst){ var d = txt('span', 'wc-chip wc-chip-dst', L('dst')); d.title = L('dsttip'); nodes.push(d); }
    return row(label, nodes, name + ' · ' + zone);
  }

  function wallRange(tr, f){
    // wall readings just before and just after a transition, in the zone's own clock
    return { from: fmtClock(fieldsOf(tr.utc, tr.before)), to: fmtClock(fieldsOf(tr.utc, tr.after)) };
  }

  function buildNotice(res, srcCity, parsedF){
    noticeEl.innerHTML = '';
    var kind = res.status;
    var tr = res.resolution.transition;
    if (!tr) { noticeEl.style.display = 'none'; return; }
    var w = wallRange(tr, parsedF);
    var title = txt('b', 'wc-conv-notice-t', L(kind === 'gap' ? 'gap_t' : 'ov_t'));
    var body = el('p');
    body.textContent = L(kind === 'gap' ? 'gap_p' : 'ov_p')
      .replace('{date}', fmtDateShort(parsedF)).replace('{city}', srcCity)
      .replace('{from}', w.from).replace('{to}', w.to).replace('{wall}', fmtClock(parsedF));
    var ask = el('div', 'wc-conv-notice-c'); ask.textContent = L(kind === 'gap' ? 'gap_c' : 'ov_c');
    var opts = el('div', 'wc-conv-notice-opts');
    res.options.forEach(function(o, i){
      var b = el('button', 'wc-conv-opt' + (i === res.choice ? ' is-on' : '')); b.type = 'button';
      var label = kind === 'gap' ? L(o.kind === 'forward' ? 'gap_fwd' : 'gap_back') : L(i === 0 ? 'ov_1' : 'ov_2');
      var l1 = txt('b', '', label);
      var l2 = txt('span', '', fmtClock(o.srcF) + ' (' + core.fmtOffset(o.srcOff) + ') \u2192 ' + fmtClock(o.dstF) + ' \u00b7 ' + cityName(state.dstId));
      b.appendChild(l1); b.appendChild(l2);
      b.addEventListener('click', function(){ state.choice = i; render(false); });
      opts.appendChild(b);
    });
    noticeEl.appendChild(title); noticeEl.appendChild(body); noticeEl.appendChild(ask); noticeEl.appendChild(opts);
    noticeEl.style.display = '';
  }

  /* Both cities' local days drawn on ONE shared UTC axis, ±12 h around the converted
     instant. Colour comes from the real Sun height (day / the three twilights / night)
     and the hour labels are each city's own clock, so DST jumps and day-night
     overlap (a good moment to call) are visible at a glance. */
  function timelineSVG(res){
    var W = 360, H = 124, l = 6, pw = 348, S_ = window.WCSolar;
    var t0 = res.utc - 12 * 3600000, span = 86400000;
    var X = function(t){ return l + (t - t0) / span * pw; };
    var rows = [[state.srcId, res.src.zone, 20, res.src.off], [state.dstId, res.dst.zone, 76, res.dst.off]];
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="wc-ast-svg wc-conv-tlsvg" role="img" aria-hidden="true">';
    rows.forEach(function(r){
      var city = catalog.find(r[0]), zone = r[1], y = r[2], coords = city && city.lat !== null && city.lon !== null && S_;
      s += '<text x="' + l + '" y="' + (y - 5) + '" class="wc-ast-tk wc-ast-tk-b">' + cityName(r[0]) + ' \u00b7 ' + core.fmtOffset(r[3]) + (coords ? '' : ' \u00b7 ' + L('tl_none')) + '</text>';
      var segs = [], last = null;
      for (var i = 0; i < 48; i++){
        var a = t0 + i * 1800000, cls = coords ? S_.classOf(S_.position(a + 900000, city.lat, city.lon).elev) : 'none';
        if (last && last.cls === cls) last.to = a + 1800000; else { last = { from: a, to: a + 1800000, cls: cls }; segs.push(last); }
      }
      segs.forEach(function(g){ s += '<rect x="' + X(g.from).toFixed(1) + '" y="' + y + '" width="' + (X(g.to) - X(g.from) + 0.4).toFixed(1) + '" height="26" class="wc-tl wc-tl-' + g.cls + '"/>'; });
      for (var m = 0; m <= 48; m++){
        var tt = t0 + m * 1800000, off = core.offsetSec(zone, tt) || 0, d = new Date(tt + off * 1000);
        if (d.getUTCMinutes() === 0 && d.getUTCHours() % 3 === 0){
          s += '<line x1="' + X(tt).toFixed(1) + '" y1="' + (y + 26) + '" x2="' + X(tt).toFixed(1) + '" y2="' + (y + 30) + '" class="wc-ast-tick"/><text x="' + X(tt).toFixed(1) + '" y="' + (y + 40) + '" text-anchor="middle" class="wc-ast-tk">' + pad(d.getUTCHours()) + '</text>';
        }
      }
      var o0 = core.offsetSec(zone, t0), o1 = core.offsetSec(zone, t0 + span);
      if (o0 !== null && o0 !== o1){
        var tr = findTransition(core, zone, t0, t0 + span);
        if (tr) s += '<line x1="' + X(tr.utc).toFixed(1) + '" y1="' + (y - 2) + '" x2="' + X(tr.utc).toFixed(1) + '" y2="' + (y + 28) + '" class="wc-tl-dst"/>';
      }
    });
    var cx = X(res.utc).toFixed(1);
    s += '<line x1="' + cx + '" y1="6" x2="' + cx + '" y2="' + (H - 4) + '" class="wc-tl-mark"/><circle cx="' + cx + '" cy="6" r="3.2" class="wc-ast-d-mer"/>';
    return s + '</svg>';
  }

  function render(flash){
    var parsed = parseInputs(state.date, state.time);
    if (!parsed.ok){ state.last = null; showMessage(parsed.reason === 'empty' ? 'hint' : parsed.reason); return; }
    var sz = zoneOf(state.srcId), dz = zoneOf(state.dstId);
    var res = convert(core, sz, dz, parsed.f, state.choice);
    if (res.status === 'error'){ state.last = null; showMessage('bad'); return; }
    state.last = res;
    var sn = cityName(state.srcId), dn = cityName(state.dstId);

    // destination card
    outTime.textContent = fmtClock(res.dst.f);
    outDate.textContent = fmtDate(res.dst.f);
    var dd = res.dayDiff, chip = dd === 0 ? L('same') : dd === 1 ? L('next') : dd === -1 ? L('prev') : (dd > 0 ? L('nextn') : L('prevn')).replace('{n}', Math.abs(dd));
    outChip.textContent = chip;
    outChip.className = 'wc-conv-daychip' + (dd > 0 ? ' is-next' : dd < 0 ? ' is-prev' : '');

    // detail rows
    resBox.innerHTML = '';
    resBox.appendChild(sideRow(L('k_src'), sn, sz, res.src.f, res.src.off, res.src.dst));
    resBox.appendChild(sideRow(L('k_dst'), dn, dz, res.dst.f, res.dst.off, res.dst.dst));
    var sentence = res.diffSec === 0 ? L('d_same') : L(res.diffSec > 0 ? 'd_ahead' : 'd_behind');
    sentence = sentence.replace('{dst}', dn).replace('{src}', sn).replace('{x}', duration(res.diffSec));
    resBox.appendChild(row(L('k_diff'), [txt('b', 'wc-conv-diff', res.diffSec === 0 ? '0' : (res.diffSec > 0 ? '+' : '\u2212') + pad(Math.floor(Math.abs(res.diffSec) / 3600)) + ':' + pad(Math.round((Math.abs(res.diffSec) % 3600) / 60)))], sentence));
    var u = fieldsOf(res.utc, 0);
    resBox.appendChild(row(L('k_utc'), [txt('b', 'wc-conv-time', fmtClock(u, true)), txt('span', 'wc-conv-date', fmtDate(u)), txt('span', 'wc-chip wc-chip-off', 'UTC')]));
    var tlBox = el('div', 'wc-conv-tl'); tlBox.innerHTML = timelineSVG(res); tlBox.appendChild(txt('p', 'wc-conv-foot', L('tl_cap')));
    resBox.appendChild(tlBox);
    if (res.dst.ambiguous && res.dst.occurrence){
      var amb = el('div', 'wc-conv-amb');
      amb.textContent = L('amb').replace('{wall}', fmtClock(res.dst.f)).replace('{occ}', L(res.dst.occurrence === 1 ? 'occ1' : 'occ2')).replace('{off}', core.fmtOffset(res.dst.off));
      resBox.appendChild(amb);
    }
    resBox.style.display = ''; msgEl.style.display = 'none';

    if (res.status === 'ok') noticeEl.style.display = 'none'; else buildNotice(res, sn, parsed.f);

    if (flash){
      resBox.className = 'wc-conv-result'; 
      try { if (resBox.animate) resBox.animate([{ opacity: .35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); } catch(e){}
    }
  }

  /* ---------- actions ---------- */
  function onInput(){ state.date = dateIn.value; state.time = timeIn.value; state.choice = 0; render(false); }

  function swap(){
    var prev = state.last;
    var s = state.srcId; state.srcId = state.dstId; state.dstId = s;
    picSrc.setSelected(state.srcId); picDst.setSelected(state.dstId);
    state.choice = 0;
    if (prev){
      // keep the SAME instant: the old destination reading becomes the new source reading
      state.date = prev.dst.f.y + '-' + pad(prev.dst.f.mo) + '-' + pad(prev.dst.f.d);
      state.time = pad(prev.dst.f.h) + ':' + pad(prev.dst.f.mi);
      var p = parseInputs(state.date, state.time);
      if (p.ok){
        var r = resolveLocal(core, zoneOf(state.srcId), p.f);
        for (var i = 0; i < r.options.length; i++) if (r.options[i].utc === prev.utc) state.choice = i;
      }
      dateIn.value = state.date; timeIn.value = state.time;
    }
    state.angle += 180;               // cumulative angle: spins on EVERY press, never freezes
    swapBtn.style.transform = 'rotate(' + state.angle + 'deg)';
    saveState(); render(true);
  }

  function reset(){
    var d = defaults();
    state.srcId = d.src; state.dstId = d.dst; state.choice = 0;
    picSrc.setSelected(state.srcId); picDst.setSelected(state.dstId);
    nowInputs(); dateIn.value = state.date; timeIn.value = state.time;
    saveState(); render(true);
  }

  /* ---------- build ---------- */
  function build(){
    panel.innerHTML = '';
    var eb = el('div', 'wc-eyebrow'); eb.appendChild(el('span', 'wc-dot')); eb.appendChild(txt('span', '', L('eyebrow')));
    var title = txt('h2', 'section-title', L('title')); title.id = 'wc-conv-title';
    panel.setAttribute('aria-labelledby', 'wc-conv-title');

    var grid = el('div', 'wc-conv-grid');

    var cs = el('div', 'wc-conv-card wc-conv-src');
    cs.appendChild(txt('div', 'wc-conv-label', L('from')));
    var srcMount = el('div'); cs.appendChild(srcMount);
    var inputs = el('div', 'wc-conv-inputs');
    var l1 = el('label'); l1.appendChild(txt('span', '', L('date')));
    dateIn = el('input'); dateIn.type = 'date'; dateIn.min = MIN_Y + '-01-01'; dateIn.max = MAX_Y + '-12-31'; dateIn.value = state.date; l1.appendChild(dateIn);
    var l2 = el('label'); l2.appendChild(txt('span', '', L('time')));
    timeIn = el('input'); timeIn.type = 'time'; timeIn.value = state.time; l2.appendChild(timeIn);
    inputs.appendChild(l1); inputs.appendChild(l2);
    cs.appendChild(inputs);
    var nowBtn = el('button', 'wc-btn wc-btn-ghost wc-conv-now'); nowBtn.type = 'button'; nowBtn.textContent = L('now');
    nowBtn.addEventListener('click', function(){ nowInputs(); dateIn.value = state.date; timeIn.value = state.time; state.choice = 0; render(true); });
    cs.appendChild(nowBtn);

    var swapWrap = el('div', 'wc-conv-swapwrap');
    swapBtn = el('button', 'wc-conv-swap'); swapBtn.type = 'button'; swapBtn.innerHTML = SVG_SWAP;
    swapBtn.setAttribute('aria-label', L('swap')); swapBtn.title = L('swap');
    swapBtn.style.transform = 'rotate(' + state.angle + 'deg)';
    swapBtn.addEventListener('click', swap);
    swapWrap.appendChild(swapBtn);

    var cd = el('div', 'wc-conv-card wc-conv-dst');
    cd.appendChild(txt('div', 'wc-conv-label', L('to')));
    var dstMount = el('div'); cd.appendChild(dstMount);
    var out = el('div', 'wc-conv-out');
    outTime = el('div', 'wc-conv-out-time'); outDate = el('div', 'wc-conv-out-date'); outChip = el('span', 'wc-conv-daychip');
    out.appendChild(outTime); out.appendChild(outDate); out.appendChild(outChip);
    cd.appendChild(out);

    grid.appendChild(cs); grid.appendChild(swapWrap); grid.appendChild(cd);

    var actions = el('div', 'wc-conv-actions');
    var go = el('button', 'wc-btn wc-btn-primary'); go.type = 'button'; go.textContent = L('convert');
    go.addEventListener('click', function(){ state.date = dateIn.value; state.time = timeIn.value; render(true); });
    var rs = el('button', 'wc-btn wc-btn-ghost'); rs.type = 'button'; rs.textContent = L('reset');
    rs.addEventListener('click', reset);
    actions.appendChild(go); actions.appendChild(rs);

    msgEl = el('div', 'wc-conv-msg'); msgEl.setAttribute('aria-live', 'polite');
    noticeEl = el('div', 'wc-conv-notice'); noticeEl.setAttribute('role', 'status'); noticeEl.style.display = 'none';
    resBox = el('div', 'wc-conv-result'); resBox.setAttribute('aria-live', 'polite');
    footEl = txt('p', 'wc-conv-foot', L('foot'));

    panel.appendChild(eb); panel.appendChild(title); panel.appendChild(grid); panel.appendChild(actions);
    panel.appendChild(msgEl); panel.appendChild(noticeEl); panel.appendChild(resBox); panel.appendChild(footEl);

    var mk = function(mount, which){
      return window.WCPicker.create({
        core: core, catalog: catalog, mount: mount, mode: 'select', includeLocal: true,
        selectedId: which === 'src' ? state.srcId : state.dstId,
        onSelect: function(c){
          if (which === 'src') state.srcId = c.id; else state.dstId = c.id;
          state.choice = 0; saveState(); render(true);
        }
      });
    };
    picSrc = mk(srcMount, 'src'); picDst = mk(dstMount, 'dst');

    dateIn.addEventListener('input', onInput); dateIn.addEventListener('change', onInput);
    timeIn.addEventListener('input', onInput); timeIn.addEventListener('change', onInput);
  }

  function init(coreApi, panelEl){
    core = coreApi; panel = panelEl;
    catalog = core.catalog || window.WCCities.build(core);
    core.catalog = catalog;
    L = function(k){ var d = DICT[core.lang()] || DICT.en; return d[k] === undefined ? k : d[k]; };
    panel.className = (panel.className + ' wc-conv').trim();
    loadState();
    if (!state.srcId || !state.dstId){ var d = defaults(); state.srcId = state.srcId || d.src; state.dstId = state.dstId || d.dst; }
    nowInputs();
    build(); render(false);
    core.onLang(function(){ build(); render(false); });
    panel.hidden = false;
  }

  window.WCConverter = {
    init: init,
    logic: { fieldsOf: fieldsOf, resolveLocal: resolveLocal, convert: convert, parseInputs: parseInputs, findTransition: findTransition },
    _state: state, _render: render, _swap: swap, _reset: reset
  };
})();
