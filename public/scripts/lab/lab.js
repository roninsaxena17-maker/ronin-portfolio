// Shared controls and drawing helpers. Only one experiment runs per visit.
const $lab=id=>document.getElementById(id);
const bench=$lab('bench'), query=new URLSearchParams(location.search);
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const blue='#52baff', amber='#ff9955', mint='#39efca', tau=Math.PI*2;
const labs=[
 ['pid','PID Controller Simulator','Tune two motors using eight infrared sensors.','Robotics · Feedback'],
 ['neural','Neural Network Visualizer','Watch a network learn a curved decision boundary.','AI · Backpropagation'],
 ['cad','3D Mechanical Assembly Viewer','Take apart four robots and inspect their components.','CAD · WebGL'],
 ['perceptron','Perceptron Playground','Move a single decision line and test its limits.','AI · Classification'],
 ['steering','Robot Steering Simulator','Trace four wheel paths around a common turning centre.','Mechanics · Ackermann'],
 ['https://llm-pipeline-explorer-delta-olive.vercel.app/','LLM Pipeline Explorer','Turn sentences into tokens and explore embeddings in 3D.','NLP · Embeddings'],
 ['https://llm-playground-ochre.vercel.app/','LLM Playground','Experiment with prompts and streaming using your Groq key.','LLMs · Inference']
];
const active=labs.slice(0,5).find(item=>item[0]===query.get('exp'));
function drawLine(c,points,color,width=1){
 c.beginPath();for(const p of points)c.lineTo(...p);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function graph(canvas,rows,colors,fixed){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.clearRect(0,0,w,h);
 const scale=fixed||Math.max(.01,...rows.flat().map(Math.abs));
 const base=fixed?h-12:h/2;
 drawLine(c,[[0,base],[w,base]],'#354662');
 colors.forEach((color,j)=>drawLine(c,rows.map((r,i)=>[i*w/Math.max(rows.length-1,1),base-r[j]/scale*(base-9)]),color,2.6));
}
function fill(id,html){$lab(id).innerHTML=html}
function metrics(obj){
 fill('metrics',Object.entries(obj).map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join(''));
}
function buttons(id,actions){
 for(const [name,fn] of Object.entries(actions)){
  const b=document.createElement('button');b.textContent=name;b.onclick=fn;$lab(id).append(b);
 }
}
function option(label,choices,value,fn,parent='controls'){
 const box=document.createElement('label');box.textContent=label;
 const s=document.createElement('select');
 for(const key of choices)s.add(new Option(key,key));
 s.value=value;s.onchange=()=>fn(s.value);box.append(s);$lab(parent).append(box);return s;
}
function toggle(label,value,fn,parent='controls'){
 const l=document.createElement('label'),el=document.createElement('input');
 el.type='checkbox';el.checked=value;el.onchange=()=>fn(el.checked);
 l.append(el,label);$lab(parent).append(l);return el;
}
function slider(label,obj,key,min,max,step,fn=()=>{},parent='controls'){
 const l=document.createElement('label');
 l.innerHTML=label+'<input type="number"><input type="range">';
 const [n,r]=l.children;
 function sync(){n.value=r.value=Math.round(obj[key]*10000)/10000;r.setAttribute("aria-valuenow",r.value)}
 for(const el of [n,r]){
  Object.assign(el,{min,max,step});el.setAttribute('aria-label',label);
  el.oninput=()=>{
   if(el.value==='')return;
   r.value=el.value;obj[key]=+r.value;r.setAttribute('aria-valuenow',r.value);if(el===r)n.value=obj[key];fn();
  };
  el.onchange=sync;
 }
 sync();$lab(parent).append(l);return sync;
}
function point(e,canvas){
 const r=canvas.getBoundingClientRect();
 return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];
}
// Idle workspaces stop requesting frames outside the viewport.
function loop(step){
 let last=0,id,visible=true;
 function frame(t){step(last?Math.min(.06,(t-last)/1000):0,t);last=t;id=requestAnimationFrame(frame)}
 function update(){cancelAnimationFrame(id);last=0;if(visible&&!document.hidden)id=requestAnimationFrame(frame)}
 document.addEventListener('visibilitychange',update);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe($lab('workspace'));
 update();
}
// Miniature diagrams respond to the position of the pointer.
function preview(canvas,i){
 const c=canvas.getContext('2d');
 function paint(f){
  c.clearRect(0,0,480,180);
  for(let x=20;x<480;x+=20)for(let y=10;y<180;y+=20)dot(c,x,y,1,'#294366');
  if(i===0||i===4){
   for(const offset of i?[0,28]:[0])drawLine(c,Array.from({length:430},(_,j)=>[25+j,85+offset+Math.sin(j/55)*(20+35*f)]),offset?mint:blue,3);
   dot(c,25+430*f,85+Math.sin(430*f/55)*(20+35*f),9,'white');
  }else if(i===2){
   for(let j=1;j>=-1;j--){
    const y=90+j*(13+32*f);
    drawLine(c,[[115,y],[240,y-35],[365,y],[240,y+35],[115,y]],j===0?mint:blue,3);
    c.fillStyle='#133767ed';c.fill();
   }
  }else if(i===1||i===3){
   const cols=i===1?[3,5,2]:[2,1];
   let prev=[];
   cols.forEach((n,k)=>{
    const next=Array.from({length:n},(_,j)=>[110+260*k/(cols.length-1),90+(j-(n-1)/2)*32]);
    next.forEach(([x,y],j)=>{prev.forEach(p=>drawLine(c,[p,[x,y]],j%2?amber:blue,1+2*f));dot(c,x,y,8,mint)});prev=next;
   });
  }else{
   c.font='20px monospace';
   (i===5?['[Ro]','[bot]','[ics]']:['> prompt','→','stream_']).forEach((word,j)=>{c.fillStyle=j===Math.floor(f*3)?mint:blue;c.fillText(word,57+130*j,96)});
  }
 }
 paint(.48);if(!reduced)canvas.parentElement.onpointermove=e=>paint(clamp(point(e,canvas)[0]/480,0,.99));
}
if(!active){
 bench.innerHTML='<small>RS / INTERACTIVE SYSTEMS</small><h1>Engineering Lab</h1><div class="lab-grid"></div>';
 bench.querySelector("h1").insertAdjacentHTML("afterend",'<div class="actions experiments"><a class="btn primary" href="twin.html">Launch Digital Twin →</a><span>HazardScout · Simulated rover</span></div>');
 labs.forEach(([key,title,desc,tags],i)=>{
  const a=document.createElement('section');a.className='experiment';
  const url=i<5?'lab.html?exp='+key:key;
  a.innerHTML='<small>0'+(i+1)+' / '+tags+'</small><canvas width="480" height="180"></canvas><h2>'+title+'</h2><p>'+desc+'</p><a class="btn" href="'+url+'" '+(i>=5?'target="_blank" rel="noopener"':'')+'>Launch Experiment ↗</a>';
  bench.lastChild.append(a);preview(a.querySelector('canvas'),i);
 });
}else{
 document.title=active[1]+' | Ronin Saxena';
 bench.innerHTML='<a href="lab.html">← Return to lab</a><h1>'+active[1]+'</h1><div class="rack" id="workspace"><div class="station"><div id="screen"></div><div id="tools" class="tools"></div><div class="metrics" id="metrics"></div><div id="extra"></div></div><aside><small>CONTROLS</small><div id="controls"></div><div id="commands" class="tools"></div><div id="guide"></div></aside></div>';
 const script=document.createElement('script');
 script.src='scripts/lab/'+(active[0]==='perceptron'?'neural':active[0])+'.js';
 script.onerror=()=>fill('screen','Experiment unavailable. Check the files and reload.');
 document.head.append(script);
}
