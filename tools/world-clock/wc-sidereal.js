/* =====================================================================
   MODULE-13 · World Clock — wc-sidereal.js
   Sidereal time: the Earth's rotation measured against the stars (more
   exactly against the vernal equinox) instead of against the Sun.
   Pure maths, no DOM, no timers.

   · GMST   mean sidereal time at Greenwich: IAU 1982 expression (Meeus,
            "Astronomical Algorithms" eq. 12.4). Uses UTC as UT1; UT1 and
            UTC never differ by more than 0.9 s, so the result is good to
            about a second of sidereal time, far better than the display needs.
   · GAST   apparent sidereal time: GMST + the equation of the equinoxes
            (nutation in longitude × cos ε), low-precision series from
            Meeus ch. 22, accurate to ~0.02 s.
   · LMST / LAST: add the observer's east longitude (15° = 1 hour).

   Constants (all derived from one number, the ratio below):
     mean solar day      = 86 400 s (SI)
     mean sidereal day   = 86 400 / 1.00273790935 = 86 164.0905 s = 23h 56m 04.0905s
     one solar day is 3m 55.909s longer than a sidereal day, so a star crosses
     your meridian ≈ 3m 56s earlier each (clock) day.
   ===================================================================== */
(function(){
  "use strict";

  var RAD = Math.PI / 180;
  var RATIO = 1.00273790935;                 // sidereal seconds per mean solar second
  var SOLAR_DAY_S = 86400;
  var SIDEREAL_DAY_S = SOLAR_DAY_S / RATIO;  // 86164.0905...

  function jd(ms){ return ms / 86400000 + 2440587.5; }
  function norm360(x){ return ((x % 360) + 360) % 360; }

  function gmstDeg(ms){
    var d = jd(ms) - 2451545.0, T = d / 36525;
    return norm360(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - T * T * T / 38710000);
  }

  /* Equation of the equinoxes in SECONDS of time. */
  function eqEquinoxesSec(ms){
    var T = (jd(ms) - 2451545.0) / 36525;
    var om = (125.04452 - 1934.136261 * T) * RAD;
    var L  = (280.4665 + 36000.7698 * T) * RAD;
    var Lp = (218.3165 + 481267.8813 * T) * RAD;
    var dpsi = -17.20 * Math.sin(om) - 1.32 * Math.sin(2 * L) - 0.23 * Math.sin(2 * Lp) + 0.21 * Math.sin(2 * om);   // arcsec
    var deps =   9.20 * Math.cos(om) + 0.57 * Math.cos(2 * L) + 0.10 * Math.cos(2 * Lp) - 0.09 * Math.cos(2 * om);   // arcsec
    var eps0 = 23.4392911 - 0.01300417 * T - 1.6389e-7 * T * T + 5.0361e-7 * T * T * T;
    var eps = (eps0 + deps / 3600) * RAD;
    return dpsi * Math.cos(eps) / 15;
  }

  function gastDeg(ms){ return norm360(gmstDeg(ms) + eqEquinoxesSec(ms) * 15 / 3600); }
  function lmstDeg(ms, lonEast){ return norm360(gmstDeg(ms) + lonEast); }
  function lastDeg(ms, lonEast){ return norm360(gastDeg(ms) + lonEast); }

  window.WCSidereal = {
    RATIO: RATIO, SOLAR_DAY_S: SOLAR_DAY_S, SIDEREAL_DAY_S: SIDEREAL_DAY_S,
    jd: jd, gmstDeg: gmstDeg, gastDeg: gastDeg, lmstDeg: lmstDeg, lastDeg: lastDeg, eqEquinoxesSec: eqEquinoxesSec
  };
})();
