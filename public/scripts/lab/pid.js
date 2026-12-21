// Differential drive in screen coordinates. Positive error means line to the right.
const defaults={kp:.12,ki:0,kd:.5,base:130,max:220,rate:1,noise:0};
const gains={...defaults};
const circuits={
 Straight:t=>[65+765*t,270],
 Oval:t=>[450+330*Math.sin(t*tau),270-185*Math.cos(t*tau)],
 'S curve':t=>[60+780*t,270-145*Math.sin(t*tau)],
 'Sharp turns':t=>{
  const a=t*tau,round=x=>Math.sign(x)*Math.abs(x)**.34;
  return [450+300*round(Math.sin(a)),270-185*round(Math.cos(a))];
 },
 'Figure eight':t=>[450+340*Math.sin(t*tau),270-167*Math.sin(2*t*tau)]
};
let track,course='Oval',car,running=false,historyPID=[],trail=[],elapsed=0;
function restart(name=course){
 course=name;
 if(name!=='Custom'){
  const n=240;
  track=Array.from({length:n+1},(_,i)=>circuits[name](i/n));
 }
 running=false;trail=[];historyPID=[];elapsed=0;
 const [[x,y],[a,b]]=track;
 car={x,y,h:Math.atan2(b-y,a-x),last:0,total:0,ticks:0,abs:0,laps:0,gate:0,miss:0,left:0,right:0,p:0,i:0,d:0,cor:0,status:'Ready'};
 readSensors();
}
// Project each sensor onto the closest segment of the drawn polyline.
function distance(x,y){
 let best=400;
 for(let j=1;j<track.length;j++){
  const [a,b]=track[j-1],u=track[j][0]-a,v=track[j][1]-b;
  const t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1);
  best=Math.min(best,(x-a-t*u)**2+(y-b-t*v)**2);
 }
 return Math.sqrt(best);
}
function readSensors(){
 const c=car,cos=Math.cos(c.h),sin=Math.sin(c.h);
 let sum=0,pos=0;c.sensors=[];
 for(let j=0;j<8;j++){
  const offset=(j-3.5)*8,x=c.x+30*cos-offset*sin,y=c.y+30*sin+offset*cos;
  const value=clamp(1-distance(x,y)/10+(Math.random()-.5)*gains.noise,0,1);
  c.sensors.push({x,y,value});sum+=value;pos+=value*(7-j)*1000;
 }
 c.found=sum>.32;
 // At a crossing all channels light up. Hold heading until a single stripe returns.
 c.measured=c.found?pos/sum:null;
 c.error=c.found?(sum>2.75?0:3500-c.measured):null;
}
function tick(){
 const c=car,g=gains,dt=1;
 readSensors();
 if(c.found){
  const e=c.error,derivative=c.miss?0:(e-c.last)/dt;
  const integral=clamp(c.total+e*dt,-5000,5000);
  c.p=g.kp*e;c.d=.6*c.d+.4*g.kd*derivative;
  // Freeze the integral if it would push the motors further into saturation.
  if(g.ki && (Math.abs(c.p+c.d+g.ki*integral)<g.max-Math.min(g.base,g.max)||e*c.total<0))c.total=integral;
  c.i=g.ki*c.total;c.last=e;c.abs+=Math.abs(e);c.samples=(c.samples||0)+1;
  c.miss=0;c.status='Tracking';
 }else{
  c.miss++;c.total=c.p=c.i=c.d=0;c.status='Searching';
  if(c.miss>130||!(g.kp||g.ki||g.kd)){running=false;c.status='Line lost · reset';c.left=c.right=c.cor=0;return}
 }
 c.cor=c.found?c.p+c.i+c.d:Math.sign(c.last||1)*75;
 const drive=c.found?g.base:0;
 c.left=clamp(drive+c.cor,-g.max,g.max);c.right=clamp(drive-c.cor,-g.max,g.max);
 const turn=(c.left-c.right)*.006/32,speed=(c.left+c.right)*.003;
 c.x+=speed*Math.cos(c.h+turn/2);c.y+=speed*Math.sin(c.h+turn/2);c.h+=turn;
 c.ticks++;
 if(c.ticks%2===0){
  trail.push([c.x,c.y]);if(trail.length>1500)trail.shift();
  historyPID.push([c.error||0,c.p,c.i,c.d]);if(historyPID.length>330)historyPID.shift();
 }
 const closed=['Oval','Sharp turns','Figure eight'].includes(course);
 const gate=closed?track[Math.round((track.length-1)*(c.gate+1)/4)]:track.at(-1);
 if(Math.hypot(c.x-gate[0],c.y-gate[1])<(closed?42:34)){
  if(!closed){running=false;c.status='Finished';c.left=c.right=0}
  else if(++c.gate===4){c.laps++;c.gate=0}
 }
}
// The canvas displays the last sensor sample and the actual integrated path.
fill('screen','<canvas id="road" width="900" height="540" aria-label="Robot and infrared readings"></canvas><div id="status" class="readout"></div>');
fill('extra','<small>ERROR · <span style="color:#52baff">P</span> · <span style="color:#39efca">I</span> · <span style="color:#ff9955">D</span></small><canvas id="scope" width="900" height="180"></canvas>');
const road=$lab('road'),ctx=road.getContext('2d');
function renderPID(){
 const c=car;
 ctx.clearRect(0,0,900,540);ctx.lineJoin=ctx.lineCap='round';
 drawLine(ctx,track,'#5c708c',14);drawLine(ctx,track,'#e2ebff',9);drawLine(ctx,trail,blue,3);
 ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.h);
 ctx.fillStyle='#14396b';ctx.fillRect(-18,-14,46,28);
 for(const side of [-16,16]){
  ctx.fillStyle=mint;ctx.fillRect(-12,side-4,24,8);
  ctx.fillStyle='#001834';ctx.fillRect(-10,side-2,20,4);
  ctx.fillStyle=blue;ctx.fillRect(0,side-2,10*(side<0?c.left:c.right)/220,4);
 }
 drawLine(ctx,[[-4,-7],[10,0],[-4,7]],'white',3);
 drawLine(ctx,[[30,-31],[30,31]],'#18345d',10);
 if(c.found){
  const centre=(3500-c.measured)/125;
  drawLine(ctx,[[36,0],[36,centre]],amber,4);dot(ctx,36,centre,3,amber);
 }
 ctx.restore();
 for(const s of c.sensors)dot(ctx,s.x,s.y,3.5,s.value>.15?mint:'#788da7');
 $lab('status').textContent=c.status+'   '+c.sensors.map(s=>s.value>.15?'●':'○').join(' ')+'   '+(course==='Custom'?'Drag to draw a fresh path':'');
 const round=Math.round;
 metrics({Error:c.found?round(c.error):'—',P:round(c.p),I:round(c.i),D:round(c.d),Correction:round(c.cor),Left:round(c.left),Right:round(c.right),Sensors:c.sensors.filter(s=>s.value>.15).length,Time:(c.ticks/120).toFixed(1)+'s',Laps:c.laps,'Mean |e|':c.samples?round(c.abs/c.samples):'—'});
 graph($lab('scope'),historyPID,['white',blue,mint,amber]);
}
function resetPID(){restart();renderPID()}
const tracks=option('Track',[...Object.keys(circuits),'Custom'],course,v=>{
 if(v==='Custom')track=[[90,270],[810,270]];
 road.style.touchAction=v==='Custom'?'none':'auto';course=v;resetPID();
});
const presets={'No PID':[0,0,0],'Proportional only':[.12,0,0],Overshooting:[.65,0,0],'Poorly tuned':[.012,.009,.02],'Well tuned':[.12,0,.5]};
const preset=option('Tuning',[...Object.keys(presets),'Manual'],'Well tuned',v=>{
 if(v==='Manual')return;
 [gains.kp,gains.ki,gains.kd]=presets[v];syncPID.forEach(fn=>fn());resetPID();
});
const syncPID=[['Kp','kp',0,1,.001],['Ki','ki',0,.05,.001],['Kd','kd',0,2,.01],['Base PWM','base',0,255,1],['Max PWM','max',1,255,1],['Speed ×','rate',.25,4,.25],['Noise','noise',0,.25,.01]].map(([label,key,...range])=>slider(label,gains,key,...range,()=>{preset.value='Manual'}));
buttons('tools',{Start:()=>running=true,Pause:()=>running=false,Reset:resetPID,'Clear trail':()=>{trail=[];renderPID()},'Restore defaults':()=>{
 Object.assign(gains,defaults);syncPID.forEach(fn=>fn());preset.value='Well tuned';tracks.value=course='Oval';road.style.touchAction='auto';resetPID();
}});
fill('guide','<p>ESP32 · QTR-8A · TB6612FNG · N20</p><p>P turns toward the current offset. I corrects persistent drift but can overshoot. D dampens rapid changes. A low-pass filter blends 40% of the new derivative with 60% of the previous term.</p><p>One time unit is a 1/120 s control tick. Sensor spacing is 1,000 counts. Error = 3,500 − position. Positive error speeds up the left wheel. One PWM unit moves 0.006 px per tick. A lost line triggers a timed search. Mean error uses detected samples.</p>');
let stroke;
road.onpointerdown=e=>{if(course==='Custom'){running=false;road.setPointerCapture(e.pointerId);stroke=[point(e,road)]}};
road.onpointermove=e=>{
 if(!stroke)return;
 const p=point(e,road);
 if(Math.hypot(...p.map((x,i)=>x-stroke.at(-1)[i]))>6&&stroke.length<900){stroke.push(p);track=stroke;resetPID()}
};
road.onlostpointercapture=()=>stroke=null;
resetPID();
loop(dt=>{if(!running)return;elapsed+=dt*120*gains.rate;while(elapsed>=1&&running){tick();elapsed--}renderPID()});
