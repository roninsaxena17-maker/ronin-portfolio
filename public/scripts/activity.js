// Load public activity near the viewport. Each service has an independent cache.
(()=>{
 const feed=document.getElementById('feed'),user='roninsaxena17-maker';
 const api='https://api.github.com/users/'+user;
 function add(parent,tag,text=''){
  const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;
 }
 async function load(url,box){
  const key='rs.public.'+url;
  let saved;
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  if(saved&&Date.now()-saved.time<3600000)return saved.value;
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(9000)});
   if(!response.ok)throw Error();
   const value=await response.json();
   try{localStorage.setItem(key,JSON.stringify({value,time:Date.now()}))}catch{}
   return value;
  }catch{
   if(saved){add(box,'small','Cached · '+new Date(saved.time).toLocaleDateString());return saved.value}
   return null;
  }
 }
 async function profile(box){
  const p=await load(api,box);
  if(!p)return add(box,'p','Profile unavailable or rate limited. Open GitHub above.');
  const img=add(box,'img');img.alt='';img.onerror=()=>img.remove();img.src=p.avatar_url;
  add(box,'p',p.public_repos+' public repositories · '+p.followers+' followers · '+p.following+' following');
 }
 async function repos(box){
  const list=await load(api+'/repos?sort=updated&per_page=100',box);
  if(!Array.isArray(list))return add(box,'p','Repository list unavailable.');
  add(box,'small','RECENTLY UPDATED · '+list.reduce((s,r)=>s+r.stargazers_count,0)+' stars across '+list.length+' repositories');
  for(const r of list.slice(0,4)){
   const p=add(box,'p');const link=add(p,'a',r.name+' ↗');link.href='https://github.com/'+user+'/'+encodeURIComponent(r.name);
   add(p,'span',' · '+(r.language||'—')+' · ★ '+r.stargazers_count);
   if(r.description)add(p,'div',r.description);
  }
 }
 async function events(box){
  add(box,'small','RECENT PUBLIC EVENTS');
  const list=await load(api+'/events/public?per_page=5',box);
  if(!list?.length)return add(box,'p','No public events available.');
  for(const e of list)add(box,'p',e.created_at.slice(0,10)+' · '+e.type.replace(/Event$/,'')+' · '+e.repo.name);
 }
 async function calendar(box){
  const response=await load('https://github-contributions-api.jogruber.de/v4/'+user+'?y=last',box);
  const days=response?.contributions;
  if(!Array.isArray(days)||!days.length)return add(box,'p','Contribution calendar unavailable. View the profile above.');
  days.sort((a,b)=>a.date.localeCompare(b.date));
  add(box,'small',days.reduce((s,d)=>s+d.count,0)+' contributions · '+days[0].date+' – '+days.at(-1).date+' · via GitHub Contributions API');
  const grid=add(box,'div');grid.className='heat';grid.tabIndex=0;
  const readout=add(box,'small','Select a day to inspect');
  const start=Date.parse(days[0].date),offset=new Date(start).getUTCDay();
  let last='';
  for(const d of days){
   const i=(Date.parse(d.date)-start)/86400000+offset,col=1+Math.floor(i/7);
   const date=new Date(d.date),month=date.toLocaleString('en',{month:'short',timeZone:'UTC'});
   if(last!==month&&date.getUTCDate()===1){
    const label=add(grid,'span',month);label.style.gridArea='1 / '+col;last=month;
   }
   const cell=add(grid,'i');cell.style.gridArea=(i%7+2)+' / '+col;
   cell.style.background=['var(--empty-day,#192840)','#173e74','#2163bf','#4099f5','#73e6ff'][d.level];
   cell.title=d.date+' · '+d.count+' contributions';cell.onpointerenter=cell.onclick=()=>readout.textContent=cell.title;
  }
 }
 async function init(){
  const status=add(feed,'p','Reading public GitHub activity…');status.className='pending';
  const head=add(feed,'div'),graph=add(feed,'div'),columns=add(feed,'div');columns.className='feed-grid';
  await Promise.allSettled([profile(head),calendar(graph),repos(add(columns,'div')),events(add(columns,'div'))]);
  status.remove();
 }
 const observer=new IntersectionObserver(([e])=>{if(e.isIntersecting){observer.disconnect();init()}},{rootMargin:'380px'});
 observer.observe(feed);
})();
