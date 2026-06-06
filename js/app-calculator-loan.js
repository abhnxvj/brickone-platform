/* ─── SLIDER ↔ NUMBER INPUT SYNC ─── */
function bindPair(sliderId, numId, sliderFn, numFn){
  const sl=document.getElementById(sliderId);
  const ni=document.getElementById(numId);

  sl.addEventListener('input',()=>{
    if(numFn) ni.value=numFn(sl.value);
    else ni.value=sl.value;
    calc();
  });

  ni.addEventListener('input',()=>{
    let v=parseFloat(ni.value.replace(/[^0-9.]/g,''));
    if(isNaN(v)||ni.value===''||ni.value==='.') return; // let user type freely
    const clamped=Math.max(+sl.min,Math.min(+sl.max,v));
    sl.value=clamped;
    calc();
  });

  ni.addEventListener('blur',()=>{
    let v=parseFloat(ni.value.replace(/[^0-9.]/g,''))||+sl.min;
    v=Math.max(+sl.min,Math.min(+sl.max,v));
    sl.value=v;
    if(numFn) ni.value=numFn(v);
    else ni.value=v;
    calc();
  });

  // init display
  if(numFn) ni.value=numFn(sl.value);
  else ni.value=sl.value;
}

bindPair('loan','loan_num',null,null);
bindPair('rate','rate_num',null,v=>parseFloat(v).toFixed(1));
bindPair('tenure','tenure_num',null,null);
bindPair('prepay','prepay_num',null,null);
bindPair('pmonth','pmonth_num',null,null);
bindPair('pstart','pstart_num',null,null);
bindPair('pcharge','pcharge_num',null,v=>parseFloat(v).toFixed(2));
bindPair('sipAmt','sip_num',null,null);
bindPair('sipCagr','cagr_num',null,v=>parseFloat(v).toFixed(1));
bindPair('sipStart','sipStart_num',null,null);

function setP(t){
  pType=t;
  ['None','Lump','Monthly'].forEach(x=>document.getElementById('t'+x).classList.remove('on'));
  document.getElementById('t'+(t==='none'?'None':t==='lump'?'Lump':'Monthly')).classList.add('on');
  document.getElementById('prepayFields').style.display=t==='none'?'none':'block';
  document.getElementById('pmRow').style.display=t==='lump'?'block':'none';
  document.getElementById('paLabel').textContent=t==='monthly'?'Extra Monthly Amount':'Lump Sum Amount';
  calc();
  saveUserState();
}

function setMF(on){
  mfEnabled=on;
  document.getElementById('mfOff').classList.toggle('on',!on);
  document.getElementById('mfOn').classList.toggle('on',on);
  document.getElementById('mfFields').style.display=on?'block':'none';
  if(!on){
    document.getElementById('mfResult').style.display='none';
    document.getElementById('mfPayoff').style.display='none';
    document.getElementById('sipBar').style.display='none';
  }
  calc();
  saveUserState();
}

function gc(){
  return isDark
    ?{blue:'#6a9fd8',red:'#e26a6a',mf:'#b49ae0',green:'#6ecfa0',gray:'#555',gridLine:'rgba(255,255,255,0.06)',tickColor:'#555'}
    :{blue:'#4a6fa5',red:'#c0392b',mf:'#7c5cbf',green:'#4a9e6e',gray:'#ccc',gridLine:'rgba(0,0,0,0.06)',tickColor:'#999'};
}

/* ─── SIP FUND VALUE HELPER ─── */
function sipFundAt(monthlyAmt, annualCAGR, months){
  if(!monthlyAmt||!annualCAGR||months<=0)return 0;
  const rm=annualCAGR/12/100;
  return monthlyAmt*((Math.pow(1+rm,months)-1)/rm)*(1+rm);
}

