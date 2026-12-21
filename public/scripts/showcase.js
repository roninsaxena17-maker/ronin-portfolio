// Navigation stays native. Animate the incoming circuit only on same-site visits.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const first = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  function signal(){
    const board = first('.circuit');
    if (!board || reduced.matches) return;
    board.classList.add('energised');
    setTimeout(()=>board.classList.remove('energised'),650);
  }
  addEventListener('pageshow',e=>{
    if(e.persisted || document.referrer.startsWith(location.origin+'/')) signal();
    all('.previewing').forEach(card=>card.classList.remove('previewing'));
  });

  // These small isometric illustrations use only SVG. Detailed CAD loads in the lab.
  function miniature(slug){
    const rover=slug==='hazardscout', line=slug==='line-follower',car=slug==='autonomous-car';
    const length=line?126:car?176:rover?146:110;
    const front=222-length/2, back=222+length/2;
    function group(x,y,shape){
      return '<g class="piece" style="--tx:'+x+'px;--ty:'+y+'px">'+shape+'</g>';
    }
    function plate(y,half,depth,color){
      const x=220;
      const points=[[x-half,y],[x,y-depth],[x+half,y],[x,y+depth]];
      return '<path fill="#122b46" d="M'+points[0]+'v9l'+half+' '+depth+' '+half+' -'+depth+'v-9"/>'+
        '<polygon fill="'+color+'" points="'+points.join(' ')+'"/>';
    }
    function wheel(x,y,side){
      return group(side*44,side*18,'<g transform="translate('+x+' '+y+') rotate(-23)">'+
        '<rect x="-12" y="-20" width="26" height="40" rx="8" fill="#142639"/>'+
        '<ellipse cx="10" rx="13" ry="20" fill="#0b1424"/><ellipse cx="10" rx="7" ry="11" fill="#547fa4"/>'+
        '<circle cx="10" r="3" fill="#ffd271"/></g>');
    }
    let wheels='',guides='';
    for(const a of line?[1]:[-1,1]){
      for(const side of [-1,1]){
        const x=220+a*length*.32+side*63,y=135-a*length*.15+side*28;
        wheels+=wheel(x,y,side);
        guides+='<path d="M'+x+' '+y+'l'+side*44+' '+side*18+'"/>';
      }
    }
    let sensors='';
    if(line){
      for(let i=0;i<8;i++) sensors+='<circle cx="'+(106+i*7)+'" cy="'+(151+i*3)+'" r="3" fill="#ffbc65"/>';
    }else if(rover||car){
      sensors='<rect x="167" y="78" width="66" height="19" rx="5" fill="#406689"/><circle cx="181" cy="87" r="6" fill="#0d1824"/><circle cx="219" cy="87" r="6" fill="#0d1824"/>';
    }else sensors='<path d="M139 143l-42 19m104 9-42 19" stroke-width="10" stroke="#67bdff"/>';
    const board=plate(116,54,23,'#11645f')+'<g fill="#82fce9"><path d="M193 111l27 13 28-13M204 105l16 8 16-8" fill="none"/><rect x="209" y="105" width="22" height="15" fill="#0c2033"/></g>';
    return '<svg viewBox="0 0 440 250" aria-hidden="true" fill="none" stroke="#73bcf6" stroke-width="1.5">'+
      '<g class="guideline" stroke-dasharray="3 5">'+guides+'<path d="M180 130v-64m80 64v-64"/></g>'+
      plate(135,length*.36+64,48,'#264669')+wheels+group(0,-46,board)+group(-18,-38,sensors)+'</svg>';
  }
  for (const link of all('.inspect')){
    const card=link.closest('article'),image=card.querySelector('.image');
    const slug=new URL(link.href).searchParams.get('model');
    const concept=['autonomous-car','robosoccer'].includes(slug);
    const preview=document.createElement('div');
    preview.className='miniature';
    preview.setAttribute('aria-hidden','true');
    image.append(preview);
    const show=()=>{
      all('.previewing').forEach(el=>el.classList.remove('previewing'));
      if(!preview.childElementCount){
        preview.innerHTML=miniature(slug)+'<span>Explore assembly · '+(concept?'Concept model':'Illustration')+'</span>';
      }
      card.classList.add('previewing');
    };
    const hide=()=>card.classList.remove('previewing');
    link.onpointerenter=e=>{if(e.pointerType==='mouse')show()};
    link.onpointerleave=hide;
    link.onfocus=show;link.onblur=hide;
    // A separate control lets touch users preview without intercepting the link.
    const inspect=document.createElement('button');
    inspect.className='peek';inspect.type='button';inspect.textContent='Preview 3D';
    inspect.setAttribute('aria-label','Preview '+card.querySelector('h2').textContent+' assembly');
    inspect.onclick=()=>{
      if(card.classList.contains('previewing'))hide();else show();
    };
    inspect.onkeydown=e=>{if(e.key==='Escape')hide()};
    image.append(inspect);
    preview.onclick=()=>location.assign(link.href);
    card.addEventListener('pointerleave',()=>{if(!link.matches(':focus-visible'))hide()});
  }
  document.addEventListener('pointerdown',e=>{
    for(const card of all('.previewing'))if(!card.contains(e.target))card.classList.remove('previewing');
  });

  // Reveal experiment diagrams as they come into view without starting a simulation.
  const experiments=first('.lab-grid');
  if(experiments && 'IntersectionObserver' in window && !reduced.matches){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        entry.target.classList.add('in-view');observer.unobserve(entry.target);
      }
    });
    all('.experiment').forEach(el=>observer.observe(el));
  }

  // Original photos remain ordinary links if the native dialog is unavailable.
  const photos=all('a.photo');
  // The project gallery and achievement cards use the same certificate viewer.
  const gallery=first('[data-project="robosoccer"]');
  if(gallery){
    const certificate=document.createElement('a');
    certificate.href='../assets/media/robosoccer/certificate.webp';
    certificate.dataset.caption='RoboSoccer · Certificate of Merit';
    const img=document.createElement('img');
    img.alt='Goal Diggers’ second-place certificate';
    img.loading='lazy';img.src=certificate.href;certificate.append(img);
    photos.push(certificate);
    gallery.addEventListener('click',e=>{
      if(e.target.matches('.mediaStage img[src$="certificate.webp"]'))open(0);
    });
  }
  if(!photos.length || !window.HTMLDialogElement) return;
  const dialog=document.createElement('dialog');
  dialog.className='viewer';
  dialog.setAttribute('aria-label','Event photographs and certificates');
  dialog.innerHTML='<div class="viewer-head"><strong></strong><button data-act="close" aria-label="Close viewer">Close ×</button></div>'+
    '<div class="lens"><img draggable="false" alt=""></div>'+
    '<div class="viewer-controls"><button data-act="prev" aria-label="Previous image">←</button>'+
    '<button data-act="out" aria-label="Zoom out">−</button><button data-act="reset">Reset</button>'+
    '<button data-act="in" aria-label="Zoom in">+</button><button data-act="next" aria-label="Next image">→</button>'+
    '<button data-act="full">Fullscreen</button><a class="pdf" target="_blank" rel="noopener">Open PDF ↗</a><a download>Download original</a></div>';
  document.body.append(dialog);
  const lens=dialog.querySelector('.lens'),image=lens.querySelector('img');
  const pointers=new Map();
  let index=0,zoom=1,x=0,y=0,origin;
  function render(){
    const scale=Math.min(lens.clientWidth/image.naturalWidth,lens.clientHeight/image.naturalHeight);
    function limit(v,max){return Math.sign(v)*Math.min(Math.abs(v),Math.max(0,max)||0)}
    x=limit(x,(image.naturalWidth*scale*zoom-lens.clientWidth)/2);
    y=limit(y,(image.naturalHeight*scale*zoom-lens.clientHeight)/2);
    image.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
    lens.style.cursor=zoom>1?'grab':'zoom-in';
  }
  function reset(){x=y=0;zoom=1;render()}
  function magnify(amount,dx=0,dy=0){
    const next=Math.min(6,Math.max(1,zoom*amount));
    x=dx+(x-dx)*next/zoom;y=dy+(y-dy)*next/zoom;zoom=next;render();
  }
  function display(i){
    index=(i+photos.length)%photos.length;
    const a=photos[index],img=a.querySelector('img');
    image.src=img.src;image.alt=img.alt;
    dialog.querySelector('strong').textContent=(index+1)+' / '+photos.length+' · '+a.dataset.caption;
    const pdf=dialog.querySelector('.pdf');
    pdf.hidden=!a.href.endsWith('.pdf');pdf.href=a.href;
    dialog.querySelector('[download]').href=a.href;
    reset();
  }
  image.onload=render;
  function open(i){
    const anchor=photos[i].isConnected?photos[i]:first('.mediaStage');
    const rect=anchor.getBoundingClientRect();
    display(i);dialog.showModal();document.body.classList.add('viewing');
    if(!reduced.matches){
      const end=lens.getBoundingClientRect();
      const tx=rect.left+rect.width/2-end.left-end.width/2,ty=rect.top+rect.height/2-end.top-end.height/2;
      image.animate([{transform:'translate('+tx+'px,'+ty+'px) scale('+rect.width/end.width+')',opacity:.45},{transform:'none',opacity:1}],{duration:370,easing:'ease-out'});
    }
  }
  photos.forEach((a,i)=>a.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();open(i);
  });
  const cert=first('[data-open-cert]');
  if(cert)cert.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();open(photos.indexOf(first('.certificate')))}};
  function close(){
    if(document.fullscreenElement===shell)document.exitFullscreen().catch(()=>{});
    dialog.close();
  }
  const actions={close,prev:()=>display(index-1),next:()=>display(index+1),reset,
    in:()=>magnify(1.4),out:()=>magnify(1/1.4)};
  // Fullscreen the dialog contents, keeping controls available.
  const shell=document.createElement('div');shell.className='viewer-body';
  shell.append(...dialog.childNodes);dialog.append(shell);
  actions.full=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await shell.requestFullscreen()}
    catch{dialog.classList.toggle('maximized')}
  };
  dialog.onclick=e=>{if(e.target===dialog)close();else actions[e.target.dataset.act]?.()};
  dialog.onclose=()=>{
    if(document.fullscreenElement===shell)document.exitFullscreen().catch(()=>{});
    pointers.clear();document.body.classList.remove('viewing');
  };
  dialog.onkeydown=e=>{
    const action={ArrowRight:'next',ArrowLeft:'prev','+':'in','=':'in','-':'out','0':'reset'}[e.key];
    if(action){e.preventDefault();actions[action]()}
  };
  lens.onwheel=e=>{
    e.preventDefault();const r=lens.getBoundingClientRect();
    magnify(Math.exp(-e.deltaY*.002),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  };
  function gesture(){
    const [a,b=a]=pointers.values();
    return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,dist:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
  }
  lens.onpointerdown=e=>{lens.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);origin=gesture()};
  lens.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,e);const next=gesture();
    x+=next.x-origin.x;y+=next.y-origin.y;
    magnify(origin.dist?next.dist/origin.dist:1);origin=next;
  };
  lens.onlostpointercapture=e=>{pointers.delete(e.pointerId);if(pointers.size)origin=gesture()};
  let began;
  lens.addEventListener('pointerdown',e=>began=pointers.size===1?e:null);
  lens.addEventListener('pointerup',e=>{
    if(began && Math.hypot(began.clientX-e.clientX,began.clientY-e.clientY)<5){
      const r=lens.getBoundingClientRect();
      if(zoom>1)reset();else magnify(2,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
    }
    began=null;
  });
  new ResizeObserver(render).observe(lens);
})();
