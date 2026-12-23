// Regulator bench renderers: clock case with anchor escapement, error charts.
(function(root){
const TAU=Math.PI*2;
const E=root.ESC_CORE;
const MATCOL={steel:'#8d9aa5',brass:'#d3a53a',zinc:'#a9b0b3',invar:'#b4bcc2',deal:'#d2a56a',glass:'#bfe3e6',lead:'#6d7076',iron:'#4a4d52',alu:'#cfd3d6',silica:'#e9e4d6'};
function setup(cv,Hc){const dpr=devicePixelRatio||1;const W=cv.clientWidth||cv._w||600;Hc=Hc||cv._h||300;
  if(cv.width!==W*dpr||cv.height!==Hc*dpr){cv.width=W*dpr;cv.height=Hc*dpr;cv.style.height=Hc+'px';}
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);return {g,W,H:Hc};}
function ratchetWheel(g,cx,cy,R,n,rot){g.save();g.translate(cx,cy);g.rotate(rot);g.beginPath();
  for(let i=0;i<n;i++){const a=i*TAU/n;const p=TAU/n;
    g.lineTo(R*0.8*Math.cos(a),R*0.8*Math.sin(a));g.lineTo(R*Math.cos(a+p*0.1),R*Math.sin(a+p*0.1));g.lineTo(R*0.8*Math.cos(a+p*0.62),R*0.8*Math.sin(a+p*0.62));}
  g.closePath();const gr=g.createRadialGradient(0,0,0,0,0,R);gr.addColorStop(0,'#f3d98f');gr.addColorStop(1,'#b2862c');g.fillStyle=gr;
  g.fill();g.strokeStyle='#5b3f10';g.lineWidth=1;g.stroke();
  g.beginPath();g.arc(0,0,R*0.6,0,TAU);g.arc(0,0,R*0.15,0,TAU,true);g.fillStyle='#17110c';g.fill('evenodd');
  for(let s=0;s<5;s++){g.save();g.rotate(s*TAU/5);g.fillStyle=gr;g.fillRect(R*0.12,-R*0.04,R*0.52,R*0.08);g.restore();}
  g.restore();}
// clock: pendulum + anchor escapement. t in seconds (real), sim state {A,period}
function drawClock(cv,cfg,state,t){
  const {g,W,H}=setup(cv,cv._h||340);
  g.fillStyle='#17110c';g.fillRect(0,0,W,H);
  const cx=W/2;
  // case
  const cw=Math.min(W-30,330),x0=cx-cw/2;
  g.fillStyle='#2b1d12';g.fillRect(x0,6,cw,H-12);g.strokeStyle='#6b4a2a';g.lineWidth=3;g.strokeRect(x0,6,cw,H-12);
  g.fillStyle='#1a120c';g.fillRect(x0+8,14,cw-16,H-28);
  // escapement
  const ex=cx,ey=62,R=34;const px=ex,py=ey+66;
  const T=state.T||2;const ph=t/T;const beats=ph*2;
  const swing=Math.sin(ph*TAU);
  const dispA=Math.min(0.62,0.12+state.A*1.25);
  const pang=swing*dispA;
  // wheel: 30 teeth, half pitch per beat, step eased near the zero crossings
  const bi=Math.floor(beats+0.0),fr=beats-bi;const ease=Math.min(1,fr/0.16);const e2=ease*ease*(3-2*ease);
  const wrot=(bi+e2)*(TAU/30)/2;
  ratchetWheel(g,ex,ey+10,R,30,wrot-Math.PI/2);
  // anchor
  g.save();g.translate(ex,ey-38);g.rotate(pang*0.35);
  g.strokeStyle='#cfa23a';g.lineWidth=5;g.lineCap='round';g.beginPath();
  g.moveTo(0,0);g.lineTo(-30,34);g.moveTo(0,0);g.lineTo(30,34);g.stroke();
  g.fillStyle='#e8c35c';g.beginPath();g.arc(0,0,4.5,0,TAU);g.fill();
  g.fillStyle='#e8c35c';g.fillRect(-36,32,12,8);g.fillRect(24,32,12,8);
  g.restore();
  // crutch from the anchor arbor down to the rod
  g.strokeStyle='#cfa23a';g.lineWidth=2;g.beginPath();g.moveTo(ex,ey-38);g.lineTo(ex+Math.sin(pang)*26,py+Math.cos(pang)*26);g.stroke();
  const L=H-py-52;
  g.save();g.translate(px,py);g.rotate(pang);
  // rod; gridiron
  const down=cfg.rodDown||'steel';const up=cfg.rodUp,f=cfg.f||0;
  const rodLen=L-34;
  if(up&&f>0){ // gridiron: down rods outer, up rods inner (length f)
    const w=16;g.lineWidth=2.4;
    g.strokeStyle=MATCOL[down]||'#999';g.beginPath();g.moveTo(-w,0);g.lineTo(-w,rodLen*0.85);g.moveTo(w,0);g.lineTo(w,rodLen*0.85);g.moveTo(-w,0);g.lineTo(w,0);g.stroke();
    g.beginPath();g.moveTo(-w,rodLen*0.85);g.lineTo(w,rodLen*0.85);g.stroke();
    g.strokeStyle=MATCOL[up]||'#999';const ul=rodLen*0.85*f;g.beginPath();g.moveTo(-w/2,rodLen*0.85);g.lineTo(-w/2,rodLen*0.85-ul);g.moveTo(w/2,rodLen*0.85);g.lineTo(w/2,rodLen*0.85-ul);g.moveTo(-w/2,rodLen*0.85-ul);g.lineTo(w/2,rodLen*0.85-ul);g.stroke();
    g.strokeStyle=MATCOL[down];g.beginPath();g.moveTo(0,rodLen*0.85-ul);g.lineTo(0,rodLen);g.lineWidth=3;g.stroke();
  }else{g.strokeStyle=MATCOL[down]||'#999';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(0,rodLen);g.stroke();}
  // bob
  const bob=cfg.bob||'brass',br=26;
  g.beginPath();g.ellipse(0,rodLen+4,br,br*0.78,0,0,TAU);g.fillStyle=MATCOL[bob]||'#c9a050';g.fill();g.strokeStyle='#0008';g.lineWidth=1.5;g.stroke();
  if(cfg.hg>0){const hh=Math.min(1,cfg.hg/300);g.fillStyle='#cfd8e0';g.fillRect(-br*0.55,rodLen+4+br*0.5-hh*br*1.2,br*1.1,hh*br*1.2);g.strokeStyle='#445';g.strokeRect(-br*0.55,rodLen+4-br*0.7,br*1.1,br*1.2);}
  g.restore();
  // info
  g.fillStyle='#c8b78f';g.font='12px Georgia';g.textAlign='left';
  g.fillText('arc ±'+(state.A*180/Math.PI).toFixed(1)+'°'+(dispA>state.A*1.2+0.1?' (drawn larger)':''),x0+14,H-18);
  g.textAlign='right';g.fillText(E.ESC[cfg.esc||'anchor'].n.split(' (')[0],x0+cw-14,H-18);
  // sealed case glass
  if(cfg.sealed){g.strokeStyle='#8ac4ff66';g.lineWidth=3;g.strokeRect(x0+4,10,cw-8,H-20);}
  return pang;}

function drawBalance(cv,cfg,t){const {g,W,H}=setup(cv,cv._h||340);g.fillStyle='#17110c';g.fillRect(0,0,W,H);
  const cx=W/2,cy=H/2,R=Math.min(W,H)*0.36;const ang=Math.sin(t*2.2)*1.9;
  g.fillStyle='#2a2016';g.beginPath();g.arc(cx,cy,R*1.25,0,TAU);g.fill();g.strokeStyle='#6b4a2a';g.lineWidth=3;g.stroke();
  // hairspring: spiral whose tightness follows angle
  g.strokeStyle='#8fb4d8';g.lineWidth=1.3;g.beginPath();const turns=11;
  for(let i=0;i<=turns*60;i++){const u=i/(turns*60);const r=R*0.1+u*R*0.62;const th=u*turns*TAU+ang*(1-u)*0.35;const x=cx+r*Math.cos(th),y=cy+r*Math.sin(th);if(i===0)g.moveTo(x,y);else g.lineTo(x,y);}
  g.stroke();
  // balance wheel
  g.save();g.translate(cx,cy);g.rotate(ang);
  const rimc=cfg.rim==='steel'?'#8d9aa5':cfg.rim==='alu'?'#cfd3d6':cfg.rim==='invar'?'#b4bcc2':'#d3a53a';
  g.lineWidth=R*0.12;g.strokeStyle=rimc;
  const comp=cfg.comp||0;
  // cut rim: two arcs with gaps, free ends move inwards with comp
  for(const s of [0,Math.PI]){g.beginPath();g.arc(0,0,R*(0.98-0.04*comp*0),s+0.2,s+Math.PI-0.2);g.stroke();
    const ex=s+Math.PI-0.2;g.fillStyle='#e8c35c';g.beginPath();g.arc(Math.cos(ex)*R*(0.98-0.12*Math.min(2,comp)),Math.sin(ex)*R*(0.98-0.12*Math.min(2,comp)),R*0.08,0,TAU);g.fill();}
  g.strokeStyle='#cfa23a';g.lineWidth=R*0.07;g.beginPath();g.moveTo(-R*0.95,0);g.lineTo(R*0.95,0);g.stroke();
  g.fillStyle='#3a2a1c';g.beginPath();g.arc(0,0,R*0.09,0,TAU);g.fill();g.restore();
  g.fillStyle='#c8b78f';g.font='12px Georgia';g.textAlign='center';g.fillText('balance wheel, '+(E.RIMS[cfg.rim||'brass'].n.toLowerCase())+' · '+E.SPRINGS[cfg.spring||'steel'].n+' · cut balance '+(cfg.comp||0).toFixed(2),cx,H-16);}
// ---------- charts ----------
function niceStep(range,n){const raw=range/n;const p=Math.pow(10,Math.floor(Math.log10(raw)));const f=raw/p;return (f<1.5?1:f<3?2:f<7?5:10)*p;}
function chart(cv,series,o){
  o=o||{};const {g,W,H}=setup(cv,o.h||cv._h||200);const L=52,R=o.right||12,T=10,B=26;
  g.fillStyle='#fbf5e3';g.fillRect(0,0,W,H);
  let y0=o.ymin,y1=o.ymax;
  if(y0==null||y1==null){let a=1e30,b=-1e30;for(const s of series)for(let i=0;i<s.y.length;i+=Math.max(1,s.y.length/800|0)){const v=s.y[i];if(v<a)a=v;if(v>b)b=v;}
    if(o.band!=null){a=Math.min(a,-o.band);b=Math.max(b,o.band);}
    if(b-a<1e-9){a-=1;b+=1;}const pad=(b-a)*0.08;if(y0==null)y0=a-pad;if(y1==null)y1=b+pad;}
  const n=series[0].y.length;const xs=o.xmax||n;
  const X=i=>L+(i/xs)*(W-L-R),Y=v=>T+(1-(v-y0)/(y1-y0))*(H-T-B);
  // band
  if(o.band!=null){g.fillStyle='#cfe6c066';g.fillRect(L,Y(o.band),W-L-R,Y(-o.band)-Y(o.band));}
  // grid
  const st=niceStep(y1-y0,5);g.font='11px Georgia';g.textAlign='right';g.strokeStyle='#e0d3ae';g.fillStyle='#7a6347';g.lineWidth=1;
  for(let v=Math.ceil(y0/st)*st;v<=y1;v+=st){const yy=Y(v);g.beginPath();g.moveTo(L,yy);g.lineTo(W-R,yy);g.stroke();g.fillText((Math.abs(v)<st*1e-6?0:+v.toPrecision(3))+'',L-5,yy+4);}
  if(y0<0&&y1>0){g.strokeStyle='#a89870';g.beginPath();g.moveTo(L,Y(0));g.lineTo(W-R,Y(0));g.stroke();}
  g.textAlign='center';const xl=o.xlabels||[];for(const [i,lab] of xl){g.fillText(lab,X(i),H-8);g.strokeStyle='#e0d3ae';g.beginPath();g.moveTo(X(i),T);g.lineTo(X(i),H-B);g.stroke();}
  for(const s of series){g.beginPath();const step=Math.max(1,Math.floor(s.y.length/(W*1.5)));
    for(let i=0;i<s.y.length;i+=step){const x=X(i*(s.scale||1)),y=Y(s.y[i]);if(i===0)g.moveTo(x,y);else g.lineTo(x,y);}
    g.strokeStyle=s.color;g.lineWidth=s.w||1.6;g.stroke();}
  g.strokeStyle='#b9a67e';g.strokeRect(L,T,W-L-R,H-T-B);
  g.save();g.translate(12,T+(H-T-B)/2);g.rotate(-Math.PI/2);g.textAlign='center';g.fillStyle='#7a6347';g.fillText(o.ylabel||'',0,0);g.restore();
  return {X,Y,y0,y1};}
const MONTHS=[[0,'Jan'],[31*24,'Feb'],[59*24,'Mar'],[90*24,'Apr'],[120*24,'May'],[151*24,'Jun'],[181*24,'Jul'],[212*24,'Aug'],[243*24,'Sep'],[273*24,'Oct'],[304*24,'Nov'],[334*24,'Dec']];
root.EBench={drawBalance,drawClock,chart,MONTHS,MATCOL,setup};
})(window);
