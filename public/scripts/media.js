// File names are relative to assets/media/<project>/.
// For a comparison set type to 'compare' and add second, secondAlt and a descriptive title.
(()=>{
 const library={
  hazardscout:[
   {file:'design.png',thumbnail:'design-thumb.jpg',type:'image',title:'Chassis study',caption:'Fusion CAD · front support and side walls',alt:'HazardScout chassis design in Fusion'},
   {file:'circuit.png',thumbnail:'circuit-thumb.jpg',type:'image',title:'Rover wiring',caption:'Electronics and drive connections',alt:'Wiring diagram for HazardScout'}
  ],
  'line-follower':[
   {file:'design.png',thumbnail:'design-thumb.jpg',type:'image',title:'Assembly',caption:'Fusion CAD · component layout',alt:'Top view of the sensor strip, controller and motors'},
   {file:'circuit.png',thumbnail:'circuit-thumb.jpg',type:'image',title:'Wiring',caption:'Line follower circuit',alt:'Connections from the ESP32 to sensors and motor driver'}
  ],
  'autonomous-car':[
   {file:'assembly.webp',thumbnail:'assembly-thumb.webp',type:'image',title:'UAMC car assembly',caption:'I worked on the CAD design and helped assemble our car for IIT Bombay Techfest.',alt:'Top view of the four-wheel car with its steering linkage, onboard computer and wiring'},
   {file:'track.webp',thumbnail:'track-thumb.webp',type:'image',title:'On the test track',caption:'I built a 5 × 3 metre indoor track so we could repeat driving tests with obstacles.',alt:'The car between white lane markings, with its battery pack, motor and rear axle visible'}
  ],
  robosoccer:[
   {file:'bot.webp',thumbnail:'bot-thumb.webp',type:'image',title:'Our RoboSoccer bot',caption:'I helped design the robot in CAD and drove it in every match at Yugaantar 2026.',alt:'Front view of the Goal Diggers robot with four wheels and two black guides on the red court'},
   {file:'team.webp',thumbnail:'team-thumb.webp',type:'image',title:'Goal Diggers · 2nd place',caption:'Our team finished second among 15 teams in RoboSoccer at Scaler’s Yugaantar 2026.',alt:'Four Goal Diggers teammates holding the ₹4,000 prize cheque on the court'},
   {file:'certificate.webp',thumbnail:'certificate-thumb.webp',type:'image',title:'Certificate of Merit',caption:'Scaler School of Technology · Yugaantar · 27–29 November 2026',alt:'RoboSoccer certificate awarding Goal Diggers second place, beside two participant badges'}
  ],'llm-pipeline':[],'llm-playground':[]
 };
 const host=document.getElementById('gallery'),slug=host.dataset.project,items=library[slug];
 if(!items?.length)return;
 const path='../assets/media/'+slug+'/';
 host.className='instrument';
 if(['hazardscout','line-follower'].includes(slug)){
  const other=document.createElement('a');
  other.href=(slug==='hazardscout'?'line-follower':'hazardscout')+'.html#gallery';
  other.textContent=slug==='hazardscout'?'Line follower gallery →':'HazardScout gallery →';host.append(other);
 }host.tabIndex=0;
 const box=document.createElement('div'),modal=document.createElement('dialog');
 modal.className='instrument';document.body.append(modal);host.append(box);
 box.innerHTML='<small>PROJECT MEDIA</small><h2></h2><div class="mediaStage"></div><p></p><div class="strip"></div><div class="tools"></div>';
 const stage=box.querySelector('.mediaStage'),strip=box.querySelector('.strip'),tools=box.querySelector('.tools');
 let index=0,start;
 function button(parent,title,fn){
  const b=document.createElement('button');b.textContent=title;b.onclick=fn;parent.append(b);return b;
 }
 function show(n){
  if(!items.length){modal.close();host.hidden=true;return}
  index=(n+items.length)%items.length;
  const item=items[index];stage.replaceChildren();strip.replaceChildren();tools.replaceChildren();
  box.querySelector('h2').textContent=item.title;box.querySelector('p').textContent=item.caption;
  function failed(){
   if(items[index]!==item)return;
   items.splice(index,1);show(index);
  }
  function image(file,alt){
   const img=new Image();img.alt=alt;img.onerror=failed;img.src=path+file;stage.append(img);return img;
  }
  if(item.type==='video'){
   const video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='metadata';
   video.setAttribute('aria-label',item.alt);video.onerror=failed;video.src=path+item.file;
   if(item.thumbnail)video.poster=path+item.thumbnail;stage.append(video);
  }else{
   const first=image(item.file,item.alt);
   if(item.type==='compare'){
    const second=image(item.second,item.secondAlt||item.alt);
    const slider=document.createElement('input');slider.type='range';slider.setAttribute('aria-label',item.title);
    slider.oninput=()=>second.style.clipPath='inset(0 0 0 '+slider.value+'%)';slider.oninput();tools.append(slider);
   }else button(tools,'Zoom / fit',()=>{const size=first.style.width==='200%'?'100%':'200%';first.style.width=first.style.height=size;first.style.maxWidth='none'});
  }
  items.forEach((entry,i)=>{
   const b=button(strip,entry.title,()=>show(i));b.classList.toggle('on',i===index);
   if(entry.thumbnail){
    const thumb=new Image();thumb.alt='';thumb.loading='lazy';thumb.onerror=()=>thumb.remove();thumb.src=path+entry.thumbnail;b.prepend(thumb);
   }
  });
  button(tools,'← Previous',()=>show(index-1));button(tools,'Next →',()=>show(index+1));
  button(tools,modal.open?'Close':'Fullscreen',()=>{
   if(modal.open)modal.close();else{modal.append(box);modal.showModal();tools.lastChild.textContent='Close'}
  });
  if(modal.open)tools.lastChild.focus();
 }
 modal.onclose=()=>{host.append(box);if(items.length)tools.lastChild.textContent='Fullscreen';host.focus({preventScroll:true})};
 host.onkeydown=modal.onkeydown=e=>{
  if(e.target.matches('input,video'))return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1));if(!modal.open)host.focus({preventScroll:true})}
 };
 stage.ontouchstart=e=>start=e.touches[0].clientX;
 stage.ontouchend=e=>{const diff=e.changedTouches[0].clientX-start;if(Math.abs(diff)>60&&stage.scrollWidth<=stage.clientWidth)show(index+Math.sign(-diff))};
 const watcher=new IntersectionObserver(([e])=>{if(e.isIntersecting){watcher.disconnect();show(0)}},{rootMargin:'250px'});
 watcher.observe(host);
})();
