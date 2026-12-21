// Each project can instead use a file such as 'robot.glb' in its own folder.
// Optional parts map: {WheelL:{offset:[-60,0,0],description:'Left wheel',category:'Drive'}}.
const models={
 hazardscout:{title:'HazardScout',file:'assembly.js',notes:'Project hardware includes ESP32, ESP32-CAM, ultrasonic, MQ-2 and IMU. The STL merges some supports and electronics.'},
 'line-follower':{title:'PID Line Following Robot',file:'assembly.js',notes:'QTR-8A, ESP32, TB6612FNG and N20 drive. This export shows the motor shafts without tyres.'},
 'autonomous-car':{title:'Autonomous Car',notes:'Steering linkage, driven rear axle and sensor placements are illustrative.'},
 robosoccer:{title:'RoboSoccer',notes:'Illustrative drive, electronics deck and ball guide.'}
};
const slug=Object.hasOwn(models,query.get('model'))?query.get('model'):'hazardscout',model=models[slug];
fill('screen','<div id="viewTools" class="tools"></div><div id="viewport"><canvas id="cad" tabindex="0" aria-label="3D assembly"></canvas><canvas id="axis" width="164" height="164"></canvas></div><div id="explosion"></div><div id="loading" role="status">01 / 03 · Loading Three.js…</div>');
option('Assembly',Object.values(models).map(m=>m.title),model.title,title=>{
 location.href='lab.html?exp=cad&model='+Object.keys(models).find(k=>models[k].title===title);
});
fill('extra','<p>'+(model.file?(model.file==='assembly.js'?'Original STL geometry · colours, part groups, names and paths inferred from location.':'Imported model · check component offsets in cad.js.'):'Interactive concept model — illustrative geometry')+'</p><p>'+model.notes+'</p><a href="projects/'+slug+'.html">View project ↗</a>');
const statusCAD=$lab('loading');
function failCAD(){
 if(query.has('embed')){statusCAD.innerHTML='WebGL unavailable. See the project illustration above.';$lab('viewport').hidden=true;return}
 statusCAD.innerHTML='Viewer unavailable. Check WebGL 2, the model and connectivity to jsDelivr. <a href="projects/'+slug+'.html">Open project illustration →</a>';
 $lab('viewport').hidden=true;
}
async function inspectCAD(){
 const T=await import('three');
 const {OrbitControls}=await import('three/addons/controls/OrbitControls.js');
 const canvas=$lab('cad'),viewport=$lab('viewport');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.01,10000);
 const orbit=new OrbitControls(camera,canvas);
 orbit.enableDamping=!reduced;orbit.dampingFactor=.11;orbit.autoRotateSpeed=1;
 const V=(...v)=>new T.Vector3(...v),parts=[],root=new T.Group();
 scene.add(root);
 const metal=color=>new T.MeshStandardMaterial({color,roughness:.43,metalness:.38,side:T.DoubleSide});
 // Offsets are relative to the original local transformation, never cumulative.
 function part(node,name,offset=[0,0,0],description='',category='Assembly'){
  const spec=model.parts?.[name]||{};
  const vector=V(...(spec.offset||offset));
  const meshes=[];
  node.traverse(o=>{if(o.isMesh){
   const copy=m=>{const mat=m.clone();if(spec.color&&mat.color)mat.color.set(spec.color);mat.userData.base=mat.opacity;mat.userData.transparent=mat.transparent;return mat};
   o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);
   o.castShadow=true;o.receiveShadow=true;meshes.push(o);
  }});
  if(!meshes.length)return;
  node.updateMatrix();
  const p={node,name:spec.name||name,original:node.matrix.clone(),start:node.position.clone(),direction:vector.clone().normalize(),distance:vector.length(),
   description:spec.description||description||'No separate part description in the source.',category:spec.category||category,meshes,material:meshes.flatMap(m=>m.material)};
  meshes.forEach(o=>o.userData.part=p);parts.push(p);
 }
 function decode(str,Type){return new Type(Uint8Array.from(atob(str),s=>s.charCodeAt(0)).buffer)}
 async function loadAssembly(path){
  await new Promise((ok,bad)=>{const s=document.createElement('script');s.src=path;s.onload=ok;s.onerror=bad;document.head.append(s)});
  const positions=new T.BufferAttribute(decode(window.assembly.positions,Float32Array),3);
  for(const {name,offset,color,faces} of window.assembly.parts){
   const g=new T.BufferGeometry();g.setAttribute('position',positions);g.setIndex(new T.BufferAttribute(decode(faces,Uint32Array),1));
   const m=metal(color);m.flatShading=true;
   const mesh=new T.Mesh(g,m);root.add(mesh);
   const drive=/motor|wheel|drive/.test(name);
   const desc=name==='Chassis'?'Fixed assembly reference.':drive?'Drive component. Moves outward along the axle.':'Grouped STL shells · assumed separation path.';
   part(mesh,name,offset,desc,drive?'Drivetrain':/bracket|Chassis|mount/.test(name)?'Structure':'Module');
  }
  delete window.assembly;
 }
 // Separate, editable components for the projects without matching meshes.
 function concept(){
  const car=slug==='autonomous-car',length=car?300:195;
  function add(name,size,xyz,offset,color='#7396ae',axis=false,info='Mechanical'){
   const g=axis?new T.CylinderGeometry(size[1]/2,size[1]/2,size[0],40):new T.BoxGeometry(...size);
   const o=new T.Mesh(g,metal(color));o.position.set(...xyz);if(axis)o.rotation.z=Math.PI/2;
   root.add(o);o.updateMatrix();part(o,name,offset,'Illustrative component · '+name,info);return o;
  }
  add('Chassis',[164,10,length],[0,0,0],[0,0,0],'#284668');
  for(const d of [-1,1]){
   const side=d<0?'Left':'Right';
   for(const end of [-1,1]){
    const z=end*length*.33;
    add(side+(end<0?' front':' rear')+' wheel',[25,66],[d*98,0,z],[d*85,0,0],'#1b2739',true);
    add(side+(end<0?' front':' rear')+' hub',[28,32],[d*98,0,z],[d*60,0,0],'#97acbc',true);
   }
   add(side+' motor bracket',[6,34,46],[d*63,21,car?90:0],[d*28,37,0]);
   add(side+' fastener',[9,14,9],[d*63,44,car?90:0],[0,86,0],'#cad4df');
   if(!car){
    add(side+' drive motor',[50,34],[d*35,23,0],[d*45,12,0],'#c49048',true);
    add(side+' ball guide',[12,33,70],[d*62,5,-110],[d*24,0,-55],'#4f92db').rotation.y=-d*.35;
   }
  }
  if(car){
   add('Front steering linkage',[176,12,14],[0,-10,-99],[0,-35,-38]);
   add('Rear driven axle',[180,10],[0,0,99],[0,-44,0],'#acbeca',true);
   add('Motor',[85,36],[0,24,98],[0,50,50],'#af803d',true);
   add('Jetson Orin Nano',[86,24,69],[15,19,0],[0,80,0],'#176659',false,'Compute');
   for(let i=-3;i<=3;i++)add('Heatsink fin '+(i+4),[6,12,55],[15+i*10,37,0],[0,95,0],'#425870');
   add('Camera mount',[30,78,12],[0,44,-108],[0,55,-30]);
   add('RealSense D455F',[114,25,22],[0,87,-120],[0,87,-60],'#52657c',false,'Vision');
   for(const d of [-1,1])add('Optic '+(d<0?'L':'R'),[13,13,5],[d*40,87,-133],[0,87,-71],'#111e30');
  }else add('Electronics deck',[140,6,108],[0,55,0],[0,66,0],'#235583');
  add(car?'ESP32':'Control board',[30,8,54],[-50,car?12:64,0],[0,110,0],'#169583',false,'Electronics');
 }
 statusCAD.textContent='02 / 03 · Reading components…';
 if(!model.file)concept();
 else{
  const path='assets/models/'+slug+'/'+model.file;
  if(model.file==='assembly.js')await loadAssembly(path);
  else{
   const ext=path.split('.').pop().toLowerCase();
   const loader={glb:'GLTFLoader',gltf:'GLTFLoader',stl:'STLLoader',obj:'OBJLoader'}[ext];
   const mod=await import('three/addons/loaders/'+loader+'.js');
   const obj=await new mod[loader]().loadAsync(path,e=>{if(e.total)statusCAD.textContent=Math.round(100*e.loaded/e.total)+'% loaded'});
   const source=ext==='stl'?new T.Mesh(obj,metal('#709abc')):obj.scene||obj;
   root.add(source);source.updateMatrixWorld(true);
   let nodes=[source];
   while(nodes.length===1&&!nodes[0].isMesh&&nodes[0].children.length)nodes=nodes[0].children;
   nodes.forEach((o,j)=>part(o,o.name||'Part '+(j+1)));
  }
 }
 if(!parts.length)throw Error('Empty assembly');
 statusCAD.textContent='03 / 03 · Framing assembly…';
 // Record the final local matrices after the angled ball guides are mounted.
 for(const p of parts){p.node.updateMatrix();p.original.copy(p.node.matrix)}
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(V()).length();
 root.position.sub(bounds.getCenter(V()));root.updateMatrixWorld(true);
 const floor=bounds.min.y+root.position.y-size*.105;
 const grid=new T.GridHelper(size*3,48,0x2c628d,0x16304c);grid.position.y=floor;scene.add(grid);
 const shadow=new T.Mesh(new T.PlaneGeometry(size*4,size*4),new T.ShadowMaterial({opacity:.38}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=floor+.001*size;scene.add(shadow);
 scene.add(new T.HemisphereLight(0xe1f4ff,0x617494,2));
 const key=new T.DirectionalLight('white',3.2);key.position.set(size,size*2,size);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:.01*size,far:5*size});key.shadow.camera.updateProjectionMatrix();
 key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;scene.add(key);
 const rim=new T.DirectionalLight(0x73caff,2.6);rim.position.set(-1,1,-2);scene.add(rim);
 camera.near=size/1000;camera.far=size*20;orbit.minDistance=size*.09;orbit.maxDistance=size*6;
 const views={Front:[0,0,-1],Rear:[0,0,1],Left:[-1,0,0],Right:[1,0,0],Top:[0,1,.0001],Iso:[1,.86,-1.3]};
 let flight=null,dirty=true,selected,hover,requestPick,drag,labels=false,showLines=true;
 function fit(){return size*1.78/Math.min(1,camera.aspect)}
 function view(dir=views.Iso,centre=V(),dist=fit(),instant=false){
  const to=V(...dir).normalize().multiplyScalar(dist).add(centre);
  if(instant||reduced){camera.position.copy(to);orbit.target.copy(centre);flight=null;orbit.update()}
  else flight={to,centre};
  dirty=true;
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;
 }
 resize();view(views.Iso,V(),fit(),true);new ResizeObserver(resize).observe(canvas);
 orbit.addEventListener('change',()=>dirty=true);orbit.addEventListener('start',()=>flight=null);
 buttons('viewTools',Object.fromEntries(Object.entries(views).map(([name,v])=>[name,()=>view(v)])));
 const amount={percent:0};let direction=1,playing=false;
 const sync=slider('Explode Assembly %',amount,'percent',0,100,1,()=>{playing=false;positionParts()},'explosion');
 const check=[];
 function flag(name,start,fn){check.push([toggle(name,start,fn),start,fn])}
 flag('Auto-rotate',false,v=>orbit.autoRotate=v);
 flag('Wireframe',false,v=>{parts.forEach(p=>p.material.forEach(m=>m.wireframe=v));dirty=true});
 flag('Transparent',false,v=>{parts.forEach(p=>p.material.forEach(m=>{m.transparent=v||m.userData.transparent;m.opacity=v?.37:m.userData.base;m.depthWrite=!v;m.needsUpdate=true}));dirty=true});
 flag('Grid',true,v=>{grid.visible=v;dirty=true});
 flag('Guide lines',true,v=>{showLines=v;positionParts()});
 flag('Labels',false,v=>{labels=v;dirty=true});
 fill('guide','<p>Drag to orbit · scroll or pinch to zoom · right drag or two fingers to pan.</p><div id="more" class="tools"></div><div id="info" class="readout"></div><div id="parts"></div>');
 const ray=new T.Raycaster(),outline=new T.Box3Helper(new T.Box3(),0x27ecff);scene.add(outline);outline.visible=false;
 function highlight(){
  const p=hover||selected;outline.visible=!!p?.node.visible;
  if(outline.visible)outline.box.setFromObject(p.node);
  dirty=true;
 }
 function select(p){
  selected=p;highlight();
  $lab('info').textContent=p?p.category+' / '+p.name+' · '+p.description:'Select a part to inspect it.';
  parts.forEach(q=>q.button.classList.toggle('on',q===p));
 }
 for(const p of parts){
  p.anchor=new T.Box3().setFromObject(p.node).getCenter(V());
  p.tag=document.createElement('span');p.tag.textContent=p.name;viewport.append(p.tag);
  p.line=new T.Line(new T.BufferGeometry().setFromPoints([p.anchor,p.anchor]),new T.LineDashedMaterial({color:0x52d2fc,dashSize:size*.011,gapSize:size*.013}));
  p.line.frustumCulled=false;scene.add(p.line);
  const row=document.createElement('div'),box=document.createElement('input'),b=document.createElement('button');
  p.box=box;p.button=b;box.type='checkbox';box.checked=true;box.setAttribute('aria-label','Show '+p.name);
  box.onchange=()=>{p.node.visible=box.checked;positionParts()};
  b.textContent=p.name;b.onclick=()=>select(p);row.append(box,b);$lab('parts').append(row);
 }
 function positionParts(){
  const t=amount.percent/100,ease=t*t*(3-2*t);
  for(const p of parts){
   p.node.position.copy(p.start).addScaledVector(p.direction,p.distance*ease);
   if(!ease)p.node.matrix.copy(p.original);
   p.node.updateMatrixWorld(true);
   p.end=p.anchor.clone().add(p.node.position.clone().sub(p.start).applyMatrix3(new T.Matrix3().setFromMatrix4(p.node.parent.matrixWorld)));
   p.line.visible=showLines&&p.node.visible&&t>0&&p.distance>0;
   if(p.line.visible){p.line.geometry.attributes.position.setXYZ(1,...p.end.toArray());p.line.geometry.attributes.position.needsUpdate=true;
    const dist=p.anchor.distanceTo(p.end);
    const attr=p.line.geometry.getAttribute('lineDistance');
    if(!attr)p.line.computeLineDistances();
    else{attr.setX(1,dist);attr.needsUpdate=true}}
  }
  highlight();
 }
 function restore(only){for(const p of parts)p.node.visible=p.box.checked=!only||only===p;positionParts()}
 function animate(d){direction=d;playing=true;if(reduced){amount.percent=d>0?100:0;playing=false;sync();positionParts()}}
 buttons('tools',{'Explode Assembly':()=>animate(1),Assemble:()=>animate(-1),'Play / pause':()=>{if(playing)playing=false;else animate(amount.percent===100?-1:amount.percent===0?1:direction)},Reverse:()=>animate(-direction),'Reset camera':()=>view(),Fullscreen:async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await $lab('workspace').requestFullscreen()}catch{statusCAD.textContent='Fullscreen unavailable in this browser.'}
 }});
 buttons('more',{Focus:()=>{if(selected){const b=new T.Box3().setFromObject(selected.node);view(views.Iso,b.getCenter(V()),b.getSize(V()).length()*2)}},Isolate:()=>{if(selected)restore(selected)},'Restore all':()=>restore(),'Reset all controls':()=>{
  playing=false;direction=1;amount.percent=0;sync();check.forEach(([box,start,fn])=>{box.checked=start;fn(start)});select(null);restore();view();
 }});
 function pick(e){
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
  return ray.intersectObjects(parts.filter(p=>p.node.visible).flatMap(p=>p.meshes),false)[0]?.object.userData.part;
 }
 canvas.onpointerdown=e=>drag=e;
 canvas.onpointerup=e=>{if(drag&&Math.hypot(drag.clientX-e.clientX,drag.clientY-e.clientY)<5)select(pick(e));drag=null};
 canvas.onpointermove=e=>{if(!e.buttons&&e.pointerType==='mouse')requestPick=e};
 canvas.onpointerleave=()=>{requestPick=hover=null;highlight()};
 select(null);positionParts();statusCAD.textContent=parts.length+' component groups · '+model.title;
 if(!parts.some(p=>p.distance)){
  $lab('explosion').hidden=true;
  [...$lab('tools').children].slice(0,4).forEach(b=>b.hidden=true);
  statusCAD.textContent+=' · No separation paths configured';
 }
 // Embedded project pages share the actual lab assembly and its part offsets.
 let advanceDrawing=()=>{};
 if(query.has('embed')){
  const bar=$lab('viewTools');bar.replaceChildren();
  const label=document.createElement('label'),range=document.createElement('input');
  range.type='range';range.min=0;range.max=100;range.step=1;
  label.append('Drawing to solid',range);bar.after(label);
  const styles=parts.flatMap(p=>p.material.map(m=>({m,color:m.color.clone()})));
  let progress=0,goal=reduced?0:1;
  function drawStage(t){
   progress=t;range.value=Math.round(t*100);
   const wire=t<.68;
   for(const {m,color} of styles){
    m.wireframe=wire;
    m.color.copy(color).lerp(new T.Color(0x62cbff),1-clamp((t-.56)*2.4,0,1));
   }
   // Start with the complete plan. Reveal the raised geometry across a moving scan line.
   viewport.style.backgroundSize=(23+9*t)+'px '+(23+9*t)+'px';
   canvas.style.filter='brightness('+(1.32-.32*t)+')';
   grid.visible=t>.15;shadow.visible=!wire;key.castShadow=!wire;
   amount.percent=38*Math.sin(Math.PI*t);positionParts();
   const angle=clamp(t*2,0,1);
   view([angle,1-.14*angle,-.001-1.3*angle],V(),fit()*(1.12-.12*t),true);
   [...bar.children].forEach((b,i)=>b.classList.toggle('on',i===(t<.25?0:wire?1:2)));
  }
  function go(t){goal=t;if(reduced)drawStage(t)}
  buttons('viewTools',{Blueprint:()=>go(0),Wireframe:()=>go(.5),Solid:()=>go(1)});
  range.oninput=()=>{goal=+range.value/100;drawStage(goal)};
  advanceDrawing=dt=>{
   if(progress===goal)return;
   const step=dt/1.48;
   drawStage(Math.abs(goal-progress)<=step?goal:progress+Math.sign(goal-progress)*step);
  };
  drawStage(0);
  if(!reduced)canvas.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:470,easing:'ease-out'});
 }
 const axis=$lab('axis').getContext('2d');
 let disposed=false;
 loop(dt=>{
  if(disposed)return;
  advanceDrawing(dt);
  if(playing){
   amount.percent=clamp(amount.percent+direction*dt*82,0,100);sync();positionParts();
   if(amount.percent===0||amount.percent===100)playing=false;
  }
  if(flight){
   const t=1-Math.exp(-dt*8);
   // Orbit between opposing views without passing through the assembly.
   const from=camera.position.clone().sub(orbit.target),to=flight.to.clone().sub(flight.centre);
   const length=from.length()*(1-t)+to.length()*t;
   const q=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
   orbit.target.lerp(flight.centre,t);camera.position.copy(from.applyQuaternion(new T.Quaternion().slerp(q,t)).multiplyScalar(length).add(orbit.target));
   if(camera.position.distanceTo(flight.to)<size*.001)flight=null;
  }
  orbit.update(dt);
  if(requestPick){const p=pick(requestPick);requestPick=null;if(p!==hover){hover=p;highlight()}}
  if(!dirty)return;dirty=false;
  renderer.render(scene,camera);
  axis.clearRect(0,0,164,164);axis.font='bold 20px monospace';
  ['X','Y','Z'].forEach((label,j)=>{
   const v=V().setComponent(j,1).applyQuaternion(camera.quaternion.clone().invert());
   const x=78+v.x*54,y=82-v.y*54,color=['#ff805b',mint,blue][j];
   drawLine(axis,[[78,82],[x,y]],color,3);axis.fillStyle=color;axis.fillText(label,x,y);
  });
  for(const p of parts){
   p.tag.hidden=!labels||!p.node.visible;
   if(!p.tag.hidden){const v=p.end.clone().project(camera);p.tag.style.left=(v.x+1)*50+'%';p.tag.style.top=(1-v.y)*50+'%'}
  }
 });
 window.addEventListener('pagehide',e=>{
  if(e.persisted)return;disposed=true;orbit.dispose();
  scene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m){for(const value of Object.values(m))if(value?.isTexture)value.dispose();m.dispose()}});
  renderer.dispose();
 });
}
if(window.WebGL2RenderingContext)inspectCAD().catch(failCAD);else failCAD();
