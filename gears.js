// Gear train renderer: true tooth counts, true meshing phase.
(function(root){
const TAU=Math.PI*2;
function toothPath(g,n,Rp,m,add,ded){ // involute-ish trapezoid teeth
  const Ro=Rp+add,Rr=Rp-ded;const pitch=TAU/n;
  for(let i=0;i<n;i++){const a=i*pitch;
    const a0=a-pitch*0.48,a1=a-pitch*0.22,a2=a+pitch*0.22,a3=a+pitch*0.48;
    const pts=[[Rr,a0],[Rp*0.99,a1-pitch*0.02],[Ro,a1+pitch*0.08],[Ro,a2-pitch*0.08],[Rp*0.99,a2+pitch*0.02],[Rr,a3]];
    pts.forEach(([r,t],k)=>{const x=r*Math.cos(t),y=r*Math.sin(t);if(i===0&&k===0)g.moveTo(x,y);else g.lineTo(x,y);});
  }
  g.closePath();}
function drawGear(g,cx,cy,n,rot,m,o){
  o=o||{};const Rp=n*m/2,add=m*0.9,ded=m*1.15;
  g.save();g.translate(cx,cy);g.rotate(rot);
  const R=Rp+add;
  const gr=g.createRadialGradient(-R*0.3,-R*0.3,R*0.1,0,0,R*1.1);
  gr.addColorStop(0,o.c1||'#f1d27a');gr.addColorStop(1,o.c2||'#a87a24');
  g.beginPath();toothPath(g,n,Rp,m,add,ded);
  // holes (spokes) for big wheels
  if(n>=24&&!o.solid){const spokes=n>=70?5:n>=44?4:3;const ri=Rp*0.22,ro=Rp-ded-m*1.4;
    for(let s=0;s<spokes;s++){const a0=s*TAU/spokes+0.14,a1=(s+1)*TAU/spokes-0.14;g.moveTo(ro*Math.cos(a0),ro*Math.sin(a0));g.arc(0,0,ro,a0,a1);
      const b0=a1,b1=a0;g.lineTo(ri*Math.cos(b0),ri*Math.sin(b0));g.arc(0,0,ri,b0,b1,true);g.closePath();}}
  g.fillStyle=gr;g.fill('evenodd');g.lineWidth=Math.max(.5,m*0.12);g.strokeStyle=o.stroke||'#5b3f10';g.stroke();
  // hub
  g.beginPath();g.arc(0,0,Math.max(m*1.2,Rp*0.1),0,TAU);g.fillStyle='#3a2a1c';g.fill();
  g.beginPath();g.moveTo(0,0);g.lineTo(Rp*0.5,0);g.strokeStyle='#3a2a1caa';g.lineWidth=Math.max(1,m*0.25);g.stroke(); // rotation marker
  g.restore();}
// layout: arbors zig-zag
function layout(train,m){
  const pts=[{x:0,y:0}];let ang=[];const phi=0.52;
  for(let k=0;k<train.length;k++){const s=train[k];const c=(s.p+s.w)*m/2;
    const a=k%2===0?phi:-phi;ang.push(a);const q=pts[k];pts.push({x:q.x+c*Math.cos(a),y:q.y+c*Math.sin(a)});}
  return {pts,ang};}
function bounds(train,pts,m){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  const add=(x,y,r)=>{x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);y0=Math.min(y0,y-r);y1=Math.max(y1,y+r);};
  train.forEach((s,k)=>{add(pts[k].x,pts[k].y,s.p*m/2+m);add(pts[k+1].x,pts[k+1].y,s.w*m/2+m);});
  return {x0,x1,y0,y1};}
// state: angles for each arbor given input angle
function angles(train,lay,th0){const th=[th0];
  for(let k=0;k<train.length;k++){const s=train[k],al=lay.ang[k];const ud=th[k]-al;th.push(al+Math.PI+Math.PI/s.w-ud*s.p/s.w);}
  return th;}
function draw(cv,train,th0,opts){
  opts=opts||{};const dpr=devicePixelRatio||1;const Wc=cv.clientWidth||cv._w||640,Hc=cv._h||340;
  if(cv.width!==Wc*dpr||cv.height!==Hc*dpr){cv.width=Wc*dpr;cv.height=Hc*dpr;cv.style.height=Hc+'px';}
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#17110c';g.fillRect(0,0,Wc,Hc);
  // brass plate texture
  const bg=g.createLinearGradient(0,0,Wc,Hc);bg.addColorStop(0,'#2a2016');bg.addColorStop(1,'#120e0b');g.fillStyle=bg;g.fillRect(0,0,Wc,Hc);
  if(!train.length)return;
  const m1=1;const lay=layout(train,m1);const bb=bounds(train,lay.pts,m1);
  const pad=26;const sc=Math.min((Wc-2*pad)/(bb.x1-bb.x0),(Hc-2*pad)/(bb.y1-bb.y0),9);
  const m=m1*sc;const ox=(Wc-(bb.x1-bb.x0)*sc)/2-bb.x0*sc,oy=(Hc-(bb.y1-bb.y0)*sc)/2-bb.y0*sc;
  const th=angles(train,lay,th0);
  const P=lay.pts.map(p=>({x:ox+p.x*sc,y:oy+p.y*sc}));
  // wheels back to front: later wheels on top? pinions front.
  train.forEach((s,k)=>{drawGear(g,P[k+1].x,P[k+1].y,s.w,th[k+1],m,{c1:'#f3d98f',c2:'#b2862c'});
    if(opts.labels!==false){g.save();const fs=Math.max(11,Math.min(17,s.w*m/6));g.font='bold '+fs+'px Georgia';g.textAlign='center';g.textBaseline='middle';
      const lx=P[k+1].x,ly=P[k+1].y-(s.w*m*0.5-m*5);const wd=g.measureText(s.w).width+10;
      g.fillStyle='#17110ccc';g.beginPath();g.roundRect?g.roundRect(lx-wd/2,ly-fs/2-2,wd,fs+4,6):g.rect(lx-wd/2,ly-fs/2-2,wd,fs+4);g.fill();
      g.fillStyle='#f6d98a';g.fillText(s.w,lx,ly);g.restore();}});
  train.forEach((s,k)=>{drawGear(g,P[k].x,P[k].y,s.p,th[k],m,{c1:'#d8dde0',c2:'#7c8590',stroke:'#2e3338',solid:true});
    if(opts.labels!==false){g.save();g.fillStyle='#e9eef2';g.font='bold '+Math.max(10,Math.min(15,s.p*m/2.2))+'px Georgia';g.textAlign='center';g.textBaseline='middle';
      g.shadowColor='#000';g.shadowBlur=4;g.fillText(s.p,P[k].x,P[k].y+Math.max(s.p*m*0.5+11,0));g.restore();}});
  return {th,P,m};}
root.EGears={draw,angles,layout,drawGear};
})(window);
