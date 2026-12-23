(function(root){
let ac=null,on=true,master=null;
function ctx(){if(!on)return null;if(!ac){try{ac=new (root.AudioContext||root.webkitAudioContext)();master=ac.createGain();master.gain.value=.5;master.connect(ac.destination);}catch(e){on=false;return null;}}
  if(ac.state==='suspended')ac.resume();return ac;}
function noise(c,dur){const b=c.createBuffer(1,Math.max(1,c.sampleRate*dur|0),c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);return b;}
function hit(freq,q,dur,vol,t0){const c=ctx();if(!c)return;const t=c.currentTime+(t0||0);
  const s=c.createBufferSource();s.buffer=noise(c,dur);const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
  const g=c.createGain();g.gain.value=vol;s.connect(f);f.connect(g);g.connect(master);s.start(t);}
function tone(freq,dur,vol,t0,type){const c=ctx();if(!c)return;const t=c.currentTime+(t0||0);const o=c.createOscillator(),g=c.createGain();
  o.type=type||'triangle';o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.05);}
const A={
  set on(v){on=v;},get on(){return on;},
  tick(){hit(2600,6,.03,.8);hit(900,3,.05,.5,.004);},
  tock(){hit(2000,6,.035,.7);hit(700,3,.06,.5,.004);},
  mesh(){hit(3200,8,.02,.25);},
  good(){[523,659,784,1047].forEach((f,k)=>tone(f,.5,.12,k*.09));},
  star(k){tone(660*Math.pow(1.26,k),.4,.14);},
  bad(){tone(150,.18,.12,0,'sawtooth');},
};
root.EAudio=A;
})(this);
