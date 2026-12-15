import {nightSky} from './night.js';
import {ambientOn,listenFrom,rest,rainSound} from './coast.js';
// Project equiangular Blender photographs directly onto the viewing rays.
// No GLB geometry is replaced. The walk and panorama have separate contexts.
import {welcome} from './soundtrack.js';
const $=id=>document.getElementById(id);
const shots=[
 ['lounge1','The Salon','午后 · 挑高客厅',.072,-.077],
 ['suite31','The Palm Suite','清晨 · 主卧套房',-.954,-.108],
 ['veranda61','The Veranda','日落 · 池畔露台',0,-.071],
 ['rain121','Summer Rain','阵雨 · 海景露台',-.764,-.141],
 ['spa1','The Bath','午后 · 海景主卫',-.205,-.199]
];
const hours=[
 ['first-light','First Light','清晨 · 海风露台'],
 ['high-sun','High Sun','午后 · 海风露台'],
 ['veranda61','Golden Hour','黄昏 · 池畔金光'],
 ['blue-hour','Blue Hour','蓝调夜晚 · 露台灯影'],
 ['rain121','Summer Rain','阵雨 · 海风露台']
];
const initial=['morning','afternoon','sunset','night','rain'].indexOf(new URLSearchParams(location.search).get('view'));
let dryHour=initial>=0&&initial<4?initial:2;
export function terraceHour(){return dryHour}
const c=$('sphere'),body=document.body,limit=(x,a,b)=>Math.min(b,Math.max(a,x));
let night,view,program,tex,dir,scale,request=0,index=0,active=false,valid=false;
let yaw=0,pitch=0,fov=1,zoom=1,token=0;
// Some document viewers permit scripts and Canvas 2D but expose no WebGL.
// Project the same sphere, using small scanline spans to amortize trigonometry.
let flat,source,frame;
function loadFlat(im){
 const scratch=document.createElement('canvas');
 const width=scratch.width=Math.min(im.naturalWidth,2560);
 const height=scratch.height=Math.round(width/2);
 const context=scratch.getContext('2d');
 context.drawImage(im,0,0,width,height);
 const pixels=context.getImageData(0,0,width,height);
 source={width,height,data:new Uint32Array(pixels.data.buffer)};
 scratch.width=scratch.height=1;
}
function drawFlat(w,h,aspect){
 if(!source)return;
 if(!frame||frame.width!==w||frame.height!==h){
  c.width=w;c.height=h;
  frame=flat.createImageData(w,h);
 }
 const out=new Uint32Array(frame.data.buffer);
 const {width:W,height:H,data}=source;
 const si=Math.sin(pitch),co=Math.cos(pitch),dist=W/(2*Math.PI);
 const step=2*aspect*fov/w,origin=(.5-w*.5)*step;
 const horizontal=W*.5+(yaw%(2*Math.PI))*dist;
 let offset=0;
 for(let y=0;y<h;y++){
  const top=(1-2*(y+.5)/h)*fov;
  const z=co-top*si,v=top*co+si;
  let u=horizontal+Math.atan2(origin,z)*dist;
  let row=H*.5-Math.atan2(v,Math.sqrt(z*z+origin*origin))*dist;
  for(let x=0;x<w;){
   const n=Math.min(Math.abs(z)<.025?1:10,w-x);
   const end=origin+(x+n)*step;
   let right=horizontal+Math.atan2(end,z)*dist;
   if(right-u>W/2)right-=W;
   if(right-u< -W/2)right+=W;
   const bottom=H*.5-Math.atan2(v,Math.sqrt(z*z+end*end))*dist;
   const dx=(right-u)/n,dy=(bottom-row)/n;
   for(let k=0;k<n;k++){
    out[offset++]=data[Math.min(H-1,row|0)*W+(((u+3*W)|0)%W)];
    u+=dx;row+=dy;
   }
   x+=n;u=right;row=bottom;
  }
 }
 flat.putImageData(frame,0,0);
}
function prepare(){
 view=c.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
 if(!view){
  flat=c.getContext('2d',{alpha:false});
  if(!flat)throw Error('Canvas unavailable');
  c.dataset.mode='2d';
  return;
 }
 const gl=view;
 program=gl.createProgram();
 function shader(type,src){
  const part=gl.createShader(type);gl.shaderSource(part,'#version 300 es\n'+src);gl.compileShader(part);
  if(!gl.getShaderParameter(part,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(part));
  gl.attachShader(program,part);gl.deleteShader(part);
 }
 shader(gl.VERTEX_SHADER,`out vec2 uv;
 void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  gl_Position=vec4(uv,0.,1.);
 }`);
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 in vec2 uv;uniform vec2 scale,dir;uniform sampler2D panorama;
 uniform bool night;
 ${nightSky}
 out vec4 color;
 void main(){
  vec3 v=normalize(vec3(uv*scale,1.));
  vec2 vertical=mat2(cos(dir.y),-sin(dir.y),sin(dir.y),cos(dir.y))*v.yz;
  vec2 st=vec2(.5+(atan(v.x,vertical.y)+dir.x)*.159154943,.5-asin(clamp(vertical.x,-1.,1.))*.318309886);
  vec2 dx=dFdx(st),dy=dFdy(st);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  color=textureGrad(panorama,st,dx,dy);
  if(night){
   float angle=(st.x-.5)*6.2831853;
   vec3 ray=vec3(sin(angle)*length(vec2(v.x,vertical.y)),vertical.x,-cos(angle)*length(vec2(v.x,vertical.y)));
   // Occlude stars behind silhouettes, stucco and dense clouds.
   float clearSky=smoothstep(.065,.22,color.b-color.r)*(1.-smoothstep(.27,.51,color.r));
   color.rgb+=milkyWay(ray)*clearSky;
  }
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 night=gl.getUniformLocation(program,'night');
 dir=gl.getUniformLocation(program,'dir');scale=gl.getUniformLocation(program,'scale');tex=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
}
let drops,building,animation,stormActive=false;
function storm(on){
 stormActive=on;clearTimeout(animation);
 rainSound(on);
 if(!on)delete c.dataset.rain;
 if(flat||!on||drops||building||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 building=import('./panoRain.js').then(m=>m.rainField(view)).then(drawDrops=>{
  drops=drawDrops;if(active&&stormActive)update();
 }).catch(e=>{building=null;console.warn('Still rain scene',e)});
}
function draw(){
 request=0;
 if(!active||!valid)return;
 listenFrom(...[[-.303,1.462,1.65],[10.243,2.481,5.17],[-.23,9.78,1.65],[-.23,9.78,1.65],[13.242,3.779,5.17]][index],-yaw,null);
 const gl=view,aspect=innerWidth/innerHeight;
 const dpr=Math.min(2,devicePixelRatio,(flat?1024:2304)/Math.max(innerWidth,innerHeight));
 const w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
 const span=Math.min(.744,.746/Math.max(aspect,1.25));
 // Keep the sun in frame on a narrow phone when switching time.
 fov=(index===2||index===3?Math.max(span,Math.min(1.04,.444/aspect)):span)/zoom;
 if(flat){drawFlat(w,h,aspect);return}
 if(c.width!==w||c.height!==h){c.width=w;c.height=h;gl.viewport(0,0,w,h)}
 gl.uniform1i(night,index===2&&dryHour===3);
 gl.uniform2f(scale,aspect*fov,fov);gl.uniform2f(dir,yaw,pitch);gl.drawArrays(gl.TRIANGLES,0,3);
 if(stormActive&&drops&&index===3){
  drops(program,yaw,pitch,aspect*fov,fov);
  if(!c.dataset.rain)c.dataset.rain='mounted';
  clearTimeout(animation);animation=setTimeout(update,35);
 }
}
function update(){
 pitch=limit(pitch,-1.46,1.46);zoom=limit(zoom,.77,1.95);
 if(!request)request=requestAnimationFrame(draw);
}
// Small and final textures share orientation. Loading a sharper image never
// changes the viewing direction or zoom already chosen by the visitor.
const images=new Map();
function fetchPhoto(file,small){
 const path='quick/'+file+(small?'-small':'')+'.webp';
 if(!images.has(path)){
  const im=new Image();im.fetchPriority=small?'high':'auto';im.src=path;
  const ready=im.decode().then(()=>im).catch(error=>{images.delete(path);throw error});
  images.set(path,ready);
 }
 return images.get(path);
}
const matched=()=>[0,1,2,2,0,0,0,0,0,1,4,2,3,4,4,4,4][parseInt($('counter').textContent)-1]||0;
$('explore').onpointerenter=()=>fetchPhoto(matched()===2?hours[dryHour][0]:shots[matched()][0],true).catch(()=>{});
const timeButtons=[...$('poolHours').children];
timeButtons.forEach((btn,i)=>btn.onclick=()=>select(i===4?3:2,false,i));
async function select(n,previewOnly=false,hour=n===3?4:dryHour){
 const stay=valid&&(index===2||index===3)&&(n===2||n===3);
 const k=++token;index=(n+shots.length)%shots.length;
 const terrace=index===2||index===3;
 const [file,title,text]=terrace?hours[hour]:shots[index];
 const [,,,ay,ap]=shots[index];
 if(!terrace)$('poolHours').hidden=true;
 $('panoLoad').hidden=false;$('panoLoad').textContent='载入全景…';
 let shown=false;
 function present(im,small){
  if(!active||k!==token)return;
  if(flat)loadFlat(im);
  else{
   const gl=view;
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);
   gl.generateMipmap(gl.TEXTURE_2D);
   if(gl.getError()!==gl.NO_ERROR)throw Error('Texture upload failed');
  }
  if(!shown&&!stay){yaw=index===4&&$('counter').textContent.startsWith('15')?3.126:index===4&&$('counter').textContent.startsWith('14')?-.91:ay;pitch=ap;zoom=1;body.classList.remove('pending')}
  if(terrace){
   if(hour!==4)dryHour=hour;
   timeButtons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===hour)));
   $('poolHours').hidden=false;
  }
  if(!shown&&!previewOnly){
   const spot=[0,9,16,16,10][index];
   const sky=terrace?hour:(index===1?0:1);
   document.dispatchEvent(new CustomEvent('villa-view',{detail:{mode:'panorama',spot,sky}}));
  }
  valid=shown=true;storm(index===3);
  if(small)c.dataset.preview='1';else delete c.dataset.preview;
  $('panoTitle').textContent=title;$('panoPart').textContent=text;
  [...$('panoNav').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  $('panoLoad').hidden=true;update();
 }
 try{
  const small=fetchPhoto(file,true);
  if(!view&&!flat)prepare();
  const first=await small.catch(()=>null);
  if(!active||k!==token)return;
  if(first)present(first,true);
  if(previewOnly&&first)return;
  present(await fetchPhoto(file,false),false);
 }catch(err){
  if(!active||k!==token)return;
  if(shown){console.warn('Showing preview',err);return}
  console.error(err);$('panoLoad').textContent='全景未载入，请返回画册或换个房间'
 }
}
const fingers=new Map();
function gap(){const [a,b]=[...fingers.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0}
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
c.onpointermove=e=>{
 const a=fingers.get(e.pointerId);if(!a)return;
 const d=gap(),x=e.clientX-a.x,y=e.clientY-a.y;
 a.x=e.clientX;a.y=e.clientY;
 if(d>0)zoom*=gap()/d;
 else{yaw-=x*2*fov/innerHeight;pitch+=y*2*fov/innerHeight}
 update();
};
c.onpointerup=c.onpointercancel=e=>fingers.delete(e.pointerId);
c.addEventListener('wheel',e=>{e.preventDefault();zoom*=Math.exp(-e.deltaY*.0012);update()},{passive:false});
c.ondblclick=()=>{zoom=zoom>1.3?1:1.58;update()};
export function showHour(hour){
 if(hour<4)dryHour=hour;
 openPano(hour===4?3:2);
}
$('golden').onclick=()=>showHour(2);
$('explore').onclick=()=>openPano(matched());
function openPano(room){
 function listen(event){
  try{if(!event?.target.closest('#soundSystem'))welcome();ambientOn()}catch(e){console.warn('Audio unavailable',e)}
 }
 if(navigator.userActivation?.isActive===false)document.addEventListener('pointerdown',listen,{once:true});
 else listen();
 active=true;body.classList.add('sphere','pending');$('record').hidden=true;
 select(room);
};
$('leave360').onclick=()=>{
 $('poolHours').hidden=true;active=false;storm(false);rest();valid=false;token++;fingers.clear();body.classList.remove('sphere','hidden','preparing','pending');
 $('panoLoad').hidden=true;
};
[...$('panoNav').children].forEach((btn,i)=>btn.onclick=()=>select(i));
addEventListener('resize',()=>{if(active)update()});
addEventListener('keydown',e=>{
 if(!active)return;
 if(e.key==='Escape')$('leave360').click();
 if(e.code==='KeyH'&&!e.repeat)body.classList.toggle('hidden');
 if(e.target.tagName==='INPUT')return;
 if(e.key==='ArrowRight')yaw+=.09;
 if(e.key==='ArrowLeft')yaw-=.09;
 if(e.key==='ArrowDown')pitch-=.075;
 if(e.key==='ArrowUp')pitch+=.075;
 update();
});

export function lookWhileLoading(page){
 const room=page===10?4:page===12?3:[0,1,2][page];
 if(room===undefined||active)return;
 active=true;
 body.classList.add('preparing','sphere','pending');
 $('record').hidden=true;
 select(room,true);
}
export function finishLoading(){
 if(!body.classList.contains('preparing'))return;
 const look=valid?{yaw,pitch}:null;
 $('leave360').click();
 return look;
}
