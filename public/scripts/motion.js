// Progressive enhancements only. All pages and links also work without JS.
(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const header = one('header');
  const menu = one('.mobile');
  const nav = one('.bar>nav');
  const current = nav.querySelector('[aria-current],.active');

  // Position a single underline so it glides between desktop links.
  function underline(link) {
    if (!link || !nav.offsetWidth) return;
    nav.style.setProperty('--left',link.offsetLeft+'px');
    nav.style.setProperty('--size',link.offsetWidth+'px');
    nav.classList.add('tracking');
  }
  for(const link of nav.children) {
    link.onpointerenter = link.onfocus = ()=>underline(link);
  }
  nav.onpointerleave = nav.onfocusout = ()=>underline(current);
  window.addEventListener('resize',()=>underline(current));
  underline(current);
  document.addEventListener('click',e=>{
    if (!menu.contains(e.target) || e.target.closest('a')) menu.open=false;
    const download=e.target.closest('a[download]');
    if (download) {
      download.classList.add('downloading');
      setTimeout(()=>download.classList.remove('downloading'),600);
    }
  });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && menu.open) {
      menu.open=false;
      menu.querySelector('summary').focus();
    }
  });
  window.addEventListener('pageshow',()=>{menu.open=false;underline(current);});

  // Reveal once. Keyboard focus always exposes the focused content immediately.
  if (!window.IntersectionObserver) return;
  const visibleImages = new Set();
  const observe = new IntersectionObserver(entries=>{
    for(const entry of entries) {
      const item=entry.target;
      if (item.matches('.image')) {
        if(entry.isIntersecting) visibleImages.add(item);
        else visibleImages.delete(item);
        schedule();
      } else if(entry.isIntersecting) {
        item.classList.remove('waiting');
        item.classList.add('arrived');
        observe.unobserve(item);
      }
    }
  },{rootMargin:'35px 0px'});
  all('.cards>*,.rows section,.heading,.focus,.feature,.award,.podium,.intro p,.contact p,.contact .actions').forEach(item=>{
    if(item.parentNode.matches('.cards')) {
      const index=Array.from(item.parentNode.children).indexOf(item);
      item.style.setProperty('--delay',index%3*65+'ms');
    }
    item.classList.add('waiting');
    item.addEventListener('focusin',()=>item.classList.remove('waiting'));
    observe.observe(item);
  });
  all('.image').forEach(image=>observe.observe(image));

  // Render sparse traces at the perimeter. Reuse the same cursor and animation frame.
  const circuit=document.createElement('div');
  circuit.className='circuit';
  circuit.setAttribute('aria-hidden','true');
  document.body.prepend(circuit);
  let hotspot;
  function wireBoard() {
    const w=innerWidth+24, h=innerHeight+24, small=w<740;
    const reach=Math.min(245,w*.17);
    let gold='', blue='', pulses='';
    for(let side=0;side<2;side++) {
      for(let i=0;i<(small?5:12);i++) {
        const y=h*(.18+Math.floor(i/4)*.31)+i%4*15;
        const x=reach*(.32+(i%4)*.13), bend=reach*.24;
        const d='M0 '+y+'h'+x+'l'+bend+' '+bend+'v'+(35+(i%4)*12);
        const t=side?'translate('+w+' 0) scale(-1 1)':'';
        const trace='<g transform="'+t+'"><path d="'+d+'"/><circle cx="'+(x+bend)+'" cy="'+(y+bend+35+(i%4)*12)+'" r="2.6"/></g>';
        // Pair warm gold conductors with blue signal paths on both sides.
        if(i%4===0 || i%4===2) gold+=trace;
        else blue+=trace;
        if(i%4===1)pulses+='<path class="trace-run" transform="'+t+'" style="animation-delay:-'+(i+side*2)+'s" d="'+d+'"/>';
      }
    }
    circuit.innerHTML=`
      <svg fill="none" viewBox="0 0 ${w} ${h}" stroke-linecap="round">
        <defs>
          <g id="gold-traces">${gold}</g>
          <g id="blue-traces">${blue}</g>
          <radialGradient id="lit" gradientUnits="userSpaceOnUse" r="195" cx="-400" cy="0">
            <stop stop-color="#fff0bd" stop-opacity=".92"/>
            <stop offset=".45" stop-color="#ffca5a" stop-opacity=".56"/>
            <stop offset="1" stop-color="#e6a437" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <use href="#gold-traces" stroke="#edb951" opacity=".32"/>
        <use href="#blue-traces" stroke="#399aff" opacity=".28"/>
        <use href="#gold-traces" stroke="url(#lit)" stroke-width="1.7"/>
        <g stroke="#57caff" stroke-width="1.55" opacity=".8">${pulses}</g>
      </svg>`;
    hotspot=circuit.querySelector('radialGradient');
  }
  wireBoard();
  window.addEventListener('resize',wireBoard);
  document.addEventListener('visibilitychange',()=>circuit.classList.toggle('sleep',document.hidden));
  // Scroll effects use the existing frame scheduler and never change scroll position.
  const processor=one('.processor');
  const timeline=one('.timeline');
  const clampProgress=n=>Math.min(1,Math.max(0,n));
  function updateDepth(){
    const progress=clampProgress(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight));
    circuit.style.setProperty('--travel',progress);
    circuit.style.setProperty('--shift',(-8+16*progress)+'px');
    if(processor){
      const t=motion.matches?clampProgress(scrollY/(processor.offsetTop+processor.offsetHeight||1)):0;
      processor.style.setProperty('--separate',Math.min(1,t*1.6));
      processor.style.setProperty('--vanish',clampProgress((t-.64)*2.4));
    }
    if(timeline){
      const box=timeline.getBoundingClientRect();
      timeline.style.setProperty('--draw',motion.matches?clampProgress((innerHeight*.85-box.top)/box.height):1);
    }
  }
  window.addEventListener('resize',scrollUpdate);
  // Schedule a single frame for each batch of scroll and pointer events.
  const aura=document.createElement('div');
  aura.className='aura';
  aura.hidden=true;
  document.body.append(aura);
  let frame=0, scrollChanged=true, x=0,y=0, targetX=0,targetY=0, active=null;
  function schedule() {
    if(!frame && !document.hidden) frame=requestAnimationFrame(update);
  }
  function update() {
    frame=0;
    if(scrollChanged) {
      header.classList.toggle('scrolled',scrollY>10);
      updateDepth();
      for(const image of visibleImages) {
        const box=image.getBoundingClientRect();
        const distance=(box.top+box.height/2-innerHeight/2)/(innerHeight+box.height);
        image.firstElementChild.style.translate=motion.matches&&!image.querySelector('[src*="/media/"]')?'0 '+distance*5+'%':'';
      }
      scrollChanged=false;
    }
    if(!motion.matches || !fine.matches || aura.hidden) return;
    x+=(targetX-x)*.17;
    y+=(targetY-y)*.17;
    hotspot.setAttribute('cx',x+12);
    hotspot.setAttribute('cy',y+12);
    circuit.style.transform='translate3d('+(x/innerWidth-.5)*12+'px,'+(y/innerHeight-.5)*12+'px,0)';
    aura.style.transform='translate3d('+x+'px,'+y+'px,0)';
    if(active) {
      const box=active.getBoundingClientRect();
      const u=(targetX-box.left)/box.width;
      const v=(targetY-box.top)/box.height;
      if(active.matches('.cards>*,.photo,.award,.mediaStage,.feature figure')) {
        active.style.setProperty('--x',u*100+'%');
        active.style.setProperty('--y',v*100+'%');
        active.style.setProperty('--rx',(0.5-v)*5+'deg');
        active.style.setProperty('--ry',(u-0.5)*6+'deg');
      } else active.style.translate=(u-.5)*9+'px '+(v-.5)*7+'px';
    }
    if(Math.abs(targetX-x)+Math.abs(targetY-y)>.5) schedule();
  }
  function release() {
    if(active) {
      active.style.translate='';
      for(const name of ['--rx','--ry','--x','--y']) active.style.removeProperty(name);
    }
    active=null;
  }
  document.addEventListener('pointermove',e=>{
    if(!motion.matches || !fine.matches || e.pointerType!=='mouse') return;
    targetX=e.clientX;
    targetY=e.clientY;
    if(aura.hidden) {x=targetX;y=targetY;aura.hidden=false;}
    const next=e.target.closest('.photo,.award,.cards>*,.btn,.contact .linkedin,.mediaStage');
    if(next!==active) {release();active=next;}
    schedule();
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{aura.hidden=true;hotspot.setAttribute("cx",-400);release();});
  function scrollUpdate() {scrollChanged=true;release();schedule();}
  window.addEventListener('scroll',scrollUpdate,{passive:true});
  document.addEventListener('visibilitychange',scrollUpdate);
  motion.addEventListener('change',scrollUpdate);
  scrollUpdate();
})();
