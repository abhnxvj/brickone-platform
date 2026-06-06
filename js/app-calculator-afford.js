/* ══════════════════════════════════════════════════════
   PAGE: EMI AFFORDABILITY
══════════════════════════════════════════════════════ */
let af_pieChart,af_lineChart,af_donutChart;
['af_income','af_net','af_emi_other','af_exp','af_rate','af_tenure','af_ratio'].forEach(id=>{
  const ni=id+'_num';
  const numFn=(id==='af_rate'||id==='af_ratio')?v=>parseFloat(v).toFixed(1):null;
  bindP(id,ni,calcAfford,numFn);
});
// Down payment estimator inputs
['af_propPrice','af_dpPct','af_dpSave'].forEach(id=>{
  const ni=id+'_num';
  const numFn=id==='af_dpPct'?v=>parseFloat(v).toFixed(0):null;
  bindP(id,ni,calcDpEstimator,numFn);
});
function calcDpEstimator(){
  const propPrice=+document.getElementById('af_propPrice').value||8000000;
  const dpPct=+document.getElementById('af_dpPct').value/100||0.2;
  const monthlySave=+document.getElementById('af_dpSave').value||20000;
  const dpAmt=propPrice*dpPct;
  const months=Math.ceil(dpAmt/(monthlySave||1));
  const yrs=Math.floor(months/12), mos=months%12;
  document.getElementById('af_dpAmt').textContent=fmt(dpAmt);
  document.getElementById('af_dpTime').textContent=(yrs>0?yrs+'y ':'')+(mos>0?mos+'m':'')||'< 1 month';
}
setTimeout(calcDpEstimator,100);

function calcAfford(){
  const income=+document.getElementById('af_income').value;
  const net=+document.getElementById('af_net').value;
  const otherEmi=+document.getElementById('af_emi_other').value;
  const exp=+document.getElementById('af_exp').value;
  const rate=+document.getElementById('af_rate').value;
  const tenure=+document.getElementById('af_tenure').value;
  const ratio=+document.getElementById('af_ratio').value/100;

  const r=rate/12/100, n=tenure*12;
  const maxEmi=net*ratio;
  const availEmi=Math.max(0,maxEmi-otherEmi);
  const surplus=net-otherEmi-exp-availEmi;
  const maxLoan=availEmi*(Math.pow(1+r,n)-1)/(r*Math.pow(1+r,n));

  document.getElementById('af_loan').textContent=fmt(maxLoan);
  document.getElementById('af_emi').textContent=fmt(availEmi);
  document.getElementById('af_surplus').textContent=fmt(surplus);
  document.getElementById('af_maxemi_box').textContent=fmt(maxEmi);
  document.getElementById('af_avail_box').textContent=fmt(availEmi);
  document.getElementById('af_surplus_box').textContent=fmt(surplus);
  document.getElementById('af_donut_val').textContent=fmt(net);

  const warn=document.getElementById('af_warn');
  if(surplus<0){warn.style.display='block';warn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg> Your expenses + EMI exceed take-home income. Consider reducing EMI commitment or other expenses.';}
  else if(surplus<net*0.1){warn.style.display='block';warn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg> Less than 10% income left after all outflows. Try to maintain at least 20% buffer.';}
  else warn.style.display='none';

  // Donut
  const donutData=[Math.round(availEmi),Math.round(otherEmi),Math.round(exp),Math.max(0,Math.round(surplus))];
  const donutLabels=['Home EMI','Other EMIs','Expenses','Surplus'];
  const donutColors=['#4a6fa5','#c0392b','#f5c842','#4a9e6e'];
  const leg=document.getElementById('af_split_legend');
  leg.innerHTML=donutLabels.map((l,i)=>`<div><div class="sl-item"><span class="sl-left"><span class="sl-dot" style="background:${donutColors[i]}"></span>${l}</span><span class="sl-pct">${Math.round(donutData[i]/net*100)}%</span></div><div class="sl-bar-wrap"><div class="sl-bar" style="background:${donutColors[i]};width:${Math.round(donutData[i]/net*100)}%"></div></div></div>`).join('');

  const cols=gc();
  if(af_donutChart)af_donutChart.destroy();
  af_donutChart=new Chart(document.getElementById('af_donutC'),{type:'doughnut',data:{labels:donutLabels,datasets:[{data:donutData,backgroundColor:donutColors,borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>fmt(c.raw)}}}}});

  // ── Cross-page: push rate/tenure to BVR + Invest ──
  try{
    const bvrRate=document.getElementById('bvr_rate');
    if(bvrRate&&+bvrRate.value!==rate){bvrRate.value=rate;document.getElementById('bvr_rate_num').value=parseFloat(rate).toFixed(1);}
    const bvrTenure=document.getElementById('bvr_tenure');
    if(bvrTenure&&+bvrTenure.value!==tenure){bvrTenure.value=tenure;document.getElementById('bvr_tenure_num').value=tenure;}
    if(maxLoan>0){
      const invLoan=document.getElementById('inv_loan');
      if(invLoan&&+invLoan.value===0){invLoan.value=Math.round(maxLoan);document.getElementById('inv_loan_num').value=Math.round(maxLoan);}
    }
  }catch(e){}

  // Loan vs Rate line
  const rates=[6,7,8,9,10,11,12,14,16,18,20];
  const loanVsRate=rates.map(rt=>{const rr=rt/12/100;return availEmi*(Math.pow(1+rr,n)-1)/(rr*Math.pow(1+rr,n));});
  if(af_lineChart)af_lineChart.destroy();
  af_lineChart=new Chart(document.getElementById('af_lineC'),{type:'line',data:{labels:rates.map(r=>r+'%'),datasets:[{label:'Max loan eligible',data:loanVsRate,borderColor:cols.blue,backgroundColor:cols.blue+'22',fill:true,tension:0.4,pointRadius:3,pointBackgroundColor:cols.blue}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{ticks:{callback:v=>fmt(v),color:cols.tickColor,font:{size:9}},grid:{color:cols.gridLine},border:{display:false}},x:{ticks:{color:cols.tickColor,font:{size:9}},grid:{display:false}}}}});
}


async function af_quickAsk(q){document.getElementById('af_aiInput').value=q;await af_askAI();}
async function af_askAI(){
  const q=document.getElementById('af_aiInput').value.trim();if(!q)return;
  const income=+document.getElementById('af_income').value,net=+document.getElementById('af_net').value,otherEmi=+document.getElementById('af_emi_other').value;
  const exp=+document.getElementById('af_exp').value,rate=+document.getElementById('af_rate').value,ratio=+document.getElementById('af_ratio').value;
  const ctx=`EMI Affordability. Gross income: ${fmt(income)}, take-home: ${fmt(net)}, other EMIs: ${fmt(otherEmi)}, expenses: ${fmt(exp)}, rate: ${rate}%, FOIR: ${ratio}%. Max loan eligible: ${document.getElementById('af_loan').textContent}.\nQuestion: ${q}\nAnswer in 3-5 concise sentences. No markdown.`;
  const sp=document.getElementById('af_spinner'),msg=document.getElementById('af_aiMsg');
  sp.style.display='inline-block';msg.textContent='Thinking...';document.getElementById('af_aiInput').value='';
  try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'claude-sonnet-4-6',max_tokens:400,messages:[{role:'user',content:ctx}]})});const d=await r.json();msg.textContent=d.content?.[0]?.text||'No response.';}catch(e){msg.textContent='AI works inside Claude.ai artifacts.';}
  sp.style.display='none';
}

