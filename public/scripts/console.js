// Shared portfolio utilities. The script URL resolves paths even on project detail pages.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = new URL('../', document.currentScript.src);
  const path = file => new URL(file,root).href;
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  const email = 'roninsaxena17@gmail.com';
  const github = 'https://github.com/roninsaxena17-maker';
  const linkedin = 'https://www.linkedin.com/in/roninsaxena/';
  const sections = ['Home','About','Projects','Skills','Achievements','Lab','Contact'];
  const projects = [
    ['HazardScout','hazardscout',[1,3,4,5]],
    ['Autonomous Car','autonomous-car',[1,2,3,5]],
    ['PID Line Following Robot','line-follower',[1,3]],
    ['RoboSoccer','robosoccer',[1,5]],
    ['LLM Pipeline Explorer','llm-pipeline-explorer',[2,4]],
    ['LLM Playground','llm-playground',[2,4]],
    ['The Digital Detective','digital-detective',[6]]
  ];
  const page = name => path((name==='Home'?'index':name.toLowerCase())+'.html');
  const project = slug => path('projects/'+slug+'.html');
  function add(parent,tag,cls='',text='') {
    const el=document.createElement(tag);
    el.className=cls;
    el.textContent=text;
    parent.append(el);
    return el;
  }
  const icons={
    search:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
    mute:'M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5',
    audio:'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6M19 6q6 6 0 12',
    terminal:'M4 6l6 6-6 6m9-1h7', top:'M5 12l7-7 7 7M12 5v15',
    copy:'M9 9h11v12H9zM5 15H3V3h11v2', check:'M4 12l5 5L20 6',
    download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    external:'M6 18 18 6M8 6h10v10', page:'M4 4h16v16H4zM4 9h16',
    project:'M2 6h8l2 2h10v11H2z', close:'M6 6l12 12M6 18 18 6'
  };
  function icon(name) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>';
  }
  function control(parent,label,symbol,action) {
    const button=add(parent,'button','tool');
    button.type='button';
    button.title=label;
    button.setAttribute('aria-label',label);
    button.innerHTML=icon(symbol);
    button.onclick=action;
    return button;
  }
  const tools=add($('.bar'),'div','utilities');
  $('.bar').insertBefore(tools,$('.mobile'));
  const launcher=control(tools,'Search commands (⌘ / Ctrl + K)','search',openPalette);
  launcher.setAttribute('aria-keyshortcuts','Meta+k Control+k');
  const soundButton=control(tools,'Toggle sound','mute',toggleSound);
  // Theme controls share the same preference with the terminal and palette.
  const theme=window.portfolioTheme;
  const themeButton=control(tools,'Theme','top',e=>{
    const next=e.shiftKey?'system':document.documentElement.dataset.theme==='light'?'dark':'light';
    theme.set(next);notify('Theme · '+next);
  });
  themeButton.id='themeSwitch';
  themeButton.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g><path class="moon" d="M20 15A9 9 0 0 1 9 3 9.5 9.5 0 1 0 20 15Z"/></svg>';
  theme.apply();
  const dock=add(document.body,'div','dock');
  const up=control(dock,'Back to top','top',backTop);
  const trigger=control(dock,'Open terminal','terminal',toggleTerminal);
  const toast=add(document.body,'div','notice');
  toast.setAttribute('role','status');
  let toastTimer;
  function notify(text) {
    toast.textContent=text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.classList.remove('show'),2000);
  }
  function backTop() {
    window.scrollTo({top:0,behavior:motion.matches?'smooth':'instant'});
    $('.bar>a').focus({preventScroll:true});
  }
  const progress=add(document.body,'div','reading');
  function scrollProgress() {
    const distance=document.documentElement.scrollHeight-innerHeight;
    progress.hidden=distance<=1;
    progress.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,distance)))+')';
    up.hidden=scrollY<350;
  }
  addEventListener('scroll',scrollProgress,{passive:true});
  addEventListener('resize',scrollProgress);
  new ResizeObserver(scrollProgress).observe(document.body);
  scrollProgress();

  // Web Audio is silent until a real user gesture and an explicit preference.
  let sound=false, audio;
  try {sound=localStorage.getItem('rs-sound')==='on';} catch {}
  function syncSound() {
    soundButton.innerHTML=icon(sound?'audio':'mute');
    soundButton.title=sound?'Mute sound':'Enable sound';
    soundButton.setAttribute('aria-pressed',String(sound));
  }
  function unlock(event) {
    if(!sound || !event.isTrusted || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if(audio.state==='suspended') audio.resume().catch(()=>{});
    } catch {}
  }
  for(const type of ['pointerdown','keydown','click']) document.addEventListener(type,unlock,true);
  function tone(from,to=from,seconds=.11) {
    if(!sound || !audio || audio.state!=='running') return;
    const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    osc.frequency.setValueAtTime(from,now);
    osc.frequency.exponentialRampToValueAtTime(to,now+seconds);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(.027,now+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start();osc.stop(now+seconds);
  }
  let keyGesture;
  function toggleSound(event) {
    sound=!sound;
    try {localStorage.setItem('rs-sound',sound?'on':'off');} catch {}
    syncSound();unlock(keyGesture || event);tone(440,660);notify(sound?'Sound on':'Sound off');
  }
  syncSound();
  if($('.processor')) new MutationObserver(()=>{
    if($('.processor').getAttribute('aria-expanded')==='true') tone(230,680,.28);
    else tone(480,150,.2);
  }).observe($('.processor'),{attributes:true,attributeFilter:['aria-expanded']});

  // Copy and confirm. If clipboard permission fails, retain a manual fallback.
  async function copyEmail() {
    try {await navigator.clipboard.writeText(email);}
    catch {
      const field=add(document.body,'textarea','clip');
      field.value=email;field.select();
      let ok=false;
      try {ok=document.execCommand('copy');} catch {}
      field.remove();
      if(!ok) {window.prompt('Copy this address',email);return;}
    }
    document.querySelectorAll('.copy-address').forEach(b=>{
      b.innerHTML=icon('check');b.classList.add('done');
      clearTimeout(b.timer);
      b.timer=setTimeout(()=>{b.innerHTML=icon('copy');b.classList.remove('done');},2000);
    });
    notify('Email copied');tone(610,910);
  }
  function copyBeside(link) {
    const pair=document.createElement('div');
    pair.className='mail-pair';
    link.before(pair);pair.append(link);
    control(pair,'Copy email','copy',copyEmail).classList.add('copy-address');
  }
  document.querySelectorAll('a[href^="mailto:"]').forEach(copyBeside);
  // Always share the public profile even from a local preview.
  if($('#shareProfile')){
    $('#shareProfile').onclick=async()=>{
      const url=$('link[rel=canonical]').href;
      try{await navigator.clipboard.writeText(url);notify('Profile link copied')}
      catch{window.prompt('Copy profile link',url)}
    };
    $('#printProfile').onclick=()=>window.print();
  }
  const resume=()=> {
    const a=add(document.body,'a');
    a.href=path('assets/resume/Ronin-Saxena.pdf');a.download='Ronin-Saxena.pdf';a.click();a.remove();
  };
  document.addEventListener('click',e=>{
    if(e.target.closest('a[download]')) notify('Download requested');
  });

  // A local, allow-listed command interpreter. User input is rendered as text only.
  const shell=add(document.body,'section','shell');
  shell.setAttribute('aria-label','Ronin OS terminal');
  shell.hidden=true;
  const bar=add(shell,'div','shell-bar');
  const log=add(shell,'div','shell-log');
  log.setAttribute('role','log');log.tabIndex=0;
  const prompt='ronin@portfolio:~$';
  const form=add(shell,'form','command-line');
  add(form,'label','',prompt).htmlFor='command';
  const input=add(form,'input');
  input.id='command';input.autocomplete='off';input.spellcheck=false;
  input.setAttribute('autocapitalize','off');
  const output=text=>add(log,'div','',text);
  const welcome=()=>{log.replaceChildren();output("Welcome to Ronin OS.\nType 'help' to explore my portfolio.");};
  welcome();
  let position=null, matrixTimer, closing, returnTo;
  const history=[];
  let cursor=0, draft='';
  const matrix=add(shell,'div','rain');
  matrix.hidden=true;matrix.setAttribute('aria-hidden','true');
  function stopRain() {clearTimeout(matrixTimer);matrix.hidden=true;matrix.replaceChildren();}
  function startRain() {
    stopRain();matrix.hidden=false;
    for(let i=0;i<30;i++) {
      const line=add(matrix,'span','',Array.from({length:30},()=>Math.random()<.5?'0':'1').join(''));
      line.style.animationDelay=(-Math.random()*2)+'s';
    }
    matrixTimer=setTimeout(stopRain,3600);
  }
  function openTerminal() {
    clearTimeout(closing);
    if(!shell.contains(document.activeElement)) returnTo=document.activeElement;
    shell.hidden=false;shell.inert=false;
    shell.classList.remove('leaving');
    trigger.setAttribute('aria-expanded','true');
    input.focus({preventScroll:true});log.scrollTop=log.scrollHeight;
    tone(240,520,.17);
  }
  function hideTerminal(reset=false) {
    stopRain();shell.inert=true;shell.classList.add('leaving');
    trigger.setAttribute('aria-expanded','false');
    closing=setTimeout(()=>{shell.hidden=true;},motion.matches?210:0);
    if(reset) {
      welcome();history.length=cursor=0;input.value='';shell.classList.remove('full');
      shell.style.left=shell.style.top='';
    }
    (returnTo && returnTo!==document.body ? returnTo : trigger).focus({preventScroll:true});
  }
  function toggleTerminal() {if(shell.hidden || shell.inert) openTerminal();else hideTerminal();}
  trigger.setAttribute('aria-expanded','false');
  for(const [label,action] of [['Close',()=>hideTerminal(true)],['Minimise',()=>hideTerminal()],['Maximise or restore',()=>shell.classList.toggle('full')]]) {
    const b=add(bar,'button','dot');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=action;
  }
  add(bar,'span','','Ronin OS');
  bar.onpointerdown=e=>{
    if(e.target.closest('button') || innerWidth<700 || shell.classList.contains('full'))return;
    const box=shell.getBoundingClientRect();
    position=[e.clientX-box.left,e.clientY-box.top];
    bar.setPointerCapture(e.pointerId);
  };
  bar.onpointermove=e=>{
    if(!position)return;
    shell.style.left=Math.max(0,Math.min(innerWidth-shell.offsetWidth,e.clientX-position[0]))+'px';
    shell.style.top=Math.max(0,Math.min(innerHeight-shell.offsetHeight,e.clientY-position[1]))+'px';
  };
  bar.onlostpointercapture=()=>position=null;
  addEventListener('resize',()=>{shell.style.left=shell.style.top='';});
  if($('#openShell')) {
    $('#openShell').onclick=openTerminal;
    $('#goBack').onclick=()=>window.history.length>1?window.history.back():location.assign(page('Home'));
  }
  const bio='Ronin Saxena · B.Tech CSE (AI) · Newton School of Technology, S-VYASA Campus · Bengaluru';
  const interests='Robotics, embedded systems, AI and software engineering.';
  const external=url=>window.open(url,'_blank','noopener,noreferrer');
  const commands=new Map([
    ['help',()=>output('Extras    launch hazardscout  mission  blueprint  engineer  systeminfo  coffee  secret  sudo hire ronin\nRecruiter   recruiter  overview  quickview\nTheme     theme  theme dark  theme light  theme system\nProfile   whoami  about  skills  education  experience  achievements\nExplore   projects  ls  cd <section>\nLab       lab  pid  neural  perceptron  steering  cad  models  gallery  github stats\nConnect   contact  github  linkedin  resume\nSystem    date  neofetch  clear  exit\nUse ↑ and ↓ for history, Tab to complete.')],
    ['whoami',()=>output(bio+'\n'+interests)],
    ['about',()=>output('I’m a first-year engineering student in Bengaluru. I enjoy the point where a design leaves the screen and starts moving on a workshop floor.')],
    ['skills',()=>output('Python · HTML · CSS · JavaScript · ESP32 · Arduino · Sensors · Motor control · Circuit design · OpenCV · Machine learning · Fusion 360 · CAD · Git · GitHub · VS Code · CLI')],
    ['projects',()=>projects.forEach(([name,slug])=>add(log,'a','',name+' ↗').href=project(slug))],
    ['education',()=>output(bio+'\nClass XII · Shri Ram Global School, Whitefield')],
    ['experience',()=>output('IIT Bombay Techfest · CAD, assembly and testing for an autonomous car.\nBuild Bengaluru 2.0 · Hackbriven volunteer for registration, seating, judging logistics and food distribution.')],
    ['achievements',()=>output('RoboSoccer · 2nd among 15 on-field teams at Scaler Techfest.\nUAMC · Semifinalists at IIT Bombay Techfest.\nSanrakshan 2026 · Campus Ambassador Program participant at IIM Lucknow, Noida Campus.\nNST football team · Intercollegiate matches.')],
    ['contact',()=>{
      const link=add(log,'a','',email);link.href='mailto:'+email;copyBeside(link);
      add(log,'a','',github).href=github;add(log,'a','',linkedin).href=linkedin;
    }],
    ['github',()=>external(github)],['linkedin',()=>external(linkedin)],['resume',resume],
    ['ls',()=>output(sections.map(s=>s.toLowerCase()+'/').join('  '))],
    ['clear',()=>log.replaceChildren()],['date',()=>output(new Date().toLocaleString())],
    ['neofetch',()=>output('RRRR   SSSS\nR   R S\nRRRR   SSS\nR  R      S\nR   R SSSS\n'+bio+'\n'+interests)],
    ['exit',()=>hideTerminal(true)],
    ['sudo hire ronin',()=>{output('Ready for an internship. Get in touch:');commands.get('contact')();}],
    ['coffee',()=>output('  ( (\n'+'  ) )\n |___|]  Coffee brewed.')],
    ['hello',()=>output('Hello! Try projects to see what I’ve built.')],['matrix',startRain]
  ]);
  // Shared shortcuts for the palette and Ronin OS.
  const experiments={pid:'PID simulator',neural:'Neural network',perceptron:'Perceptron playground',steering:'Steering simulator',cad:'CAD viewer',models:'Models',gallery:'Gallery','github stats':'GitHub stats'};
  const launchRover=()=>location.assign(page('Twin'));
  commands.set('launch hazardscout',launchRover);
  commands.set('mission',()=>output('Survey the bay, find the gas zone, cross the gates and return home. Type launch hazardscout.'));
  commands.set('systeminfo',()=>output(innerWidth+' × '+innerHeight+' px · '+document.documentElement.dataset.theme+' · static portfolio'));
  commands.set('secret',()=>output('Outside the terminal try Shift+E, Shift+B or type R then S.'));
  for(const mode of ['engineer','blueprint'])commands.set(mode,()=>window.dispatchEvent(new Event('toggle-'+mode)));
  window.addEventListener('rover-alert',()=>tone(520,320,.14));
  const overview=()=>location.assign(page('Recruiter'));
  for(const command of ['recruiter','overview','quickview','cd recruiter'])commands.set(command,overview);
  commands.set('theme',()=>output('Theme · '+theme.mode+' ('+document.documentElement.dataset.theme+')'));
  for(const mode of theme.choices)commands.set('theme '+mode,()=>{theme.set(mode);output('Theme · '+mode)});
  commands.set('lab',()=>location.assign(page('Lab')));
  for(const key of Object.keys(experiments)) commands.set(key,()=>location.assign(page('Lab')+'?exp='+key));
  commands.set('models',()=>output('HazardScout · Line follower (STL)\nAutonomous Car · RoboSoccer (concepts)\nType cad to inspect.'));
  commands.set('gallery',()=>location.assign(project('hazardscout')+'#gallery'));
  commands.set('github stats',()=>{
    let saved;
    try{saved=JSON.parse(localStorage.getItem('rs.public.https://api.github.com/users/roninsaxena17-maker'))}catch{}
    const p=saved?.value;
    if(p) output('Cached public profile · '+p.public_repos+' repositories · '+p.followers+' followers · '+p.following+' following');
    const a=add(log,'a','','Open GitHub activity and contribution calendar ↗');
    a.href=page('Home')+'#github';
    if(!p)location.assign(a.href);
  });
  for(const name of sections) commands.set('cd '+name.toLowerCase(),()=>location.assign(page(name)));
  form.onsubmit=e=>{
    e.preventDefault();
    const raw=input.value.trim();
    if(!raw)return;
    input.value='';history.push(raw);cursor=history.length;draft='';
    add(log,'div','echo',prompt+' '+raw);
    const run=commands.get(raw.toLowerCase().replace(/\s+/g,' ').replace(/\/$/,''));
    if(run) run();else output("Command not found. Type 'help' for available commands.");
    tone(360,260,.055);log.scrollTop=log.scrollHeight;
  };
  input.onkeydown=e=>{
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();
      if(cursor===history.length) draft=input.value;
      cursor=Math.max(0,Math.min(history.length,cursor+(e.key==='ArrowUp'?-1:1)));
      input.value=history[cursor]??draft;
    }
    if(e.key==='Tab' && !e.shiftKey && input.value.trim()) {
      const matches=[...commands.keys()].filter(k=>k.startsWith(input.value.toLowerCase()));
      if(!matches.length || matches.includes(input.value))return;
      e.preventDefault();
      if(matches.length===1) input.value=matches[0];
      else {output(matches.join('  '));log.scrollTop=log.scrollHeight;}
    }
  };

  // Native dialog keeps focus inside the palette and restores it on dismissal.
  const palette=add(document.body,'dialog','palette');
  palette.setAttribute('aria-label','Command palette');
  const searchRow=add(palette,'div','find');
  searchRow.innerHTML=icon('search');
  const search=add(searchRow,'input');
  search.placeholder='Search pages, projects and actions';
  search.setAttribute('aria-label','Find a command');
  control(searchRow,'Close search','close',()=>palette.close());
  const results=add(palette,'div','matches');
  add(palette,'div','keynote','↑ ↓ Navigate     ↵ Select     Esc Close');
  const actions=[
    ['Lab','Launch HazardScout Digital Twin','project',launchRover],
    ['Navigation','Recruiter · 60-second overview','page',overview],
    ...theme.choices.map(mode=>['Appearance','Theme '+mode,'page',()=>theme.set(mode)]),
    ...Object.entries(experiments).map(([key,title])=>['Lab',title,'project',()=>{
      if(key==='models'||key==='github stats') openTerminal();
      commands.get(key)();
    }]),
    ...sections.map(name=>['Navigation',name==='Lab'?'Engineering Lab':name,'page',()=>location.assign(page(name))]),
    ...projects.map(([name,slug])=>['Projects',name,'project',()=>location.assign(project(slug))]),
    ['Actions','Download Resume','download',resume],
    ['Actions','Copy Email','copy',copyEmail],
    ['Actions','Open GitHub','external',()=>external(github)],
    ['Actions','Open LinkedIn','external',()=>external(linkedin)],
    ['Actions','Open Terminal','terminal',openTerminal],
    ['Actions','Toggle Sound','audio',toggleSound],
    ['Actions','Back to Top','top',backTop]
  ];
  let choices=[],selected=0;
  function choose(index) {
    if(!choices.length)return;
    choices[selected].classList.remove('selected');
    selected=(index+choices.length)%choices.length;
    choices[selected].classList.add('selected');
    search.setAttribute('aria-activedescendant',choices[selected].id);
    choices[selected].scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function displayResults() {
    results.replaceChildren();choices=[];selected=0;
    search.removeAttribute('aria-activedescendant');
    let group='';
    for(const [category,title,symbol,run] of actions) {
      if(!title.toLowerCase().includes(search.value.trim().toLowerCase()))continue;
      if(group!==category) {add(results,'h3','',category);group=category;}
      const option=add(results,'button','option');
      option.innerHTML=icon(symbol);
      option.id='choice-'+choices.length;
      option.append(title);
      option.onclick=e=>{palette.close();run(e);};
      choices.push(option);
    }
    if(!choices.length)add(results,'p','','No matching commands.');
    else {choices[0].classList.add('selected');search.setAttribute('aria-activedescendant',choices[0].id);}
    results.scrollTop=0;
  }
  function openPalette() {
    if(palette.open) return;
    $('.mobile').open=false;
    search.value='';displayResults();palette.showModal();search.focus();tone(440,600);
  }
  search.oninput=displayResults;
  search.onkeydown=e=>{
    if(['ArrowDown','ArrowUp','Enter'].includes(e.key)) e.preventDefault();
    if(e.key==='Enter'){keyGesture=e;choices[selected]?.click();keyGesture=null;}
    if(e.key==='ArrowDown')choose(selected+1);
    if(e.key==='ArrowUp')choose(selected-1);
  };
  palette.onclick=e=>{
    const r=palette.getBoundingClientRect();
    if(e.target===palette && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))palette.close();
  };
  document.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey) && e.key.toLowerCase()==='k') {
      e.preventDefault();
      if(!e.repeat) palette.open?palette.close():openPalette();
    }
    if(e.key==='Escape' && !palette.open && !shell.hidden) {
      if(!matrix.hidden)stopRain();else hideTerminal();
    }
  });

  // Measure the old grid positions, change the selection, then animate to the new positions.
  const grid=$('#catalog');
  if(grid) {
    const strip=add(grid.parentElement,'div','filter-strip');
    grid.before(strip);
    const tabs=add(strip,'div','filters');
    const track=add(tabs,'div','track');
    const count=add(strip,'output','count',projects.length+' projects');
    const cards=[...grid.children];
    const buttons=['All','Robotics','AI','Embedded Systems','Web Development','CAD','Computer Systems'].map((name,i)=>{
      const b=add(tabs,'button','',name);
      b.setAttribute('aria-pressed',String(!i));
      b.onclick=()=>filter(i);
      return b;
    });
    function moveTrack(b) {
      track.style.width=b.offsetWidth+'px';
      track.style.transform='translateX('+b.offsetLeft+'px)';
    }
    function filter(category) {
      const old=cards.map(c=>c.hidden?null:c.getBoundingClientRect());
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(category===i)));
      const chosen=buttons[category];
      moveTrack(chosen);
      tabs.scrollTo({left:chosen.offsetLeft-(tabs.clientWidth-chosen.offsetWidth)/2,behavior:motion.matches?'smooth':'instant'});
      cards.forEach((card,i)=>{
        card.hidden=category!==0 && !projects[i][2].includes(category);
        card.classList.remove('waiting','arrived');
      });
      const total=cards.filter(c=>!c.hidden).length;
      count.textContent=total+(total===1?' project':' projects');
      tone(330+category*28,510,.08);
      if(motion.matches) {
        count.animate([{opacity:.25,translate:'0 4px'},{opacity:1,translate:'0 0'}],240);
        cards.forEach((card,i)=>{
          if(card.hidden)return;
          const rect=card.getBoundingClientRect();
          const offset=old[i]?(old[i].left-rect.left)+'px '+(old[i].top-rect.top)+'px':'0 12px';
          card.animate([{translate:offset,opacity:old[i]?1:0,scale:old[i]?1:.96},
            {translate:'0 0',opacity:1,scale:1}],{duration:380,easing:'cubic-bezier(.2,.75,.25,1)'});
        });
      }
      scrollProgress();
    }
    new ResizeObserver(()=>moveTrack(tabs.querySelector('[aria-pressed=true]'))).observe(tabs);
  }

  // The static SVG remains the fallback when animation or canvas is unavailable.
  const favicon=$('link[rel=icon]');
  const brand=$('.logo');
  if(favicon && brand) {
    const original=favicon.href;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=48;
    const ctx=canvas.getContext('2d');
    const image=new Image();
    const svg=new XMLSerializer().serializeToString(brand);
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg width="70" height="40" '));
    function sweep() {
      if(document.hidden || !motion.matches || !image.naturalWidth || !ctx)return;
      let frame=0;
      function draw() {
        if(document.hidden || !motion.matches || frame>9) {favicon.type='image/svg+xml';favicon.href=original;return;}
        ctx.clearRect(0,0,48,48);
        ctx.fillStyle='#080d18';ctx.beginPath();ctx.roundRect(0,0,48,48,10);ctx.fill();
        ctx.drawImage(image,3,12,42,24);
        const offset=frame*8-16;
        const light=ctx.createLinearGradient(offset-9,0,offset+9,0);
        light.addColorStop(0,'transparent');light.addColorStop(.5,'#65ceff99');light.addColorStop(1,'transparent');
        ctx.fillStyle=light;ctx.fill();
        favicon.type='image/png';favicon.href=canvas.toDataURL();
        frame++;setTimeout(draw,75);
      }
      if(ctx.roundRect)draw();
    }
    setInterval(sweep,10000);
  }
})();
