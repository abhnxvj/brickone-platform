/* ══════════════════════════════════════════════════════
   STRESS RATIO
══════════════════════════════════════════════════════ */
function syncStressSlider(){
  const v=parseInt(document.getElementById('stressIncomeSlider').value,10);
  document.getElementById('stressIncomeInput').value=v;
  updateStressRatio();
}

function updateStressRatio(){
  const incomeRaw=parseFloat(document.getElementById('stressIncomeInput').value);
  const slider=document.getElementById('stressIncomeSlider');
  if(incomeRaw && incomeRaw>=1000){
    const clamped=Math.min(Math.max(incomeRaw,10000),500000);
    slider.value=clamped;
  }
  const emi=loanState.emi||0;
  if(!incomeRaw||incomeRaw<=0){
    document.getElementById('stressPercText').textContent='—';
    document.getElementById('stressBar').style.width='0%';
    document.getElementById('stressLabel').textContent='Enter income above';
    return;
  }
  const ratio=emi/incomeRaw;
  const pct=Math.min(ratio*100,100);
  const bar=document.getElementById('stressBar');
  const label=document.getElementById('stressLabel');
  const percText=document.getElementById('stressPercText');
  percText.textContent=pct.toFixed(1)+'%';
  bar.style.width=pct+'%';
  if(pct<30){
    bar.style.background='var(--green)';
    percText.style.color='var(--green)';
    label.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg> Healthy — well within safe limits';
    label.style.color='var(--green)';
  } else if(pct<40){
    bar.style.background='#e67e22';
    percText.style.color='#e67e22';
    label.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg> Caution — approaching RBI FOIR limit';
    label.style.color='#e67e22';
  } else {
    bar.style.background='var(--red)';
    percText.style.color='var(--red)';
    label.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;vertical-align:-0.14em;display:inline-block;flex:none"><path d="M5 18a7 7 0 0 1 14 0z"/><path d="M3 18h18M12 5V3M5 8L3.5 6.5M19 8l1.5-1.5"/></svg> High stress — EMI exceeds 40% of income';
    label.style.color='var(--red)';
  }
}



