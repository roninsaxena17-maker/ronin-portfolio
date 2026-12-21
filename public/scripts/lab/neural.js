// Dense layers store a row of weights, bias and latest gradient per neuron.
const logic={AND:[0,0,0,1],OR:[0,1,1,1],XOR:[0,1,1,0],NAND:[1,1,1,0]};
function dataset(name){
 if(logic[name])return logic[name].map((y,i)=>[i>>1,i%2,y]);
 return Array.from({length:100},(_,i)=>{
  const r=(i>>1)/50,a=r*7+i%2*Math.PI;
  const x=(i%10)/9,y=Math.floor(i/10)/9;
  if(name==='Spiral')return [.5+.48*r*Math.cos(a),.5+.48*r*Math.sin(a),i%2];
  return [x,y,Number(name==='Circle'?Math.hypot(x-.5,y-.5)<.34:x+y>1)];
 });
}
const sig=x=>1/(1+Math.exp(-clamp(x,-60,60)));
const funcs={Sigmoid:[sig,a=>a*(1-a)],ReLU:[x=>Math.max(0,x),a=>+(a>0)],Tanh:[Math.tanh,a=>1-a*a],Step:[x=>+(x>=0)]};
const config={layers:1,width:5,rate:.8,speed:8,epochs:1200,act:'Tanh'};
let net,data,epoch,loss,accuracy,curve,training,values;
function createNetwork(seed=42){
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 let n=2;
 net=Array.from({length:config.layers+1},(_,l)=>{
  const count=l===config.layers?1:config.width;
  const layer=Array.from({length:count},()=>({
   w:Array.from({length:n},()=>(random()*2-1)*Math.sqrt(6/(n+count))),
   b:random()*.2-.1,dw:Array(n).fill(0),db:0
  }));
  n=count;return layer;
 });
 epoch=0;curve=[];training=false;
}
function forward([x,y]){
 const rows=[[x,y]];
 net.forEach((layer,l)=>{
  const act=l===net.length-1?sig:funcs[config.act][0];
  rows.push(layer.map(unit=>act(unit.w.reduce((s,w,j)=>s+w*rows[l][j],unit.b))));
 });
 return rows;
}
// Chain rule, working from the output back toward the inputs.
function backward(rows,target,scale){
 let upstream=[2*(rows.at(-1)[0]-target)*scale];
 for(let l=net.length-1;l>=0;l--){
  const prev=rows[l].map(()=>0);
  const derivative=l===net.length-1?funcs.Sigmoid[1]:funcs[config.act][1];
  net[l].forEach((unit,k)=>{
   const delta=upstream[k]*derivative(rows[l+1][k]);
   unit.db+=delta;
   unit.w.forEach((w,j)=>{unit.dw[j]+=delta*rows[l][j];prev[j]+=w*delta});
  });
  upstream=prev;
 }
}
function gradients(samples){
 for(const layer of net)for(const u of layer){u.db=0;u.dw.fill(0)}
 for(const row of samples)backward(forward(row),row[2],1/samples.length);
}
function measure(){
 loss=0;accuracy=0;
 values=data.map(row=>{
  const y=forward(row).at(-1)[0];
  loss+=(y-row[2])**2/data.length;
  accuracy+=Number((y>=.5)===Boolean(row[2]))/data.length;return y;
 });
}
function trainEpoch(){
 gradients(data);
 const update=(w,d)=>clamp(w-config.rate*clamp(d,-3,3),-30,30);
 for(const layer of net)for(const u of layer){
  u.w=u.w.map((w,i)=>update(w,u.dw[i]));u.b=update(u.b,u.db);
 }
 epoch++;measure();curve.push([loss,accuracy]);if(curve.length>500)curve.shift();
}
// A shared, editable classification plane with the unit square inside a margin.
const single=active[0]==='perceptron';
const neuron={x:1,y:0,a:1,b:1,c:-1.5,act:'Step'};
let sample=0,kind=single?'AND':'XOR',target=1;
data=dataset(kind);
fill('screen',(single?'':'<canvas id="network" width="900" height="390"></canvas><div class="readout" id="inspectNeuron">Blue + / orange − · hover nodes or edges</div>')+
 '<div id="charts"><canvas id="plane" width="400" height="400" aria-label="Classifier from zero to one"></canvas>'+(single?'<div id="formula"></div>':'<div><small>LOSS (orange) / ACCURACY (blue)</small><canvas id="curves" width="420" height="240"></canvas></div>')+'</div>');
