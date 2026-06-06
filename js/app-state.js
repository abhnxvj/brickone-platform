/* ══════════════════════════════════════════════════════
   PERSISTENT USER STATE (localStorage, keyed by email)
   (PERSIST_SLIDER_IDS & PERSIST_TOGGLES declared above
    the GUEST MODE section so auth functions can use them)
══════════════════════════════════════════════════════ */

function _stateKey(email) {
  return 'walletiq_state_' + email.replace(/[^a-z0-9]/gi,'_');
}

function saveUserState() {
  if (!currentUser) return;
  const state = {};

  // Save all slider values
  PERSIST_SLIDER_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) state[id] = el.value;
  });

  // Save toggle/mode states
  state._pType = pType;
  state._mfEnabled = mfEnabled;
  state._isDark = isDark;

  try {
    localStorage.setItem(_stateKey(currentUser.email), JSON.stringify(state));
  } catch(e) {}
}

function restoreUserState() {
  if (!currentUser) return;
  let state;
  try {
    const raw = localStorage.getItem(_stateKey(currentUser.email));
    if (!raw) return;
    state = JSON.parse(raw);
  } catch(e) { return; }

  // Restore slider values
  PERSIST_SLIDER_IDS.forEach(id => {
    if (state[id] !== undefined) {
      const sl = document.getElementById(id);
      if (sl) sl.value = state[id];
      // Also sync the paired num input
      const ni = document.getElementById(id + '_num');
      if (ni) ni.value = state[id];
    }
  });

  // Restore theme
  if (state._isDark !== undefined && state._isDark !== isDark) {
    isDark = state._isDark;
    document.body.classList.toggle('dark', isDark);
    const themeBtn = document.getElementById('themeBtn');
    if (themeBtn) themeBtn.innerHTML = isDark ? '<span style="display:inline-flex;align-items:center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;vertical-align:-0.14em;display:inline-block;flex:none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg></span> Light Mode' : '<span style="display:inline-flex;align-items:center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></span> Dark Mode';
    // Sync settings modal toggle
    const toggle = document.getElementById('settingsThemeToggle');
    const thumb = document.getElementById('settingsThemeThumb');
    if (toggle) toggle.style.background = isDark ? 'var(--mf)' : 'var(--border)';
    if (thumb) thumb.style.left = isDark ? '18px' : '2px';
  }

  // Restore prepayment type
  if (state._pType !== undefined) {
    setP(state._pType);
  }

  // Restore MF toggle
  if (state._mfEnabled !== undefined) {
    setMF(state._mfEnabled);
  }

  // Re-run all calculators with restored values
  calc();
  calcAfford();
  calcBvR();
  calcInvest();
}

// Hook saveUserState into all slider/input changes
function _hookPersistence() {
  PERSIST_SLIDER_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', saveUserState);
    el.addEventListener('input', saveUserState);
  });
}
// Run after DOM is ready (script is at bottom so DOM is ready)
_hookPersistence();

/* ══════════════════════════════════════════════════════
   MOBILE CHART FIXES
   1) Debounce: wrap all calc functions so rapid slider input
      doesn't create multiple simultaneous Chart.js instances
   2) ResizeObserver: re-render charts when container size changes
      (orientation change, sidebar open/close, etc.)
   3) orientationchange: explicit resize trigger for iOS
══════════════════════════════════════════════════════ */
(function(){
  // --- Debounce helper ---
  function debounce(fn, ms){
    var t;
    return function(){
      var ctx=this, args=arguments;
      clearTimeout(t);
      t=setTimeout(function(){ fn.apply(ctx,args); }, ms);
    };
  }

  // Debounce all chart-creating calc functions at 60ms
  // (fast enough to feel live, slow enough to avoid double chart creation)
  var _origCalc       = typeof calc       === 'function' ? calc       : null;
  var _origCalcAfford = typeof calcAfford === 'function' ? calcAfford : null;
  var _origCalcBvR    = typeof calcBvR    === 'function' ? calcBvR    : null;
  var _origCalcInvest = typeof calcInvest === 'function' ? calcInvest : null;

  if(_origCalc)       window.calc       = debounce(_origCalc,       60);
  if(_origCalcAfford) window.calcAfford = debounce(_origCalcAfford, 60);
  if(_origCalcBvR)    window.calcBvR    = debounce(_origCalcBvR,    60);
  if(_origCalcInvest) window.calcInvest = debounce(_origCalcInvest, 60);

  // --- Resize all live Chart.js instances ---
  function resizeAllCharts(){
    var charts = [
      typeof pieChart!=='undefined'?pieChart:null,
      typeof lineChart!=='undefined'?lineChart:null,
      typeof barChart!=='undefined'?barChart:null,
      typeof af_pieChart!=='undefined'?af_pieChart:null,
      typeof af_lineChart!=='undefined'?af_lineChart:null,
      typeof af_donutChart!=='undefined'?af_donutChart:null,
      typeof bvr_lineChart!=='undefined'?bvr_lineChart:null,
      typeof inv_growthChart!=='undefined'?inv_growthChart:null,
      typeof inv_cashflowChart!=='undefined'?inv_cashflowChart:null,
      typeof inv_donutChart!=='undefined'?inv_donutChart:null
    ];
    charts.forEach(function(c){
      if(c && typeof c.resize==='function') try{ c.resize(); }catch(e){}
    });
  }

  // --- ResizeObserver on the main content area ---
  if(typeof ResizeObserver !== 'undefined'){
    var ro = new ResizeObserver(debounce(resizeAllCharts, 80));
    var contentEl = document.querySelector('.content') || document.body;
    ro.observe(contentEl);
  }

  // --- Orientation change (iOS Safari) ---
  window.addEventListener('orientationchange', function(){
    setTimeout(resizeAllCharts, 300); // wait for layout to settle
  });

  // --- Window resize fallback ---
  window.addEventListener('resize', debounce(resizeAllCharts, 120));
})();
