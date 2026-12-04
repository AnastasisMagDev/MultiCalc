/* =====================================================================
   MODULE-13 · World Clock — wc-chart.js
   Small shared helpers for the module's charts: "nice" axis ticks,
   number formatting, and one pointer handler so every chart can be
   hovered with a mouse or scrubbed with a finger.
   Pure helpers, no DOM creation, no timers.
   ===================================================================== */
(function(){
  "use strict";

  /* Round tick values (1, 2, 2.5, 5 × 10^n) that cover [lo, hi], about `count` of them. */
  function niceTicks(lo, hi, count){
    if (!(hi > lo)) return [lo];
    var raw = (hi - lo) / Math.max(1, count || 5);
    var pow = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / pow;
    var step = (f < 1.5 ? 1 : f < 2.25 ? 2 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10) * pow;
    var dec = Math.max(0, -Math.floor(Math.log10(step)) + 1);
    var out = [], v = Math.ceil(lo / step - 1e-9) * step;
    for (; v <= hi + step * 1e-9; v += step) out.push(+v.toFixed(Math.min(12, dec)));
    return out;
  }

  /* Locale-aware decimal formatting without Intl (keeps "," for el/es, "." for en). */
  function num(x, d, lang){
    var s = (+x).toFixed(d);
    return lang === 'en' ? s : s.replace('.', ',');
  }

  /* clientX -> x in the SVG's own viewBox units */
  function xInView(box, evt, vbW){
    var r = box.getBoundingClientRect();
    var cx = evt.touches && evt.touches.length ? evt.touches[0].clientX : evt.clientX;
    return r.width ? ((cx - r.left) / r.width) * vbW : 0;
  }

  /* Hover with a mouse, drag with a finger (vertical page scroll still works:
     the host element should have `touch-action: pan-y`).
     onMove(x, kind) is called with the x position in viewBox units; onEnd()
     when a mouse leaves. */
  function bindPointer(box, vbW, onMove, onEnd){
    if (!box || !box.addEventListener) return;
    var down = false;
    function move(e){ onMove(xInView(box, e, vbW), e.pointerType || 'mouse'); }
    box.addEventListener('pointerdown', function(e){
      down = true;
      try { if (e.pointerType !== 'mouse' && box.setPointerCapture) box.setPointerCapture(e.pointerId); } catch(x){}
      move(e);
    });
    box.addEventListener('pointermove', function(e){ if (down || e.pointerType === 'mouse') move(e); });
    box.addEventListener('pointerup', function(){ down = false; });
    box.addEventListener('pointercancel', function(){ down = false; });
    box.addEventListener('pointerleave', function(e){ if (e.pointerType === 'mouse' && onEnd) onEnd(); });
  }

  function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }

  window.WCChart = { niceTicks: niceTicks, num: num, xInView: xInView, bindPointer: bindPointer, clamp: clamp };
})();
