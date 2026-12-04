/* =====================================================================
   MODULE-13 · World Clock — wc-picker.js
   One reusable, searchable city picker, used by the Favorite Cities
   "add" control and by both Time Zone Converter selectors.

   It is NOT a native <select>: it is an in-flow panel that opens with a
   smooth height animation and pushes the content below it down (so it can
   never cover the result), with a search box, region chips and a list
   grouped by continent. Search matches city names in all three languages,
   the country name (localized and English), the IANA id, and ignores
   accents and case ("αθηνα" finds "Αθήνα", "bogota" finds "Bogotá").

   Two modes:
     select  one value; choosing a city closes the panel
     toggle  many values; each tap adds/removes, the panel stays open

   The list shows at most 120 rows at a time (with "show more") so opening
   or searching never stalls a tablet.
   ===================================================================== */
(function(){
  "use strict";

  var PAGE = 120;

  var DICT = {
    el: { search:'Αναζήτηση πόλης ή χώρας…', all:'Όλες', other:'Λοιπές ζώνες', none:'Δεν βρέθηκε καμία πόλη.',
          more:'Εμφάνιση περισσότερων', hint_other:'Γράψε στην αναζήτηση για να δεις και τις {n} λοιπές ζώνες IANA.',
          shown:'{a} από {b}', on:'Στα αγαπημένα', choose:'Επιλογή πόλης', device:'Η συσκευή μου' },
    en: { search:'Search city or country…', all:'All', other:'Other zones', none:'No city found.',
          more:'Show more', hint_other:'Type in the search box to also see the other {n} IANA zones.',
          shown:'{a} of {b}', on:'In favorites', choose:'Choose a city', device:'My device' },
    es: { search:'Buscar ciudad o país…', all:'Todas', other:'Otras zonas', none:'No se encontró ninguna ciudad.',
          more:'Mostrar más', hint_other:'Escribe en el buscador para ver también las otras {n} zonas IANA.',
          shown:'{a} de {b}', on:'En favoritos', choose:'Elegir una ciudad', device:'Mi dispositivo' }
  };

  var SVG_CARET = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
  var SVG_SEARCH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>';
  var SVG_CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.5 10 17.5 19 7"/></svg>';
  var SVG_PLUS = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';

  function create(o){
    var core = o.core, catalog = o.catalog;
    var mode = o.mode || 'select';
    var keyCache = {};
    var state = { region: 'ALL', limit: PAGE, selectedId: o.selectedId || null, dirty: true };

    function L(k){ var d = DICT[core.lang()] || DICT.en; return d[k] === undefined ? k : d[k]; }
    function el(tag, cls){ var e = document.createElement(tag); if (cls) e.className = cls; return e; }

    /* ---------- structure ---------- */
    var root = el('div', 'wc-pick wc-pick-' + mode);
    var btn = el('button', 'wc-pick-btn'); btn.type = 'button'; btn.setAttribute('aria-expanded', 'false');
    var btnMain = el('span', 'wc-pick-btn-main'), btnCaret = el('span', 'wc-pick-caret');
    btnCaret.innerHTML = SVG_CARET;
    btn.appendChild(btnMain); btn.appendChild(btnCaret);

    var panel = el('div', 'wc-pick-panel'), inner = el('div', 'wc-pick-inner');
    var searchWrap = el('div', 'wc-pick-search'), searchIcon = el('span', 'wc-pick-search-ic');
    searchIcon.innerHTML = SVG_SEARCH;
    var input = el('input'); input.type = 'text'; input.autocomplete = 'off'; input.spellcheck = false;
    input.setAttribute('autocapitalize', 'off'); input.setAttribute('autocorrect', 'off');
    searchWrap.appendChild(searchIcon); searchWrap.appendChild(input);
    var chips = el('div', 'wc-pick-chips');
    var list = el('div', 'wc-pick-list'); list.setAttribute('role', 'listbox');
    var foot = el('div', 'wc-pick-foot');
    var box = el('div', 'wc-pick-box');
    box.appendChild(searchWrap); box.appendChild(chips); box.appendChild(list); box.appendChild(foot);
    inner.appendChild(box);
    panel.appendChild(inner);
    root.appendChild(btn); root.appendChild(panel);
    o.mount.appendChild(root);

    /* ---------- search index ---------- */
    function keyOf(c){
      var lang = core.lang();
      var m = keyCache[lang] || (keyCache[lang] = {});
      if (m[c.id] !== undefined) return m[c.id];
      var parts = [catalog.nameOf(c, lang), c.zone.replace(/_/g, ' ')];
      if (c.n){ parts.push(c.n.en, c.n.el, c.n.es); }
      if (c.cc){ parts.push(core.regionName(c.cc, lang)); if (lang !== 'en') parts.push(core.regionName(c.cc, 'en')); }
      parts.push(catalog.regionName(c.region, lang));
      return (m[c.id] = core.norm(parts.join(' | ')));
    }

    /* ---------- chips ---------- */
    function buildChips(){
      chips.innerHTML = '';
      var items = [{ id: 'ALL', label: L('all') }];
      catalog.regions.forEach(function(r){ items.push({ id: r.id, label: catalog.regionName(r.id, core.lang()) }); });
      items.push({ id: 'ZZ', label: L('other') });
      items.forEach(function(it){
        var b = el('button', 'wc-pick-chip' + (state.region === it.id ? ' is-on' : ''));
        b.type = 'button'; b.textContent = it.label; b._region = it.id;
        b.addEventListener('click', function(){ state.region = it.id; state.limit = PAGE; buildChips(); renderList(); });
        chips.appendChild(b);
      });
    }

    /* ---------- list ---------- */
    function isOn(c){ return mode === 'toggle' ? !!(o.isSelected && o.isSelected(c.id)) : state.selectedId === c.id; }

    function collect(){
      var q = core.norm(input.value.trim()), out = [];
      var reg = state.region;
      var local = catalog.local;
      if (o.includeLocal && local && reg === 'ALL'){
        var lk = core.norm(L('device') + ' ' + local.zone.replace(/_/g, ' ') + ' ' + catalog.nameOf(local, core.lang()));
        if (!q || lk.indexOf(q) !== -1) out.push(local);
      }
      catalog.list.forEach(function(c){
        if (reg === 'ZZ' ? c.region !== 'ZZ' : (reg !== 'ALL' ? c.region !== reg : (c.region === 'ZZ' && !q))) return;
        if (q && keyOf(c).indexOf(q) === -1) return;
        out.push(c);
      });
      if (reg === 'ZZ' || (reg === 'ALL' && q)){
        // zone entries are ordered by continent prefix then by localized name
        var lang = core.lang();
        var zz = out.filter(function(c){ return c.region === 'ZZ'; });
        var rest = out.filter(function(c){ return c.region !== 'ZZ'; });
        zz.sort(function(a, b){
          if (a.area !== b.area) return a.area < b.area ? -1 : 1;
          return catalog.nameOf(a, lang).localeCompare(catalog.nameOf(b, lang));
        });
        out = rest.concat(zz);
      }
      return out;
    }

    function groupTitle(c){
      if (c.isLocal) return L('device');
      if (c.region === 'ZZ') return L('other') + ' · ' + c.area;
      return catalog.regionName(c.region, core.lang());
    }

    function rowFor(c, ms){
      var lang = core.lang();
      var row = el('button', 'wc-pick-row' + (isOn(c) ? ' is-on' : ''));
      row.type = 'button'; row._cid = c.id;
      row.setAttribute('role', 'option'); row.setAttribute('aria-selected', isOn(c) ? 'true' : 'false');
      var nm = el('span', 'wc-pick-nm'), b = el('b'), i = el('i');
      b.textContent = catalog.nameOf(c, lang);
      var sub = [];
      if (c.cc){ var cn = core.regionName(c.cc, lang); if (cn) sub.push(cn); }
      if (c.region === 'ZZ' || c.isLocal) sub.push(c.zone);
      i.textContent = sub.join(' · ');
      nm.appendChild(b); nm.appendChild(i);
      var rt = el('span', 'wc-pick-rt'), tm = el('em'), of = el('small');
      var off = core.offsetSec(c.zone, ms);
      tm.textContent = off === null ? '' : core.clockHM(ms, off);
      of.textContent = core.fmtOffset(off);
      rt.appendChild(tm); rt.appendChild(of);
      row.appendChild(nm); row.appendChild(rt);
      if (mode === 'toggle'){
        var ck = el('span', 'wc-pick-check'); ck.innerHTML = SVG_CHECK; row.appendChild(ck);
      }
      row.addEventListener('click', function(){
        if (mode === 'toggle'){
          var now = o.onToggle ? o.onToggle(c) : false;
          row.classList.toggle('is-on', !!now);
          row.setAttribute('aria-selected', now ? 'true' : 'false');
        } else {
          state.selectedId = c.id; renderButton();
          if (o.onSelect) o.onSelect(c);
          close(true);
        }
      });
      return row;
    }

    function renderList(){
      state.dirty = false;
      var all = collect(), ms = core.nowMs();
      list.innerHTML = ''; foot.innerHTML = '';
      var shown = all.slice(0, state.limit), lastTitle = null;
      if (!shown.length){
        var none = el('div', 'wc-pick-none'); none.textContent = L('none'); list.appendChild(none);
      }
      var grouped = state.region === 'ALL' || state.region === 'ZZ';
      shown.forEach(function(c){
        if (grouped){
          var t = groupTitle(c);
          if (t !== lastTitle){ var h = el('div', 'wc-pick-group'); h.textContent = t; list.appendChild(h); lastTitle = t; }
        }
        list.appendChild(rowFor(c, ms));
      });
      var txt = '';
      if (all.length > shown.length){
        var more = el('button', 'wc-pick-more'); more.type = 'button';
        more.textContent = L('more') + ' (' + L('shown').replace('{a}', shown.length).replace('{b}', all.length) + ')';
        more.addEventListener('click', function(){ state.limit += PAGE; renderList(); });
        foot.appendChild(more);
      } else if (state.region === 'ALL' && !core.norm(input.value.trim())){
        var extra = 0; catalog.list.forEach(function(c){ if (c.region === 'ZZ') extra++; });
        if (extra){ var hint = el('div', 'wc-pick-hint'); hint.textContent = L('hint_other').replace('{n}', extra); foot.appendChild(hint); }
      }
    }

    /* ---------- button label (select mode) ---------- */
    function renderButton(){
      btnMain.innerHTML = '';
      if (mode === 'toggle'){
        var ic = el('span', 'wc-pick-btn-ic'); ic.innerHTML = SVG_PLUS;
        var t = el('b'); t.textContent = o.buttonText ? o.buttonText(core.lang()) : L('choose');
        btnMain.appendChild(ic); btnMain.appendChild(t);
        return;
      }
      var c = state.selectedId ? catalog.find(state.selectedId) : null;
      var b = el('b'), i = el('i');
      if (!c){ b.textContent = L('choose'); }
      else {
        b.textContent = c.isLocal ? (L('device') + ' · ' + catalog.nameOf(c, core.lang())) : catalog.nameOf(c, core.lang());
        var sub = [];
        if (c.cc){ var cn = core.regionName(c.cc, core.lang()); if (cn) sub.push(cn); }
        sub.push(c.zone);
        i.textContent = sub.join(' · ');
      }
      btnMain.appendChild(b); btnMain.appendChild(i);
    }

    /* ---------- open / close ---------- */
    function isOpen(){ return root.classList.contains('open'); }
    function open(){
      if (isOpen()) return;
      if (state.dirty || !list.children.length) { buildChips(); renderList(); }
      root.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      panel.setAttribute('aria-hidden', 'false');
      var fine = true;
      try { fine = !(window.matchMedia && window.matchMedia('(pointer:coarse)').matches); } catch(e){}
      if (fine) { try { input.focus(); } catch(e){} }
      try { setTimeout(function(){ if (root.scrollIntoView) root.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 120); } catch(e){}
    }
    function close(refocus){
      if (!isOpen()) return;
      root.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      panel.setAttribute('aria-hidden', 'true');
      if (refocus){ try { btn.focus(); } catch(e){} }
    }
    btn.addEventListener('click', function(){ if (isOpen()) close(false); else open(); });
    input.addEventListener('input', function(){ state.limit = PAGE; renderList(); });
    input.addEventListener('keydown', function(e){
      if (e.key === 'Escape'){ close(true); }
      else if (e.key === 'Enter'){ var first = list.querySelector('.wc-pick-row'); if (first) first.click(); }
    });

    /* ---------- public API ---------- */
    function refreshLang(){
      input.placeholder = L('search');
      input.setAttribute('aria-label', L('search'));
      renderButton();
      state.dirty = true;
      if (isOpen()){ buildChips(); renderList(); }
    }
    function syncSelection(){
      if (!list.children) return;
      list.querySelectorAll('.wc-pick-row').forEach(function(r){
        var on = !!(o.isSelected && o.isSelected(r._cid));
        r.classList.toggle('is-on', on);
        r.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }

    refreshLang();
    return {
      el: root, open: open, close: close, isOpen: isOpen, refreshLang: refreshLang, syncSelection: syncSelection,
      setSelected: function(id){ state.selectedId = id; renderButton(); },
      getSelectedId: function(){ return state.selectedId; }
    };
  }

  window.WCPicker = { create: create };
})();
