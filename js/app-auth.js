/* ============================================================
   SUPABASE AUTH SYSTEM
   ============================================================ */
// Supabase init (variables declared at top of script)
_supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    detectSessionInUrl: true,
    autoRefreshToken: true
  }
});

// State already declared at top

/* ══════════════════════════════════════════════════════
   SESSION ANALYTICS — 15s inactivity recorder
   (variables declared at top, functions defined here)
══════════════════════════════════════════════════════ */

function getSliderSnapshot(){
  const income=parseFloat(document.getElementById('stressIncomeInput')?.value)||null;
  return {
    session_id: SESSION_ID,
    user_id: currentUser?.id || null,
    age: currentUser?.user_metadata?.age || null,
    recorded_at: new Date().toISOString(),
    page: 'loan_calculator',
    loan_amount: parseInt(document.getElementById('loan')?.value)||null,
    interest_rate: parseFloat(document.getElementById('rate')?.value)||null,
    tenure_years: parseInt(document.getElementById('tenure')?.value)||null,
    prepayment_type: loanState?.pType||'none',
    prepayment_amount: parseInt(document.getElementById('prepay')?.value)||null,
    prepay_start_month: parseInt(document.getElementById('pstart')?.value)||null,
    prepay_charge_pct: parseFloat(document.getElementById('pcharge')?.value)||null,
    sip_enabled: loanState?.sipEnabled||false,
    sip_amount: parseInt(document.getElementById('sipAmt')?.value)||null,
    sip_cagr: parseFloat(document.getElementById('sipCagr')?.value)||null,
    sip_start_month: parseInt(document.getElementById('sipStart')?.value)||null,
    monthly_income: income,
    emi_stress_ratio_pct: (income && loanState?.emi) ? parseFloat(((loanState.emi/income)*100).toFixed(2)) : null,
    emi: loanState?.emi||null,
    total_interest: loanState?.totInt||null,
    total_payment: loanState?.totalPay||null
  };
}

async function recordSliderSnapshot(){
  if(_currentPage !== 'loan') return;
  if(!_userHasInteracted) return; // safety: never record defaults
  const snapshot = getSliderSnapshot();
  try {
    const { error } = await _supabase.from('loan_calc_sessions').insert([snapshot]);
    if(error){
      console.error('Analytics insert error:', error.message, error);
    } else {
      console.log('Analytics snapshot recorded ✓', snapshot);
    }
  } catch(e){
    console.error('Analytics record failed (network):', e);
  }
}

function resetInactivityTimer(){
  // ONLY fires when _userHasInteracted = true, which is set ONLY by direct
  // manual input events on sliders/inputs. calc(), restoreUserState(),
  // authSetUser, page load — none of these set the flag, so they never
  // trigger a recording.
  if(_currentPage !== 'loan') return;
  if(!_userHasInteracted) return;
  if(_inactivityTimer) clearTimeout(_inactivityTimer);
  _inactivityTimer = setTimeout(()=>{
    _inactivityTimer = null;
    recordSliderSnapshot();
  }, 15000);
}

function attachLoanAnalyticsListeners(){
  const ids=[
    'loan','rate','tenure',
    'prepay','pstart','pmonth','pcharge',
    'sipAmt','sipCagr','sipStart',
    'loan_num','rate_num','tenure_num',
    'prepay_num','pstart_num','pmonth_num','pcharge_num',
    'sip_num','cagr_num','sipStart_num',
    'stressIncomeInput','stressIncomeSlider'
  ];
  ids.forEach(id=>{
    const el=document.getElementById(id);
    if(!el) return;
    el.addEventListener('input', function(){
      // Mark that a real human has touched a slider
      _userHasInteracted = true;
      // Reset the 15s countdown. No mouse/scroll/keyboard events are
      // listened to — only slider/input changes count as "activity".
      resetInactivityTimer();
    });
  });
}

setTimeout(attachLoanAnalyticsListeners, 500);

/* ══════════════════════════════════════════════════════
   PERSISTENT USER STATE — slider IDs & toggle names
   (hoisted here so auth/guest functions can reference them)
══════════════════════════════════════════════════════ */
const PERSIST_SLIDER_IDS = [
  // Loan page
  'loan','rate','tenure','prepay','pmonth','pstart','pcharge',
  'sipAmt','sipCagr','sipStart',
  // Affordability page
  'af_income','af_net','af_emi_other','af_exp','af_rate','af_tenure','af_ratio',
  // Buy vs Rent page
  'bvr_price','bvr_down','bvr_rate','bvr_tenure','bvr_rent','bvr_rentinc',
  'bvr_apprec','bvr_altcagr','bvr_horizon','bvr_maint','bvr_rmaint','bvr_rother',
  // Investment page
  'inv_price','inv_apprec','inv_charges','inv_horizon',
  'inv_rent','inv_rentinc','inv_maint','inv_maintinc','inv_vacancy',
  'inv_loan','inv_lrate','inv_ltenure','inv_altcagr'
];

