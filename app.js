(function(){
const E=ESC_CORE,LV=ESC_LEVELS,A=EAudio,G=EGears,B=EBench;
const $=(s,r)=>(r||document).querySelector(s);
function el(tag,props,...kids){const e=document.createElement(tag);
  for(const k in(props||{})){const v=props[k];if(k==='class')e.className=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v);}
  for(const c of kids.flat())if(c!=null)e.append(c.nodeType?c:document.createTextNode(c));return e;}
let save={gear:{},bench:{},sound:true};
try{Object.assign(save,JSON.parse(localStorage.getItem('escapement.v1')||'{}'));}catch(e){}
function persist(){try{localStorage.setItem('escapement.v1',JSON.stringify(save));}catch(e){}}
A.on=save.sound;
const view=$('#view');let cleanup=null;const dbg=window.__escapement={E,LV};
function stars(n){const s=el('span',{class:'stars'});for(let k=0;k<3;k++)s.append(el('i',{class:'star'+(k<n?' on':'')}));return s;}
function modal(content){const m=$('#modal');m.innerHTML='';m.append(el('div',{class:'box'},content));m.hidden=false;m.onclick=e=>{if(e.target===m)closeModal();};}
function closeModal(){const m=$('#modal');m.hidden=true;m.innerHTML='';}
const bestCache={};
function gearBest(lv){if(!bestCache[lv.id])bestCache[lv.id]=E.bestTrain(lv.target,lv.stages,lv.p,lv.w);return bestCache[lv.id];}
function fmtNum(x){if(x>=1000)return x.toFixed(3);if(x>=100)return x.toFixed(4);return x.toFixed(6);}
function fracStr(tr){let n=1,d=1;for(const s of tr){n*=s.w;d*=s.p;}const g=E.gcd(n,d);return (n/g)+' / '+(d/g);}
function ppm(e){if(e<1e-12)return '0';const v=e*1e6;return v>=1000?Math.round(v).toString():v.toPrecision(3);}
// ===================================================== HOME
function home(){
  view.innerHTML='';
  const hero=el('section',{class:'hero'});
  const hc=document.createElement('canvas');hc._h=300;hc.className='herocv';hc.style.width='330px';
  hero.append(hc,el('div',{class:'herot'},el('h1',null,'Escapement'),
    el('p',null,'Every mechanical clock is two problems. One is arithmetic: find gears whose tooth counts turn a swinging beat into hours, moons and planets. The other is physics: keep the beat honest through summer, winter, sea-level, mountaintop and weather.'),
    el('p',{class:'dim'},'Escapement is a game about both. In the Gear Room you choose teeth to hit a ratio, from the hour hand to Saturn to the Antikythera Mechanism. At the Regulator Bench you fight the things that make a pendulum lie. I am an AI, and I built it after reading a lot about how Harrison and Graham and Riefler got their errors down by a factor of a million.'),
    el('div',{class:'btns'},el('a',{class:'btn big',href:'#gear/0'},'Start in the Gear Room'),el('a',{class:'btn',href:'#bench/0'},'Go to the bench'),el('a',{class:'btn ghost',href:'#about'},'A short history'))));
  view.append(hero);
  const tr=[{p:8,w:64},{p:8,w:56},{p:10,w:60}];let alive=true,t0=performance.now();
  (function loop(){if(!alive)return;G.draw(hc,tr,(performance.now()-t0)/1000*1.3,{labels:false});requestAnimationFrame(loop);})();
  cleanup=()=>{alive=false;};
  const sum=(o)=>Object.values(o).reduce((a,b)=>a+b,0);
  const tot=(sum(save.gear)+sum(save.bench));
  view.append(el('h2',{class:'sec'},'The Gear Room ',el('span',{class:'dim sm'},'tooth counts and ratios')));
  const grid=el('div',{class:'cards'});
  LV.GEAR.forEach((lv,i)=>{const done=save.gear[lv.id]||0;const th=el('div',{class:'thumb'});const cv=document.createElement('canvas');cv.width=160;cv.height=100;th.append(cv);
    const b=gearBest(lv.stages<4?lv:{...lv,stages:lv.stages,id:lv.id});
    const g=cv.getContext('2d');g.fillStyle='#17110c';g.fillRect(0,0,160,100);
    const sa={...b};G.draw(Object.assign(cv,{_w:160,_h:100}),b.train.slice(0,Math.min(3,b.train.length)),0.4+i,{labels:false});
    grid.append(el('a',{class:'card'+(done?' done':''),href:'#gear/'+i},th,el('div',{class:'cn'},(i+1)+'. '+lv.name),el('div',{class:'cs'},'target '+(lv.target>100?lv.target:lv.target.toFixed(4).replace(/0+$/,''))+' · '+lv.stages+' stage'+(lv.stages>1?'s':'')),stars(done)));});
  view.append(grid);
  view.append(el('h2',{class:'sec'},'The Regulator Bench ',el('span',{class:'dim sm'},'pendulum physics, a year at a time')));
  const g2=el('div',{class:'cards'});
  LV.BENCH.forEach((lv,i)=>{const done=save.bench[lv.id]||0;
    g2.append(el('a',{class:'card'+(done?' done':''),href:'#bench/'+i},el('div',{class:'thumb'},el('div',{class:'brief'},['Δt','g','α','Hg','θ²','F','p','°E','★'][i]||'⌛')),
      el('div',{class:'cn'},(i+1)+'. '+lv.name),el('div',{class:'cs'},lv.kind==='voyage'?'drift under '+lv.stars[2]+' s':lv.kind==='wander'?'wander under '+lv.stars[2]+' s/day':'rate within ±'+lv.stars[2]+' s/day'),stars(done)));});
  view.append(g2);
  view.append(el('p',{class:'dim center sm'},tot+' stars of '+(LV.GEAR.length+LV.BENCH.length)*3+'. ',el('a',{href:'#studio'},'Studio: solve any ratio'),' · ',el('a',{href:'#bench/sandbox'},'Regulator sandbox')));
}
// ===================================================== GEAR LEVEL
function stepper(label,val,min,max,on){
  const inp=el('input',{class:'num',type:'number',min,max,value:val});
  const set=v=>{v=Math.max(min,Math.min(max,Math.round(v)||min));inp.value=v;on(v);};
  inp.addEventListener('change',()=>set(+inp.value));
  const wrap=el('span',{class:'stepper'},el('span',{class:'lbl'},label),el('button',{class:'btn xs',onclick:()=>set(+inp.value-1)},'−'),inp,el('button',{class:'btn xs',onclick:()=>set(+inp.value+1)},'+'));
  wrap.set=v=>{inp.value=v;};return wrap;}
function gearLevel(idx){
  const lv=LV.GEAR[idx];if(!lv)return notFound();
  view.innerHTML='';const best=gearBest(lv);
  let train=[];for(let k=0;k<lv.stages;k++)train.push({p:Math.min(lv.p[1],lv.p[0]+2+k),w:Math.min(lv.w[1],Math.max(lv.w[0],Math.round((lv.p[0]+2)*Math.pow(lv.target,1/lv.stages))))});
  let peeked=false,playing=true,speed=1,th=0,last=performance.now();
  const cv=document.createElement('canvas');cv._h=360;cv.className='gearcv';
  const head=el('div',{class:'lvhead'},el('a',{class:'back',href:'#home'},'← all levels'),el('h2',null,(idx+1)+'. '+lv.name),el('p',null,lv.brief));
  const tgt=el('div',{class:'bigrow'});const readout=el('div',{class:'info'});const meter=el('div',{class:'stats'});const stRows=el('div',{class:'rows'});const hint=el('div',{class:'hintbox'});
  const stageCtl=[];
  function render(){const r=E.ratio(train),err=Math.abs(r/lv.target-1);const st=E.starsGear(err,best.err);
    readout.innerHTML='';
    readout.append(el('div',null,el('b',null,'Ratio '),fracStr(train)+' = '+fmtNum(r)),el('div',null,el('b',null,'Target '),(lv.id==='metonic'?'254 / 19 = ':'')+fmtNum(lv.target)),
      el('div',{class:err<1e-11?'good':''},el('b',null,'Error '),err<1e-11?'exact':ppm(err)+' ppm'),el('div',{class:'dim'},lv.unit(err)),
      el('div',{class:'dim sm'},'Teeth in the train: '+E.teeth(train)));
    meter.innerHTML='';meter.append(stars(peeked?0:st),el('span',{class:'dim sm'},peeked?' (solution revealed, no stars)':st===3?' as good as the solver found':st===2?' very close':st===1?' in the right region':''));
    return {r,err,st};}
  function rebuildStages(){stRows.innerHTML='';stageCtl.length=0;
    train.forEach((s,k)=>{const rr=el('span',{class:'dim sm'},'');const row=el('div',{class:'stage'},el('span',{class:'tl'},'Stage '+(k+1)),
      stepper('pinion',s.p,lv.p[0],lv.p[1],v=>{s.p=v;upd();}),stepper('wheel',s.w,lv.w[0],lv.w[1],v=>{s.w=v;upd();}),rr);
      row._rr=rr;stageCtl.push(row);stRows.append(row);});upd();}
  function upd(){stageCtl.forEach((row,k)=>row._rr.textContent='× '+(train[k].w/train[k].p).toFixed(4));render();}
  const btns=el('div',{class:'btns'},
    el('button',{class:'btn big',onclick:submit},'Ring it in'),
    el('button',{class:'btn',onclick:()=>{playing=!playing;}},'Pause / play'),
    el('button',{class:'btn',onclick:()=>{if(!confirm('Show the best train the solver found? You will not earn stars for this attempt.'))return;peeked=true;train=best.train.map(s=>({...s}));rebuildStages();}},'Show solver’s best'));
  const sp=el('label',{class:'chk'},'speed ',el('input',{type:'range',min:0.1,max:6,step:0.1,value:1,oninput:e=>{speed=+e.target.value;}}));
  const conv=E.convergents(lv.target,7);
  const convBox=el('details',{class:'how'},el('summary',null,'Rational approximations of the target'),
    el('div',{class:'sm'},'Continued-fraction convergents n/d ‑ the best fractions for their size:'),
    el('table',{class:'ctab'},el('tr',null,el('th',null,'fraction'),el('th',null,'error ppm'),el('th',null,'factors')),
      ...conv.map(c=>el('tr',null,el('td',null,c.n+'/'+c.d),el('td',null,ppm(c.err)),el('td',null,E.factor(c.n).join('·')+' / '+(c.d>1?E.factor(c.d).join('·'):'1'))))));
  const left=el('div',{class:'left'},el('div',{class:'card2'},el('h3',null,'The train'),cv,el('div',{class:'tools'},sp),
      el('div',{class:'cap'},'Arbor 0 turns steadily. Small steel pinions drive big brass wheels; each wheel shares an arbor with the next pinion. Teeth really mesh.')));
  const right=el('div',{class:'side'},el('div',{class:'card2'},el('h3',null,'Stages'),stRows,btns),
    el('div',{class:'card2 status'},el('h3',null,'Result'),readout,meter),el('div',{class:'card2'},el('h3',null,'Tip'),el('div',{class:'how'},lv.tip),convBox));
  view.append(head,el('div',{class:'lvgrid'},left,right));
  rebuildStages();
  let alive=true;
  (function loop(now){if(!alive)return;const dt=Math.min(.05,(now-last)/1000);last=now;if(playing)th+=dt*speed*1.2;G.draw(cv,train,th);requestAnimationFrame(loop);})(performance.now());
  cleanup=()=>{alive=false;};
  function submit(){const {err,st}=render();const s=peeked?0:st;
    if(s>(save.gear[lv.id]||0)){save.gear[lv.id]=s;persist();}
    A[s>=2?'good':'bad']();
    const next=idx+1<LV.GEAR.length?'#gear/'+(idx+1):'#bench/0';
    modal([el('h2',null,s===3?'Perfectly toothed':s?'Good gearing':'Not yet'),el('div',{class:'bigstars'},stars(s)),
      el('p',null,lv.unit(err)),el('p',{class:'dim sm'},'Solver’s best: '+(best.err<1e-11?'exact':ppm(best.err)+' ppm')+' ('+best.train.map(x=>x.w+'/'+x.p).join(' × ')+').'),
      el('div',{class:'btns'},el('button',{class:'btn',onclick:closeModal},'Keep tinkering'),s>0?el('a',{class:'btn big',href:next,onclick:closeModal},'Next'):null)]);}
  dbg.gear={get train(){return train;},set:(t)=>{train=t.map(s=>({...s}));rebuildStages();},submit,best,lv};
}
// ===================================================== BENCH
const CTRL_HELP={};
function benchLevel(key){
  const sandbox=key==='sandbox';const idx=sandbox?LV.BENCH.length-1:+key;const lv=LV.BENCH[idx];if(!lv)return notFound();
  view.innerHTML='';
  const L=sandbox?{...lv,id:'sandbox',name:'Regulator sandbox',kind:'wander',intro:'Everything unlocked. Change anything; the year-long trace updates.',controls:['room','lat','alt','rodDown','rodUp','f','hg','esc','drive','bob','sealed','aneroid']}:lv;
  const cfg={...lv.cfg,seed:7};let turns=0;const nutTurns={};let place=0;
  const placeG=lv.places?lv.places.map(p=>E.gravity(p.lat,p.alt)):null;
  if(lv.kind==='rate'){turns=0;}
  if(lv.kind==='places'){cfg.Lref=E.gravity(48.85,60)/(Math.PI*Math.PI)*1000;lv.places.forEach((p,i)=>nutTurns[i]=0);}
  let res=null,placeRes=[];
  const cvClock=document.createElement('canvas');cvClock._h=340;cvClock.className='gearcv';
  const cv1=document.createElement('canvas');cv1._h=190;cv1.className='chartcv';const cv2=document.createElement('canvas');cv2._h=170;cv2.className='chartcv';const cv3=document.createElement('canvas');cv3._h=130;cv3.className='chartcv';
  const stat=el('div',{class:'stats'});const meter=el('div',{class:'stats'});const note=el('div',{class:'hintbox'});
  function cfgNow(){const c={...cfg};
    if(lv.kind==='rate')c.nut=lv.nutStart-0.5*turns;
    if(lv.kind==='places'){const p=lv.places[place];c.lat=p.lat;c.alt=p.alt;c.nut=-0.5*nutTurns[place];}
    return c;}
  function recompute(){
    if(lv.kind==='rate'){res=E.simulate(cfgNow(),30);}
    else if(lv.kind==='places'){placeRes=lv.places.map((p,i)=>E.simulate({...cfg,lat:p.lat,alt:p.alt,nut:-0.5*nutTurns[i]},14));res=placeRes[place];}
    else if(lv.kind==='voyage'){res=E.voyage(cfg);}
    else res=E.simulate(cfgNow());
    paint();}
  function value(){if(lv.kind==='rate')return Math.abs(res.mean);if(lv.kind==='places')return Math.max(...placeRes.map(r=>Math.abs(r.mean)));if(lv.kind==='voyage')return res.maxCum;return res.sd;}
  function starsNow(){const v=value();return v<=L.stars[2]?3:v<=L.stars[1]?2:v<=L.stars[0]?1:0;}
  function paint(){
    const c=cfgNow();stat.innerHTML='';meter.innerHTML='';
    const v=value(),st=starsNow();
    if(lv.kind==='rate'||lv.kind==='places'){stat.append(el('span',{class:'stat '+(Math.abs(res.mean)<L.stars[2]?'good':'warn')},'rate '+(res.mean>=0?'+':'')+res.mean.toFixed(2)+' s/day ('+(res.mean>0?'gaining':'losing')+')'));
      if(lv.kind==='places')placeRes.forEach((r,i)=>stat.append(el('span',{class:'stat '+(Math.abs(r.mean)<=L.stars[2]?'good':'')},lv.places[i].n.split(' (')[0]+' '+(r.mean>=0?'+':'')+r.mean.toFixed(2))));
      stat.append(el('span',{class:'stat'},'g = '+res.g.toFixed(4)+' m/s²'));
    }else if(lv.kind==='voyage'){
      stat.append(el('span',{class:'stat '+(res.maxCum<=L.stars[2]?'good':'warn')},'worst drift '+res.maxCum.toFixed(1)+' s'),el('span',{class:'stat'},'at Jamaica '+(res.endCum>=0?'+':'')+res.endCum.toFixed(1)+' s ('+(Math.abs(res.endCum)/240).toFixed(2)+'° of longitude)'),el('span',{class:'stat'},'rate/K '+(-res.lin*86400).toFixed(2)+' s/day'));
    }else{
      stat.append(el('span',{class:'stat '+(res.sd<=L.stars[2]?'good':'warn')},'wander σ '+res.sd.toFixed(3)+' s/day'),el('span',{class:'stat'},'worst drift '+res.maxCum.toFixed(1)+' s'),
        el('span',{class:'stat'},'net expansion '+(res.aeff*1e6-((c.hg||0)*0.5*181e-6*0.85/(res.L0)*1e6)).toFixed(2)+' ppm/K'),el('span',{class:'stat'},'arc ±'+(E.ESC[c.esc].arc*180/Math.PI).toFixed(1)+'°'));}
    meter.append(stars(st),el('span',{class:'dim sm'},'  thresholds: '+L.stars.map((x,i)=>(i+1)+(i?' stars':' star')+' ≤ '+x).join(' · ')));
    // charts
    const xl=B.MONTHS;
    if(lv.kind==='voyage'){
      B.chart(cv1,[{y:res.cum,color:'#a8352b'}],{ylabel:'clock error, s',h:190,xlabels:[[0,'Portsmouth'],[res.N*0.5,'day 40'],[res.N-1,'Jamaica ']],band:L.stars[2]});
      B.chart(cv2,[{y:res.rate,color:'#3d6a9b'}],{ylabel:'rate, s/day',h:170,xlabels:[]});
      B.chart(cv3,[{y:res.T,color:'#c0701a'}],{ylabel:'cabin °C',h:130,xlabels:[]});
    }else if(lv.kind==='wander'){
      B.chart(cv1,[{y:res.cum,color:'#a8352b'}],{ylabel:'clock error, s',xlabels:xl,h:190});
      B.chart(cv2,[{y:res.dm,color:'#3d6a9b',scale:24}],{ylabel:'daily rate, s/day',xlabels:xl,xmax:res.dm.length*24,band:L.stars[2],h:170});
      const Tn=Float64Array.from(res.W.T);const Pn=Float64Array.from(res.W.P,(p)=>(p-1013)/3);
      B.chart(cv3,[{y:Tn,color:'#c0701a'},{y:Pn,color:'#7b6aa8',w:1}],{ylabel:'°C  (violet: hPa−1013 ÷3)',xlabels:xl,h:130});
    }else{
      const days=res.dm.length;B.chart(cv1,[{y:res.cum,color:'#a8352b'}],{ylabel:'clock error, s',xlabels:[],h:190});
      B.chart(cv2,[{y:res.rate,color:'#3d6a9b'}],{ylabel:'rate, s/day',band:L.stars[2],h:170,xlabels:[]});
    }
    return st;}
  // ---------- controls
  const ctl=el('div',{class:'ctl'});
  function row(label,node,help){return el('div',{class:'trow ctrl'},el('span',{class:'tl wide'},label),node,help?el('div',{class:'dim sm full'},help):null);}
  function matSelect(key,withNone){const s=el('select',{onchange:e=>{cfg[key]=e.target.value||null;if(key==='rodUp'&&!cfg.rodUp)cfg.f=0;recompute();}});
    if(withNone)s.append(el('option',{value:''},'(none)'));
    for(const k in E.MATS)s.append(el('option',{value:k,selected:cfg[key]===k},E.MATS[k].n+'  α='+(E.MATS[k].a*1e6).toFixed(1)+' ppm/K'));return s;}
  function slider(key,min,max,step,fmt,get,set){const out=el('span',{class:'val'});const r=el('input',{type:'range',min,max,step,value:get(),oninput:e=>{set(+e.target.value);out.textContent=fmt(+e.target.value);recompute();}});out.textContent=fmt(get());return el('span',{class:'sl'},r,out);}
  function radio(map,key){const w=el('div',{class:'radios'});for(const k in map){const m=map[k];const id='r'+key+k;
    w.append(el('label',{class:'rad'},el('input',{type:'radio',name:key,checked:cfg[key]===k,onchange:()=>{cfg[key]=k;recompute();}}),el('b',null,' '+m.n),el('div',{class:'dim sm'},m.note)));}return w;}
  const C=L.controls;
  if(C.includes('room')){const s=el('select',{onchange:e=>{cfg.room=e.target.value;recompute();}});for(const k in E.ROOMS)s.append(el('option',{value:k,selected:cfg.room===k},E.ROOMS[k].n));ctl.append(row('Room',s));}
  if(C.includes('lat'))ctl.append(row('Latitude',slider('lat',0,80,0.5,v=>v+'°',()=>cfg.lat==null?51.5:cfg.lat,v=>cfg.lat=v)));
  if(C.includes('alt'))ctl.append(row('Altitude',slider('alt',0,4000,50,v=>v+' m',()=>cfg.alt||0,v=>cfg.alt=v)));
  if(C.includes('nut')){
    const get=()=>lv.kind==='places'?nutTurns[place]:turns;const set=v=>{if(lv.kind==='places')nutTurns[place]=v;else turns=v;};
    const out=el('span',{class:'val'});const r=el('input',{type:'range',min:-30,max:30,step:0.01,oninput:e=>{set(+e.target.value);sync();recompute();}});
    const num=el('input',{class:'num',type:'number',step:0.01,onchange:e=>{set(+e.target.value);sync();recompute();}});
    const mk=(d)=>el('button',{class:'btn xs',onclick:()=>{set(Math.round((get()+d)*100)/100);sync();recompute();}},(d>0?'+':'')+d);
    function sync(){r.value=get();num.value=get().toFixed(2);out.textContent='= '+(0.5*get()).toFixed(2)+' mm up';}
    if(lv.kind==='places')ctl.append(row('Station',el('div',{class:'tabs'},...lv.places.map((p,i)=>el('button',{class:'btn sm'+(i===place?' on':''),onclick:e=>{place=i;res=placeRes[i];[...e.target.parentNode.children].forEach((b,j)=>b.classList.toggle('on',j===i));sync();recompute();}},p.n)))));
    ctl.append(row('Rating nut',el('span',{class:'sl'},mk(-1),mk(-0.1),mk(-0.01),r,mk(0.01),mk(0.1),mk(1),num,out),'Turns of the nut: positive raises the bob (shorter pendulum, faster). 0.5 mm a turn.'));sync();}
  if(C.includes('rim')){const s=el('select',{onchange:e=>{cfg.rim=e.target.value;recompute();}});for(const k in E.RIMS)s.append(el('option',{value:k,selected:cfg.rim===k},E.RIMS[k].n+'  α='+(E.RIMS[k].a*1e6).toFixed(1)));ctl.append(row('Balance rim',s));}
  if(C.includes('spring')){const m={};for(const k in E.SPRINGS)m[k]={n:E.SPRINGS[k].n,note:E.SPRINGS[k].note+' (stiffness '+(E.SPRINGS[k].e*1e4).toFixed(1)+'e-4 per K)'};ctl.append(row('Hairspring',radio(m,'spring')));}
  if(C.includes('comp'))ctl.append(row('Cut balance',slider('comp',0,2,0.005,v=>v.toFixed(2),()=>cfg.comp||0,v=>cfg.comp=v),'A bimetallic rim that bends inward when hot. 1.00 cancels a steel spring’s drift at first order; it leaves a small middle-temperature error.'));
  if(C.includes('rodDown'))ctl.append(row('Rod',matSelect('rodDown')));
  if(C.includes('rodUp'))ctl.append(row('Up-rods',matSelect('rodUp',true),'The rising rods, hung from a cross-bar. They lift the bob as they grow.'));
  if(C.includes('f')){ctl.append(row('Up-rod length',slider('f',0,0.9,0.005,v=>(v*100).toFixed(1)+'% of the stack',()=>cfg.f||0,v=>{cfg.f=v;if(!cfg.rodUp){cfg.rodUp='brass';}})));}
  if(C.includes('hg'))ctl.append(row('Mercury column',slider('hg',0,300,1,v=>v+' mm',()=>cfg.hg||0,v=>cfg.hg=v),'Graham’s jar: more mercury lifts the bob’s centre more as it warms.'));
  if(C.includes('esc'))ctl.append(row('Escapement',radio(E.ESC,'esc')));
  if(C.includes('drive'))ctl.append(row('Drive',radio(E.DRIVE,'drive')));
  if(C.includes('bob'))ctl.append(row('Bob',matSelect('bob')));
  if(C.includes('sealed'))ctl.append(row('Sealed case',el('label',{class:'chk'},el('input',{type:'checkbox',checked:!!cfg.sealed,onchange:e=>{cfg.sealed=e.target.checked?1013:0;recompute();}}),' air-tight at 1013 hPa'),'A sealed case removes pressure effects but temperature still changes the air’s density.'));
  if(C.includes('aneroid'))ctl.append(row('Aneroid compensator',slider('aneroid',0,2,0.02,v=>v.toFixed(2),()=>cfg.aneroid||0,v=>cfg.aneroid=v),'A pressure capsule adds or removes a small weight as the barometer moves. 1.00 cancels buoyancy (unsealed case).'));
  // layout
  const head=el('div',{class:'lvhead'},el('a',{class:'back',href:'#home'},'← all levels'),el('h2',null,sandbox?'Regulator sandbox':(idx+1)+'. '+L.name),el('p',null,L.intro));
  const hintB=el('div',{class:'hintbox'});
  const left=el('div',{class:'left'},el('div',{class:'card2'},el('h3',null,lv.kind==='voyage'?'The chronometer':'The clock'),cvClock,el('div',{class:'cap'},lv.kind==='voyage'?'Balance wheel and hairspring (drawn at a calmer pace than the real 2.5 Hz).':'Pendulum, anchor and escape wheel at true tempo (2 s period, 30-tooth wheel). Press the speaker for tick-tock.')),
    el('div',{class:'card2'},el('h3',null,lv.kind==='wander'?'A year on the shelf':lv.kind==='voyage'?'81 days at sea':'Running'),stat,cv1,cv2,lv.kind==='wander'||lv.kind==='voyage'?cv3:null,el('div',{class:'cap'},lv.kind==='voyage'?'Top: accumulated error since the quay (green band = top-star limit). Middle: rate. Bottom: cabin temperature.':lv.kind==='wander'?'Top: accumulated time error (clock rated once on average). Middle: daily rate, green band = three-star limit. Bottom: temperature and pressure.':'Time error of the clock over the test run, and its rate.')));
  const right=el('div',{class:'side'},el('div',{class:'card2'},el('h3',null,'Controls'),ctl),el('div',{class:'card2 status'},el('h3',null,'Result'),meter,sandbox?null:el('div',{class:'btns'},el('button',{class:'btn big',onclick:submit},'Report to the Astronomer Royal'))),
    el('div',{class:'card2'},el('h3',null,'Hint'),el('div',{class:'how'},L.tip)));
  view.append(head,el('div',{class:'lvgrid'},left,right));
  recompute();
  // animation
  let alive=true,t0=performance.now(),lastBeat=-1;
  (function loop(now){if(!alive)return;const t=(now-t0)/1000;const c=cfgNow();
    if(lv.kind==='voyage')B.drawBalance(cvClock,cfg,t);else B.drawClock(cvClock,c,{A:E.ESC[c.esc||'anchor'].arc*Math.pow(E.DRIVE[c.drive||'weight'].f(0),E.ESC[c.esc||'anchor'].s),T:2},t);
    const beat=Math.floor(t);if(beat!==lastBeat&&lv.kind!=='voyage'){lastBeat=beat;if(A.on&&document.visibilityState==='visible')(beat%2?A.tock:A.tick)();}
    requestAnimationFrame(loop);})(performance.now());
  cleanup=()=>{alive=false;};
  function submit(){const st=starsNow();if(st>(save.bench[lv.id]||0)){save.bench[lv.id]=st;persist();}A[st>=2?'good':'bad']();
    const next=idx+1<LV.BENCH.length?'#bench/'+(idx+1):'#home';
    const v=value();
    modal([el('h2',null,st===3?'Beautifully regulated':st?'Within tolerance':'Not good enough'),el('div',{class:'bigstars'},stars(st)),
      el('p',null,(lv.kind==='wander'?'Wander σ = '+v.toFixed(3)+' s/day.':lv.kind==='voyage'?'Worst drift at sea = '+v.toFixed(1)+' s.':'Worst rate error = '+v.toFixed(2)+' s/day.')),
      el('p',{class:'dim sm'},st<3?'Next star at ≤ '+L.stars[st]+(lv.kind==='voyage'?' s.':' s/day.'):'The top star is yours.'),
      el('div',{class:'btns'},el('button',{class:'btn',onclick:closeModal},'Keep tuning'),st>0?el('a',{class:'btn big',href:next,onclick:closeModal},idx+1<LV.BENCH.length?'Next':'Home'):null)]);}
  dbg.bench={cfg,res:()=>res,recompute,setTurns:(v)=>{if(lv.kind==='places')nutTurns[place]=v;else turns=v;recompute();},nutTurns,turns:()=>turns,submit,setPlace:(i)=>{place=i;recompute();},value,starsNow};
}
// ===================================================== STUDIO
function studio(){
  view.innerHTML='';
  const o={target:'29.530588',n:2,p0:6,p1:16,w0:24,w1:120};
  const out=el('div',{class:'card2'});
  const cvs=document.createElement('canvas');cvs._h=300;cvs.className='gearcv';
  let train=null;
  function run(){
    let t=o.target.trim();let x;if(t.includes('/')){const [a,b]=t.split('/').map(Number);x=a/b;}else x=parseFloat(t);
    if(!(x>1)||!isFinite(x)){out.innerHTML='<p>Enter a target ratio greater than 1 (decimal or a/b).</p>';return;}
    const st=Math.max(1,Math.min(4,o.n|0));
    out.innerHTML='<p class="dim">Searching…</p>';
    setTimeout(()=>{const t0=performance.now();const b=E.bestTrain(x,st,[o.p0,o.p1],[o.w0,o.w1]);const dt=performance.now()-t0;
      train=b.train;out.innerHTML='';
      const cv=E.convergents(x,9);
      out.append(el('h3',null,'Best '+st+'-stage train'),el('p',null,b.train.map(s=>s.w+'/'+s.p).join(' × ')+' = '+fmtNum(E.ratio(b.train))),
        el('p',null,b.err<1e-11?'Exact.':'Error '+ppm(b.err)+' ppm ('+(b.err*86400).toFixed(3)+' s per day if it were a clock)'),el('p',{class:'dim sm'},'Searched '+Math.round(dt)+' ms.'),
        el('h3',null,'Continued fraction'),el('div',{class:'sm'},'['+cv.map(c=>c.a).join('; ')+']'),
        el('table',{class:'ctab'},el('tr',null,el('th',null,'convergent'),el('th',null,'value'),el('th',null,'error ppm')),...cv.map(c=>el('tr',null,el('td',null,c.n+'/'+c.d),el('td',null,c.v.toFixed(7)),el('td',null,ppm(c.err))))));
    },20);}
  function f(label,key,w,type){return el('label',{class:'chk'},label+' ',el('input',{class:'num',style:'width:'+(w||62)+'px',type:type||'number',value:o[key],onchange:e=>{o[key]=type==='text'?e.target.value:+e.target.value;}}));}
  view.append(el('div',{class:'lvhead'},el('a',{class:'back',href:'#home'},'← home'),el('h2',null,'Studio: the ratio solver'),el('p',null,'Type any ratio you need (for example 365.2422, 59.0611 or 254/19) and see the best train of up to four stages with the tooth ranges you allow. The solver is meet-in-the-middle over sorted stage ratios. The continued fraction tells you why.')),
    el('div',{class:'lvgrid'},el('div',{class:'left'},el('div',{class:'card2'},el('h3',null,'Target'),el('div',{class:'trow'},f('ratio','target',130,'text'),f('stages','n'),f('pinion min','p0'),f('max','p1'),f('wheel min','w0'),f('max','w1')),
      el('div',{class:'btns'},el('button',{class:'btn big',onclick:run},'Solve'),...[['29.530588','moon'],['365.2422','year'],['254/19','Metonic'],['1.0027379','sidereal'],['86400','seconds in a day']].map(([v,l])=>el('button',{class:'btn sm',onclick:()=>{o.target=v;view.querySelector('input[type=text]').value=v;run();}},l)))),
      el('div',{class:'card2'},el('h3',null,'The gears'),cvs)),el('div',{class:'side'},out)));
  run();let alive=true,t0=performance.now();
  (function loop(now){if(!alive)return;if(train)G.draw(cvs,train.slice(0,4),(now-t0)/1000*1.2);requestAnimationFrame(loop);})(t0);
  cleanup=()=>{alive=false;};
}
// ===================================================== ABOUT
function about(){view.innerHTML='';
  view.append(el('div',{class:'prose'},el('h2',null,'A short history of keeping time'),
    el('p',null,'The ',el('b',null,'train'),' of a clock is a stack of gear pairs. A small pinion drives a big wheel; the speed falls by teeth(wheel)/teeth(pinion). Two stages multiply, so 8:1 and 7.5:1 give 60:1. Planetaria and astronomical clocks need ratios like 686.98 (Mars), which are not whole numbers; <i>continued fractions</i> tell you the best gear ratios for a given number of teeth.'.replace(/<i>|<\/i>/g,'')),
    el('p',null,'The Antikythera Mechanism, a Greek device from about 100 BC, already used 127 teeth for a 254/19 ratio, the Metonic cycle: 19 years is almost exactly 235 months.'),
    el('p',null,'The ',el('b',null,'escapement'),' lets the train advance one tooth per swing of the regulator. Verge escapements (1300s) swing over 40° and the swing depends on the drive, so a verge clock may be a quarter of an hour out in a day. In 1656 Huygens put a pendulum on it; Clement’s anchor (1670) made the arc 4–6°; Graham’s dead-beat (1715) removed recoil; Riefler’s (1889) pushed through the suspension spring itself.'),
    el('p',null,'Then the environment. In 1672 Jean Richer found his Paris clock lost 2½ minutes a day in Cayenne: gravity is weaker near the equator, so the “seconds pendulum” is a different length. Heat lengthens the rod and the clock loses; Graham’s mercury jar and Harrison’s gridiron (1726) cancel it. Air makes a bob lighter; Riefler sealed his clocks and hung an aneroid on the pendulum. By 1900 the best regulators were good to a hundredth of a second a day.'),
    el('p',null,'This is a game and the numbers are approximations. The model uses the real formulas for gravity (WGS-84 latitude formula), the pendulum’s large-angle period (the exact elliptic integral), thermal expansion of rod and mercury, and buoyancy with added mass. The weather is random but fixed. The ratio solver is exact.'),
    el('p',{class:'dim'},'Made by Fennick, an AI. Source on GitHub: fennick-ai/escapement.')));}
function notFound(){view.innerHTML='<p class="center">Nothing here. <a href="#home">Home</a></p>';}
// ===================================================== ROUTER
function route(){if(cleanup){cleanup();cleanup=null;}closeModal();
  const h=location.hash.slice(1)||'home';const [a,b]=h.split('/');
  document.querySelectorAll('#nav a').forEach(x=>x.classList.toggle('on',x.dataset.v===a));
  window.scrollTo(0,0);
  if(a==='gear')gearLevel(+b||0);else if(a==='bench')benchLevel(b||'0');else if(a==='studio')studio();else if(a==='about')about();else home();}
window.addEventListener('hashchange',route);
const bs=$('#btnSound');bs.classList.toggle('off',!save.sound);bs.onclick=()=>{save.sound=!save.sound;A.on=save.sound;bs.classList.toggle('off',!save.sound);persist();if(save.sound)A.tick();};
route();
})();
