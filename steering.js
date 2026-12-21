// The rear axle midpoint follows a circle of signed radius L / tan(delta).
const carSize={angle:22,length:280,width:175,speed:130};
const rad=Math.PI/180;
function geometry({length:L,width:W,angle}){
 const R=angle?L/Math.tan(angle*rad):Infinity;
 return {R,left:Math.atan(L/(R+W/2)),right:Math.atan(L/(R-W/2))};
}
fill('screen','<canvas id="car" width="920" height="690" aria-label="Ackermann steering and projected wheel paths"></canvas>');
const scene=$lab('car').getContext('2d');
let drive=false,travel=0,guides=true,paths=true;
function steer(){
 const {length:L,width:W,angle}=carSize,{R,left,right}=geometry(carSize);
 const straight=!angle;
 const far=Math.abs(R)>4*L;
 const scale=Math.min(465/L,410/W,far?Infinity:380/(Math.abs(R)+W));
 const turn=straight?0:travel/R;
 scene.clearRect(0,0,920,690);
 scene.save();scene.translate(460,345);scene.scale(scale,scale);
 if(!straight){
  if(far){
   scene.translate(R*(1-Math.cos(turn)),L/2-R*Math.sin(turn));
   scene.rotate(turn);
  }else{scene.rotate(turn);scene.translate(-R,0)}
  dot(scene,R,0,7/scale,mint);
 }else scene.translate(0,L/2+((travel+340/scale)%(680/scale)-340/scale)*-1);
 function line(a,b,color=blue){drawLine(scene,[a,b],color,2/scale)}
 for(const side of [-1,1]){
  const x=side*W/2;
  for(const y of [0,-L]){
   if(paths){
    if(straight)line([x,-1600],[x,1600]);
    else{scene.beginPath();scene.arc(R,0,Math.hypot(R-x,y),0,tau);scene.lineWidth=2/scale;scene.strokeStyle=y?'#387ace':'#236b72';scene.stroke()}
   }
   if(guides&&!straight){scene.setLineDash([7/scale,7/scale]);line([x,y],[R,0],mint);scene.setLineDash([])}
  }
 }
 scene.fillStyle='#122954de';scene.fillRect(-W*.46,-L*1.15,W*.92,L*1.3);
 scene.strokeStyle=blue;scene.strokeRect(-W*.46,-L*1.15,W*.92,L*1.3);
 line([-W/2,0],[W/2,0],'white');line([-W/2,-L],[W/2,-L]);
 drawLine(scene,[[-W*.16,-L*.45],[0,-L*.7],[W*.16,-L*.45]],mint,3/scale);
 for(const side of [-1,1])for(const y of [0,-L]){
  scene.save();scene.translate(side*W/2,y);if(y)scene.rotate(side<0?left:right);
  scene.fillStyle=y?amber:'white';scene.fillRect(-W*.08,-L*.145,W*.16,L*.29);scene.restore();
 }
 scene.restore();scene.fillStyle=mint;scene.font='20px monospace';
 scene.fillText(straight?'Straight · parallel wheel paths':far?'ICR beyond frame · '+(R>0?'right':'left'):'● ICR   /   Orange front wheels',22,35);
 const deg=x=>(x/rad).toFixed(2)+'°';
 metrics({'Left':deg(left),'Right':deg(right),Inner:deg(angle>0?right:left),Outer:deg(angle>0?left:right),Radius:straight?'∞':Math.abs(R).toFixed(1)+' mm',Wheelbase:L+' mm',Track:W+' mm'});
}
function origin(){travel=0;steer()}
const angleSync=slider('Steering °',carSize,'angle',-30,30,1,origin);
slider('Wheelbase mm',carSize,'length',150,450,5,origin);
slider('Track width mm',carSize,'width',90,300,5,origin);
slider('Speed mm/s',carSize,'speed',0,500,5);
toggle('Construction lines',true,v=>{guides=v;steer()});
toggle('Turning circle',true,v=>{paths=v;steer()});
buttons('tools',{Animate:()=>drive=true,Pause:()=>drive=false,'Reset position':()=>{drive=false;origin()},Straight:()=>{carSize.angle=0;angleSync();origin()}});
fill('guide','<p>Conceptual steering simulation · illustrative dimensions.</p><p>R = L / tan(δ) at the rear axle centre. The inside and outside front wheels use atan(L / (|R| ∓ W/2)). Their axle lines intersect at the instantaneous centre of rotation (ICR).</p>');
steer();loop(dt=>{if(drive){travel+=dt*carSize.speed;
 const {R}=geometry(carSize);
 if(Number.isFinite(R)&&Math.abs(R)>4*carSize.length&&travel>carSize.length*1.3)travel=0;
 steer()}});