// Toggle/mode states to persist
const PERSIST_TOGGLES = ['pType','mfEnabled','isDark'];

/* ──────────────────────────────────────────
   GUEST MODE & SIGNUP NUDGE
────────────────────────────────────────── */
let _isGuest = false;
let _nudgeDismissedPerm = false;
let _nudgeTimer = null;
let _nudgeInteractionCount = 0;
const NUDGE_INTERACTION_THRESHOLD = 5; // show nudge after 5 slider changes
const NUDGE_TIME_THRESHOLD = 45000;    // or 45 seconds, whichever first

function skipAuthAsGuest() {
  _isGuest = true;
  document.getElementById('authOverlay').classList.add('hidden');
  document.getElementById('guestSignInBtn').style.display = 'block';
  // Kick off nudge timer
  _nudgeTimer = setTimeout(showNudge, NUDGE_TIME_THRESHOLD);
  // Hook interaction counter
  _hookNudgeInteractions();
  // Run calcs for the default values
  calc(); calcAfford(); calcBvR(); calcInvest();
}

function _hookNudgeInteractions() {
  PERSIST_SLIDER_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', _onGuestInteract);
  });
}

function _onGuestInteract() {
  if (!_isGuest || _nudgeDismissedPerm) return;
  _nudgeInteractionCount++;
  if (_nudgeInteractionCount >= NUDGE_INTERACTION_THRESHOLD) {
    // Show nudge after enough interactions
    if (_nudgeTimer) { clearTimeout(_nudgeTimer); _nudgeTimer = null; }
    showNudge();
  }
}

function showNudge() {
  if (!_isGuest || _nudgeDismissedPerm || currentUser) return;
  document.getElementById('signupNudge').classList.add('show');
}

function dismissNudge(permanent) {
  document.getElementById('signupNudge').classList.remove('show');
  if (permanent) {
    _nudgeDismissedPerm = true;
  } else {
    // Show again after 3 mins
    setTimeout(showNudge, 3 * 60 * 1000);
  }
}

function nudgeOpenSignup() {
  dismissNudge(true);
  guestOpenAuth('signup');
}

function guestOpenAuth(tab) {
  const overlay = document.getElementById('authOverlay');
  overlay.classList.remove('hidden');
  authSwitchTab(tab || 'login');
  // The authCloseBtn is already present — just make sure it's visible
  const closeBtn = document.getElementById('authCloseBtn');
  if (closeBtn) closeBtn.style.display = 'flex';
}

async function authInit() {
  // Close/X button always works — never hide it
  const _ensureCloseBtn = () => {
    const cb = document.getElementById('authCloseBtn');
    if (cb) cb.style.display = 'flex';
  };

  // Listen for auth state changes
  _supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
      if (session && session.user) {
        _isGuest = false;
        // Hide nudge and guest btn permanently
        dismissNudge(true);
        document.getElementById('guestSignInBtn').style.display = 'none';
        authSetUser(session.user);
      }
    } else if (event === 'SIGNED_OUT') {
      currentUser = null;
      _isGuest = false;
      const b2 = document.getElementById('userTopBadge2'); if(b2) b2.style.display='none';
      document.getElementById('guestSignInBtn').style.display = 'none';
      authReset();
      document.getElementById('authOverlay').classList.remove('hidden');
      _ensureCloseBtn();
    }
  });

  // Initial session check
  const { data: { session } } = await _supabase.auth.getSession();
  if (session && session.user) {
    authSetUser(session.user);
  } else {
    // Show auth overlay with skip option
    document.getElementById('authOverlay').classList.remove('hidden');
    _ensureCloseBtn();
  }
}