function calc(){
  const P=+document.getElementById('loan').value;
  const aRate=+document.getElementById('rate').value;
  const years=+document.getElementById('tenure').value;
  const r=aRate/12/100, n=years*12;
  const emi=r===0 ? P/n : P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);

  document.getElementById('loanTag').textContent=fmt(P)+' · '+years+'yr · '+aRate+'%';
  document.getElementById('sc_int_sub').textContent='Over '+years+' year'+(years>1?'s':'');

  let pAmt=0,pAt=0,extraM=0,cRate=0,pStartM=1;
  if(pType!=='none'){
    pAmt=+document.getElementById('prepay').value;
    cRate=+document.getElementById('pcharge').value/100;
    pStartM=+document.getElementById('pstart').value;
    if(pType==='lump')pAt=+document.getElementById('pmonth').value;
    if(pType==='monthly')extraM=pAmt;
  }

  const sipAmt=mfEnabled?+document.getElementById('sipAmt').value:0;
  const sipCagr=mfEnabled?+document.getElementById('sipCagr').value:0;
  const sipStartM=mfEnabled?+document.getElementById('sipStart').value:1;

  let bal=P,totInt=0,totPrepaid=0,totCharge=0;
  let schedule=[],yrData={};
  let sipPayoffMonth=null;

  for(let m=1;m<=n;m++){
    if(bal<=0.5)break;
    const ip=bal*r;
    let pp=emi-ip; if(pp>bal)pp=bal;
    let prepay=0,chg=0;
    if(pType==='lump'&&m===pAt&&m>=pStartM){prepay=Math.min(pAmt,bal-pp);chg=prepay*cRate;totPrepaid+=prepay;totCharge+=chg;}
    if(pType==='monthly'&&extraM>0&&m>=pStartM){prepay=Math.min(extraM,bal-pp);chg=prepay*cRate;totPrepaid+=prepay;totCharge+=chg;}
    bal=bal-pp-prepay; if(bal<0)bal=0; totInt+=ip;

    const sipMonths=m>=sipStartM?m-sipStartM+1:0;
    const fundVal=sipFundAt(sipAmt,sipCagr,sipMonths);
    const netPrin=Math.max(0,bal-fundVal);

    if(mfEnabled&&sipPayoffMonth===null&&fundVal>=bal&&bal>0.5){
      sipPayoffMonth=m;
    }

    const yr=Math.ceil(m/12);
    if(!yrData[yr])yrData[yr]={prin:0,int:0,bal,fund:fundVal,net:netPrin};
    yrData[yr].prin+=pp; yrData[yr].int+=ip; yrData[yr].bal=bal; yrData[yr].fund=fundVal; yrData[yr].net=netPrin;
    schedule.push({m,emi,pp,ip,prepay,chg,bal,fund:fundVal,net:netPrin});
  }

  const actualM=schedule.length, totalPay=P+totInt;
  loanState={P,aRate,years,n,emi,totInt,totalPay,actualM,totPrepaid,totCharge,pType,r,sipAmt,sipCagr,sipPayoffMonth};

  // Stat cards
  document.getElementById('sc_emi').textContent=fmt(emi);
  document.getElementById('sc_int').textContent=fmt(totInt);
  document.getElementById('sc_total').textContent=fmt(totalPay);
  document.getElementById('mEmi').textContent=fmt(emi);
  document.getElementById('mInt').textContent=fmt(totInt);
  const finalFund=sipFundAt(sipAmt,sipCagr,actualM);
  document.getElementById('mSip').textContent=mfEnabled?fmt(finalFund):'—';
  document.getElementById('donutVal').textContent=fmt(totalPay);
  document.getElementById('scheduleInfo').textContent=actualM+' months · '+Math.floor(actualM/12)+'y '+(actualM%12)+'m';

  // Payment split legend
  const ttl=P+totInt+(totPrepaid||0);
  const pP=Math.round(P/ttl*100), pI=Math.round(totInt/ttl*100), pPr=Math.round(totPrepaid/ttl*100);
  document.getElementById('plPrin').textContent=pP+'%';
  document.getElementById('plInt').textContent=pI+'%';
  document.getElementById('plPrinBar').style.width=pP+'%';
  document.getElementById('plIntBar').style.width=pI+'%';
  const ppw=document.getElementById('plPrepaidWrap');
  if(totPrepaid>0){ppw.style.display='block';document.getElementById('plPrepaid').textContent=pPr+'%';document.getElementById('plPrepaidBar').style.width=pPr+'%';}
  else ppw.style.display='none';

  // Savings bar
  const sb=document.getElementById('savingsBar');
  if(pType!=='none'&&pAmt>0){
    const saved=(emi*n)-P-totInt;
    sb.style.display='block';
    document.getElementById('sSaved').textContent=fmt(saved);
    document.getElementById('sCharge').textContent=fmt(totCharge);
    document.getElementById('sNet').textContent=fmt(saved-totCharge);
    document.getElementById('sTenure').textContent=Math.floor(actualM/12)+'y '+(actualM%12)+'m / '+(n-actualM)+' months saved';
  } else sb.style.display='none';

  // SIP bar + MF card
  if(mfEnabled&&sipAmt>0){
    document.getElementById('sipBar').style.display='block';
    document.getElementById('sipRowAmt').textContent=fmt(sipAmt)+'/mo (from mo. '+sipStartM+')';
    document.getElementById('sipRowCagr').textContent=sipCagr+'% p.a.';
    document.getElementById('sipRowFundMat').textContent=fmt(finalFund);

    const mrSip=document.getElementById('mrSip'); mrSip.textContent=fmt(sipAmt)+'/mo (from mo. '+sipStartM+')';
    const mrCagr=document.getElementById('mrCagr'); mrCagr.textContent=sipCagr+'% p.a.';
    document.getElementById('mrFund').textContent=fmt(finalFund);
    const invested=sipAmt*Math.max(0,actualM-sipStartM+1);
    document.getElementById('mrInvested').textContent=fmt(invested);
    document.getElementById('mrGains').textContent=fmt(Math.max(0,finalFund-invested));

    if(sipPayoffMonth!==null){
      const py=Math.floor(sipPayoffMonth/12), pm=sipPayoffMonth%12;
      document.getElementById('payoffVal').textContent=py+'y '+(pm>0?pm+'m':'');
      document.getElementById('payoffSub').textContent='Fund covers balance at month '+sipPayoffMonth+' ('+Math.ceil(sipPayoffMonth/12)+' yrs)';
      document.getElementById('sipRowPayoff').textContent='Month '+sipPayoffMonth+' ('+Math.ceil(sipPayoffMonth/12)+' yrs)';
      document.getElementById('sipRowSaved').textContent=(actualM-sipPayoffMonth)+' months';
      document.getElementById('mfPayoff').style.display='block';
    } else {
      document.getElementById('sipRowPayoff').textContent='Beyond loan tenure';
      document.getElementById('sipRowSaved').textContent='0 months';
      document.getElementById('payoffVal').textContent='Beyond tenure';
      document.getElementById('payoffSub').textContent='Increase SIP or CAGR to close early';
      document.getElementById('mfPayoff').style.display='block';
    }
  } else {
    document.getElementById('sipBar').style.display='none';
  }

  // Table — year-grouped accordion (all rows in ONE table)
  const tbody=document.getElementById('tbody');
  tbody.innerHTML='';
  // Clean up any stale yr-group tbodies from previous runs
  document.querySelectorAll('[id^="yr-"]').forEach(el=>el.remove());
  _allExpanded=false;
  const btn=document.getElementById('expandAllBtn');
  if(btn)btn.textContent='Expand all';

  // Group schedule by year
  const byYear={};
  schedule.forEach(s=>{
    const yr=Math.ceil(s.m/12);
    if(!byYear[yr])byYear[yr]={rows:[],totPrin:0,totInt:0,totPrepay:0,lastBal:0,lastFund:0,lastNet:0};
    byYear[yr].rows.push(s);
    byYear[yr].totPrin+=s.pp;
    byYear[yr].totInt+=s.ip;
    byYear[yr].totPrepay+=s.prepay;
    byYear[yr].lastBal=s.bal;
    byYear[yr].lastFund=s.fund;
    byYear[yr].lastNet=s.net;
  });

  const tableEl=tbody.parentElement;

  Object.keys(byYear).map(Number).sort((a,b)=>a-b).forEach(yr=>{
    const yd=byYear[yr];
    // Year summary row — into main tbody
    const yearTr=document.createElement('tr');
    yearTr.style.cssText='cursor:pointer;background:var(--bg);font-weight:600;border-top:2px solid var(--border)';
    const pcY=yd.totPrepay>0.5?`<td style="color:var(--red);font-weight:600">${fmt(yd.totPrepay)}</td>`:`<td style="color:var(--text3)">—</td>`;
    const fundY=mfEnabled?`<td style="color:var(--mf);font-weight:600">${fmt(yd.lastFund)}</td>`:`<td style="color:var(--text3)">—</td>`;
    const netY=mfEnabled?`<td style="color:var(--green);font-weight:600">${fmt(yd.lastNet)}</td>`:`<td style="color:var(--text3)">—</td>`;
    yearTr.innerHTML=`<td style="color:var(--text2)"><span class="yr-arrow" id="arr-${yr}" style="display:inline-block;transition:transform .2s;margin-right:5px;font-size:10px;color:var(--text3)">▶</span>Year ${yr}</td><td>${fmt(yd.rows[0].emi)}</td><td style="color:var(--blue)">${fmt(yd.totPrin)}</td><td style="color:var(--red)">${fmt(yd.totInt)}</td>${pcY}<td style="color:var(--text2)">${fmt(yd.lastBal)}</td>${fundY}${netY}`;
    yearTr.onclick=()=>{
      const rows=tableEl.querySelectorAll('.mo-row-'+yr);
      const open=rows.length&&rows[0].style.display!=='none';
      rows.forEach(r=>r.style.display=open?'none':'');
      const arr=document.getElementById('arr-'+yr);
      if(arr)arr.style.transform=open?'':'rotate(90deg)';
    };
    tbody.appendChild(yearTr);

    // Monthly rows — also into main tbody, hidden by default
    yd.rows.forEach(s=>{
      const tr=document.createElement('tr');
      tr.className='mo-row-'+yr;
      tr.style.cssText='display:none;background:var(--card);font-size:11px';
      const pc=s.prepay>0.5?`<td style="color:var(--red)">${fmt(s.prepay)}</td>`:`<td style="color:var(--text3)">—</td>`;
      const fundTd=mfEnabled?`<td style="color:var(--mf)">${fmt(s.fund)}</td>`:`<td style="color:var(--text3)">—</td>`;
      const netTd=mfEnabled?`<td style="color:var(--green)">${fmt(s.net)}</td>`:`<td style="color:var(--text3)">—</td>`;
      tr.innerHTML=`<td style="color:var(--text3);padding-left:22px">Mo.${s.m}</td><td>${fmt(s.emi)}</td><td style="color:var(--blue)">${fmt(s.pp)}</td><td style="color:var(--red)">${fmt(s.ip)}</td>${pc}<td style="color:var(--text2)">${fmt(s.bal)}</td>${fundTd}${netTd}`;
      tbody.appendChild(tr);
    });
  });

  const cols=gc();
  const yrs=Object.keys(yrData).map(Number).sort((a,b)=>a-b);

  // Donut
  if(pieChart)pieChart.destroy();
  pieChart=new Chart(document.getElementById('pieC'),{
    type:'doughnut',
    data:{labels:['Principal','Interest','Prepaid'],datasets:[{data:[Math.round(P),Math.round(totInt),Math.round(totPrepaid)],backgroundColor:['#b5b4e8','#f5c842','#c8d9a0'],borderWidth:0}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>fmt(c.raw)}}}}
  });

  // Line chart — balance, SIP fund, net principal, base balance
  if(lineChart)lineChart.destroy();
  const baseBalData=yrs.map(y=>{
    const rem=n-y*12; if(rem<=0)return 0;
    return Math.max(0,Math.round(P*Math.pow(1+r,y*12)-emi*(Math.pow(1+r,y*12)-1)/r));
  });
  const datasets=[
    {label:'Loan balance',data:yrs.map(y=>Math.round(yrData[y].bal)),borderColor:cols.blue,backgroundColor:'transparent',tension:0.4,pointRadius:0,borderWidth:2},
    {label:'Without prepay',data:baseBalData,borderColor:cols.gray,backgroundColor:'transparent',tension:0.4,borderDash:[4,3],pointRadius:0,borderWidth:1.5}
  ];
  if(mfEnabled&&sipAmt>0){
    datasets.push({label:'SIP fund value',data:yrs.map(y=>Math.round(yrData[y].fund)),borderColor:cols.mf,backgroundColor:'transparent',tension:0.4,pointRadius:0,borderWidth:2,borderDash:[6,2]});
    datasets.push({label:'Net principal',data:yrs.map(y=>Math.round(yrData[y].net)),borderColor:cols.green,backgroundColor:cols.green+'22',fill:true,tension:0.4,pointRadius:0,borderWidth:1.5});
  }
  lineChart=new Chart(document.getElementById('lineC'),{
    type:'line',
    data:{labels:yrs.map(y=>'Y'+y),datasets},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{
      y:{ticks:{callback:v=>fmt(v),color:cols.tickColor,font:{size:9}},grid:{color:cols.gridLine},border:{display:false}},
      x:{ticks:{color:cols.tickColor,font:{size:9},maxTicksLimit:8},grid:{display:false}}
    }}
  });

  // Bar
  if(barChart)barChart.destroy();
  barChart=new Chart(document.getElementById('barC'),{
    type:'bar',
    data:{labels:yrs.map(y=>'Y'+y),datasets:[
      {label:'Principal',data:yrs.map(y=>Math.round(yrData[y].prin)),backgroundColor:cols.blue},
      {label:'Interest',data:yrs.map(y=>Math.round(yrData[y].int)),backgroundColor:cols.red}
    ]},
    options:{responsive:true,maintainAspectRatio:false,scales:{
      x:{stacked:true,ticks:{color:cols.tickColor,font:{size:9}},grid:{display:false}},
      y:{stacked:true,ticks:{callback:v=>fmt(v),color:cols.tickColor,font:{size:9}},grid:{color:cols.gridLine},border:{display:false}}
    },plugins:{legend:{display:false}}}
  });
  // Update stress ratio whenever loan params change
  if(typeof updateStressRatio === 'function') try{ updateStressRatio(); }catch(e){}

  // ── Cross-page data flow ──────────────────────────────
  // Push loan amount, rate, tenure to Affordability, BVR, Investment
  try{
    // → Affordability: rate + tenure
    const afRate=document.getElementById('af_rate');
    const afTenure=document.getElementById('af_tenure');
    if(afRate&&+afRate.value!==aRate){afRate.value=aRate;document.getElementById('af_rate_num').value=parseFloat(aRate).toFixed(1);}
    if(afTenure&&+afTenure.value!==years){afTenure.value=years;document.getElementById('af_tenure_num').value=years;}

    // → BVR: rate + tenure
    const bvrRate=document.getElementById('bvr_rate');
    const bvrTenure=document.getElementById('bvr_tenure');
    if(bvrRate&&+bvrRate.value!==aRate){bvrRate.value=aRate;document.getElementById('bvr_rate_num').value=parseFloat(aRate).toFixed(1);}
    if(bvrTenure&&+bvrTenure.value!==years){bvrTenure.value=years;document.getElementById('bvr_tenure_num').value=years;}

    // → Investment: loan amount, rate, tenure
    const invLoan=document.getElementById('inv_loan');
    const invLrate=document.getElementById('inv_lrate');
    const invLtenure=document.getElementById('inv_ltenure');
    if(invLoan&&+invLoan.value!==P){invLoan.value=P;document.getElementById('inv_loan_num').value=P;}
    if(invLrate&&+invLrate.value!==aRate){invLrate.value=aRate;document.getElementById('inv_lrate_num').value=parseFloat(aRate).toFixed(1);}
    if(invLtenure&&+invLtenure.value!==years){invLtenure.value=years;document.getElementById('inv_ltenure_num').value=years;}
  }catch(e){}
}

function toggleSidebar(){
  document.querySelector('.sidebar').classList.toggle('open');
  document.getElementById('overlay').classList.toggle('show');
}


calc();

function toggleAllYears(){
  _allExpanded=!_allExpanded;
  // Find all unique year classes
  const yrs=new Set();
  document.querySelectorAll('#tbody tr[class^="mo-row-"]').forEach(r=>{
    const m=r.className.match(/mo-row-(\d+)/);
    if(m)yrs.add(m[1]);
  });
  yrs.forEach(yr=>{
    document.querySelectorAll('.mo-row-'+yr).forEach(r=>r.style.display=_allExpanded?'':'none');
    const arr=document.getElementById('arr-'+yr);
    if(arr)arr.style.transform=_allExpanded?'rotate(90deg)':'';
  });
  const btn=document.getElementById('expandAllBtn');
  if(btn)btn.textContent=_allExpanded?'Collapse all':'Expand all';
}

