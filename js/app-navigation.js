/* ══════════════════════════════════════════════════════
   PAGE NAVIGATION
══════════════════════════════════════════════════════ */
const pages={
  loan:{title:'Home Loan Dashboard',sub:'Know More. Pay Less. EMI, prepayment & SIP analysis'},
  afford:{title:'EMI Affordability',sub:'Find out how much home loan you can safely take'},
  buyvrent:{title:'Buy vs Rent Analysis',sub:'Compare total cost of ownership vs renting over your horizon'},
  invest:{title:'Investment Analysis',sub:'Compare real estate returns against alternate investments'}
};
function navTool(p){
  try { history.pushState({tool:p}, '', '/analyze#' + p); } catch(e){}
  showPage(p);
}
function showPage(p){
  _currentPage = p;
  if(p !== 'loan' && _inactivityTimer){ clearTimeout(_inactivityTimer); _inactivityTimer=null; }
  Object.keys(pages).forEach(k=>{
    const el=document.getElementById('page-'+k);
    if(el)el.style.display=k===p?'flex':'none';
    const nav=document.getElementById('nav-'+k);
    if(nav)nav.classList.toggle('active',k===p);
  });
  document.getElementById('pageTitle').textContent=pages[p].title;
  document.getElementById('pageSubtitle').textContent=pages[p].sub;
  if(p==='afford')calcAfford();
  if(p==='buyvrent')calcBvR();
  if(p==='invest')calcInvest();
  document.querySelector('.sidebar').classList.remove('open');
  document.getElementById('overlay').classList.remove('show');
  /* After switching pages the newly-visible canvases have correct DOM dimensions.
     Tell every Chart.js instance to resize so they fill their containers. */
  requestAnimationFrame(function(){
    [pieChart,lineChart,barChart,af_pieChart,af_lineChart,af_donutChart,
     bvr_lineChart,inv_growthChart,inv_cashflowChart,inv_donutChart].forEach(function(c){
      if(c && typeof c.resize === 'function') try{ c.resize(); }catch(e){}
    });
  });
}

/* ══════════════════════════════════════════════════════
   SHARED bindPairPage: page-scoped calc trigger
══════════════════════════════════════════════════════ */
function bindP(sliderId,numId,calcFn,numFn){
  const sl=document.getElementById(sliderId);
  const ni=document.getElementById(numId);
  if(!sl||!ni)return;
  const clampAndSync=v=>{
    v=Math.max(+sl.min,Math.min(+sl.max,+v||+sl.min));
    sl.value=v; ni.value=numFn?numFn(v):v;
  };
  sl.addEventListener('input',()=>{clampAndSync(sl.value);calcFn();});
  ni.addEventListener('input',()=>{
    const v=parseFloat(ni.value.replace(/[^0-9.]/g,''));
    if(isNaN(v)||ni.value===''||ni.value==='.') return; // let user type freely
    const clamped=Math.max(+sl.min,Math.min(+sl.max,v));
    sl.value=clamped; calcFn();
  });
  ni.addEventListener('blur',()=>{clampAndSync(ni.value);calcFn();});
  clampAndSync(sl.value);
}

