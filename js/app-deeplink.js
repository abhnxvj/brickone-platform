/* Open a specific tool when arriving with a hash, e.g. brickone.html → analyze.html#afford */
(function(){
  // If this is an OAuth callback (?code= or ?error=), do nothing — let supabase handle it
  if (/[?&](code|error)=/.test(location.search)) return;

  var valid = { loan:1, afford:1, buyvrent:1, invest:1 };
  function currentTool(){
    var seg = (location.pathname.split('/').filter(Boolean).pop() || '');
    if (valid[seg]) return seg;                         // /analyze/loan
    var h = (location.hash || '').replace('#','');      // legacy /analyze#loan
    if (valid[h]) return h;
    return '';
  }
  function go(){
    var t = currentTool();
    if(!t) return;
    // Do NOT call skipAuthAsGuest() here — authInit() is async and may not have
    // resolved the session yet. Forcibly dismissing the overlay as guest would
    // clobber a valid signed-in session arriving from a Google OAuth redirect.
    try { showPage(t); } catch(e){}
  }
  go();
  /* Normalise any old #hash URL — keep as hash so Vercel cleanUrls does not 404 */
  var legacy = (location.hash || '').replace('#','');
  if (valid[legacy]) { try { history.replaceState({tool:legacy}, '', '/analyze#' + legacy); } catch(e){} }
  window.addEventListener('popstate', go);
  window.addEventListener('hashchange', go);
})();
