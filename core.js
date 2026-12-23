// Escapement core: gear-train maths, solver, pendulum/regulator physics. Works in browser and node.
(function(root){
'use strict';
const E={};
// ---------- gear trains ----------
// a train is [{p,w},...]: pinion p drives wheel w; reduction = prod(w/p)
E.ratio=function(tr){let r=1;for(const s of tr)r*=s.w/s.p;return r;};
E.relErr=function(tr,target){return Math.abs(E.ratio(tr)/target-1);};
E.teeth=function(tr){let t=0;for(const s of tr)t+=s.p+s.w;return t;};
E.gcd=function(a,b){while(b){[a,b]=[b,a%b];}return a;};
// continued fraction convergents of x
E.convergents=function(x,n){n=n||10;const out=[];let h1=1,h0=0,k1=0,k0=1,y=x;
  for(let i=0;i<n;i++){const a=Math.floor(y);const h=a*h1+h0,k=a*k1+k0;out.push({a,n:h,d:k,v:h/k,err:Math.abs(h/k/x-1)});
    h0=h1;h1=h;k0=k1;k1=k;const f=y-a;if(f<1e-12)break;y=1/f;}
  return out;};
// factor integer into primes
E.factor=function(n){const f=[];for(let p=2;p*p<=n;p++)while(n%p===0){f.push(p);n/=p;}if(n>1)f.push(n);return f;};
// candidate stage ratios
E.stageList=function(pr,wr){const m=new Map();
  for(let p=pr[0];p<=pr[1];p++)for(let w=wr[0];w<=wr[1];w++){const r=w/p;const key=Math.round(r*1e9);
    const o=m.get(key);if(!o||p+w<o.p+o.w)m.set(key,{r,p,w});}
  return [...m.values()].sort((a,b)=>a.r-b.r);};
function lower(R,x){let lo=0,hi=R.length;while(lo<hi){const m=(lo+hi)>>1;if(R[m].r<x)lo=m+1;else hi=m;}return lo;}
// best train of exactly n stages (n<=3) for target; returns {train,err}
E.bestTrain=function(target,n,pr,wr){
  const R=E.stageList(pr,wr);let best=null;
  function consider(tr){const e=E.relErr(tr,target);const t=E.teeth(tr);
    if(!best||e<best.err-1e-13||(Math.abs(e-best.err)<=1e-13&&t<best.t))best={train:tr.map(s=>({p:s.p,w:s.w})),err:e,t};}
  function nearest(x,cb){const i=lower(R,x);for(let j=Math.max(0,i-2);j<Math.min(R.length,i+2);j++)cb(R[j]);}
  if(n===1){nearest(target,a=>consider([a]));}
  else if(n===2){for(const a of R)nearest(target/a.r,b=>consider([a,b]));}
  else if(n===3){for(const a of R)for(const b of R){if(b.r<a.r)continue;nearest(target/(a.r*b.r),c=>consider([a,b,c]));}}
  else if(n===4){ // meet in the middle over pair products
    const Q=[];for(let i=0;i<R.length;i++)for(let j=i;j<R.length;j++)Q.push({r:R[i].r*R[j].r,a:R[i],b:R[j]});
    Q.sort((x,y)=>x.r-y.r);
    for(const q of Q){const x=target/q.r;let lo=0,hi=Q.length;while(lo<hi){const m=(lo+hi)>>1;if(Q[m].r<x)lo=m+1;else hi=m;}
      for(let j=Math.max(0,lo-1);j<Math.min(Q.length,lo+1);j++)consider([q.a,q.b,Q[j].a,Q[j].b]);}
  }
  return best;};
E.starsGear=function(err,bestErr){if(err<=bestErr*1.0001+1e-11)return 3;if(err<=1e-4||err<=bestErr*30)return 2;if(err<=2e-2)return 1;return 0;};

// ---------- the pendulum ----------
E.G0=9.80665;
E.gravity=function(latDeg,alt){const s=Math.sin(latDeg*Math.PI/180),s2=Math.sin(2*latDeg*Math.PI/180);
  return 9.780327*(1+0.0053024*s*s-0.0000058*s2*s2)-3.086e-6*(alt||0);};
E.L_SECONDS=function(g){return g/(Math.PI*Math.PI);}; // length of a 2-second period pendulum (1 s beat)
// period of a pendulum with amplitude A (rad) relative to small-angle: exact via AGM
E.circFactor=function(A){if(A<1e-9)return 1;const k=Math.sin(A/2);let a=1,b=Math.sqrt(1-k*k);for(let i=0;i<8;i++){const an=(a+b)/2;b=Math.sqrt(a*b);a=an;}return (Math.PI/2)/a;};

// materials: linear expansion coefficient per K (1e-6), density kg/m3
E.MATS={
  steel:{n:'Steel',a:11.5e-6,rho:7850},brass:{n:'Brass',a:18.9e-6,rho:8500},zinc:{n:'Zinc',a:29.7e-6,rho:7100},
  invar:{n:'Invar',a:1.2e-6,rho:8100},deal:{n:'Dry deal (pine)',a:4.0e-6,rho:500},glass:{n:'Glass',a:8.5e-6,rho:2500},
  lead:{n:'Lead',a:28.9e-6,rho:11340},iron:{n:'Cast iron',a:10.5e-6,rho:7200},alu:{n:'Aluminium',a:23.1e-6,rho:2700},
  silica:{n:'Fused silica',a:0.55e-6,rho:2200}
};
E.ESC={
  verge:{n:'Verge (crown wheel)',arc:0.66,s:0.55,noise:6,note:'1650s. Huge swing, so huge circular error.'},
  anchor:{n:'Anchor (recoil)',arc:0.105,s:0.5,noise:0.35,note:'Clement, 1670. Small arc, but the recoil drags on the swing.'},
  deadbeat:{n:'Dead-beat (Graham)',arc:0.052,s:0.32,noise:0.12,note:'Graham, 1715. Dead faces: no recoil, tiny arc.'},
  riefler:{n:'Riefler (suspension-spring impulse)',arc:0.034,s:0.18,noise:0.03,note:'1889. Impulse through the spring; the pendulum swings almost free.'}
};
E.DRIVE={
  weight:{n:'Falling weight',note:'Constant force, until the winding stops the clock.',f:(day)=>1},
  spring:{n:'Plain mainspring',note:'Strong when wound, weak after eight days.',f:(day)=>1-0.42*((day%8)/8)},
  fusee:{n:'Spring + fusée',note:'The cone evens the pull out: Harrison and everybody else used it.',f:(day)=>1-0.04*((day%8)/8)},
  remont:{n:'Remontoire',note:'A tiny spring re-wound every minute: practically constant.',f:(day)=>1-0.003*((day%8)/8)}
};
// seeded RNG
E.rng=function(seed){let s=seed>>>0||1;return function(){s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};};
E.ROOMS={
  cellar:{n:'Cellar',mean:11,seas:1.5,day:0.2,noise:0.4},
  parlour:{n:'Heated parlour',mean:17,seas:3,day:1.5,noise:1},
  shed:{n:'Observatory shed',mean:9,seas:9,day:3.5,noise:2.5},
  workshop:{n:'Unheated workshop',mean:10,seas:8,day:2.5,noise:2}
};
E.weather=function(room,seed,days){days=days||365;const R=E.ROOMS[room]||E.ROOMS.parlour;const rnd=E.rng(seed||7);
  const N=days*24,T=new Float64Array(N),P=new Float64Array(N);let tn=0,pn=0;
  function gauss(){return Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(2*Math.PI*rnd());}
  for(let i=0;i<N;i++){const d=i/24;
    if(i%24===0){tn=0.9*tn+0.45*gauss();}
    pn=0.992*pn+0.9*gauss();
    T[i]=R.mean+R.seas*Math.sin(2*Math.PI*(d-110)/365)+R.day*Math.sin(2*Math.PI*((i%24)-9)/24)+R.noise*tn;
    P[i]=1013+pn;}
  return {T,P,N};};
// ---------- the regulator model ----------
// cfg: lat, alt, nut (mm, positive lengthens), rodDown, rodUp, f (up-rod fraction), hg (mercury column, mm), esc, drive,
//      bob (material key), sealed (hPa or 0), aneroid (0..2), room, autoRate, seed
E.simulate=function(cfg,days){days=days||365;const W=E.weather(cfg.room||'parlour',cfg.seed||7,days);const N=W.N;
  const g=E.gravity(cfg.lat==null?51.48:cfg.lat,cfg.alt||0);const L0=E.L_SECONDS(g)*1000; // mm for a perfect 2 s pendulum
  const down=E.MATS[cfg.rodDown||'steel'],up=cfg.rodUp?E.MATS[cfg.rodUp]:null;const f=up?(cfg.f||0):0;
  const aeff=up?(down.a-f*up.a)/(1-f):down.a;
  const mu=0.85,beta=181e-6;
  const esc=E.ESC[cfg.esc||'anchor'],dr=E.DRIVE[cfg.drive||'weight'];
  const bob=E.MATS[cfg.bob||'brass'];const rnd=E.rng((cfg.seed||7)*31+5);
  const Tref=12,Pref=1013;
  function gauss(){return Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(2*Math.PI*rnd());}
  const rate=new Float64Array(N),amp=new Float64Array(N);let dayNoise=0;
  const k=0.6;
  for(let i=0;i<N;i++){const T=W.T[i],dT=T-Tref;
    if(i%24===0)dayNoise=gauss()*esc.noise;
    // effective length
    let L=((cfg.Lref||L0)+(cfg.nut||0))*(1+aeff*dT);
    L-=(cfg.hg||0)*0.5*beta*mu*dT;
    const A=esc.arc*Math.pow(dr.f(i/24),esc.s);
    amp[i]=A;
    // air
    let airF;
    const rhoA=(cfg.sealed?cfg.sealed:W.P[i])*100/(287.05*(T+273.15));
    const rhoRef=(cfg.sealed?cfg.sealed:Pref)*100/(287.05*(Tref+273.15));
    if(cfg.sealed){airF=(1+k)/2*(rhoA-rhoRef)/bob.rho;}
    else{airF=(1+k)/2*(rhoA-rhoRef)/bob.rho*(1-(cfg.aneroid||0));}
    const Tp=Math.sqrt(L/L0)*E.circFactor(A)/E.circFactor(esc.arc)*(1+airF); // period ratio vs nominal
    rate[i]=86400*(1/Tp-1)+dayNoise;}
  // rate series, hourly, s/day. Mean and wander
  let m=0;for(let i=0;i<N;i++)m+=rate[i];m/=N;
  let v=0,mx=0;for(let i=0;i<N;i++){const d=rate[i]-m;v+=d*d;if(Math.abs(d)>mx)mx=Math.abs(d);}
  const sd=Math.sqrt(v/N);
  // cumulative error (s) with optional auto-rating
  const cum=new Float64Array(N);let c=0;const off=cfg.autoRate?m:0;
  for(let i=0;i<N;i++){c+=(rate[i]-off)/24;cum[i]=c;}
  // daily means
  const dm=new Float64Array(N/24);for(let d=0;d<N/24;d++){let s=0;for(let h=0;h<24;h++)s+=rate[d*24+h];dm[d]=s/24-off;}
  let maxDay=0;for(const x of dm)if(Math.abs(x)>maxDay)maxDay=Math.abs(x);
  return {rate,amp,cum,dm,mean:m,sd,maxDev:mx,maxDay,aeff,L0,g,W,days,cumEnd:cum[N-1],maxCum:cum.reduce((a,b)=>Math.max(a,Math.abs(b)),0)};
};
E.cumMaxOf=function(res){return res.maxCum;};

// ---------- the chronometer (balance wheel and hairspring) ----------
E.SPRINGS={
  steel:{n:'Blued steel',e:-2.4e-4,a:11.5e-6,note:'Cheap, but weakens 0.024% per degree.'},
  gold:{n:'Gold alloy (Earnshaw)',e:-4.0e-4,a:14e-6,note:'Soft: even worse in the heat.'},
  glass:{n:'Glass (Arnold)',e:-1.5e-4,a:8e-6,note:'Brittle, steady.'},
  palladium:{n:'Palladium alloy',e:-1.1e-4,a:11.8e-6,note:'Dennison and Frodsham tried it.'},
  elinvar:{n:'Elinvar (1920)',e:-0.2e-4,a:7e-6,note:'Guillaume’s nickel steel: its stiffness hardly changes with heat.'}
};
E.RIMS={brass:{n:'Brass rim',a:18.9e-6},steel:{n:'Steel rim',a:11.5e-6},alu:{n:'Aluminium rim',a:23.1e-6},invar:{n:'Invar rim',a:1.2e-6}};
// 81-day voyage Portsmouth to Jamaica; rated at 10 C on the quay. cfg: rim, spring, comp (cut-balance units; 1 cancels a steel spring)
E.voyage=function(cfg,days){days=days||81;const N=days*24;const sp=E.SPRINGS[cfg.spring||'steel'],rim=E.RIMS[cfg.rim||'brass'];const rnd=E.rng(cfg.seed||11);
  function gauss(){return Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(2*Math.PI*rnd());}
  const T=new Float64Array(N),rate=new Float64Array(N),cum=new Float64Array(N);const T0=10;let tn=0,c=0,mx=0;
  const kap=1.2e-4,comp=cfg.comp||0;
  for(let i=0;i<N;i++){const d=i/24;if(i%24===0)tn=0.85*tn+0.5*gauss();
    T[i]=T0+17*(1-Math.exp(-d/18))+1.2*Math.sin(2*Math.PI*((i%24)-10)/24)+tn;
    const dt=T[i]-T0;
    const lin=rim.a-0.5*(sp.e+3*sp.a)-kap*comp;
    const quad=5.8e-9*comp;
    const lin0=0; // rated at T0
    const rel=lin*dt+quad*dt*dt;
    rate[i]=-86400*rel; // slow when the period lengthens
    c+=rate[i]/24;cum[i]=c;if(Math.abs(c)>mx)mx=Math.abs(c);}
  return {T,rate,cum,maxCum:mx,endCum:c,N,days,lin:rim.a-0.5*(sp.e+3*sp.a)-kap*comp};};
root.ESC_CORE=E;if(typeof module!=='undefined')module.exports=E;
})(typeof window!=='undefined'?window:globalThis);
