/* =====================================================================
   MODULE-13 · World Clock — wc-geotime.js
   Geological Time Explorer (part of the Geochronology section)

   An interactive, zoomable timeline of the whole of Earth history,
   built on the International Chronostratigraphic Chart (wc-geodata.js).

   · Eons, eras, periods and epochs as stacked bands. Zoom from 4.54
     billion years down to the Holocene (11,700 years): the bands slide and
     rescale smoothly, and rows appear only when they have something to show.
   · Every boundary carries its published ± uncertainty, drawn as a band
     when the zoom is deep enough to see it, and its definition (GSSP,
     GSSA, estimated or informal).
   · Landmark events with an honest confidence label (firm / estimate /
     debated) and their date ranges; filter by kind (life, climate,
     extinction, human, Earth).
   · Hover or drag over the chart for the exact age under the cursor and
     the units it falls in; the Earth clock follows it.
   · The "Earth in 24 hours" clock puts all of it on a dial: 4.54 Ga = 24 h,
     so 1 hour ≈ 189 million years and 1 second ≈ 52,500 years.

   No fake precision: ages are shown as the sources give them, rounded
   to the figures that are actually known.
   ===================================================================== */
(function(){
  "use strict";

  var DICT = {
    el: {
      eyebrow:'ΓΕΩΧΡΟΝΟΛΟΓΙΑ · ΒΑΘΥΣ ΧΡΟΝΟΣ', title:'Γεωλογικός Χρόνος',
      intro:'Η ιστορία της Γης στη διεθνή χρονοστρωματογραφική κλίμακα (ICS). Οι ηλικίες είναι σε εκατομμύρια έτη πριν από σήμερα (Ma), μαζί με τις δημοσιευμένες αβεβαιότητες. Πάτησε ή σύρε πάνω στο διάγραμμα.',
      z_all:'Όλη η Γη', z_phan:'Φανεροζωικός', z_meso:'Μεσοζωικός', z_ceno:'Καινοζωικός', z_quat:'Τεταρτογενές', z_holo:'Ολόκαινο',
      back:'Πίσω', zoom:'Εστίαση εδώ', ma:'Ma = εκατομμύρια έτη πριν · Ga = δισεκατομμύρια · ka = χιλιάδες', today:'σήμερα', ago:'πριν',
      k_earth:'Γη', k_life:'Ζωή', k_climate:'Κλίμα', k_extinction:'Εξαφανίσεις', k_human:'Άνθρωπος',
      c_firm:'βέβαιο', c_estimate:'εκτίμηση', c_debated:'αμφισβητείται',
      c_firm_t:'Καλά χρονολογημένο και ευρέως αποδεκτό', c_estimate_t:'Χρονολογημένο, αλλά η τιμή αλλάζει ανάλογα με τη μελέτη', c_debated_t:'Η ερμηνεία ή η ημερομηνία συζητείται ακόμη',
      d_gssp:'GSSP: φυσικό «καρφί» σε βράχο', d_gssa:'GSSA: στρογγυλός αριθμός κατά σύμβαση', d_estimated:'εκτίμηση, χωρίς επικυρωμένο GSSP', d_informal:'άτυπη μονάδα, όχι επίσημη της ICS',
      r_eon:'Αιώνας (eon)', r_era:'Αίωνας (era)', r_period:'Περίοδος', r_epoch:'Εποχή', r_unit:'μονάδα',
      i_start:'Αρχή', i_end:'Τέλος', i_dur:'Διάρκεια', i_share:'της ιστορίας της Γης', i_clock:'Ώρα στο 24ωρο της Γης', i_in:'Ανήκει σε', i_events:'Γεγονότα σε αυτή τη μονάδα', i_range:'Εύρος', i_pm:'±', i_conv:'ορίζεται με σύμβαση, χωρίς ±', i_none:'Διάλεξε μια μονάδα ή ένα γεγονός.',
      cur:'Δείκτης', cur_in:'σε',
      clock_t:'Η Γη σε 24 ώρες', clock_p:'Όλη η ιστορία της Γης (4,54 δισ. έτη) σε ένα ρολόι: 00:00 είναι η γέννησή της και 24:00 το σήμερα.',
      clock_scale:'1 ώρα ≈ 189 εκ. έτη · 1 λεπτό ≈ 3,15 εκ. έτη · 1 δευτερόλεπτο ≈ 52,5 χιλ. έτη',
      t_formation:'Γέννηση της Γης', t_life:'Πρώτα ίχνη ζωής', t_goe:'Οξυγόνο στην ατμόσφαιρα', t_cambrian:'Έκρηξη του Καμβρίου', t_dino:'Πρώτοι δεινόσαυροι', t_kpg:'Εξαφάνιση δεινοσαύρων', t_homo:'Γένος Homo', t_sapiens:'Homo sapiens', t_holo:'Ολόκαινο', t_hist:'Γραπτή ιστορία (~5.000 έτη)', t_life80:'Μια ανθρώπινη ζωή (80 έτη)',
      note:'Βάση: International Chronostratigraphic Chart της ICS (~2023/24). Οι τιμές στρογγυλεύονται σε όσα ψηφία στηρίζονται από τις πηγές· τα ποσοστά εξαφανίσεων είναι εκτιμήσεις.',
      sec:'δ', min:'λ', hr:'ω', yr:'έτη', ms:'ms', us:'μs'
    },
    en: {
      eyebrow:'GEOCHRONOLOGY · DEEP TIME', title:'Geological Time',
      intro:'The history of the Earth on the International Chronostratigraphic Chart (ICS). Ages are in millions of years before present (Ma), with their published uncertainties. Tap or drag over the chart.',
      z_all:'Whole Earth', z_phan:'Phanerozoic', z_meso:'Mesozoic', z_ceno:'Cenozoic', z_quat:'Quaternary', z_holo:'Holocene',
      back:'Back', zoom:'Zoom here', ma:'Ma = million years ago · Ga = billion · ka = thousand', today:'today', ago:'ago',
      k_earth:'Earth', k_life:'Life', k_climate:'Climate', k_extinction:'Extinctions', k_human:'Humans',
      c_firm:'firm', c_estimate:'estimate', c_debated:'debated',
      c_firm_t:'Well dated and widely accepted', c_estimate_t:'Dated, but the figure moves between studies', c_debated_t:'The interpretation or the date is still argued over',
      d_gssp:'GSSP: a physical "golden spike" in rock', d_gssa:'GSSA: a round number fixed by convention', d_estimated:'estimate, no ratified GSSP yet', d_informal:'informal unit, not an official ICS one',
      r_eon:'Eon', r_era:'Era', r_period:'Period', r_epoch:'Epoch', r_unit:'unit',
      i_start:'Start', i_end:'End', i_dur:'Duration', i_share:'of Earth history', i_clock:'Time on the Earth 24-hour clock', i_in:'Part of', i_events:'Events in this unit', i_range:'Range', i_pm:'±', i_conv:'fixed by convention, no ±', i_none:'Pick a unit or an event.',
      cur:'Cursor', cur_in:'in',
      clock_t:'Earth in 24 hours', clock_p:'All of Earth history (4.54 billion years) on one clock: 00:00 is its birth and 24:00 is today.',
      clock_scale:'1 hour ≈ 189 million years · 1 minute ≈ 3.15 million years · 1 second ≈ 52,500 years',
      t_formation:'Birth of the Earth', t_life:'First traces of life', t_goe:'Oxygen in the atmosphere', t_cambrian:'Cambrian explosion', t_dino:'First dinosaurs', t_kpg:'Dinosaurs die out', t_homo:'Genus Homo', t_sapiens:'Homo sapiens', t_holo:'Holocene', t_hist:'Written history (~5,000 years)', t_life80:'One human life (80 years)',
      note:'Basis: the ICS International Chronostratigraphic Chart (~2023/24). Values are rounded to the figures the sources support; extinction percentages are estimates.',
      sec:'s', min:'m', hr:'h', yr:'years', ms:'ms', us:'µs'
    },
    es: {
      eyebrow:'GEOCRONOLOGÍA · TIEMPO PROFUNDO', title:'Tiempo geológico',
      intro:'La historia de la Tierra en la Carta Cronoestratigráfica Internacional (ICS). Las edades están en millones de años antes del presente (Ma), con sus incertidumbres publicadas. Toca o arrastra sobre el gráfico.',
      z_all:'Toda la Tierra', z_phan:'Fanerozoico', z_meso:'Mesozoico', z_ceno:'Cenozoico', z_quat:'Cuaternario', z_holo:'Holoceno',
      back:'Atrás', zoom:'Ampliar aquí', ma:'Ma = millones de años · Ga = miles de millones · ka = miles de años', today:'hoy', ago:'atrás',
      k_earth:'Tierra', k_life:'Vida', k_climate:'Clima', k_extinction:'Extinciones', k_human:'Humanos',
      c_firm:'firme', c_estimate:'estimación', c_debated:'discutido',
      c_firm_t:'Bien datado y ampliamente aceptado', c_estimate_t:'Datado, pero la cifra cambia según el estudio', c_debated_t:'La interpretación o la fecha aún se discute',
      d_gssp:'GSSP: un «clavo dorado» físico en la roca', d_gssa:'GSSA: cifra redonda fijada por convención', d_estimated:'estimación, sin GSSP ratificado', d_informal:'unidad informal, no oficial de la ICS',
      r_eon:'Eón', r_era:'Era', r_period:'Período', r_epoch:'Época', r_unit:'unidad',
      i_start:'Inicio', i_end:'Fin', i_dur:'Duración', i_share:'de la historia de la Tierra', i_clock:'Hora en el reloj de 24 horas de la Tierra', i_in:'Parte de', i_events:'Eventos en esta unidad', i_range:'Rango', i_pm:'±', i_conv:'fijado por convención, sin ±', i_none:'Elige una unidad o un evento.',
      cur:'Cursor', cur_in:'en',
      clock_t:'La Tierra en 24 horas', clock_p:'Toda la historia de la Tierra (4.540 millones de años) en un reloj: 00:00 es su nacimiento y 24:00 es hoy.',
      clock_scale:'1 hora ≈ 189 millones de años · 1 minuto ≈ 3,15 millones · 1 segundo ≈ 52.500 años',
      t_formation:'Nacimiento de la Tierra', t_life:'Primeras huellas de vida', t_goe:'Oxígeno en la atmósfera', t_cambrian:'Explosión cámbrica', t_dino:'Primeros dinosaurios', t_kpg:'Extinción de los dinosaurios', t_homo:'Género Homo', t_sapiens:'Homo sapiens', t_holo:'Holoceno', t_hist:'Historia escrita (~5.000 años)', t_life80:'Una vida humana (80 años)',
      note:'Base: la Carta Cronoestratigráfica Internacional de la ICS (~2023/24). Los valores se redondean a las cifras que respaldan las fuentes; los porcentajes de extinción son estimaciones.',
      sec:'s', min:'min', hr:'h', yr:'años', ms:'ms', us:'µs'
    }
  };

  var PRESETS = [['z_all', 4540, 0], ['z_phan', 538.8, 0], ['z_meso', 251.902, 66], ['z_ceno', 66, 0], ['z_quat', 2.58, 0], ['z_holo', 0.0117, 0]];
  var ROWS = ['eon', 'era', 'period', 'epoch'];
  var KIND_COLOR = { earth: '#e8eef7', life: '#6fd08c', climate: '#7fd0e8', extinction: '#ff6b6b', human: '#e0a458' };

  var core, G, C, panel, L = function(k){ return k; };
  var refs = {}, segs = {}, evs = {};
  var state = { a0: 4540, a1: 0, sel: null, hist: [], kinds: { earth: true, life: true, climate: true, extinction: true, human: true }, cursor: null };
  var built = false;

  function el(tag, cls){ var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function txt(tag, cls, t){ var e = el(tag, cls); e.textContent = t; return e; }
  function lang(){ return core.lang(); }
  function pad(n, l){ return core.pad(n, l || 2); }
  function nm(o){ return o.n[lang()] || o.n.en; }

  /* ---------- formatting ---------- */
  function trim(v, maxDec){
    var s = (+v).toFixed(maxDec);
    if (s.indexOf('.') !== -1) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return lang() === 'en' ? s : s.replace('.', ',');
  }
  function fmtAge(ma){
    if (ma >= 1000) return trim(ma / 1000, 3) + ' Ga';
    if (ma >= 1) return trim(ma, 3) + ' Ma';
    if (ma >= 0.001) return trim(ma * 1000, 2) + ' ka';
    return trim(ma * 1e6, 0) + ' ' + L('yr');
  }
  function fmtSd(sd){
    if (sd >= 1) return trim(sd, 2) + ' Ma';
    if (sd >= 0.001) return trim(sd * 1000, 1) + ' ka';
    return trim(sd * 1e6, 0) + ' ' + L('yr');
  }
  function fmtDur(ma){
    if (ma >= 1000) return trim(ma / 1000, 2) + ' Ga';
    if (ma >= 1) return trim(ma, ma >= 100 ? 0 : 2) + ' Ma';
    return trim(ma * 1000, ma < 0.1 ? 1 : 0) + ' ka';
  }
  /* position on the Earth's 24-hour clock */
  function clockSec(ma){ return (G.EARTH_MA - ma) / G.EARTH_MA * 86400; }
  function clockStr(ma){
    var s = Math.max(0, Math.min(86400, clockSec(ma))), left = 86400 - s;
    var dec = left < 1 ? 3 : left < 60 ? 2 : 0;
    var whole = Math.floor(s), h = Math.floor(whole / 3600), m = Math.floor(whole % 3600 / 60), sec = whole % 60;
    if (dec){ var f = s - whole; return pad(h) + ':' + pad(m) + ':' + pad(sec) + '.' + String(Math.round(f * Math.pow(10, dec))).padStart(dec, '0').slice(0, dec); }
    return pad(h) + ':' + pad(m) + ':' + pad(sec);
  }
  function fmtSeconds(s){
    if (s >= 60) return trim(s / 60, 1) + ' ' + L('min');
    if (s >= 1) return trim(s, 1) + ' ' + L('sec');
    if (s >= 0.001) return trim(s * 1000, 1) + ' ' + L('ms');
    return trim(s * 1e6, 0) + ' ' + L('us');
  }

  /* ---------- view mapping ---------- */
  function xPct(age){ return (state.a0 - age) / (state.a0 - state.a1) * 100; }
  function ageAtPct(p){ return state.a0 - p / 100 * (state.a0 - state.a1); }
  function textColor(hex){
    var r = parseInt(hex.substr(1, 2), 16), g = parseInt(hex.substr(3, 2), 16), b = parseInt(hex.substr(5, 2), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#10141f' : '#f2f5fb';
  }

  /* ---------- build ---------- */
  function build(){
    panel.innerHTML = ''; refs = {}; segs = {}; evs = {};
    var eb = el('div', 'wc-eyebrow'); eb.appendChild(el('span', 'wc-dot')); eb.appendChild(txt('span', '', L('eyebrow')));
    var title = txt('h2', 'section-title', L('title')); title.id = 'wc-geo-title'; panel.setAttribute('aria-labelledby', 'wc-geo-title');
    panel.appendChild(eb); panel.appendChild(title); panel.appendChild(txt('p', 'wc-ast-intro', L('intro')));

    /* zoom presets */
    var bar = el('div', 'wc-geo-bar');
    refs.presets = [];
    PRESETS.forEach(function(p){
      var b = el('button', 'wc-pick-chip'); b.type = 'button'; b.textContent = L(p[0]);
      b.addEventListener('click', function(){ setView(p[1], p[2], true); });
      bar.appendChild(b); refs.presets.push([b, p[1], p[2]]);
    });
    refs.back = el('button', 'wc-btn wc-btn-ghost wc-geo-back'); refs.back.type = 'button'; refs.back.textContent = '\u21b6 ' + L('back');
    refs.back.addEventListener('click', goBack);
    bar.appendChild(refs.back);
    panel.appendChild(bar);

    /* chart */
    var chart = el('div', 'wc-geo-chart');
    refs.plot = el('div', 'wc-geo-plot');
    refs.rows = {};
    ROWS.forEach(function(r){
      var row = el('div', 'wc-geo-row wc-geo-row-' + r); refs.rows[r] = row;
      G.UNITS.filter(function(u){ return u.rank === r; }).forEach(function(u){
        var seg = el('button', 'wc-geo-seg'); seg.type = 'button';
        seg.style.background = u.color; seg.style.color = textColor(u.color);
        seg.appendChild(txt('span', '', nm(u)));
        seg.title = nm(u);
        seg.addEventListener('click', function(){ select('unit', u.id); });
        var unc = el('i', 'wc-geo-unc');
        row.appendChild(seg); row.appendChild(unc);
        segs[u.id] = { u: u, seg: seg, unc: unc };
      });
      refs.plot.appendChild(row);
    });
    /* events */
    refs.evlane = el('div', 'wc-geo-events');
    G.EVENTS.forEach(function(e){
      var rng = el('i', 'wc-geo-range'), dot = el('button', 'wc-geo-ev wc-geo-k-' + e.kind); dot.type = 'button';
      dot.style.background = KIND_COLOR[e.kind]; rng.style.background = KIND_COLOR[e.kind];
      dot.title = nm(e) + ' \u00b7 ' + fmtAge(e.t);
      dot.setAttribute('aria-label', nm(e) + ' ' + fmtAge(e.t));
      dot.addEventListener('click', function(){ select('event', e.id); });
      refs.evlane.appendChild(rng); refs.evlane.appendChild(dot);
      evs[e.id] = { e: e, dot: dot, rng: rng };
    });
    refs.plot.appendChild(refs.evlane);
    refs.axis = el('div', 'wc-geo-axis'); refs.plot.appendChild(refs.axis);
    refs.cursorLine = el('i', 'wc-geo-cursor'); refs.plot.appendChild(refs.cursorLine);
    chart.appendChild(refs.plot);
    panel.appendChild(chart);

    refs.curTxt = el('div', 'wc-geo-curtxt'); panel.appendChild(refs.curTxt);

    /* kind filters */
    var kf = el('div', 'wc-geo-kinds'); refs.kindBtns = {};
    G.KIND_ORDER.forEach(function(k){
      var b = el('button', 'wc-geo-kind' + (state.kinds[k] ? ' is-on' : '')); b.type = 'button'; b.setAttribute('aria-pressed', state.kinds[k] ? 'true' : 'false');
      var dot = el('i'); dot.style.background = KIND_COLOR[k]; b.appendChild(dot); b.appendChild(txt('span', '', L('k_' + k)));
      b.addEventListener('click', function(){ state.kinds[k] = !state.kinds[k]; b.classList.toggle('is-on', state.kinds[k]); b.setAttribute('aria-pressed', state.kinds[k] ? 'true' : 'false'); layout(); });
      kf.appendChild(b); refs.kindBtns[k] = b;
    });
    panel.appendChild(kf);
    panel.appendChild(txt('p', 'wc-conv-foot', L('ma')));

    /* info card */
    refs.info = el('div', 'wc-ast-card wc-geo-info'); panel.appendChild(refs.info);

    /* earth clock + table */
    var grid = el('div', 'wc-ast-grid');
    var cc = el('div', 'wc-ast-card');
    cc.appendChild(txt('h3', 'wc-ast-h', L('clock_t')));
    refs.clockBox = el('div', 'wc-ast-svgbox'); refs.clockBox.innerHTML = clockSVG(); cc.appendChild(refs.clockBox);
    cc.appendChild(txt('p', 'wc-ast-cap', L('clock_p')));
    refs.clockRead = el('div', 'wc-ast-readout'); cc.appendChild(refs.clockRead);
    cc.appendChild(txt('p', 'wc-conv-foot', L('clock_scale')));
    var tc = el('div', 'wc-ast-card');
    tc.appendChild(txt('h3', 'wc-ast-h', L('clock_t')));
    var T = [['t_formation', G.EARTH_MA], ['t_life', 3480], ['t_goe', 2400], ['t_cambrian', 538.8], ['t_dino', 233], ['t_kpg', 66.04], ['t_homo', 2.8], ['t_sapiens', 0.315], ['t_holo', 0.0117]];
    T.forEach(function(r){
      var row = el('div', 'wc-ast-clock'), lb = el('div', 'wc-ast-clock-l'); lb.appendChild(txt('b', '', L(r[0]))); lb.appendChild(txt('span', '', fmtAge(r[1]) + ' ' + L('ago')));
      var v = el('div', 'wc-ast-clock-v'); v.textContent = clockStr(r[1]); row.appendChild(lb); row.appendChild(v); tc.appendChild(row);
    });
    [['t_hist', 5000 / 1e6], ['t_life80', 80 / 1e6]].forEach(function(r){
      var row = el('div', 'wc-ast-clock'), lb = el('div', 'wc-ast-clock-l'); lb.appendChild(txt('b', '', L(r[0])));
      var v = el('div', 'wc-ast-clock-v'); v.textContent = fmtSeconds(r[1] / G.EARTH_MA * 86400); row.appendChild(lb); row.appendChild(v); tc.appendChild(row);
    });
    grid.appendChild(cc); grid.appendChild(tc); panel.appendChild(grid);
    panel.appendChild(txt('p', 'wc-conv-foot', L('note')));

    /* pointer: hover / drag shows the age under the cursor */
    if (window.WCChart) window.WCChart.bindPointer(refs.plot, 100, function(x){ setCursor(window.WCChart.clamp(x, 0, 100)); }, function(){ setCursor(null); });
    built = true;
    layout(); renderInfo(); updateClock(state.sel ? selAge() : null);
  }

  /* ---------- Earth clock SVG ---------- */
  function arc(a0, a1, r){
    var p = function(a){ var t = a * Math.PI / 180; return [120 + r * Math.sin(t), 120 - r * Math.cos(t)]; };
    var s = p(a0), e = p(a1), large = (a1 - a0) > 180 ? 1 : 0;
    return 'M' + s[0].toFixed(2) + ' ' + s[1].toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + e[0].toFixed(2) + ' ' + e[1].toFixed(2);
  }
  function clockSVG(){
    var s = '<svg viewBox="0 0 240 240" class="wc-ast-svg" role="img" aria-hidden="true"><circle cx="120" cy="120" r="98" class="wc-ast-ring"/>';
    G.UNITS.filter(function(u){ return u.rank === 'eon'; }).forEach(function(u, i){
      var a0 = (G.EARTH_MA - u.start) / G.EARTH_MA * 360, a1 = (G.EARTH_MA - u.end) / G.EARTH_MA * 360;
      s += '<path d="' + arc(a0, Math.min(359.99, a1), 90) + '" pathLength="100" class="wc-geo-arc" style="stroke:' + u.color + ';animation-delay:' + (i * 0.25) + 's"/>';
    });
    for (var h = 0; h < 24; h++){
      var a = h * 15 * Math.PI / 180, big = h % 6 === 0;
      s += '<line x1="' + (120 + 100 * Math.sin(a)).toFixed(2) + '" y1="' + (120 - 100 * Math.cos(a)).toFixed(2) + '" x2="' + (120 + (big ? 106 : 103) * Math.sin(a)).toFixed(2) + '" y2="' + (120 - (big ? 106 : 103) * Math.cos(a)).toFixed(2) + '" class="wc-ast-tick"/>';
      if (big) s += '<text x="' + (120 + 115 * Math.sin(a)).toFixed(2) + '" y="' + (123 - 115 * Math.cos(a)).toFixed(2) + '" text-anchor="middle" class="wc-ast-tk">' + pad(h) + '</text>';
    }
    s += '<g class="wc-geo-hand" transform="rotate(0 120 120)"><line x1="120" y1="120" x2="120" y2="38" class="wc-ast-l-mer"/><circle cx="120" cy="30" r="5" class="wc-ast-d-mer"/></g>';
    s += '<text x="120" y="118" text-anchor="middle" class="wc-geo-clocktime">00:00:00</text><text x="120" y="136" text-anchor="middle" class="wc-ast-tk wc-geo-clockcap"></text></svg>';
    return s;
  }
  function q(box, cls){ return box && box.querySelector ? box.querySelector('.' + cls) : null; }
  function updateClock(ma){
    var a = (ma === null || ma === undefined) ? G.EARTH_MA : ma;   // default: the hand sits at "now" (24:00)
    var deg = Math.max(0, Math.min(360, (G.EARTH_MA - a) / G.EARTH_MA * 360));
    var hand = q(refs.clockBox, 'wc-geo-hand'); if (hand && hand.setAttribute) hand.setAttribute('transform', 'rotate(' + deg.toFixed(3) + ' 120 120)');
    var t = q(refs.clockBox, 'wc-geo-clocktime'); if (t) t.textContent = ma === null || ma === undefined ? '24:00:00' : clockStr(a);
    var c = q(refs.clockBox, 'wc-geo-clockcap'); if (c) c.textContent = fmtAge(a) + ' ' + L('ago');
    refs.clockRead.textContent = (ma === null || ma === undefined) ? L('today') : (fmtAge(a) + ' ' + L('ago') + '  \u2192  ' + clockStr(a));
  }

  /* ---------- layout (positions follow the view; CSS transitions animate it) ---------- */
  function setView(a0, a1, remember){
    if (remember) state.hist.push([state.a0, state.a1]);
    if (state.hist.length > 30) state.hist.shift();
    state.a0 = a0; state.a1 = a1; layout();
  }
  function goBack(){ var h = state.hist.pop(); if (h){ state.a0 = h[0]; state.a1 = h[1]; layout(); } }

  function visibleUnitRows(){
    var show = {};
    ROWS.forEach(function(r){   // a row appears only when at least one of its units is wide enough to read
      show[r] = G.UNITS.some(function(u){
        if (u.rank !== r || !(u.start > state.a1 && u.end < state.a0)) return false;
        return Math.min(100, xPct(u.end)) - Math.max(0, xPct(u.start)) >= 1.2;
      });
    });
    return show;
  }

  function layout(){
    if (!built) return;
    var span = state.a0 - state.a1, rows = visibleUnitRows();
    ROWS.forEach(function(r){ refs.rows[r].className = 'wc-geo-row wc-geo-row-' + r + (rows[r] ? '' : ' is-hidden'); });
    Object.keys(segs).forEach(function(id){
      var o = segs[id], u = o.u, x0 = xPct(u.start), x1 = xPct(u.end);
      var inView = u.start > state.a1 && u.end < state.a0;
      var cl = Math.max(0, x0), cr = Math.min(100, x1), w = Math.max(0, cr - cl);   // clipped to the plot so the label stays visible
      o.seg.style.left = cl.toFixed(3) + '%'; o.seg.style.width = w.toFixed(3) + '%';
      o.seg.style.visibility = inView ? 'visible' : 'hidden';
      o.seg.className = 'wc-geo-seg' + (w < 4.2 ? ' is-tiny' : '') + (state.sel && state.sel.kind === 'unit' && state.sel.id === id ? ' is-sel' : '');
      /* ± uncertainty of the start boundary, only when wide enough to see */
      var sdw = u.sd > 0 ? (u.sd * 2 / span * 100) : 0;
      o.unc.style.left = (x0 - sdw / 2).toFixed(3) + '%'; o.unc.style.width = sdw.toFixed(3) + '%';
      o.unc.style.visibility = (inView && sdw >= 0.35) ? 'visible' : 'hidden';
    });
    /* events: lanes avoid overlaps */
    var items = G.EVENTS.filter(function(e){ return state.kinds[e.kind] && e.t <= state.a0 && e.t >= state.a1; })
      .sort(function(a, b){ return b.t - a.t; });
    var laneEnd = [-99, -99, -99, -99, -99], placed = {};
    items.forEach(function(e){
      var x = xPct(e.t), lane = 0;
      while (lane < laneEnd.length - 1 && x - laneEnd[lane] < 3.2) lane++;
      laneEnd[lane] = x; placed[e.id] = lane;
    });
    Object.keys(evs).forEach(function(id){
      var o = evs[id], e = o.e;
      var inView = state.kinds[e.kind] && e.t <= state.a0 && e.t >= state.a1;
      var lane = placed[id] === undefined ? 0 : placed[id], top = 6 + lane * 22;
      o.dot.style.left = xPct(e.t).toFixed(3) + '%'; o.dot.style.top = top + 'px';
      o.dot.style.visibility = inView ? 'visible' : 'hidden';
      o.dot.className = 'wc-geo-ev wc-geo-k-' + e.kind + (state.sel && state.sel.kind === 'event' && state.sel.id === id ? ' is-sel' : '');
      var lo = e.from !== null ? e.from : (e.sd ? e.t + e.sd : e.t), hi = e.to !== null ? e.to : (e.sd ? e.t - e.sd : e.t);
      var w = (lo - hi) / span * 100;
      o.rng.style.left = xPct(lo).toFixed(3) + '%'; o.rng.style.width = Math.max(0, w).toFixed(3) + '%'; o.rng.style.top = (top + 6) + 'px';
      o.rng.style.visibility = (inView && w >= 0.5) ? 'visible' : 'hidden';
    });
    refs.evlane.style.height = (6 + 22 * 4) + 'px';
    renderAxis();
    refs.presets.forEach(function(p){ p[0].className = 'wc-pick-chip' + ((Math.abs(p[1] - state.a0) < 1e-9 && Math.abs(p[2] - state.a1) < 1e-9) ? ' is-on' : ''); });
    refs.back.disabled = !state.hist.length;
  }

  function renderAxis(){
    refs.axis.innerHTML = '';
    var maxA = state.a0, unit = maxA >= 1000 ? 1000 : maxA >= 1 ? 1 : 0.001, uLabel = unit === 1000 ? ' Ga' : unit === 1 ? ' Ma' : ' ka';
    var lo = state.a1 / unit, hi = state.a0 / unit;
    var ticks = window.WCChart ? window.WCChart.niceTicks(lo, hi, 6) : [lo, hi];
    ticks.forEach(function(v){
      var age = v * unit; if (age > state.a0 + 1e-9 || age < state.a1 - 1e-9) return;
      var t = txt('span', 'wc-geo-tick', age === 0 ? L('today') : (trim(v, 3) + uLabel)); t.style.left = xPct(age).toFixed(3) + '%';
      refs.axis.appendChild(t);
    });
  }

  /* ---------- cursor ---------- */
  function setCursor(p){
    state.cursor = p;
    if (p === null){ refs.cursorLine.style.display = 'none'; refs.curTxt.textContent = ''; updateClock(state.sel ? selAge() : null); return; }
    var age = ageAtPct(p);
    refs.cursorLine.style.display = 'block'; refs.cursorLine.style.left = p.toFixed(2) + '%';
    var units = G.unitsAt(age < 0 ? 0 : age).map(nm);
    refs.curTxt.textContent = L('cur') + ': ' + fmtAge(Math.max(0, age)) + (age > 0.00005 ? ' ' + L('ago') : '') + (units.length ? '  \u00b7  ' + units.join(' \u203a ') : '');
    updateClock(Math.max(0, age));
  }

  /* ---------- selection / info ---------- */
  function selAge(){
    if (!state.sel) return null;
    if (state.sel.kind === 'unit') return G.byId[state.sel.id].start;
    return G.EVENTS.filter(function(e){ return e.id === state.sel.id; })[0].t;
  }
  function select(kind, id){ state.sel = { kind: kind, id: id }; layout(); renderInfo(); updateClock(selAge()); }

  function row(k, v){ var r = el('div', 'wc-geo-irow'); r.appendChild(txt('span', 'k', k)); var vv = el('span', 'v'); if (typeof v === 'string') vv.textContent = v; else vv.appendChild(v); r.appendChild(vv); return r; }
  function chain(age){ return G.unitsAt(age).map(nm).join(' \u203a '); }

  function renderInfo(){
    var box = refs.info; box.innerHTML = '';
    if (!state.sel){ box.appendChild(txt('p', 'wc-ast-cap', L('i_none'))); return; }
    if (state.sel.kind === 'unit'){
      var u = G.byId[state.sel.id], dur = u.start - u.end;
      var head = el('div', 'wc-geo-ihead'), sw = el('i', 'wc-geo-sw'); sw.style.background = u.color;
      head.appendChild(sw); head.appendChild(txt('b', '', nm(u))); head.appendChild(txt('span', 'wc-chip', L('r_' + u.rank)));
      box.appendChild(head);
      box.appendChild(row(L('i_start'), fmtAge(u.start) + ' ' + L('ago') + (u.sd > 0 ? '  ' + L('i_pm') + ' ' + fmtSd(u.sd) : '')));
      box.appendChild(row(L('i_end'), u.end === 0 ? L('today') : fmtAge(u.end) + ' ' + L('ago')));
      box.appendChild(row(L('i_dur'), fmtDur(dur) + '  (' + trim(dur / G.EARTH_MA * 100, dur / G.EARTH_MA * 100 < 1 ? 3 : 1) + '% ' + L('i_share') + ')'));
      box.appendChild(row(L('i_clock'), clockStr(u.start)));
      var d = txt('span', 'wc-chip', L('d_' + u.def)); box.appendChild(row('', d));
      if (u.sd === 0 && u.def === 'gssa') box.appendChild(row('', L('i_conv')));
      var up = []; for (var pu = u.parent ? G.byId[u.parent] : null; pu; pu = pu.parent ? G.byId[pu.parent] : null) up.unshift(nm(pu));
      if (up.length) box.appendChild(row(L('i_in'), up.join(' \u203a ')));
      var inside = G.EVENTS.filter(function(e){ return e.t <= u.start && e.t >= u.end; })   // boundary events belong to both neighbours.sort(function(a, b){ return b.t - a.t; });
      if (inside.length){
        var wrap = el('div', 'wc-geo-chips');
        inside.forEach(function(e){ var b = el('button', 'wc-chip wc-geo-evchip'); b.type = 'button'; b.textContent = nm(e); b.style.borderColor = KIND_COLOR[e.kind]; b.addEventListener('click', function(){ select('event', e.id); }); wrap.appendChild(b); });
        box.appendChild(row(L('i_events'), wrap));
      }
      var zb = el('button', 'wc-btn wc-btn-ghost'); zb.type = 'button'; zb.textContent = L('zoom');
      zb.addEventListener('click', function(){ var pad_ = dur * 0.06; setView(u.start + pad_, Math.max(0, u.end - pad_), true); });
      box.appendChild(zb);
    } else {
      var e = G.EVENTS.filter(function(x){ return x.id === state.sel.id; })[0];
      var head2 = el('div', 'wc-geo-ihead'), sw2 = el('i', 'wc-geo-sw'); sw2.style.background = KIND_COLOR[e.kind];
      head2.appendChild(sw2); head2.appendChild(txt('b', '', nm(e))); var cb = txt('span', 'wc-chip wc-geo-cert wc-geo-cert-' + e.cert, L('c_' + e.cert)); cb.title = L('c_' + e.cert + '_t'); head2.appendChild(cb);
      box.appendChild(head2);
      box.appendChild(txt('p', 'wc-ast-cap', e.p[lang()] || e.p.en));
      var when = fmtAge(e.t) + ' ' + L('ago') + (e.sd ? '  ' + L('i_pm') + ' ' + fmtSd(e.sd) : '');
      box.appendChild(row(L('i_start'), when));
      if (e.from !== null) box.appendChild(row(L('i_range'), fmtAge(e.from) + ' \u2013 ' + fmtAge(e.to)));
      box.appendChild(row(L('i_in'), chain(e.t - 1e-9 > 0 ? e.t - 1e-9 : 0)));
      box.appendChild(row(L('i_clock'), clockStr(e.t)));
      var zb2 = el('button', 'wc-btn wc-btn-ghost'); zb2.type = 'button'; zb2.textContent = L('zoom');
      zb2.addEventListener('click', function(){
        var w = Math.max(e.t * 0.5, (e.from !== null ? e.from - e.to : 0) * 3, 1e-4), a0 = e.t + w, a1 = Math.max(0, e.t - w);
        setView(a0, a1, true);
      });
      box.appendChild(zb2);
    }
  }

  function init(coreApi, panelEl){
    core = coreApi; panel = panelEl; G = window.WCGeoData; C = window.WCChart;
    L = function(k){ var d = DICT[core.lang()] || DICT.en; return d[k] === undefined ? k : d[k]; };
    panel.className = (panel.className + ' wc-geo').trim();
    build();
    core.onLang(function(){ build(); });
    panel.hidden = false;
  }

  window.WCGeoTime = {
    init: init, _state: state, _select: select, _setView: setView, _cursor: setCursor,
    _fmt: function(ma){ return fmtAge(ma); }, _clock: function(ma){ return clockStr(ma); }, _back: goBack
  };
})();
