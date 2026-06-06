/* ══════════════════════════════════════════════════════
   PAGE: INVESTMENT ANALYSIS
══════════════════════════════════════════════════════ */
let inv_growthChart,inv_cashflowChart,inv_donutChart;
[['inv_price',null],['inv_apprec',v=>parseFloat(v).toFixed(1)],['inv_charges',null],['inv_broker',null],['inv_ptax',null],['inv_horizon',null],
 ['inv_rent',null],['inv_rentinc',v=>parseFloat(v).toFixed(1)],['inv_maint',null],['inv_maintinc',v=>parseFloat(v).toFixed(1)],['inv_vacancy',null],
 ['inv_loan',null],['inv_lrate',v=>parseFloat(v).toFixed(1)],['inv_ltenure',null],['inv_altcagr',v=>parseFloat(v).toFixed(1)]
].forEach(([id,fn])=>bindP(id,id+'_num',calcInvest,fn));

function calcInvest(){
  const price=+document.getElementById('inv_price').value;
  const apprec=+document.getElementById('inv_apprec').value/100;
  const charges=+document.getElementById('inv_charges').value;
  const broker=+document.getElementById('inv_broker').value;
  const ptax=+document.getElementById('inv_ptax').value;
  const horizon=+document.getElementById('inv_horizon').value;
  const rent0=+document.getElementById('inv_rent').value;
  const rentInc=+document.getElementById('inv_rentinc').value/100;
  const maint0=+document.getElementById('inv_maint').value;
  const maintInc=+document.getElementById('inv_maintinc').value/100;
  const vacancy=+document.getElementById('inv_vacancy').value/100;
  const loanAmt=+document.getElementById('inv_loan').value;
  const lrate=+document.getElementById('inv_lrate').value;
  const ltenure=+document.getElementById('inv_ltenure').value;
  const altCagr=+document.getElementById('inv_altcagr').value/100;

  const totalOneTime=charges+broker;
  const downPayment=Math.max(0,price-loanAmt)+totalOneTime;
  const r=lrate/12/100, n=ltenure*12;
  const emi=loanAmt>0?loanAmt*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):0;
  const annualEmi=emi*12;

  // Gross and net rental yield
  const grossYield=rent0*12/price*100;
  const annualNetRent0=rent0*12*(1-vacancy)-maint0-ptax;
  const netYield=annualNetRent0/price*100;

  // Alternate: invest down payment. Each year:
  //   if rent > emi → surplus (rent-emi) compounds into alt investment as a lump/SIP
  //   if emi > rent → shortfall (emi-rent) is added as monthly SIP into alt investment
  let altVal=downPayment;
  let propVal=price;
  let cumRental=0, cumMaint=0, cumEmi=0;
  let breakevenYr=null;

  const yrLabels=[],propData=[],altData=[],rentalData=[],emiData=[],maintData=[],netRentalData=[];
  const tbody=document.getElementById('inv_tbody');
  tbody.innerHTML='';

  for(let y=1;y<=horizon;y++){
    propVal*=(1+apprec);
    const grossRent=rent0*Math.pow(1+rentInc,y-1)*12*(1-vacancy);
    const maintY=maint0*Math.pow(1+maintInc,y-1);
    const netRent=grossRent-maintY-ptax;
    cumRental+=grossRent; cumMaint+=maintY; cumEmi+=Math.min(annualEmi,y<=ltenure?annualEmi:0);

    // Monthly rent and EMI for this year
    const monthlyRentY=rent0*Math.pow(1+rentInc,y-1)*(1-vacancy);
    const monthlyEmiY=y<=ltenure?emi:0;
    const monthlyDiff=monthlyRentY-monthlyEmiY; // positive → surplus, negative → shortfall

    // 1) Compound existing alt portfolio
    altVal=altVal*(1+altCagr);

    if(monthlyDiff>=0){
      // rent > emi: surplus flows into alt investment as monthly SIP
      const surplusMonthly=monthlyDiff;
      const sipFv=surplusMonthly*((Math.pow(1+altCagr/12,12)-1)/(altCagr/12));
      altVal+=sipFv;
    } else {
      // emi > rent: investor pays shortfall from pocket → treat as monthly SIP into alt invest
      // (they would have invested this extra amount; so add it as SIP into the alt portfolio)
      const shortfallMonthly=Math.abs(monthlyDiff);
      const sipFv=shortfallMonthly*((Math.pow(1+altCagr/12,12)-1)/(altCagr/12));
      altVal+=sipFv;
    }

    const netPropVal=propVal-loanAmt*Math.max(0,1-y/ltenure);// rough remaining balance
    const totalCumRental=cumRental-cumMaint;
    const propertyAhead=propVal+totalCumRental>altVal;
    if(breakevenYr===null&&totalCumRental>=cumEmi)breakevenYr=y;

    yrLabels.push('Y'+y);
    propData.push(Math.round(propVal));
    altData.push(Math.round(altVal));
    rentalData.push(Math.round(cumRental));
    emiData.push(Math.round(y<=ltenure?annualEmi:0));
    maintData.push(Math.round(maintY));
    netRentalData.push(Math.round(netRent));

    const tr=document.createElement('tr');
    const ahead=propertyAhead?`<td style="color:var(--green);font-weight:600"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M4 11l8-6 8 6"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/></svg> Property</td>`:`<td style="color:var(--mf);font-weight:600"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M4 20V4M4 20h16"/><path d="M7 15l4-4 3 2 5-6"/><path d="M19 11V7h-4"/></svg> Invest</td>`;
    tr.innerHTML=`<td>${y}</td><td style="color:var(--green)">${fmt(grossRent)}</td><td style="color:var(--red)">${fmt(y<=ltenure?annualEmi:0)}</td><td style="color:var(--text3)">${fmt(maintY)}</td><td style="${netRent>annualEmi?'color:var(--green)':'color:var(--red)'};font-weight:600">${fmt(netRent-annualEmi)}</td><td>${fmt(Math.round(cumRental))}</td><td style="color:var(--blue)">${fmt(propVal)}</td><td style="color:var(--mf)">${fmt(altVal)}</td>${ahead}`;
    tbody.appendChild(tr);
  }

  // Stat cards
  document.getElementById('inv_yield').textContent=grossYield.toFixed(2)+'%';
  document.getElementById('inv_net_yield').textContent=netYield.toFixed(2)+'%';
  document.getElementById('inv_breakeven').textContent=breakevenYr?'Year '+breakevenYr:'> '+horizon+' yrs';
  document.getElementById('inv_alt_val').textContent=fmt(altData[horizon-1]);
  document.getElementById('inv_prop_val').textContent=fmt(propData[horizon-1]);
  document.getElementById('inv_tableInfo').textContent=horizon+'-year analysis';
  document.getElementById('inv_donut_val').textContent=fmt(downPayment+cumEmi);

  // ── IRR Calculation ──────────────────────────────────
  // Cash flows: -downPayment at t=0, then each year: netRentalIncome - EMI, final year adds property sale value
  const irrCashFlows=[-downPayment];
  for(let y=1;y<=horizon;y++){
    const grossRentY=rent0*Math.pow(1+rentInc,y-1)*12*(1-vacancy);
    const maintY2=maint0*Math.pow(1+maintInc,y-1);
    const netRentY=grossRentY-maintY2-ptax;
    const emiY=y<=ltenure?emi*12:0;
    let cf=netRentY-emiY;
    if(y===horizon){
      // Exit: sell property (approx value) minus remaining loan balance
      const propSale=price*Math.pow(1+apprec,horizon);
      // Remaining loan balance at year horizon (amortization formula)
      let remBal=0;
      if(loanAmt>0&&horizon<ltenure){
        const mosPaid=horizon*12;
        remBal=loanAmt*Math.pow(1+r,mosPaid)-(emi*(Math.pow(1+r,mosPaid)-1)/r);
        remBal=Math.max(0,remBal);
      }
      cf+=propSale-remBal;
    }
    irrCashFlows.push(cf);
  }
  // Newton-Raphson IRR
  function calcIRR(flows,guess=0.1){
    let rate=guess;
    for(let i=0;i<100;i++){
      let npv=0,dnpv=0;
      flows.forEach((cf,t)=>{npv+=cf/Math.pow(1+rate,t);dnpv+=-t*cf/Math.pow(1+rate,t+1);});
      if(Math.abs(dnpv)<1e-10)break;
      const next=rate-npv/dnpv;
      if(Math.abs(next-rate)<1e-8){rate=next;break;}
      rate=next;
    }
    return rate;
  }
  let irrVal=null;
  try{irrVal=calcIRR(irrCashFlows);}catch(e){}
  const irrEl=document.getElementById('inv_irr');
  if(irrEl){
    if(irrVal!==null&&isFinite(irrVal)&&irrVal>-1){
      const irrPct=(irrVal*100).toFixed(2)+'%';
      irrEl.textContent=irrPct;
      irrEl.style.color=irrVal>altCagr?'var(--green)':'var(--red)';
      irrEl.parentElement.querySelector('.stat-sub').textContent=irrVal>altCagr?`Beats alt. (${(altCagr*100).toFixed(1)}%)`:`Below alt. (${(altCagr*100).toFixed(1)}%)`;
    } else {
      irrEl.textContent='N/A';
      irrEl.parentElement.querySelector('.stat-sub').textContent='Check inputs';
    }
  }
  // Dynamic subtitle for alt investment card
  const monthlyRent0=rent0*(1-vacancy);
  const altSubEl=document.getElementById('inv_alt_sub');
  if(altSubEl){
    if(monthlyRent0>=emi){
      const surplus=Math.round(monthlyRent0-emi);
      altSubEl.textContent=`Down payment + ₹${surplus.toLocaleString('en-IN')}/mo surplus as SIP`;
    } else {
      const shortfall=Math.round(emi-monthlyRent0);
      altSubEl.textContent=`Down payment + ₹${shortfall.toLocaleString('en-IN')}/mo shortfall as SIP`;
    }
  }

  // Donut
  const dColors=['#4a6fa5','#c0392b','#f5c842','#e67e22'];
  const dLabels=['Down Payment','EMI Paid','Reg/Stamp Duty','Broker Fee'];
  const dData=[Math.round(Math.max(0,price-loanAmt)),Math.round(cumEmi),Math.round(charges),Math.round(broker)];
  const invSplit=document.getElementById('inv_split');
  const dTotal=dData.reduce((a,b)=>a+b,0)||1;
  invSplit.innerHTML=dLabels.map((l,i)=>`<div><div class="sl-item"><span class="sl-left"><span class="sl-dot" style="background:${dColors[i]}"></span>${l}</span><span class="sl-pct">${Math.round(dData[i]/dTotal*100)}%</span></div><div class="sl-bar-wrap"><div class="sl-bar" style="background:${dColors[i]};width:${Math.round(dData[i]/dTotal*100)}%"></div></div></div>`).join('');
  const cols=gc();
  if(inv_donutChart)inv_donutChart.destroy();
  inv_donutChart=new Chart(document.getElementById('inv_donutC'),{type:'doughnut',data:{labels:dLabels,datasets:[{data:dData,backgroundColor:dColors,borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>fmt(c.raw)}}}}});

  // Growth chart
  if(inv_growthChart)inv_growthChart.destroy();
  inv_growthChart=new Chart(document.getElementById('inv_growthC'),{type:'line',data:{labels:yrLabels,datasets:[
    {label:'Property value',data:propData,borderColor:cols.blue,backgroundColor:'transparent',tension:0.4,pointRadius:0,borderWidth:2},
    {label:'Alternate invest',data:altData,borderColor:cols.mf,backgroundColor:cols.mf+'18',fill:true,tension:0.4,pointRadius:0,borderWidth:2,borderDash:[5,3]},
    {label:'Cumul. rental',data:rentalData,borderColor:cols.green,backgroundColor:'transparent',tension:0.4,pointRadius:0,borderWidth:1.5}
  ]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{ticks:{callback:v=>fmt(v),color:cols.tickColor,font:{size:9}},grid:{color:cols.gridLine},border:{display:false}},x:{ticks:{color:cols.tickColor,font:{size:9},maxTicksLimit:10},grid:{display:false}}}}});

  // Cash flow bar
  if(inv_cashflowChart)inv_cashflowChart.destroy();
  inv_cashflowChart=new Chart(document.getElementById('inv_cashflowC'),{type:'bar',data:{labels:yrLabels,datasets:[
    {label:'Net rental income',data:netRentalData,backgroundColor:cols.green},
    {label:'EMI outflow',data:emiData.map(v=>-v),backgroundColor:cols.red},
    {label:'Maintenance',data:maintData.map(v=>-v),backgroundColor:'#f5c842'}
  ]},options:{responsive:true,maintainAspectRatio:false,scales:{x:{stacked:true,ticks:{color:cols.tickColor,font:{size:9}},grid:{display:false}},y:{stacked:true,ticks:{callback:v=>fmt(Math.abs(v)),color:cols.tickColor,font:{size:9}},grid:{color:cols.gridLine},border:{display:false}}},plugins:{legend:{display:false}}}});
}

