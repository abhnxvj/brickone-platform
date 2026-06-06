/* ══════════════════════════════════════════════════════
   PAGE: BUY vs RENT
══════════════════════════════════════════════════════ */
let bvr_lineChart;
[['bvr_price',null],['bvr_dp',v=>parseFloat(v).toFixed(1)],['bvr_rate',v=>parseFloat(v).toFixed(1)],['bvr_tenure',null],['bvr_reg',v=>parseFloat(v).toFixed(1)],['bvr_maint',null],['bvr_maintinc',v=>parseFloat(v).toFixed(1)],['bvr_apprec',v=>parseFloat(v).toFixed(1)],
 ['bvr_rent',null],['bvr_rentinc',v=>parseFloat(v).toFixed(1)],['bvr_rmaint',null],['bvr_rmaintinc',v=>parseFloat(v).toFixed(1)],['bvr_rother',null],['bvr_altcagr',v=>parseFloat(v).toFixed(1)],
 ['bvr_horizon',null]].forEach(([id,fn])=>bindP(id,id+'_num',calcBvR,fn));

function calcBvR(){
  const price=+document.getElementById('bvr_price').value;
  const dp=+document.getElementById('bvr_dp').value/100;
  const loanAmt=price*(1-dp);
  const rate=+document.getElementById('bvr_rate').value;
  const tenure=+document.getElementById('bvr_tenure').value;
  const reg=+document.getElementById('bvr_reg').value/100;
  const maint=+document.getElementById('bvr_maint').value;
  const maintInc=+document.getElementById('bvr_maintinc').value/100;
  const apprec=+document.getElementById('bvr_apprec').value/100;
  const rent0=+document.getElementById('bvr_rent').value;
  const rentInc=+document.getElementById('bvr_rentinc').value/100;
  const rMaint0=+document.getElementById('bvr_rmaint').value;
  const rMaintInc=+document.getElementById('bvr_rmaintinc').value/100;
  const rOther=+document.getElementById('bvr_rother').value;
  const altCagr=+document.getElementById('bvr_altcagr').value/100;
  const horizon=+document.getElementById('bvr_horizon').value;

  const r=rate/12/100, n=tenure*12;
  const emi=loanAmt*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);
  const downPayment=price*dp;
  const oneTimeCharges=price*reg;

  document.getElementById('bvr_horizon_tag').textContent=horizon+' year horizon';
  document.getElementById('bvr_emi_box').textContent=fmt(emi);
  document.getElementById('bvr_onetime_box').textContent=fmt(oneTimeCharges);

  // Year-by-year simulation
  const buyNetArr=[], rentNetArr=[], altInvestArr=[], propValArr=[];
  let cumBuyOut=downPayment+oneTimeCharges; // cash spent buying (excl. property gain)
  let cumRentOut=0;
  let propVal=price;

  // Alternate portfolio: renter invests the down payment + delta each month
  let altVal=downPayment; // renter invests down payment from day 1

  let crossoverYr=null; // year buying becomes cheaper net

  for(let y=1;y<=horizon;y++){
    // ── BUY SIDE ──
    const emiY=(y<=tenure?emi:0);
    const maintY=maint*Math.pow(1+maintInc,y-1)*12;
    cumBuyOut+=emiY*12+maintY;
    propVal*=(1+apprec);
    // Opportunity cost of down payment: what it would have earned in market
    const downPayOppCost=downPayment*(Math.pow(1+altCagr,y)-1); // cumulative foregone gains
    // Buy net position = total cash out - property appreciation gain
    const propGain=propVal-price;
    const buyNet=cumBuyOut+downPayOppCost-propGain; // true economic cost of buying
    buyNetArr.push(Math.round(buyNet));
    propValArr.push(Math.round(propVal));

    // ── RENT SIDE ──
    const rentY=rent0*Math.pow(1+rentInc,y-1)*12;
    const rMaintY=rMaint0*Math.pow(1+rMaintInc,y-1);
    const rOtherY=rOther*12;
    cumRentOut+=rentY+rMaintY+rOtherY;

    // ── ALTERNATE PORTFOLIO (symmetric) ──
    // Compound existing portfolio
    altVal*=(1+altCagr);
    // Monthly surplus/deficit vs buyer's monthly spend
    const buyerMonthlyCash=emiY+maintY/12; // avg per month buyer spends
    const renterMonthlyCash=(rentY+rMaintY+rOtherY)/12;
    const monthlyDiff=buyerMonthlyCash-renterMonthlyCash; // >0 means renter spends less
    if(monthlyDiff>0){
      // Renter pays less → invest the difference as SIP into portfolio
      const sipFv=monthlyDiff*((Math.pow(1+altCagr/12,12)-1)/(altCagr/12));
      altVal+=sipFv;
    } else {
      // Renter pays more → deduct from portfolio (they're spending more than buyer)
      altVal-=Math.abs(monthlyDiff)*12;
      if(altVal<0)altVal=0;
    }
    altInvestArr.push(Math.round(altVal));

    // Renter's net position: cash out - portfolio value (portfolio offsets future costs)
    const rentNet=cumRentOut; // what renter actually spent
    rentNetArr.push(Math.round(rentNet));

    // Crossover: find year where buy net cost < rent net cost
    if(crossoverYr===null&&buyNet<rentNet)crossoverYr=y;
  }

  const finalPropVal=propValArr[horizon-1];
  const buyCostFinal=buyNetArr[horizon-1];
  const rentCostFinal=rentNetArr[horizon-1];

  document.getElementById('bvr_propval_box').textContent=fmt(finalPropVal);
  document.getElementById('bvr_altval_box').textContent=fmt(altInvestArr[horizon-1]);
  document.getElementById('bvr_buy_cost').textContent=fmt(cumBuyOut);
  document.getElementById('bvr_rent_cost').textContent=fmt(rentCostFinal);

  const buyBetter=buyCostFinal<rentCostFinal;
  const vEl=document.getElementById('bvr_verdict');
  const vSub=document.getElementById('bvr_verdict_sub');
  vEl.innerHTML=buyBetter?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M4 11l8-6 8 6"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/></svg> Buying wins':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><circle cx="8" cy="8" r="4"/><path d="M11 11l8 8M16 16l2-2M18 18l2-2"/></svg> Renting wins';
  vEl.style.color=buyBetter?'var(--green)':'var(--blue)';

  let verdictText='';
  if(crossoverYr&&crossoverYr<=horizon){
    verdictText=buyBetter
      ?`Buying wins from Year ${crossoverYr} · saves ${fmt(Math.abs(buyCostFinal-rentCostFinal))} by year ${horizon}`
      :`Buying was cheaper from Year ${crossoverYr} but renting saves ${fmt(Math.abs(rentCostFinal-buyCostFinal))} overall by year ${horizon}`;
  } else {
    verdictText=buyBetter
      ?`Buying saves ${fmt(Math.abs(buyCostFinal-rentCostFinal))} net over ${horizon} yrs`
      :`Renting saves ${fmt(Math.abs(rentCostFinal-buyCostFinal))} net over ${horizon} yrs`;
  }
  vSub.textContent=verdictText;

  // Show crossover pill
  let crossoverEl=document.getElementById('bvr_crossover');
  if(!crossoverEl){
    crossoverEl=document.createElement('div');
    crossoverEl.id='bvr_crossover';
    crossoverEl.style.cssText='margin-top:8px;padding:8px 12px;border-radius:10px;font-size:11px;font-weight:500;line-height:1.5;display:none';
    document.querySelector('#page-buyvrent .stat-cards').insertAdjacentElement('afterend',crossoverEl);
  }
  if(crossoverYr&&crossoverYr<=horizon){
    crossoverEl.style.display='block';
    crossoverEl.style.background=buyBetter?'#eaf5f0':'#fdecea';
    crossoverEl.style.color=buyBetter?'var(--green)':'var(--red)';
    crossoverEl.style.border=buyBetter?'1px solid #b0dcc4':'1px solid #f5c6c6';
    crossoverEl.innerHTML=buyBetter
      ?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M12 21s7-6.5 7-11a7 7 0 0 0-14 0c0 4.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg> Buying becomes cheaper from <b>Year ${crossoverYr}</b>. After that, every year you stay, you save more vs. renting.`
      :`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M12 21s7-6.5 7-11a7 7 0 0 0-14 0c0 4.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg> Renting is cheaper throughout the ${horizon}-year horizon. Buying never crosses below the rent cost line in this window.`;
  } else {
    crossoverEl.style.display=crossoverYr?'block':'none';
    if(!crossoverYr&&!buyBetter)crossoverEl.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M12 21s7-6.5 7-11a7 7 0 0 0-14 0c0 4.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg> Renting is cheaper across the entire analysis window.';
  }

  const cols=gc();
  const yLabels=Array.from({length:horizon},(_,i)=>'Y'+(i+1));
  if(bvr_lineChart)bvr_lineChart.destroy();

  // Crossover annotation via vertical line plugin (manual)
  const crossoverPlugin={
    id:'crossoverLine',
    afterDraw(chart){
      if(!crossoverYr||crossoverYr>horizon)return;
      const {ctx,chartArea:{top,bottom},scales:{x}}=chart;
      const xPos=x.getPixelForValue(crossoverYr-1);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xPos,top);
      ctx.lineTo(xPos,bottom);
      ctx.strokeStyle=buyBetter?'rgba(74,158,110,0.7)':'rgba(192,57,43,0.7)';
      ctx.lineWidth=2;
      ctx.setLineDash([4,3]);
      ctx.stroke();
      ctx.fillStyle=buyBetter?'rgba(74,158,110,0.85)':'rgba(192,57,43,0.85)';
      ctx.font='bold 9px DM Sans,sans-serif';
      ctx.fillText('Yr '+crossoverYr+' crossover',xPos+4,top+12);
      ctx.restore();
    }
  };

  bvr_lineChart=new Chart(document.getElementById('bvr_lineC'),{
    type:'line',
    plugins:[crossoverPlugin],
    data:{labels:yLabels,datasets:[
      {label:'Buy net cost (incl. opp. cost)',data:buyNetArr,borderColor:cols.blue,backgroundColor:'transparent',tension:0.4,pointRadius:0,borderWidth:2.5},
      {label:'Rent total cost',data:rentNetArr,borderColor:cols.red,backgroundColor:'transparent',tension:0.4,pointRadius:0,borderWidth:2.5},
      {label:'Alt. investment value (if rented)',data:altInvestArr,borderColor:cols.mf,backgroundColor:cols.mf+'18',fill:true,tension:0.4,pointRadius:0,borderWidth:2,borderDash:[5,3]}
    ]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false}},
      scales:{
        y:{ticks:{callback:v=>fmt(v),color:cols.tickColor,font:{size:9}},grid:{color:cols.gridLine},border:{display:false}},
        x:{ticks:{color:cols.tickColor,font:{size:9},maxTicksLimit:10},grid:{display:false}}
      }
    }
  });
}


async function bvr_quickAsk(q){document.getElementById('bvr_aiInput').value=q;await bvr_askAI();}
async function bvr_askAI(){
  const q=document.getElementById('bvr_aiInput').value.trim();if(!q)return;
  const price=document.getElementById('bvr_price').value,rent=document.getElementById('bvr_rent').value,horizon=document.getElementById('bvr_horizon').value;
  const verdict=document.getElementById('bvr_verdict').textContent;
  const ctx=`Buy vs Rent analysis. Property: ${fmt(+price)}, monthly rent: ${fmt(+rent)}, horizon: ${horizon} yrs. Verdict: ${verdict}. Buy total cost: ${document.getElementById('bvr_buy_cost').textContent}, rent total cost: ${document.getElementById('bvr_rent_cost').textContent}.\nQuestion: ${q}\nAnswer in 3-5 concise sentences. No markdown.`;
  const sp=document.getElementById('bvr_spinner'),msg=document.getElementById('bvr_aiMsg');
  sp.style.display='inline-block';msg.textContent='Thinking...';document.getElementById('bvr_aiInput').value='';
  try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'claude-sonnet-4-6',max_tokens:400,messages:[{role:'user',content:ctx}]})});const d=await r.json();msg.textContent=d.content?.[0]?.text||'No response.';}catch(e){msg.textContent='AI works inside Claude.ai artifacts.';}
  sp.style.display='none';
}