function authSetUser(user) {
  // Reset interaction flag so restored state never triggers a recording
  _userHasInteracted = false;
  if(_inactivityTimer){ clearTimeout(_inactivityTimer); _inactivityTimer = null; }
  currentUser = user;
  const firstName = user.user_metadata?.first_name || user.email.split('@')[0];
  const lastName = user.user_metadata?.last_name || '';
  const fullName = (firstName + ' ' + lastName).trim();
  const initial = firstName[0].toUpperCase();
  
  // Update avatar/name in topbar dropdown
  const av2 = document.getElementById('topAvatar2'); if(av2) av2.textContent=initial;
  const un2 = document.getElementById('topUserName2'); if(un2) un2.textContent=firstName;
  // Update dropdown header
  const dn = document.getElementById('dropUserName'); if(dn) dn.textContent=fullName;
  const de = document.getElementById('dropUserEmail'); if(de) de.textContent=user.email;
  // Update settings modal
  const sa = document.getElementById('settingsAvatar'); if(sa) sa.textContent=initial;
  const sn = document.getElementById('settingsName'); if(sn) sn.textContent=fullName;
  const se = document.getElementById('settingsEmail'); if(se) se.textContent=user.email;

  const b2 = document.getElementById('userTopBadge2');
  if (b2) b2.style.display = 'block';
  
  // Hide overlay
  document.getElementById('authOverlay').classList.add('hidden');

  // Restore this user's previously saved calculator state
  restoreUserState();
}

function authEnterApp() {
  document.getElementById('authOverlay').classList.add('hidden');
}

function toggleUserMenu() {
  const dd = document.getElementById('userDropdown');
  if (!dd) return;
  const isOpen = dd.style.display === 'block';
  dd.style.display = isOpen ? 'none' : 'block';
  if (!isOpen) {
    // Close on outside click
    setTimeout(() => {
      document.addEventListener('click', closeUserMenuOutside, { once: true });
    }, 0);
  }
}

function closeUserMenuOutside(e) {
  const badge = document.getElementById('userTopBadge2');
  if (badge && !badge.contains(e.target)) {
    const dd = document.getElementById('userDropdown');
    if (dd) dd.style.display = 'none';
  }
}

function openSettings() {
  const dd = document.getElementById('userDropdown');
  if (dd) dd.style.display = 'none';
  const modal = document.getElementById('settingsModal');
  if (modal) modal.style.display = 'flex';
  // Sync theme toggle state
  const isDark = document.body.classList.contains('dark');
  const toggle = document.getElementById('settingsThemeToggle');
  const thumb = document.getElementById('settingsThemeThumb');
  if (toggle) toggle.style.background = isDark ? 'var(--mf)' : 'var(--border)';
  if (thumb) thumb.style.left = isDark ? '18px' : '2px';
}

function closeSettings() {
  const modal = document.getElementById('settingsModal');
  if (modal) modal.style.display = 'none';
}

function toggleThemeFromSettings() {
  // Trigger existing theme toggle
  const themeBtn = document.getElementById('themeBtn');
  if (themeBtn) themeBtn.click();
  // Sync toggle UI
  const isDark = document.body.classList.contains('dark');
  const toggle = document.getElementById('settingsThemeToggle');
  const thumb = document.getElementById('settingsThemeThumb');
  if (toggle) toggle.style.background = isDark ? 'var(--mf)' : 'var(--border)';
  if (thumb) thumb.style.left = isDark ? '18px' : '2px';
}

async function authSignOut() {
  closeSettings();
  const dd = document.getElementById('userDropdown');
  if (dd) dd.style.display = 'none';
  await _supabase.auth.signOut();
}

function authReset() {
  ['loginFormWrap','signupFormWrap'].forEach(id => { const el=document.getElementById(id); if(el) el.style.display='block'; });
  ['loginSuccess','signupSuccess'].forEach(id => { const el=document.getElementById(id); if(el) el.style.display='none'; });
  document.querySelectorAll('.auth-err').forEach(e => e.style.display='none');
  const lb = document.getElementById('l-btn'); if(lb){ lb.textContent='Sign in →'; lb.onclick=authDoLogin; }
}

function authSwitchToLogin(prefillEmail) {
  authSwitchTab('login');
  if (prefillEmail) {
    const emailInput = document.getElementById('l-em');
    if (emailInput) { emailInput.value = prefillEmail; }
    document.getElementById('l-pw') && document.getElementById('l-pw').focus();
  }
}

function authSwitchTab(tab) {
  ['login','signup','forgot','sent'].forEach(t => {
    const view = document.getElementById('aview-'+t); if(view) view.classList.toggle('on', t===tab);
    const tabEl = document.getElementById('atab-'+t); if(tabEl) tabEl.classList.toggle('on', t===tab);
  });
}

function authShowForgot() { authSwitchTab('forgot'); }
function authShowLogin() { authSwitchTab('login'); authReset(); }