async function inv_quickAsk(q){document.getElementById('inv_aiInput').value=q;await inv_askAI();}
async function inv_askAI(){
  const q=document.getElementById('inv_aiInput').value.trim();if(!q)return;
  const price=document.getElementById('inv_price').value,rent=document.getElementById('inv_rent').value;
  const altCagr=document.getElementById('inv_altcagr').value,horizon=document.getElementById('inv_horizon').value;
  const yld=document.getElementById('inv_yield').textContent,be=document.getElementById('inv_breakeven').textContent;
  const ctx=`Real estate investment. Property: ${fmt(+price)}, monthly rent: ${fmt(+rent)}, gross yield: ${yld}, break-even: ${be}, horizon: ${horizon} yrs, alt CAGR: ${altCagr}%. Property value end: ${document.getElementById('inv_prop_val').textContent}, alt investment end: ${document.getElementById('inv_alt_val').textContent}.\nQuestion: ${q}\nAnswer in 3-5 concise sentences. No markdown.`;
  const sp=document.getElementById('inv_spinner'),msg=document.getElementById('inv_aiMsg');
  sp.style.display='inline-block';msg.textContent='Thinking...';document.getElementById('inv_aiInput').value='';
  try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'claude-sonnet-4-6',max_tokens:400,messages:[{role:'user',content:ctx}]})});const d=await r.json();msg.textContent=d.content?.[0]?.text||'No response.';}catch(e){msg.textContent='AI works inside Claude.ai artifacts.';}
  sp.style.display='none';
}

// init all pages
showPage('loan');
/* Pre-warm charts on hidden pages so they have correct dimensions when
   the user switches to them. Run after a tick so the loan page renders first. */
setTimeout(function(){
  var prev = typeof _currentPage !== 'undefined' ? _currentPage : 'loan';
  // Temporarily show each page, run its calc, then restore
  ['afford','buyvrent','invest'].forEach(function(p){
    var el = document.getElementById('page-'+p);
    if(!el) return;
    var wasHidden = el.style.display === 'none';
    if(wasHidden) el.style.display = 'flex';
    try{
      if(p==='afford' && typeof calcAfford==='function') calcAfford.call ? calcAfford() : null;
      if(p==='buyvrent' && typeof calcBvR==='function') calcBvR.call ? calcBvR() : null;
      if(p==='invest' && typeof calcInvest==='function') calcInvest.call ? calcInvest() : null;
    }catch(e){}
    if(wasHidden) el.style.display = 'none';
  });
}, 200);