const plane=$lab('plane'),pc=plane.getContext('2d');
function boundary(predict){
 const resolution=training&&config.layers>1?16:8;
 for(let x=0;x<400;x+=resolution)for(let y=0;y<400;y+=resolution){
  const v=predict((x-36)/320,(356-y)/320);
  pc.fillStyle=v>=.5?'#133b64':'#492b22';pc.fillRect(x,y,resolution,resolution);
 }
 drawLine(pc,[[40,10],[40,360],[390,360]],'#96aec9',1.5);
 pc.fillStyle='white';pc.font='15px monospace';pc.fillText('x1',367,382);pc.fillText('x2',9,24);
 data.forEach(([x,y,t],i)=>{dot(pc,40+x*320,360-y*320,i===sample?11:7,'white');dot(pc,40+x*320,360-y*320,6,t?blue:amber)});
}
option('Dataset',single?['AND','OR','XOR']:[...Object.keys(logic),'Linear','Circle','Spiral'],kind,name=>{
 kind=name;data=dataset(name);sample=0;single?renderSingle():resetNet();
});
option('Tap graph to add',['Class 0','Class 1'],'Class 1',v=>target=+v.at(-1));
plane.onclick=e=>{
 const [x,y]=point(e,plane);data.push([clamp((x-40)/320,0,1),clamp((360-y)/320,0,1),target]);
 sample=data.length-1;training=false;if(single)renderSingle();else{curve=[];measure();showNet()}
};
function output(x,y){return funcs[neuron.act][0](x*neuron.a+y*neuron.b+neuron.c)}
function renderSingle(message=''){
 const {a,b,c,x,y,act}=neuron;
 const threshold=act==='Sigmoid'?.5:act==='Step'?1:1e-9;
 const classify=(x,y)=>+(output(x,y)>=threshold);
 boundary(classify);
 const line=[];
 for(let j=0;j<=400;j++){
  const u=(j-40)/320;
  if(Math.abs(b)>Math.abs(a))line.push([j,360+320*(a*u+c)/b]);
  else if(a)line.push([40-320*(b*u+c)/a,360-320*u]);
 }
 drawLine(pc,line,mint,3);dot(pc,40+320*x,360-320*y,4,mint);
 const correct=data.filter(([p,q,t])=>classify(p,q)===t).length;
 fill('formula','<small>y = activation(w₁x₁ + w₂x₂ + b)</small><p>z = '+a+' × '+x+' + '+b+' × '+y+' + ('+c+') = '+(a*x+b*y+c).toFixed(3)+'</p><h2>y = '+output(x,y).toFixed(4)+'</h2><p>'+correct+' / '+data.length+' correct</p><p>'+message+'</p>');
}
if(single){
 const sync=[['x₁','x'],['x₂','y'],['Weight 1','a'],['Weight 2','b'],['Bias','c']].map(([k,v],i)=>slider(k,neuron,v,i<2?0:-5,i<2?1:5,.01,()=>renderSingle()));
 option('Activation',Object.keys(funcs),'Step',v=>{neuron.act=v;renderSingle()});
 buttons('tools',{'Update one sample':()=>{
  const [x,y,t]=data[sample];neuron.x=x;neuron.y=y;
  const error=t-Number(output(x,y)>=(neuron.act==='Step'?1:neuron.act==='Sigmoid'?.5:1e-9));
  [x,y,1].forEach((v,i)=>{const k='abc'[i];neuron[k]=+clamp(neuron[k]+.2*error*v,-5,5).toFixed(2)});
  sync.forEach(f=>f());sample=(sample+1)%data.length;
  renderSingle('Target '+t+' · error '+error+' · Δ(w₁,w₂,b) = 0.2 × error × ('+x.toFixed(2)+', '+y.toFixed(2)+', 1)');
 }});
 fill('guide','<p>The green line marks z = 0. A single line cannot separate opposite corners in XOR. Try combining several boundaries.</p><a href="lab.html?exp=neural">Explore Hidden Layers →</a>');
 renderSingle();
}
// The dots travel between actual activations. Inspect the numbers at any time.
let hits=[],phase=0,back=false,playing=false,delayNet=0;
const fmt=n=>n.toFixed(4);
function diagram(){
 const canvas=$lab('network'),c=canvas.getContext('2d'),rows=forward(data[sample]);
 c.clearRect(0,0,900,390);hits=[];
 const coords=rows.map((row,l)=>row.map((_,i)=>[50+l*800/net.length,195+(i-(row.length-1)/2)*Math.min(74,350/row.length)]));
 net.forEach((layer,l)=>layer.forEach((u,i)=>{
  const end=coords[l+1][i];
  u.w.forEach((w,j)=>{
   const start=coords[l][j];
   const at=t=>start.map((v,k)=>v+(end[k]-v)*t);
   c.globalAlpha=.65;drawLine(c,[start,end],w>0?blue:amber,clamp(Math.abs(w)*1.5,.7,6));c.globalAlpha=1;
   const t=(back?1-phase:phase)*net.length-l;
   if(playing&&t>=0&&t<=1)dot(c,...at(t),4,back?amber:mint);
   hits.push({start,end,text:'w '+fmt(w)+' · gradient '+fmt(u.dw[j])});
  });
 }));
 coords.forEach((row,l)=>row.forEach(([x,y],i)=>{
  const a=rows[l][i],u=net[l-1]?.[i];
  dot(c,x,y,15,blue);dot(c,x,y,13,'#102438');
  c.globalAlpha=.14+.86*clamp(config.act==='Tanh'&&l&&l<net.length?(a+1)/2:a,0,1);
  dot(c,x,y,12,mint);c.globalAlpha=1;
  hits.push({x,y,text:'Activation '+fmt(a)+(u?' · bias '+fmt(u.b)+' · gradient '+fmt(u.db):'')});
 }));
}
function showNet(){
 diagram();boundary((x,y)=>forward([x,y]).at(-1)[0]);
 graph($lab('curves'),curve,[amber,blue],1);
 metrics({Epoch:epoch,Loss:fmt(loss),Accuracy:(100*accuracy).toFixed(1)+'%',Sample:sample+1,Prediction:fmt(values[sample]),Target:data[sample][2]});
 if($lab('details').open){
  $lab('numbers').textContent='Predictions '+values.map(fmt).join(' ')+'\n'+net.map((layer,l)=>layer.map((u,i)=>'L'+(l+1)+' N'+(i+1)+'  b '+fmt(u.b)+'  db '+fmt(u.db)+'\nw '+u.w.map(fmt).join(' ')+'\n∂L/∂w '+u.dw.map(fmt).join(' ')).join('\n')).join('\n');
 }
}
function resetNet(seed=42){createNetwork(seed);measure();playing=false;showNet()}
function pulse(reverse){phase=0;back=reverse;playing=!reduced;showNet()}
if(!single){
 fill('extra','<details id="details"><summary>Predictions, weights, biases & latest gradients</summary><pre class="readout" id="numbers"></pre></details>');
 $lab('details').ontoggle=showNet;
 $lab('network').onpointermove=e=>{
  const [x,y]=point(e,$lab('network'));
  const hit=hits.slice().reverse().find(h=>{
   if(h.x!==undefined)return Math.hypot(x-h.x,y-h.y)<16;
   const t=(x-h.start[0])/(h.end[0]-h.start[0]);
   return t>0&&t<1&&Math.abs(y-h.start[1]-t*(h.end[1]-h.start[1]))<6;
  });
  $lab('network').title=$lab('inspectNeuron').textContent=hit?.text||'Blue + / orange − · hover nodes or edges';
 };
 for(const [title,key,min,max,step] of [['Hidden layers','layers',0,4,1],['Units per hidden layer','width',1,10,1],['Learning rate','rate',.01,2,.01],['Epochs per frame','speed',1,30,1],['Epoch limit','epochs',1,10000,1]]){
  slider(title,config,key,min,max,step,()=>{if(['layers','width'].includes(key))resetNet()});
 }
 option('Hidden activation',['Tanh','ReLU','Sigmoid'],config.act,v=>{config.act=v;resetNet()});
 buttons('tools',{Train:()=>{training=true;pulse(false)},Pause:()=>{training=false;playing=false;diagram()},'One epoch':()=>{training=false;trainEpoch();pulse(false)},'Next sample':()=>{sample=(sample+1)%data.length;showNet()},'Step forward':()=>{training=false;forward(data[sample]);pulse(false)},'Step backward':()=>{training=false;gradients([data[sample]]);pulse(true)}});
 buttons('commands',{Initialise:()=>resetNet(),'Randomise weights':()=>resetNet(Math.random()*1e9),Reset:()=>{sample=0;data=dataset(kind);resetNet()}});
 fill('guide','<p>z = Σwx + b<br>a = activation(z)<br>loss = (prediction − target)²<br>w ← w − learning rate × gradient</p><p>Try XOR with zero hidden layers, then train with one layer of five tanh neurons. Hidden units combine several boundaries. The output uses sigmoid. Backward shows one sample’s gradients. Training averages the batch and clips large gradients.</p>');
 resetNet();
 loop(dt=>{
  delayNet+=dt;
  if(playing){
   phase+=dt*1.35;
   if(phase>=1){phase=0;back=!back;playing=training}
   diagram();
  }
  if(!training||delayNet<.045)return;
  delayNet=0;
  const start=performance.now();
  for(let j=0;j<config.speed&&epoch<config.epochs;j++){trainEpoch();if(performance.now()-start>10)break}
  if(epoch>=config.epochs)training=false;
  showNet();
 });
}