function authTogglePw(inputId, eyeId) {
  const inp = document.getElementById(inputId);
  inp.type = inp.type==='password' ? 'text' : 'password';
  document.getElementById(eyeId).innerHTML = inp.type==='password' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="2.5"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M3 3l18 18"/><path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a13.4 13.4 0 0 1-2.4 3.1M6.5 6.5A13.3 13.3 0 0 0 2 12s3.5 7 10 7a9.5 9.5 0 0 0 3.4-.6"/><path d="M9.9 9.9a2.5 2.5 0 0 0 3.4 3.4"/></svg>';
}

async function authGoogleLogin() {
  const errEl = document.getElementById('l-google-err');
  if (errEl) errEl.style.display = 'none';
  let error;
  try {
    if (window.location.protocol === 'file:') {
      throw new Error('Google Sign-in requires a local web server (e.g. VS Code Live Server at http://localhost). It cannot be used when double-clicking the .html file directly.');
    }
    const res = await _supabase.auth.signInWithOAuth({
      provider: 'google',
      // Return to the EXACT origin the user is currently on (www vs non-www must match,
      // otherwise the PKCE code_verifier — stored in this origin's localStorage — is
      // missing on the callback and the session is never created).
      options: { redirectTo: window.location.origin + '/analyze' }
    });
    error = res.error;
  } catch(e) {
    error = { message: e.message || 'offline' };
  }
  if (error) {
    if (errEl) {
      if (error.message === 'offline' || error.message === 'google_unavailable') {
        errEl.textContent = 'Google sign-in is unavailable in offline mode. Please use email & password above.';
      } else {
        errEl.textContent = error.message;
      }
      errEl.style.display = 'block';
    }
  }
}

// Password strength meter
document.getElementById('s-pw').addEventListener('input', function() {
  const v = this.value;
  let score = 0;
  if (v.length >= 8) score++;
  if (/[A-Z]/.test(v)) score++;
  if (/[0-9]/.test(v)) score++;
  if (/[^A-Za-z0-9]/.test(v)) score++;
  const colors = ['#e8e6df','#c0392b','#f5c518','#4a9e6e','#1c7d4e'];
  const labels = ['','Weak','Fair','Good','Strong'];
  [1,2,3,4].forEach(i => { const el=document.getElementById('sb'+i); if(el) el.style.background = i<=score ? colors[score] : 'var(--border)'; });
  const hint = document.getElementById('s-pwdhint');
  if(hint) hint.textContent = score>0 ? labels[score] : 'Use 8+ chars, a number & a symbol';
});

function authProgress(pbId, pbiId, show) {
  const pb=document.getElementById(pbId), pbi=document.getElementById(pbiId);
  if(!pb || !pbi) return;
  if (show) { pb.style.display='block'; pbi.style.width='0'; setTimeout(()=>pbi.style.width='65%',30); }
  else { pbi.style.width='100%'; setTimeout(()=>{ pb.style.display='none'; pbi.style.width='0'; },300); }
}

async function authDoLogin() {
  document.querySelectorAll('#aview-login .auth-err').forEach(e=>e.style.display='none');
  const email = document.getElementById('l-em').value.trim();
  const pw = document.getElementById('l-pw').value;
  let ok = true;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { document.getElementById('l-em-err').style.display='block'; ok=false; }
  if (!pw) { document.getElementById('l-pw-err').style.display='block'; ok=false; }
  if (!ok) return;
  
  const btn = document.getElementById('l-btn');
  btn.disabled=true; btn.textContent='Signing in...';
  authProgress('l-pb','l-pbi',true);
  
  let data, error;
  try {
    const res = await _supabase.auth.signInWithPassword({ email, password: pw });
    data = res.data; error = res.error;
  } catch(e) {
    error = { message: 'offline' };
  }
  
  authProgress('l-pb','l-pbi',false);
  btn.disabled=false; btn.textContent='Sign in →';
  
  if (error) {
    if (error.message === 'offline' || error.message?.toLowerCase().includes('fetch') || error.message?.toLowerCase().includes('network')) {
      document.getElementById('l-cred-err').textContent = 'Could not reach server. Check your connection and try again.';
    } else {
      document.getElementById('l-cred-err').textContent = 'Incorrect email or password. Try again.';
    }
    document.getElementById('l-cred-err').style.display='block';
    document.getElementById('l-pw').value='';
  } else {
    const user = data.user;
    const firstName = user.user_metadata?.first_name || user.email.split('@')[0];
    const lastName = user.user_metadata?.last_name || '';
    document.getElementById('loginUserName').textContent = (firstName + ' ' + lastName).trim();
    document.getElementById('loginUserEmail').textContent = user.email;
    document.getElementById('loginAvatar').textContent = firstName[0].toUpperCase();
    document.getElementById('loginFormWrap').style.display='none';
    document.getElementById('loginSuccess').style.display='flex';
  }
}

