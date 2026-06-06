/* ── Hoisted globals (must be before any function that uses them) ── */
var SUPABASE_URL = 'https://niooihvwllzumwvnpgsg.supabase.co';
var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5pb29paHZ3bGx6dW13dm5wZ3NnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxNTA3MTUsImV4cCI6MjA5MzcyNjcxNX0.ybAg9GCUPoHkr1prkaBhkBG-ivk0FzpE6XPwgll1GXE';
var _supabase = null; // initialised below after supabase-js loads
var currentUser = null;
var SESSION_ID = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36)+Math.random().toString(36).slice(2));
var _inactivityTimer = null;
var _currentPage = 'loan';
var _userHasInteracted = false; // only start recording after first manual interaction

let isDark=false, pType='none', mfEnabled=false;
let pieChart, lineChart, barChart;
let loanState={};
let _allExpanded=false;

// Home navigation — override this function in your main app if needed
function goHome(){
  window.location.href='index.html';
}

document.getElementById('themeBtn').onclick=()=>{
  isDark=!isDark;
  document.body.classList.toggle('dark',isDark);
  document.getElementById('themeBtn').innerHTML=isDark?'<span style="display:inline-flex;align-items:center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;vertical-align:-0.14em;display:inline-block;flex:none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg></span> Light Mode':'<span style="display:inline-flex;align-items:center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></span> Dark Mode';
  calc();
  calcAfford();
  calcBvR();
  calcInvest();
  saveUserState();
};

function fmt(n){
  if(n>=10000000)return '₹'+(n/10000000).toFixed(2)+'Cr';
  if(n>=100000)return '₹'+(n/100000).toFixed(1)+'L';
  return '₹'+Math.round(n).toLocaleString('en-IN');
}

