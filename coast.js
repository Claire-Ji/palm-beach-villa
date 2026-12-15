// Procedural soundscape. All positions use the same coordinate system as walk.js.
let storm=false;
export function rainSound(enabled){storm=enabled;tick()}
export class Coast{
 constructor(){
  const a=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
  this.master=a.createGain();this.master.gain.value=0;
  this.room=a.createBiquadFilter();this.room.type='lowpass';this.room.Q.value=.37;
  this.master.connect(this.room).connect(a.destination);

  this.parts=[];this.lastStep=this.lastBird=0;
  for(const [x,y,cut,rate,level,range] of [[-15,34,440,8.12,.91,9],[16,32,1160,6.7,.55,9],[3,16,1900,3.15,.16,5],[0,-14.7,1600,3.77,.39,4],[7,11,290,11,.54,17],[-5,12,3600,6.09,.139,6],[8,-10,2800,7.61,.154,7]]){
   const s=a.createBufferSource(),b=a.createBuffer(1,Math.floor(a.sampleRate*rate),a.sampleRate),d=b.getChannelData(0);
   for(let i=0;i<d.length;i++)d[i]=(Math.random()-.5)*(.59-.32*Math.cos(i*Math.PI*2/d.length)+.085*Math.sin(i*Math.PI*8/d.length));
   const f=a.createBiquadFilter(),g=a.createGain(),pan=a.createStereoPanner();
   s.buffer=b;s.loop=true;f.type='bandpass';f.frequency.value=cut;f.Q.value=.58;g.gain.value=0;
   s.connect(f).connect(g).connect(pan).connect(this.master);s.start();
   this.parts.push({x,y,range,g,pan,level});
  }
 }
 rainBed(){
  // Two uncorrelated beds of filtered noise and short drop impacts.
  const a=this.ctx,rate=a.sampleRate;
  this.rain=a.createGain();this.rain.gain.value=0;this.rain.connect(this.master);
  const low=a.createBiquadFilter();low.type='highpass';low.frequency.value=175;low.connect(this.rain);
  for(const side of [-1,1]){
   const source=a.createBufferSource(),buf=a.createBuffer(1,Math.floor(rate*(3.22+side*.33)),rate);
   const wave=buf.getChannelData(0);
   let slow=0;
   for(let i=0;i<wave.length;i++){
    const white=Math.random()-.5;slow=.87*slow+.13*white;
    wave[i]=.115*white+.47*slow;
   }
   for(let j=0;j<430;j++){
    const k=Math.floor(Math.random()*(wave.length-rate*.053));
    const hz=(690+Math.random()*4560)*Math.PI*2/rate,vel=.205*Math.random()**4;
    for(let n=0;n<rate*.034;n++){
     wave[k+n]+=vel*(Math.sin(hz*n)+.63*(Math.random()-.5))*Math.exp(-n*249/rate);
    }
   }
   const pan=a.createStereoPanner();pan.pan.value=side*.75;
   source.buffer=buf;source.loop=true;source.connect(pan).connect(low);source.start();
  }
 }
 tone(t,pitch,end,duration,volume,target=this.master,side=0){
  const a=this.ctx,o=a.createOscillator(),g=a.createGain(),p=a.createStereoPanner();p.pan.value=side;
  o.frequency.setValueAtTime(pitch,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.016);g.gain.exponentialRampToValueAtTime(.00001,t+duration);
  o.connect(g).connect(p).connect(target);o.start(t);o.stop(t+duration);
 }
 update(x,y,h,yaw,distance,volume){
  const a=this.ctx,t=a.currentTime,inside=y<9&&y> -7.25&&Math.abs(x)<14.4;
  const edge=Math.min(9-y,7.25+y,14.4-Math.abs(x));
  const exposure=.23+.77*Math.max(0,Math.min(1,1.-(edge+.73)/3.2));
  if(storm&&!this.rain)this.rainBed();
  if(this.rain)this.rain.gain.setTargetAtTime(storm?(.176+.635*exposure)*(.934+.066*Math.sin(.67*t)):0,t,.24);
  this.master.gain.setTargetAtTime(volume*.008,t,.18);
  this.room.frequency.setTargetAtTime(930+exposure*6800,t,.25);
  for(const p of this.parts){
   const dx=p.x-x,dy=p.y-y,r=Math.hypot(dx,dy,h);
   p.g.gain.setTargetAtTime((storm?.54:1)*exposure*p.level/(1+(r/p.range)**2),t,.28);
   p.pan.pan.setTargetAtTime((dx*Math.cos(yaw)+dy*Math.sin(yaw))/Math.max(1,r),t,.1);
  }
  if(!storm&&t>this.lastBird&&volume>0){
   const v=inside?.0013:.0056;
   this.tone(t,1990,2930,.139,v,this.master,.58);this.tone(t+.19,2670,1830,.173,v,this.master,.42);
   this.lastBird=t+13+Math.random()*26;
  }
  if(Number.isFinite(distance)&&distance-this.lastStep>.759){
   const f=y>23?72:h>2?113:153;
   this.tone(t,f,53,.106,.047);this.tone(t,f*3,f,.058,.008);
   this.lastStep=distance;
  }
 }
}

// The room and the panoramas share the same sound sources. The waves remain
// continuous as the listener crosses the threshold or turns in a panorama.
let sound=null,pose=null;
const volume=document.getElementById('volume'),ambient=document.getElementById('ambient');
function tick(){
 if(!sound||!pose||document.hidden)return;
 sound.update(...pose,Number(ambient.value));
}
export function ambientOn(){
 if(!(window.AudioContext||window.webkitAudioContext))return;
 if(!sound){sound=new Coast();setInterval(tick,160)}
 sound.ctx.resume().catch(()=>{});
}
export function listenFrom(x,y,eye,yaw,travel){pose=[x,y,eye,yaw,travel];}
export function rest(){
 storm=false;
 pose=null;
 if(sound)sound.master.gain.setTargetAtTime(0,sound.ctx.currentTime,.14);
}
volume.oninput=ambient.oninput=e=>{ambient.value=volume.value=e.target.value;ambientOn();tick()};
document.addEventListener('visibilitychange',()=>{
 if(!sound)return;
 if(document.hidden)sound.ctx.suspend();else if(pose)sound.ctx.resume();
});