async function authDoSignup() {
  document.querySelectorAll('#aview-signup .auth-err').forEach(e=>e.style.display='none');
  const fn=document.getElementById('s-fn').value.trim();
  const ln=document.getElementById('s-ln').value.trim();
  const email=document.getElementById('s-em').value.trim();
  const pw=document.getElementById('s-pw').value;
  const ageVal=parseInt(document.getElementById('s-age').value.trim(),10);
  let ok=true;
  if (!fn||fn.length<2) { document.getElementById('s-fn-err').style.display='block'; ok=false; }
  if (!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { document.getElementById('s-em-err').style.display='block'; ok=false; }
  if (!pw||pw.length<8) { document.getElementById('s-pw-err').style.display='block'; ok=false; }
  if (!ageVal||ageVal<16||ageVal>100) { document.getElementById('s-age-err').style.display='block'; ok=false; }
  if (!ok) return;

  // Capture current guest slider state BEFORE creating the account,
  // so we can restore it after the user's key is known.
  const _guestSnapshot = {};
  PERSIST_SLIDER_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) _guestSnapshot[id] = el.value;
  });
  _guestSnapshot._pType = pType;
  _guestSnapshot._mfEnabled = mfEnabled;
  _guestSnapshot._isDark = isDark;
  
  const btn=document.getElementById('s-btn');
  btn.disabled=true; btn.textContent='Creating account...';
  authProgress('s-pb','s-pbi',true);
  
  const accountCreatedAt = new Date().toISOString();

  const { data, error } = await _supabase.auth.signUp({
    email,
    password: pw,
    options: {
      data: {
        first_name: fn,
        last_name: ln,
        age: ageVal,
        account_created_at: accountCreatedAt
      }
    }
  });
  
  authProgress('s-pb','s-pbi',false);
  btn.disabled=false; btn.textContent='Create account →';
  
  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('already registered') || msg.includes('already exists') || msg.includes('user already') || msg.includes('email address is already')) {
      document.getElementById('s-dup-err').style.display='block';
    } else if (msg === 'offline' || msg.includes('fetch') || msg.includes('network')) {
      document.getElementById('s-em-err').textContent = 'Could not reach server. Please try again.';
      document.getElementById('s-em-err').style.display='block';
    } else {
      document.getElementById('s-em-err').textContent = error.message;
      document.getElementById('s-em-err').style.display='block';
    }
  } else if (data.user && data.user.identities && data.user.identities.length === 0) {
    // Supabase returns success but empty identities when email already exists
    document.getElementById('s-dup-err').style.display='block';
  } else {
    currentUser = data.user;
    // Persist the guest's working state so it's immediately available
    if (currentUser && Object.keys(_guestSnapshot).length) {
      try { localStorage.setItem(_stateKey(currentUser.email), JSON.stringify(_guestSnapshot)); } catch(e) {}
    }
    const firstName = currentUser.user_metadata?.first_name || fn;
    const lastName = currentUser.user_metadata?.last_name || ln;
    
    document.getElementById('signupUserName').textContent = (firstName + ' ' + lastName).trim();
    document.getElementById('signupUserEmail').textContent = currentUser.email;
    document.getElementById('signupAvatar').textContent = firstName[0].toUpperCase();
    document.getElementById('signupFormWrap').style.display='none';
    document.getElementById('signupSuccess').style.display='flex';
  }
}

async function authDoReset() {
  document.getElementById('fg-err').style.display='none';
  const email=document.getElementById('fg-em').value.trim();
  if (!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { document.getElementById('fg-err').style.display='block'; return; }
  
  const { error } = await _supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  
  if (error) {
    document.getElementById('fg-err').textContent = (error.message === 'offline' || error.message?.toLowerCase().includes('fetch')) ? 'Could not reach server. Check your connection.' : error.message;
    document.getElementById('fg-err').style.display='block';
  } else {
    document.getElementById('fg-sent-email').textContent=email;
    authSwitchTab('sent');
  }
}

// Keyboard shortcuts
document.getElementById('l-pw').addEventListener('keydown', e=>{ if(e.key==='Enter') authDoLogin(); });
document.getElementById('l-em').addEventListener('keydown', e=>{ if(e.key==='Enter') document.getElementById('l-pw').focus(); });

// Boot
authInit();
// Run calcs immediately so the blurred background shows live content
calc(); calcAfford(); calcBvR(); calcInvest();

