// The chip uses an orthographic projection. All measurements are in drawing units.
// Each assembly lives on its own composited plane, with the same optical center.
(() => {
  const button = document.querySelector('.processor');
  if (!button || !window.IntersectionObserver) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const plane = 'matrix(1 .445 -1 .445 0 0)';
  const four = draw => [0,90,180,270].map((angle,i) =>
    `<g transform="rotate(${angle})">${draw(i)}</g>`).join('');
  const repeat = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
  const face = paths => `<g transform="${plane}">${paths}</g>`;
  const rect = (r, fill, stroke='none', bevel=8, width=1) =>
    `<rect x="-${r}" y="-${r}" width="${2*r}" height="${2*r}" rx="${bevel}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  function gradient(id, colors, vertical=false) {
    return `<linearGradient id="${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">`+
      colors.split(' ').map((color,i,all)=>`<stop offset="${i/(all.length-1)}" stop-color="#${color}"/>`).join('')+'</linearGradient>';
  }
  function light(id,color) {
    return `<radialGradient id="${id}"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
  }
  const defs = `<defs>
    ${gradient('steel','152338 547296 b7d5ed 3f5b7a 203554 6685a3 d4ecff 4f6d8a 0a192f')}
    ${gradient('bezel','0a1529 374d69 101c32 1d3047 0a1326')}
    ${gradient('glassEdge','0f385c 1f91dc 8fffff 1067b9 8feeff 068edf 58ffff 17699f 133459')}
    ${gradient('pin','0b1325 6f8fab edfaff 627fa0 101b2e 7f9bb7 d5edff',true)}
    ${gradient('wafer','081327 0d2646 193858 0b1932 071326')}
    ${gradient('ice','f2ffff a9f5ff 48bbff 2373d9',true)}
    ${light('pool','#0065ff')}${light('flare','#58edff')}${light('shade','#000511')}
    <linearGradient id="reflection" x1="0" y1="1" x2=".72" y2="0">
      <stop stop-color="#009fff" stop-opacity=".42"/>
      <stop offset=".34" stop-color="#4bd8ff" stop-opacity=".04"/>
      <stop offset=".35" stop-color="#98edff" stop-opacity=".16"/>
      <stop offset=".41" stop-color="#deffff" stop-opacity=".04"/>
      <stop offset=".74" stop-color="#c2f7ff" stop-opacity=".02"/>
      <stop offset=".75" stop-color="#c8eeff" stop-opacity=".22"/>
      <stop offset=".89" stop-color="#57bcff" stop-opacity=".04"/>
      <stop offset="1" stop-color="#00aeff" stop-opacity=".36"/>
    </linearGradient>
    <pattern id="lattice" width="11" height="11" patternUnits="userSpaceOnUse">
      <circle cx="5" cy="5" r="1.8" fill="#7ddaff"/>
    </pattern>
    <pattern id="cells" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M1 1H23V23H1Z" fill="#0342b0" fill-opacity=".34" stroke="#48bcff" stroke-width=".9"/>
      <path d="M5 5H18M5 9H15M5 13H18" stroke="#80eeff" opacity=".45"/>
    </pattern>
  </defs>`;

  // Stack closely spaced bevels to give each solid a reflective vertical edge.
  function slab(radius, depth, top, edge, trim, radiusCorner=9) {
    return `<g>${repeat(depth+1,i=>`<g transform="translate(0 ${depth-i})">${face(
      rect(radius,i===depth?top:edge, i===depth?trim:'none',radiusCorner,2)
    )}</g>`)}</g>`;
  }
  // Fan out individual signal paths, with a traveling highlight on selected tracks.
  function tracks(start,end,n,spacing,pulses) {
    return four(side=>repeat(n,i=>{
      const x=(i-(n-1)/2)*spacing;
      const bend=start+9+((i*7+side*3)%18);
      const out=x*1.48;
      const y=end-((i*13+side*5)%22);
      const d=`M${x} ${start}V${bend}L${out} ${bend+Math.abs(out-x)}V${y}`;
      const color=['#199de9','#3487bf','#5deaff','#2661a1'][i%4];
      if(pulses) return i%4===1 ? `<path class="signal" style="animation-delay:-${(i+side)*.37}s" d="${d}" pathLength="100"/>`:'';
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${i%3?1.15:2}" opacity=".78"/>
        <circle cx="${out}" cy="${y}" r="2.4" fill="#89dcff"/>`;
    }));
  }
  function spot(x,y,rx,ry,fill,opacity=1) {
    return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${fill})" opacity="${opacity}"/>`;
  }
  const board = spot(0,46,500,230,'shade')+
    slab(229,16,'url(#wafer)','#0d3354','#4885aa')+
    face(rect(222,'none','#297fa6')+rect(108,'#050e24','#60daff')+
    rect(97,'url(#lattice)','#23579a')+tracks(108,218,23,6,false)+four(()=>
      `<g transform="translate(196 196)">
        <circle r="15" fill="url(#steel)" stroke="#b5cdda"/>
        <circle r="10" fill="#030814" stroke="#192842" stroke-width="3"/>
      </g>
      <path d="M110 214H165L214 165V112M119 206H161L206 161V123" stroke="#317aac" stroke-width="1.5" fill="none"/>
      ${repeat(5,i=>`<g transform="translate(${132+i%2*24} ${112+Math.floor(i/2)*23})">
        <rect width="17" height="10" fill="#040917" stroke="#496887"/>
        <path d="M2 0v10m13-10v10" stroke="#9aadc0" stroke-width="4"/>
      </g>`)}
      ${repeat(10,i=>`<circle cx="${i*10-45}" cy="221" r="1.8" fill="#65bded"/>`)}
      <path d="M-112 72V-72M-116 60V-60" stroke="#50acff"/>`))+
    spot(0,0,340,150,'pool',.55);
  const guides = [-1,1].map(side => `<path d="M${side*390} -188V340" stroke="#78cfff" stroke-width="1.2" stroke-dasharray="4 8"/>`).join('');
  const electricity=face(tracks(108,218,23,6,true))+
    '<ellipse class="energy" rx="405" ry="176" fill="none" stroke="#6cecff" stroke-width="3"/>';

  // Leads bend down from both front edges and land on the board.
  const pins = [1,-1].map(sign=>`<g transform="scale(${sign} 1)">`+repeat(25,i=>{
    const x=33+i*12.7, y=188-x*.445;
    const path='M0 0l-14 6q-6 3-6 10v18q0 6-5 9l-12 5';
    return `<g transform="translate(${x} ${y}) scale(-1 1)" fill="none">
      <path d="${path}" stroke="#020b18" stroke-width="10"/>
      <path d="${path}" stroke="url(#pin)" stroke-width="8"/>
      <path d="${path}" transform="translate(-3 -1)" stroke="#c7e0f9" stroke-width="1.35"/>
    </g>`;
  })+'</g>').join('');
  const housing = spot(0,44,455,206,'shade')+
    slab(191,42,'url(#bezel)','#0b1829','#7192b7',18)+pins+
    slab(189,19,'url(#bezel)','url(#steel)','#b5cce6',17)+
    face(rect(183,'url(#wafer)','#718daa',13)+rect(174,'url(#bezel)','#0c1a2b',12,6)+
      rect(153,'#030b1e','url(#steel)',24,5)+rect(146,'#061d42','#507dac',20,2)+
      four(()=>`<circle cx="161" cy="161" r="7" fill="#041027" stroke="#7c9bbc" stroke-width="2"/>
        <path d="M-123 159H123M-118 163H118" stroke="#476381"/>`)+
      tracks(69,141,21,5,false))+spot(0,0,319,129,'pool',.82);
  const core = face(rect(107,'#021d5f','#128aff',6,3)+rect(103,'url(#cells)','#88edff')+
    rect(76,'#064de2','#00ebff')+rect(68,'url(#lattice)','#5fe5ff'))+
    spot(0,0,217,99,'flare',.9)+spot(0,0,118,56,'flare');

  // Extrude the same angular initials used in the portfolio header.
  const mark='M1 36 9 4h22c16 0 11 20-1 21l7 11H26L16 19h11c5 0 6-7 2-7H16l-6 24Z M69 4H50c-12 0-17 19-5 19h10c3 0 2 5-2 5H37l5 8h12c12 0 17-20 5-20H48c-2 0-1-4 3-4h16Z';
  const monogram=spot(0,19,178,77,'shade')+spot(0,0,212,94,'pool',.66)+
    `<g transform="scale(3.75 3.1) translate(-35 -20)">
      ${repeat(7,i=>`<path transform="translate(0 ${(7-i)*.65})" d="${mark}" fill="#1254ac" stroke="#2388cd" stroke-width=".3"/>`)}
      <path d="${mark}" fill="url(#ice)" stroke="#eeffff" stroke-width=".65"/>
    </g>`;
  // Transparent front facets have separate edge glints and thin internal traces.
  const lid = `<path d="M-390 0 0 173.55 390 0v24L0 197.55-390 24Z" fill="url(#glassEdge)" fill-opacity=".52" stroke="#7dfaff" stroke-width="1.5"/>
    <path d="M0 174v23M-390 7l390 174 390-174" fill="none" stroke="#a3faff" opacity=".65"/>`+
    face(rect(195,'#0c71ab38','#63ddff',1,2.5)+rect(195,'url(#reflection)','#96faff',1)+
      rect(188,'none','#49bafe',2)+rect(85,'#09275366','#80cdff',5,2)+
      rect(70,'none','#4884a4')+rect(52,'url(#lattice)')+
      tracks(86,175,11,8,false)+four(()=>`<path d="M85 164h40l40-40V85M98 173h31l44-44V98" fill="none" stroke="#72c5ed" opacity=".65"/>
        <rect x="98" y="101" width="42" height="42" fill="url(#lattice)"/>`))+
    spot(0,175,144,18,'flare')+spot(0,175,18,39,'flare')+
    '<g transform="rotate(-24)">'+spot(247,160,102,11,'flare')+'</g>'+
    '<g transform="rotate(-24)">'+spot(-174,-160,116,12,'flare',.82)+'</g>';

  // Positions are percentages of a fixed viewport, so opening never reflows the page.
  function layer(name,art) {
    return `<svg class="part ${name}" aria-hidden="true" viewBox="-500 -480 1000 960">${art}</svg>`;
  }
  const stage=document.createElement('span');
  stage.className='assembly';
  stage.innerHTML=`<svg class="definitions" aria-hidden="true">${defs}</svg>`+
    layer('guides',guides)+layer('board',board)+layer('current',electricity)+layer('case',housing)+
    layer('core',core)+layer('initials',monogram)+layer('lid',lid);
  button.prepend(stage);
  button.classList.add('ready');
  let open=false;
  let visible=false;
  let hover=false;
  let pinned=false;
  let lastPointer='';
  function reveal(value) {
    if(open===value) return;
    open=value;
    button.setAttribute('aria-expanded',String(value));
    button.querySelector('.hint').textContent=value?'RS · CORE EXPOSED':'EXPLORE THE CORE';
  }
  button.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse') return;
    hover=true;
    reveal(true);
  });
  button.addEventListener('pointerdown',e=>lastPointer=e.pointerType);
  button.addEventListener('pointerleave',e=>{
    if(e.pointerType!=='mouse') return;
    hover=false;
    reveal(pinned);
    stage.style.transform='';
  });
  button.addEventListener('click',e=>{
    if(e.detail && lastPointer==='mouse' && hover) return;
    pinned=!open;
    reveal(pinned);
  });
  button.addEventListener('blur',()=>{pinned=false;reveal(hover);});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape') {pinned=false;reveal(false);}
  });
  button.addEventListener('pointermove',e=>{
    if(!visible || reduced.matches || e.pointerType!=='mouse') return;
    const box=button.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width-.5;
    const y=(e.clientY-box.top)/box.height-.5;
    stage.style.transform=`perspective(950px) rotateX(${-y*12}deg) rotateY(${x*15}deg)`;
  });
  function pause() { button.classList.toggle('paused',!visible || document.hidden); }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;pause();}).observe(button);
  document.addEventListener('visibilitychange',pause);
  reduced.addEventListener('change',()=>stage.style.transform='');
})();
