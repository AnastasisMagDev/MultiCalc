/* =====================================================================
   MODULE-13 · World Clock — wc-radiometric.js
   Radiometric Dating Lab (part of the Geochronology section)

   This is how the ages in the Geological Time Explorer are actually
   measured: a radioactive "parent" isotope decays at a fixed rate into
   a "daughter", so the ratio daughter/parent in a closed mineral is a
   clock that started when the mineral crystallised.

       parent left     P(t) = P0 · e^(−λt)            λ = ln 2 / half-life
       daughter made   D(t) = P0 · b · (1 − e^(−λt))  b = 1, except ⁴⁰K (b ≈ 0.105)
       the clock       t = ln(1 + D/(b·P)) / λ

   Eight systems with their recommended decay constants. The chart shows
   both curves for the chosen system; drag over it (or use the slider) to
   move the age, or type a measured ratio to get an age with its
   uncertainty. Famous samples set the chart to their real ages.

   Assumptions stated plainly: a closed system and no daughter present at
   the start. Real laboratories test those assumptions with isochrons and
   concordia diagrams and combine several systems.
   Decay constants are the commonly used recommended values; their
   uncertainties are approximate.
   ===================================================================== */
(function(){
  "use strict";

  var LN2 = Math.LN2;

  /* λ in 1/year, rel = relative uncertainty of λ, b = branching fraction to the measured daughter */
  var SYSTEMS = [
    { id:'u238', p:'<sup>238</sup>U',  d:'<sup>206</sup>Pb', ratio:'<sup>206</sup>Pb*/<sup>238</sup>U', lam:1.55125e-10, rel:0.0007, b:1,
      mat:{ el:'ζιρκόνιο, μοναζίτης', en:'zircon, monazite', es:'circón, monacita' } },
    { id:'u235', p:'<sup>235</sup>U',  d:'<sup>207</sup>Pb', ratio:'<sup>207</sup>Pb*/<sup>235</sup>U', lam:9.8485e-10, rel:0.0007, b:1,
      mat:{ el:'ζιρκόνιο, μοναζίτης', en:'zircon, monazite', es:'circón, monacita' } },
    { id:'th232', p:'<sup>232</sup>Th', d:'<sup>208</sup>Pb', ratio:'<sup>208</sup>Pb*/<sup>232</sup>Th', lam:4.9475e-11, rel:0.003, b:1,
      mat:{ el:'μοναζίτης, ζιρκόνιο, θορίτης', en:'monazite, zircon, thorite', es:'monacita, circón, torita' } },
    { id:'k40', p:'<sup>40</sup>K',    d:'<sup>40</sup>Ar', ratio:'<sup>40</sup>Ar*/<sup>40</sup>K', lam:5.543e-10, rel:0.01, b:0.581 / 5.543,
      mat:{ el:'βιοτίτης, κεράτοστιλβη, σανιδίνη (K–Ar, Ar–Ar)', en:'biotite, hornblende, sanidine (K–Ar, Ar–Ar)', es:'biotita, hornblenda, sanidina (K–Ar, Ar–Ar)' } },
    { id:'rb87', p:'<sup>87</sup>Rb',  d:'<sup>87</sup>Sr', ratio:'<sup>87</sup>Sr*/<sup>87</sup>Rb', lam:1.3972e-11, rel:0.004, b:1,
      mat:{ el:'μαρμαρυγίας, καλιούχος άστριος, ολόκληρο πέτρωμα', en:'mica, K-feldspar, whole rock', es:'mica, feldespato potásico, roca total' } },
    { id:'sm147', p:'<sup>147</sup>Sm', d:'<sup>143</sup>Nd', ratio:'<sup>143</sup>Nd*/<sup>147</sup>Sm', lam:6.54e-12, rel:0.007, b:1,
      mat:{ el:'γρανάτης, ολόκληρο πέτρωμα', en:'garnet, whole rock', es:'granate, roca total' } },
    { id:'lu176', p:'<sup>176</sup>Lu', d:'<sup>176</sup>Hf', ratio:'<sup>176</sup>Hf*/<sup>176</sup>Lu', lam:1.867e-11, rel:0.004, b:1,
      mat:{ el:'γρανάτης, απατίτης, ζιρκόνιο', en:'garnet, apatite, zircon', es:'granate, apatito, circón' } },
    { id:'c14', p:'<sup>14</sup>C',    d:'<sup>14</sup>N', ratio:'<sup>14</sup>C / <sup>12</sup>C (% modern)', lam: LN2 / 5730, rel:0.007, b:1, frac:true,
      mat:{ el:'ξύλο, κόκκαλο, κάρβουνο, όστρακα (έως ≈ 50.000 έτη)', en:'wood, bone, charcoal, shell (up to ≈ 50,000 years)', es:'madera, hueso, carbón, conchas (hasta ≈ 50.000 años)' } }
  ];
  var byId = {}; SYSTEMS.forEach(function(s){ byId[s.id] = s; });

  /* ---------- the maths (pure, exported for tests) ---------- */
  function halfLife(s){ return LN2 / s.lam; }
  function parentFrac(s, t){ return Math.exp(-s.lam * t); }
  function daughterFrac(s, t){ return s.b * (1 - Math.exp(-s.lam * t)); }
  function ratioAt(s, t){ var P = parentFrac(s, t); return s.frac ? P : daughterFrac(s, t) / P; }
  function ageFromRatio(s, R){
    if (!(R > 0)) return 0;
    return s.frac ? -Math.log(R) / s.lam : Math.log(1 + R / s.b) / s.lam;
  }
  /* uncertainty of the age from the ratio's relative error and the decay constant's */
  function sigmaAge(s, R, relR){
    var t = ageFromRatio(s, R), dR = R * relR;
    var dtdR = s.frac ? 1 / (s.lam * R) : 1 / (s.lam * (s.b + R));
    return Math.sqrt(Math.pow(dtdR * dR, 2) + Math.pow(t * s.rel, 2));
  }

  var SAMPLES = [
    { id:'jack', sys:'u238', t:4.404e9, n:{ el:'Ζιρκόνιο Jack Hills (παλαιότερο ορυκτό)', en:'Jack Hills zircon (oldest mineral)', es:'Circón de Jack Hills (mineral más antiguo)' } },
    { id:'acasta', sys:'u238', t:4.03e9, n:{ el:'Γνεύσιος Acasta (παλαιότερο πέτρωμα)', en:'Acasta Gneiss (oldest rock)', es:'Gneis de Acasta (roca más antigua)' } },
    { id:'chicx', sys:'k40', t:66.04e6, n:{ el:'Όριο Κρητιδικού–Παλαιογενούς (Ar–Ar)', en:'Cretaceous–Paleogene boundary (Ar–Ar)', es:'Límite Cretácico–Paleógeno (Ar–Ar)' } },
    { id:'olduvai', sys:'k40', t:1.79e6, n:{ el:'Τούφος Olduvai, Κλίνη I (K–Ar)', en:'Olduvai Bed I tuff (K–Ar)', es:'Toba de Olduvai, Lecho I (K–Ar)' } },
    { id:'lascaux', sys:'c14', t:17000, n:{ el:'Ζωγραφιές Lascaux (¹⁴C)', en:'Lascaux paintings (¹⁴C)', es:'Pinturas de Lascaux (¹⁴C)' } },
    { id:'otzi', sys:'c14', t:5300, n:{ el:'Ötzi, ο άνθρωπος του πάγου (¹⁴C)', en:'Ötzi the Iceman (¹⁴C)', es:'Ötzi, el hombre de hielo (¹⁴C)' } }
  ];

  var DICT = {
    el: { eyebrow:'ΓΕΩΧΡΟΝΟΛΟΓΙΑ · ΡΑΔΙΟΧΡΟΝΟΛΟΓΗΣΗ', title:'Εργαστήριο Ραδιοχρονολόγησης',
      intro:'Έτσι μετριούνται πραγματικά οι ηλικίες των πετρωμάτων: ένα ραδιενεργό ισότοπο διασπάται με σταθερό ρυθμό, οπότε ο λόγος θυγατρικό/μητρικό σε ένα ορυκτό είναι ένα ρολόι που ξεκίνησε όταν κρυσταλλώθηκε. Σύρε πάνω στο διάγραμμα ή χρησιμοποίησε τον δρομέα.',
      sys:'Σύστημα', range:'Εύρος', hl:'ημιζωή', age:'Ηλικία', parent:'Μητρικό που απομένει', daughter:'Θυγατρικό που σχηματίστηκε', ratio:'Λόγος', context:'Σε γεωλογικούς όρους',
      x_t:'χρόνος από την κρυστάλλωση', y_t:'% του αρχικού μητρικού', slider:'Ηλικία', samples:'Γνωστά δείγματα', mat:'Τυπικά υλικά',
      calc:'Από μέτρηση σε ηλικία', in_ratio:'Μετρημένος λόγος', in_unc:'Σχετικό σφάλμα (%)', out_age:'Ηλικία', out_unc:'Αβεβαιότητα (σφάλμα μέτρησης και σταθεράς διάσπασης)',
      eq:'Εξίσωση', eq_dp:'t = ln(1 + D / (b·P)) / λ', eq_f:'t = −ln(f) / λ', eq_b:'b = ποσοστό των διασπάσεων που δίνουν το μετρούμενο θυγατρικό',
      limit:'μητρικό < 1%: πρακτικά αδύνατη μέτρηση', earth:'Γη 4,54 Ga', today:'σήμερα', bad:'Δώσε θετικό αριθμό.',
      note:'Υποθέσεις: κλειστό σύστημα και μηδενικό θυγατρικό στην αρχή. Τα πραγματικά εργαστήρια τις ελέγχουν με ισόχρονες (isochrons) και διαγράμματα συμφωνίας (concordia). Οι σταθερές διάσπασης είναι οι συνήθεις συνιστώμενες τιμές με προσεγγιστικές αβεβαιότητες.',
      yr:'έτη', ratio_pct:'% σύγχρονου' },
    en: { eyebrow:'GEOCHRONOLOGY · RADIOMETRIC DATING', title:'Radiometric Dating Lab',
      intro:'This is how rock ages are really measured: a radioactive isotope decays at a fixed rate, so the daughter/parent ratio in a mineral is a clock that started when it crystallised. Drag over the chart or use the slider.',
      sys:'System', range:'Range', hl:'half-life', age:'Age', parent:'Parent remaining', daughter:'Daughter formed', ratio:'Ratio', context:'In geological terms',
      x_t:'time since crystallisation', y_t:'% of the original parent', slider:'Age', samples:'Famous samples', mat:'Typical materials',
      calc:'From a measurement to an age', in_ratio:'Measured ratio', in_unc:'Relative error (%)', out_age:'Age', out_unc:'Uncertainty (measurement error and decay constant)',
      eq:'Equation', eq_dp:'t = ln(1 + D / (b·P)) / λ', eq_f:'t = −ln(f) / λ', eq_b:'b = share of decays that give the measured daughter',
      limit:'parent < 1%: practically unmeasurable', earth:'Earth 4.54 Ga', today:'today', bad:'Enter a positive number.',
      note:'Assumptions: a closed system and no daughter at the start. Real laboratories test them with isochrons and concordia diagrams. Decay constants are the commonly used recommended values with approximate uncertainties.',
      yr:'years', ratio_pct:'% modern' },
    es: { eyebrow:'GEOCRONOLOGÍA · DATACIÓN RADIOMÉTRICA', title:'Laboratorio de datación radiométrica',
      intro:'Así se miden de verdad las edades de las rocas: un isótopo radiactivo se desintegra a un ritmo fijo, así que la relación hijo/padre en un mineral es un reloj que empezó cuando cristalizó. Arrastra sobre el gráfico o usa el control deslizante.',
      sys:'Sistema', range:'Rango', hl:'semivida', age:'Edad', parent:'Padre restante', daughter:'Hijo formado', ratio:'Relación', context:'En términos geológicos',
      x_t:'tiempo desde la cristalización', y_t:'% del padre original', slider:'Edad', samples:'Muestras famosas', mat:'Materiales típicos',
      calc:'De una medición a una edad', in_ratio:'Relación medida', in_unc:'Error relativo (%)', out_age:'Edad', out_unc:'Incertidumbre (error de medida y constante de desintegración)',
      eq:'Ecuación', eq_dp:'t = ln(1 + D / (b·P)) / λ', eq_f:'t = −ln(f) / λ', eq_b:'b = fracción de las desintegraciones que dan el hijo medido',
      limit:'padre < 1 %: prácticamente imposible de medir', earth:'Tierra 4,54 Ga', today:'hoy', bad:'Introduce un número positivo.',
      note:'Supuestos: sistema cerrado y ningún hijo al principio. Los laboratorios reales lo comprueban con isocronas y diagramas de concordia. Las constantes de desintegración son los valores recomendados de uso común con incertidumbres aproximadas.',
      yr:'años', ratio_pct:'% moderno' }
  };

  var core, G, C, panel, L = function(k){ return k; };
  var refs = {}, state = { sys: 'u238', n: 3, h: 1.0, err: 1 };   // h = age in half-lives
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, cls){ var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function txt(tag, cls, t){ var e = el(tag, cls); e.textContent = t; return e; }
  function lang(){ return core.lang(); }
  function sys(){ return byId[state.sys]; }

  function sig(v, n){
    if (v === 0) return '0';
    var s = (+v).toPrecision(n || 4);
    if (/e/.test(s)) s = (+s).toString();
    if (s.indexOf('.') !== -1 && !/e/.test(s)) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return lang() === 'en' ? s : s.replace('.', ',');
  }
  function fmtYears(t){
    if (t >= 1e9) return sig(t / 1e9, 4) + ' Ga';
    if (t >= 1e6) return sig(t / 1e6, 4) + ' Ma';
    if (t >= 1e4) return sig(t / 1e3, 4) + ' ka';
    return sig(t, 4) + ' ' + L('yr');
  }
  function fmtPct(f){ return (f * 100 >= 10 ? (f * 100).toFixed(1) : (f * 100).toFixed(f * 100 >= 1 ? 2 : 3)).replace('.', lang() === 'en' ? '.' : ','); }

  /* ---------- the chart (SVG string, redrawn on every change) ---------- */
  var W = 360, H = 230, M = { l: 38, r: 12, t: 14, b: 44 };
  function chartSVG(){
    var s = sys(), N = state.n, hl = halfLife(s), pw = W - M.l - M.r, ph = H - M.t - M.b;
    var X = function(h){ return M.l + h / N * pw; }, Y = function(f){ return M.t + (1 - f) * ph; };
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="wc-ast-svg wc-rad-svg" role="img" aria-hidden="true">';
    /* region where the parent is < 1 % */
    var h1 = Math.log(100) / LN2;
    if (h1 < N) out += '<rect x="' + X(h1).toFixed(1) + '" y="' + M.t + '" width="' + (X(N) - X(h1)).toFixed(1) + '" height="' + ph + '" class="wc-rad-limit"/>';
    /* grid and axes */
    [0, 0.25, 0.5, 0.75, 1].forEach(function(f){
      out += '<line x1="' + M.l + '" y1="' + Y(f).toFixed(1) + '" x2="' + (W - M.r) + '" y2="' + Y(f).toFixed(1) + '" class="' + (f === 0.5 ? 'wc-rad-half' : 'wc-ast-grid') + '"/>';
      out += '<text x="' + (M.l - 5) + '" y="' + (Y(f) + 3).toFixed(1) + '" text-anchor="end" class="wc-ast-tk">' + Math.round(f * 100) + '</text>';
    });
    var ticks = window.WCChart ? window.WCChart.niceTicks(0, N, N <= 1 ? 5 : N <= 3 ? 6 : 8) : [0, N];
    ticks.forEach(function(k, idx){
      out += '<line x1="' + X(k).toFixed(1) + '" y1="' + M.t + '" x2="' + X(k).toFixed(1) + '" y2="' + (M.t + ph) + '" class="wc-ast-grid"/>';
      out += '<text x="' + X(k).toFixed(1) + '" y="' + (H - 28) + '" text-anchor="middle" class="wc-ast-tk">' + sig(k, 2) + ' t\u00bd</text>';
      if (k > 0 && (ticks.length <= 6 || idx % 2 === 0)) out += '<text x="' + X(k).toFixed(1) + '" y="' + (H - 17) + '" text-anchor="middle" class="wc-ast-tk wc-rad-tt">' + fmtYears(k * hl) + '</text>';
    });
    out += '<text x="' + (M.l + pw / 2) + '" y="' + (H - 3) + '" text-anchor="middle" class="wc-ast-tk">' + L('x_t') + '</text>';
    out += '<text x="8" y="' + (M.t + ph / 2) + '" text-anchor="middle" transform="rotate(-90 8 ' + (M.t + ph / 2) + ')" class="wc-ast-tk">' + L('y_t') + '</text>';
    /* curves */
    var pp = '', dd = '', cc = '', n = 96;
    for (var i = 0; i <= n; i++){
      var h = N * i / n, P = Math.exp(-LN2 * h), D = s.b * (1 - P), c = (1 - s.b) * (1 - P);
      pp += (i ? 'L' : 'M') + X(h).toFixed(1) + ' ' + Y(P).toFixed(1);
      dd += (i ? 'L' : 'M') + X(h).toFixed(1) + ' ' + Y(D).toFixed(1);
      if (s.b < 1) cc += (i ? 'L' : 'M') + X(h).toFixed(1) + ' ' + Y(c).toFixed(1);
    }
    out += '<path d="' + dd + '" class="wc-rad-daughter"/><path d="' + pp + '" class="wc-rad-parent"/>';
    if (s.b < 1) out += '<path d="' + cc + '" class="wc-rad-other"/>';
    /* reference: the age of the Earth */
    var hE = 4.54e9 / hl;
    if (hE < N * 0.985) out += '<line x1="' + X(hE).toFixed(1) + '" y1="' + M.t + '" x2="' + X(hE).toFixed(1) + '" y2="' + (M.t + ph) + '" class="wc-rad-earth"/><text x="' + (X(hE) + 3).toFixed(1) + '" y="' + (M.t + 9) + '" class="wc-ast-tk">' + L('earth') + '</text>';
    /* sample markers on the axis */
    SAMPLES.forEach(function(sm){
      if (sm.sys !== s.id) return; var hh = sm.t / hl; if (hh > N) return;
      out += '<circle cx="' + X(hh).toFixed(1) + '" cy="' + (M.t + ph) + '" r="3.2" class="wc-rad-sample"/>';
    });
    /* the current age */
    var hx = Math.min(state.h, N), Pc = Math.exp(-LN2 * hx), Dc = s.b * (1 - Pc);
    out += '<line x1="' + X(hx).toFixed(1) + '" y1="' + M.t + '" x2="' + X(hx).toFixed(1) + '" y2="' + (M.t + ph) + '" class="wc-rad-now"/>';
    out += '<circle cx="' + X(hx).toFixed(1) + '" cy="' + Y(Pc).toFixed(1) + '" r="4.5" class="wc-rad-dotp"/><circle cx="' + X(hx).toFixed(1) + '" cy="' + Y(Dc).toFixed(1) + '" r="4.5" class="wc-rad-dotd"/>';
    out += '<g class="wc-rad-legend"><line x1="' + (W - 112) + '" y1="' + (M.t + 8) + '" x2="' + (W - 98) + '" y2="' + (M.t + 8) + '" class="wc-rad-parent"/><text x="' + (W - 94) + '" y="' + (M.t + 11) + '" class="wc-ast-tk">' + s.p.replace(/<\/?sup>/g, '') + '</text>' +
           '<line x1="' + (W - 60) + '" y1="' + (M.t + 8) + '" x2="' + (W - 46) + '" y2="' + (M.t + 8) + '" class="wc-rad-daughter"/><text x="' + (W - 42) + '" y="' + (M.t + 11) + '" class="wc-ast-tk">' + s.d.replace(/<\/?sup>/g, '') + '</text></g>';
    return out + '</svg>';
  }

  /* ---------- readouts ---------- */
  function ageYears(){ return state.h * halfLife(sys()); }
  function context(tYears){
    var ma = tYears / 1e6;
    if (!G || ma > G.EARTH_MA + G.EARTH_SD) return '\u2014';
    var us = G.unitsAt(Math.max(0, ma - 1e-9 > 0 ? ma - 1e-9 : 0)).map(function(u){ return u.n[lang()] || u.n.en; });
    return us.length ? us.join(' \u203a ') : '\u2014';   // general > specific, like a breadcrumb
  }
  function update(){
    var s = sys(), t = ageYears(), P = parentFrac(s, t), D = daughterFrac(s, t);
    refs.chart.innerHTML = chartSVG();
    refs.slider.max = String(state.n); refs.slider.step = String(state.n / 1000); refs.slider.value = String(state.h);
    refs.rAge.textContent = fmtYears(t);
    refs.rParent.textContent = fmtPct(P) + ' %';
    refs.rDaughter.textContent = fmtPct(D) + ' %' + (s.b < 1 ? '  (' + s.d.replace(/<\/?sup>/g, '') + ')' : '');
    var R = ratioAt(s, t);
    refs.rRatio.textContent = s.frac ? fmtPct(R) + ' ' + L('ratio_pct') : sig(R, 4);
    refs.rCtx.textContent = context(t);
    refs.inRatio.value = s.frac ? fmtPct(R).replace(',', '.') : String(+R.toPrecision(5));
    calcFromInput();
  }
  function parseNum(v){ var x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : NaN; }
  function calcFromInput(){
    var s = sys(), R = parseNum(refs.inRatio.value), e = parseNum(refs.inErr.value);
    refs.eq.innerHTML = L('eq') + ': <b>' + (s.frac ? L('eq_f') : L('eq_dp')) + '</b>' + (s.b < 1 ? '  \u00b7  b = ' + sig(s.b, 4) : '') + '  \u00b7  \u03bb = ' + sig(s.lam, 5) + ' / ' + L('yr');
    if (!(R > 0) || !(e >= 0)){ refs.oAge.textContent = L('bad'); refs.oUnc.textContent = ''; return; }
    var f = s.frac ? R / 100 : R;
    var t = ageFromRatio(s, f), sd = sigmaAge(s, f, e / 100);
    refs.oAge.textContent = fmtYears(t) + '  \u00b1 ' + fmtYears(sd);
    refs.oUnc.textContent = '\u00b1 ' + sig(sd / t * 100, 2) + ' %';
  }

  function setSystem(id, keepAge){
    state.sys = id;
    if (!keepAge){ state.h = 1; state.n = 3; }
    refreshChips(); renderMat(); update();
  }
  function setAgeYears(t){ state.h = Math.max(0, t / halfLife(sys())); state.n = state.h < 0.09 ? 0.1 : state.h < 0.9 ? 1 : state.h < 2.7 ? 3 : 8; refreshChips(); update(); }

  var chipRefs = [];
  function refreshChips(){
    chipRefs.forEach(function(c){ c[0].className = 'wc-pick-chip' + (c[1] === state.sys ? ' is-on' : ''); });
    refs.rangeChips.forEach(function(c){ c[0].className = 'wc-pick-chip' + (c[1] === state.n ? ' is-on' : ''); });
  }
  function renderMat(){
    var s = sys(), hl = halfLife(s);
    refs.hlTxt.innerHTML = L('hl') + ' (' + s.p + ' \u2192 ' + s.d + '): <b>' + fmtYears(hl) + '</b>  \u00b7  ' + L('mat') + ': ' + (s.mat[lang()] || s.mat.en);
  }

  /* ---------- build ---------- */
  function build(){
    panel.innerHTML = ''; refs = {}; chipRefs = [];
    var eb = el('div', 'wc-eyebrow'); eb.appendChild(el('span', 'wc-dot')); eb.appendChild(txt('span', '', L('eyebrow')));
    var title = txt('h2', 'section-title', L('title')); title.id = 'wc-rad-title'; panel.setAttribute('aria-labelledby', 'wc-rad-title');
    panel.appendChild(eb); panel.appendChild(title); panel.appendChild(txt('p', 'wc-ast-intro', L('intro')));

    var chips = el('div', 'wc-geo-bar');
    SYSTEMS.forEach(function(s){
      var b = el('button', 'wc-pick-chip'); b.type = 'button'; b.innerHTML = s.p + '\u2192' + s.d;
      b.addEventListener('click', function(){ setSystem(s.id, false); });
      chips.appendChild(b); chipRefs.push([b, s.id]);
    });
    panel.appendChild(chips);
    refs.hlTxt = el('p', 'wc-ast-cap'); panel.appendChild(refs.hlTxt);

    var grid = el('div', 'wc-ast-grid');
    var cc = el('div', 'wc-ast-card');
    var rbar = el('div', 'wc-geo-bar'); rbar.appendChild(txt('span', 'wc-ast-lbl', L('range')));
    refs.rangeChips = [];
    [[0.1, '0,1 t\u00bd'], [1, '1 t\u00bd'], [3, '3 t\u00bd'], [8, '8 t\u00bd']].forEach(function(r){
      var b = el('button', 'wc-pick-chip'); b.type = 'button'; b.textContent = r[1];
      b.addEventListener('click', function(){ state.n = r[0]; if (state.h > state.n) state.h = state.n; refreshChips(); update(); });
      rbar.appendChild(b); refs.rangeChips.push([b, r[0]]);
    });
    cc.appendChild(rbar);
    refs.chart = el('div', 'wc-rad-chart'); cc.appendChild(refs.chart);
    refs.slider = el('input', 'wc-rad-slider'); refs.slider.type = 'range'; refs.slider.min = '0'; refs.slider.max = String(state.n); refs.slider.step = String(state.n / 1000); refs.slider.value = String(state.h);
    refs.slider.setAttribute('aria-label', L('slider'));
    refs.slider.addEventListener('input', function(){ state.h = Math.min(parseFloat(refs.slider.value) || 0, state.n); update(); });
    cc.appendChild(refs.slider);
    grid.appendChild(cc);

    var rc = el('div', 'wc-ast-card');
    var mk = function(k){ var r = el('div', 'wc-ast-clock'), lb = el('div', 'wc-ast-clock-l'); lb.appendChild(txt('b', '', L(k))); var v = el('div', 'wc-ast-clock-v'); r.appendChild(lb); r.appendChild(v); rc.appendChild(r); return v; };
    refs.rAge = mk('age'); refs.rParent = mk('parent'); refs.rDaughter = mk('daughter'); refs.rRatio = mk('ratio'); refs.rCtx = mk('context');
    grid.appendChild(rc);
    panel.appendChild(grid);

    /* samples */
    var sp = el('div', 'wc-ast-card'); sp.appendChild(txt('h3', 'wc-ast-h', L('samples')));
    var sl = el('div', 'wc-geo-chips');
    SAMPLES.forEach(function(sm){
      var b = el('button', 'wc-chip wc-geo-evchip'); b.type = 'button'; b.textContent = sm.n[lang()] || sm.n.en;
      b.addEventListener('click', function(){ state.sys = sm.sys; state.n = 3; var hl = halfLife(byId[sm.sys]); state.h = sm.t / hl; state.n = state.h < 0.09 ? 0.1 : state.h < 0.9 ? 1 : state.h < 2.7 ? 3 : 8; refreshChips(); renderMat(); update(); });
      sl.appendChild(b);
    });
    sp.appendChild(sl);
    panel.appendChild(sp);

    /* calculator */
    var cp = el('div', 'wc-ast-card'); cp.appendChild(txt('h3', 'wc-ast-h', L('calc')));
    var inputs = el('div', 'wc-conv-inputs');
    var l1 = el('label'); l1.appendChild(txt('span', '', L('in_ratio'))); refs.inRatio = el('input'); refs.inRatio.type = 'text'; refs.inRatio.setAttribute('inputmode', 'decimal'); l1.appendChild(refs.inRatio);
    var l2 = el('label'); l2.appendChild(txt('span', '', L('in_unc'))); refs.inErr = el('input'); refs.inErr.type = 'text'; refs.inErr.setAttribute('inputmode', 'decimal'); refs.inErr.value = String(state.err); l2.appendChild(refs.inErr);
    inputs.appendChild(l1); inputs.appendChild(l2); cp.appendChild(inputs);
    refs.eq = el('p', 'wc-ast-cap'); cp.appendChild(refs.eq);
    var orow = el('div', 'wc-ast-clock'), olb = el('div', 'wc-ast-clock-l'); olb.appendChild(txt('b', '', L('out_age'))); olb.appendChild(txt('span', '', L('out_unc')));
    var ov = el('div', 'wc-ast-clock-v'); refs.oAge = el('span'); refs.oUnc = el('span', 'wc-chip'); ov.appendChild(refs.oAge); ov.appendChild(refs.oUnc);
    orow.appendChild(olb); orow.appendChild(ov); cp.appendChild(orow);
    cp.appendChild(txt('p', 'wc-conv-foot', L('eq_b')));
    panel.appendChild(cp);
    panel.appendChild(txt('p', 'wc-conv-foot', L('note')));

    var recalc = function(){ state.err = parseNum(refs.inErr.value) >= 0 ? parseNum(refs.inErr.value) : state.err; calcFromInput(); };
    refs.inRatio.addEventListener('input', recalc); refs.inErr.addEventListener('input', recalc);
    if (window.WCChart) window.WCChart.bindPointer(refs.chart, W, function(x){
      var pw = W - M.l - M.r, h = Math.max(0, Math.min(state.n, (x - M.l) / pw * state.n)); state.h = h; update();
    });
    refreshChips(); renderMat(); update();
  }

  function init(coreApi, panelEl){
    core = coreApi; panel = panelEl; G = window.WCGeoData; C = window.WCChart;
    L = function(k){ var d = DICT[core.lang()] || DICT.en; return d[k] === undefined ? k : d[k]; };
    panel.className = (panel.className + ' wc-rad').trim();
    state.h = 1; state.n = 3;
    build();
    core.onLang(function(){ build(); });
    panel.hidden = false;
  }

  window.WCRadio = {
    init: init, _state: state, _setAge: setAgeYears, _setSystem: setSystem,
    logic: { SYSTEMS: SYSTEMS, byId: byId, halfLife: halfLife, parentFrac: parentFrac, daughterFrac: daughterFrac, ratioAt: ratioAt, ageFromRatio: ageFromRatio, sigmaAge: sigmaAge, SAMPLES: SAMPLES }
  };
})();
