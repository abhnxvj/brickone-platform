(function(){
  const cur=document.getElementById('afxCursor');
  const root=document.querySelector('.afx');
  if(!cur||!root) return;
  let cx=innerWidth/2,cy=innerHeight/2,tx=cx,ty=cy;
  addEventListener('mousemove',e=>{tx=e.clientX;ty=e.clientY;},{passive:true});
  (function loop(){cx+=(tx-cx)*.18;cy+=(ty-cy)*.18;cur.style.left=cx+'px';cur.style.top=cy+'px';requestAnimationFrame(loop);})();
  root.addEventListener('mouseenter',()=>cur.classList.add('show'));
  root.addEventListener('mouseleave',()=>cur.classList.remove('show'));
  const stage=document.getElementById('afxStage');
  if(stage){
    stage.addEventListener('mouseenter',()=>cur.classList.add('big'));
    stage.addEventListener('mouseleave',()=>cur.classList.remove('big'));
  }
})();

(function(){
  document.querySelectorAll('.afx [data-reveal]').forEach(el=>{
    const html=el.innerHTML;
    const frag=document.createElement('div'); frag.innerHTML=html;
    function wrap(node,out){
      node.childNodes.forEach(n=>{
        if(n.nodeType===3){
          n.textContent.split(/(\s+)/).forEach(t=>{
            if(t.trim()===''){out.appendChild(document.createTextNode(t));}
            else{const s=document.createElement('span');s.className='w';s.textContent=t;out.appendChild(s);}
          });
        }else if(n.nodeName==='EM'){
          const em=document.createElement('em');
          n.textContent.split(/(\s+)/).forEach(t=>{
            if(t.trim()===''){em.appendChild(document.createTextNode(t));}
            else{const s=document.createElement('span');s.className='w';s.textContent=t;em.appendChild(s);}
          });
          out.appendChild(em);
        }
      });
    }
    const holder=document.createElement('span'); wrap(frag,holder);
    el.innerHTML=''; el.appendChild(holder);
  });
  const words=[...document.querySelectorAll('.afx [data-reveal] .w')];
  function paint(){
    const vh=innerHeight, top=vh*0.78, bot=vh*0.30;
    words.forEach(w=>{
      const r=w.getBoundingClientRect(), mid=r.top+r.height/2;
      let p=(top-mid)/(top-bot); p=Math.max(0,Math.min(1,p));
      const a=0.08+(1-0.08)*p;
      w.style.color=`rgba(10,10,10,${a.toFixed(3)})`;
    });
  }
  addEventListener('scroll',paint,{passive:true}); addEventListener('resize',paint); paint();
})();

const AfxHouse=(function(){
  const draws=[...document.querySelectorAll('#afxHouse [data-step]')];
  const fill=document.getElementById('afxFill0');
  const g=document.getElementById('afxHouseG');
  const glow=document.querySelector('.afx .mark .glow');
  if(!g) return {update:function(){}};
  draws.forEach(el=>el.setAttribute('pathLength','1'));
  const ease=t=>1-Math.pow(1-t,3);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function update(idx,local){
    const s=0.5+(idx+ease(clamp(local,0,1)))*0.135;
    g.style.transform='scale('+s.toFixed(3)+')';
    if(glow) glow.style.transform='scale('+(0.7+s*0.7).toFixed(3)+')';
    draws.forEach(el=>{
      const step=+el.getAttribute('data-step');
      if(step<idx){ el.style.strokeDashoffset='0'; el.style.opacity='1'; }
      else if(step===idx){
        const d=ease(clamp(local*1.18,0,1));
        el.style.strokeDashoffset=(1-d).toFixed(3); el.style.opacity='1';
      } else { el.style.strokeDashoffset='1'; el.style.opacity='0'; }
    });
    if(fill) fill.style.opacity=clamp((idx+local-0.4)/2,0,1).toFixed(3);
  }
  return {update};
})();

(function(){
  const scrolly=document.getElementById('afxScrolly');
  const stage=document.getElementById('afxStage');
  if(!scrolly||!stage) return;
  const cblocks=[...document.querySelectorAll('#afxContent .cblock')];
  const navs=[...document.querySelectorAll('#afxNav li')];
  const msets=[...document.querySelectorAll('#afxMetrics .mset')];
  const cNow=document.getElementById('afxCNow');
  const CH=4; let cur=-1, localP=0;
  function update(){
    const rect=scrolly.getBoundingClientRect();
    const total=scrolly.offsetHeight-innerHeight;
    const scrolled=Math.max(0,Math.min(total,-rect.top));
    const p=total>0?scrolled/total:0;
    const raw=p*CH;
    let idx=Math.max(0,Math.min(CH-1,Math.floor(raw)));
    localP=Math.max(0,Math.min(1,raw-idx));
    if(idx!==cur){
      cur=idx; stage.setAttribute('data-ch',idx);
      cblocks.forEach((t,i)=>t.classList.toggle('on',i===idx));
      navs.forEach((t,i)=>t.classList.toggle('on',i===idx));
      msets.forEach((t,i)=>t.classList.toggle('on',i===idx));
      if(cNow) cNow.textContent=String(idx+1).padStart(2,'0');
    }
    AfxHouse.update(idx,localP);
  }
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
  update();
})();
