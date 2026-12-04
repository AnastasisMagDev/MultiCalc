/* =====================================================================
   MODULE-13 · World Clock — wc-solar.js
   Where is the Sun right now? Pure maths, no DOM, no timers.

   Method: the NOAA / Meeus low-precision solar position algorithm
   (apparent ecliptic longitude -> declination and equation of time ->
   hour angle -> elevation / azimuth). Accuracy is about 0.01°, far more
   than the day/night indicator needs, and it is the same engine the
   upcoming Astronomical Time feature (sunrise, sunset, twilight, solar
   noon, equation of time) will build on.

   Conventions: latitude north +, longitude EAST +, times are Unix
   milliseconds (UTC), elevation is the geometric angle of the Sun's
   centre above the horizon in degrees, azimuth is clockwise from north.
   ===================================================================== */
(function(){
  "use strict";

  var RAD = Math.PI / 180, DEG = 180 / Math.PI;

  /* Sun's elevation at which sunrise / sunset is officially defined:
     -0.833° = 34' atmospheric refraction + 16' solar semi-diameter. */
  var HORIZON = -0.833;
  var CIVIL = -6, NAUTICAL = -12, ASTRONOMICAL = -18;

  function position(ms, lat, lon){
    var jd = ms / 86400000 + 2440587.5;
    var T = (jd - 2451545.0) / 36525.0;

    var L0 = (280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360;
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var Mr = M * RAD;
    var C = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
            Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) +
            Math.sin(3 * Mr) * 0.000289;
    var trueLong = L0 + C;
    var omega = 125.04 - 1934.136 * T;
    var lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega * RAD);

    var eps0 = 23 + (26 + ((21.448 - T * (46.815 + T * (0.00059 - T * 0.001813)))) / 60) / 60;
    var eps = eps0 + 0.00256 * Math.cos(omega * RAD);

    var decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD)); // radians

    var y = Math.tan(eps * RAD / 2); y *= y;
    var L0r = L0 * RAD;
    var eqt = 4 * DEG * (y * Math.sin(2 * L0r) - 2 * e * Math.sin(Mr) +
              4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) -
              0.5 * y * y * Math.sin(4 * L0r) - 1.25 * e * e * Math.sin(2 * Mr)); // minutes

    var minutesUTC = ((ms % 86400000) + 86400000) % 86400000 / 60000;
    var tst = ((minutesUTC + eqt + 4 * lon) % 1440 + 1440) % 1440;   // true solar time, minutes
    var ha = tst / 4 - 180;                                          // hour angle, degrees
    var har = ha * RAD, latr = lat * RAD;

    var sinEl = Math.sin(latr) * Math.sin(decl) + Math.cos(latr) * Math.cos(decl) * Math.cos(har);
    sinEl = Math.max(-1, Math.min(1, sinEl));
    var elev = Math.asin(sinEl) * DEG;

    // azimuth, clockwise from north: atan2 form (hour angle H positive in the afternoon / west)
    var az = Math.atan2(Math.sin(har), Math.cos(har) * Math.sin(latr) - Math.tan(decl) * Math.cos(latr)) * DEG + 180;
    az = ((az % 360) + 360) % 360;
    if (Math.abs(lat) > 89.99) az = NaN; // azimuth undefined at the poles

    var ra = Math.atan2(Math.cos(eps * RAD) * Math.sin(lambda * RAD), Math.cos(lambda * RAD)) * DEG;
    ra = ((ra % 360) + 360) % 360;
    return { elev: elev, azim: az, decl: decl * DEG, eqt: eqt, tst: tst, ra: ra, eps: eps };
  }

  /* Day / dawn / dusk / night from elevation, plus whether the Sun is rising.
     "dawn" and "dusk" are the civil-twilight band (-6° .. -0.833°); darker than
     that is night (nautical and astronomical twilight belong to the Astronomical
     Time feature). */
  function phase(ms, lat, lon){
    var p = position(ms, lat, lon);
    var next = position(ms + 60000, lat, lon);
    var rising = next.elev > p.elev;
    var name;
    if (p.elev > HORIZON) name = 'day';
    else if (p.elev > CIVIL) name = rising ? 'dawn' : 'dusk';
    else name = 'night';
    return { name: name, elev: p.elev, azim: p.azim, rising: rising };
  }

  /* ---------------------------------------------------------------
     Events of one local day: sunrise / sunset, the three twilights,
     solar noon, and how long the Sun is up. Everything is found by
     scanning the Sun's elevation every 2 minutes and bisecting each
     crossing down to < 0.5 s, so polar cases (midnight sun, polar night,
     twilight that never ends) come out right with no special formulas.
     ---------------------------------------------------------------- */
  var STEP = 120000;

  function elevAt(ms, lat, lon){ return position(ms, lat, lon).elev; }

  /* Every instant in [startMs, endMs] at which the Sun's elevation crosses `thr`. */
  function crossings(startMs, endMs, lat, lon, thr){
    var out = [], pt = startMs, pv = elevAt(pt, lat, lon) - thr;
    for (var t = startMs + STEP; pt < endMs; t += STEP){
      if (t > endMs) t = endMs;
      var v = elevAt(t, lat, lon) - thr;
      if ((pv < 0) !== (v < 0)){
        var a = pt, b = t, va = pv;
        while (b - a > 250){
          var m = Math.floor((a + b) / 2), vm = elevAt(m, lat, lon) - thr;
          if ((vm < 0) === (va < 0)){ a = m; va = vm; } else b = m;
        }
        out.push({ ms: Math.round((a + b) / 2), rising: v >= 0 });
      }
      pt = t; pv = v;
    }
    return out;
  }

  /* Solar noon (upper transit): the instant true solar time = 12:00. */
  function transit(guessMs, lat, lon){
    var t = guessMs;
    for (var i = 0; i < 4; i++){
      var d = 720 - position(t, lat, lon).tst;
      if (d > 720) d -= 1440; if (d < -720) d += 1440;
      t += d * 60000;
    }
    return t;
  }

  function classOf(elev){
    if (elev > HORIZON) return 'day';
    if (elev > CIVIL) return 'civil';
    if (elev > NAUTICAL) return 'naut';
    if (elev > ASTRONOMICAL) return 'astro';
    return 'night';
  }

  var DEFS = [['sun', HORIZON], ['civil', CIVIL], ['naut', NAUTICAL], ['astro', ASTRONOMICAL]];

  /* startMs / endMs delimit the local calendar day (UTC milliseconds). */
  function day(startMs, endMs, lat, lon){
    var ext = endMs + 86400000, events = {}, bounds = [], aboveMs = 0;
    var noon = transit((startMs + endMs) / 2, lat, lon);
    var noonElev = elevAt(noon, lat, lon);

    DEFS.forEach(function(d){
      var all = crossings(startMs, ext, lat, lon, d[1]);
      var inWin = all.filter(function(c){ return c.ms < endMs; });
      var rise = null, set = null;
      for (var i = 0; i < inWin.length; i++) if (inWin[i].rising){ rise = inWin[i].ms; break; }
      var from = rise === null ? startMs : rise;
      for (var j = 0; j < all.length; j++) if (!all[j].rising && all[j].ms >= from){ set = all[j].ms; break; }
      var state = 'normal';
      if (rise === null && set === null) state = noonElev > d[1] ? 'always' : 'never';
      events[d[0]] = { rise: rise, set: set, state: state };
      inWin.forEach(function(c){ bounds.push(c.ms); });

      if (d[0] === 'sun'){
        var up = elevAt(startMs, lat, lon) > d[1], last = startMs;
        inWin.forEach(function(c){ if (up) aboveMs += c.ms - last; up = c.rising; last = c.ms; });
        if (up) aboveMs += endMs - last;
      }
    });

    bounds.sort(function(a, b){ return a - b; });
    var edges = [startMs].concat(bounds, [endMs]), bands = [];
    for (var k = 0; k < edges.length - 1; k++){
      if (edges[k + 1] <= edges[k]) continue;
      var cls = classOf(elevAt((edges[k] + edges[k + 1]) / 2, lat, lon));
      if (bands.length && bands[bands.length - 1].cls === cls) bands[bands.length - 1].to = edges[k + 1];
      else bands.push({ from: edges[k], to: edges[k + 1], cls: cls });
    }
    var nadir = noon - 43200000 >= startMs ? noon - 43200000 : noon + 43200000;
    return { events: events, noon: noon, noonElev: noonElev, nadir: nadir, aboveMs: aboveMs, bands: bands };
  }

  /* The equation of time is the sum of two slow effects (plus small terms):
     the tilt of the axis (period 6 months) and the ellipse of the orbit (period 1 year). */
  function eotParts(ms){
    var T = (ms / 86400000 + 2440587.5 - 2451545.0) / 36525.0;
    var L0 = (280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360;
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var p = position(ms, 0, 0), y = Math.tan(p.eps * RAD / 2); y *= y;
    return { total: p.eqt, obl: 4 * DEG * y * Math.sin(2 * L0 * RAD), ecc: -4 * DEG * 2 * e * Math.sin(M * RAD), decl: p.decl };
  }

  window.WCSolar = {
    eotParts: eotParts,
    crossings: crossings, transit: transit, day: day, classOf: classOf, position: position, phase: phase, HORIZON: HORIZON, CIVIL: CIVIL, NAUTICAL: NAUTICAL, ASTRONOMICAL: ASTRONOMICAL };
})();
