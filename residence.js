import {nightSky} from './night.js';
import {bathMirrors} from './mirrors.js';
import {windowLight} from './sunshafts.js';
import {surface,solar,sunHue,illuminance,rain,setWaterTime} from './shore.js';
import {unpack,bounded,firstMaps,binary} from './stream.js';
import {drawRadar,showPlan} from './plan.js';
import {breeze,foliageShader,leafShadow} from "./breeze.js";
import {terraceHour} from "./panorama.js";
import {interior,applyLight,readLight,addGarden} from './daylight.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const $=id=>document.getElementById(id), canvas=$('walk'), body=document.body;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(53,1,.042,1600), t={value:0};
camera.rotation.order='YXZ';
const sun=new T.DirectionalLight(), hemi=new T.HemisphereLight(0xfff8eb,0xe6ba86,1);
scene.add(hemi,sun,sun.target);
sun.target.position.set(0,1,-6);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-15,top:15,near:.05,far:95});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.013;sun.shadow.bias=-.00025;
const lamps=[[-9.6,2.74,-3],[9.3,2.7,-3],[9.3,6.27,-4],[-9.3,6.27,-4],[0,2.7,4],[0,5.8,4],[0,.95,-16],[-1.53,1.05,-3.552],[-1.53,1.05,-7.188],[0,4.25,-5.37],[3.4,3.45,-5.37]].map(p=>{
 const l=new T.PointLight(0xffba69,0,6);l.position.set(...p);scene.add(l);return l;
});
let software=false,renderer,ready=false,live=false,seated=false,lights=false,dirty=true,hintTimer;
const table=[
 [6.594,4.62,-21,0xffdbb1,5.72,.398,.89,0xd9eeff,1.26],
 [2.31,13.104,-21,0xfff1d6,7.89,.46,1.06,0xe8f5ff,1.54],
 [-7.434,3.066,-21,0xffae65,5.76,.248,.72,0xffccac,.94],
 [-10.08,15.12,21,0x97bdff,.27,.092,.22,0x7396d8,.21],
 [2.94,13.587,-21,0xb8d1ed,.29,.43,.748,0xbdd5f3,.837]
];

import book from './book.js';
import { Walker,spots,pace,cabanas } from './walk.js';
import {listenFrom,rest,rainSound} from './coast.js';
let walker,album=0,doorOpen=false,sceneState='',ktx,meta,travel=0,shutter=false;
const params=new URLSearchParams(location.search);
if(params.has('sun')&&Number.isFinite(+params.get('sun'))){
 $('shafts').value=params.get('sun');
}
for(const [n] of spots)$('spot').add(new Option(n));
function go(i){
 const [,x,y,,a,b,pitch]=spots[i];
 walker.warp(i);seated=false;$('sit').textContent='坐下';$('spot').selectedIndex=i;
 camera.position.set(x,1.65+walker.height,-y);camera.rotation.set(pitch,Math.atan2(x-a,b-y),0);
 speed.set(0,0,0);keys.clear();dirty=true;
}
function tell(message){$('hint').textContent=message;$('hint').style.display='block';clearTimeout(hintTimer);hintTimer=setTimeout(()=>$('hint').style.display='',3200)}
const mats={};
function setLights(){
 const hour=$('sky').selectedIndex;
 const gain=[.61,.5,.75,1,.66][hour];
 for(const m of materials.values())if(m.name==='Etched opal')m.emissiveIntensity=lights?gain*2.14:.47;
 lamps.forEach((l,i)=>{l.visible=lights;l.intensity=lights?[32,32,36,36,27,23,23,6,6,26,5][i]*gain:0});
 for(const [k,m] of Object.entries(mats))if(/^(Nacre|Opaline|Delft floral|Pool mosaic)/.test(k)){
  m.emissive.setHex(k.startsWith('Pool')?0x15d7fa:0xffb562);m.emissiveIntensity=lights?gain*(k.startsWith('Opaline')?3:.29):.005;
 }
 $('lights').classList.toggle('active',lights);dirty=true;
}
let summerSky,showerData,fall;
function lightSky(texture){
 texture.mapping=T.EquirectangularReflectionMapping;
 scene.environment=texture;skyMat.uniforms.sky.value=texture;
 dirty=true;
}
function clouds(){

 showerData??=Promise.all([new HDRLoader().loadAsync('quick/rain.hdr'),import('./squall.js')]);
 return showerData;
}
function weather(on){
 rain.value=on?1:0;
 if(live)rainSound(on);
 if(fall)fall.visible=on;
 scene.fog=on?new T.FogExp2(0x80929e,.0065):null;
 if(!on){lightSky(summerSky);return}
 clouds().then(([hdr,module])=>{
  if(!rain.value)return;
  lightSky(hdr);
  if(!fall){fall=module.shower(t,software);scene.add(fall)}
  fall.visible=true;dirty=true;
 }).catch(e=>{showerData=null;console.warn(e);tell('雨天环境载入失败，请重新选择天气')});
}
function timeOfDay(){
 const i=$('sky').selectedIndex,[x,y,z,c,a,e,h,hue,bg]=table[i];
 $('shafts').disabled=i>2||!(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'));
 $('beamAmount').value=i>2?'无直射光':$('shafts').disabled?'不可用':$('shafts').value+'%';
 fillAmount();weather(i===4);setWaterTime(i);
 solar.value.set(x,y,z).normalize();sunHue.value.setHex(c);illuminance.value=[.82,1.09,.64,.16,.76][i];
 sun.position.set(x,y,z).multiplyScalar(2.32).add(sun.target.position);sun.color.setHex(c);sun.intensity=a;
 hemi.intensity=h;hemi.color.setHex(hue);
 scene.environmentIntensity=e;scene.backgroundIntensity=bg;
 scene.backgroundRotation.y=[-.36,0,1.5,2.4,1.76][i];scene.environmentRotation.y=scene.backgroundRotation.y;
 skyMat.uniforms.tint.value.setHex([0xffe2c9,0xe1f7ff,0xffac8b,0x5477bf,0xbdd4ec][i]);
 skyMat.uniforms.night.value=i===3;
 skyMat.uniforms.direct.value=[.83,1,1.23,0,0][i];
 skyMat.uniforms.level.value=bg;skyMat.uniforms.angle.value=scene.backgroundRotation.y;
 renderer.toneMappingExposure=[1.12,1.17,1.06,1.19,1.016][i];renderer.shadowMap.needsUpdate=true;
 lights=i>=2;setLights();
}
// Reuse a material's texture object when the finer source arrives. This avoids
// compiling the same shader twice and preserves the original colour space.
const detailQueue=[];
let upgrading=false;
async function sharpen(){
 if(upgrading||!live||!refining||!detailQueue.length||$('quality').selectedIndex===0)return;
 if(navigator.connection?.saveData&&$('quality').selectedIndex!==2)return;
 upgrading=true;
 try{
  while(live&&detailQueue.length&&$('quality').selectedIndex!==0){
   const [texture,id]=detailQueue.shift();
   const image=new Image();image.fetchPriority='low';image.src='data/'+id+'.jpg';
   try{
    await image.decode();
    if(image.naturalWidth>texture.image.width||image.naturalHeight>texture.image.height){
     texture.image=image;texture.needsUpdate=true;dirty=true;
    }
   }catch{ /* Keep the decoded texture when this optional request fails. */ }
   await new Promise(done=>setTimeout(done,150));
  }
 }finally{upgrading=false}
}
const textures=new Map(),loader=new T.TextureLoader(),zones=new Map(),hinges=[],materials=new Map(),files=new Map();
async function firstTexture(src){
 const packed=await firstMaps();
 if(packed){
  let url;
  try{
   const item=packed(src);if(!item)return bounded(loader.loadAsync('quick/'+src+'.webp'),4900,src);
   url=URL.createObjectURL(item);
   return await bounded(loader.loadAsync(url),2600,src);
  }catch{ /* Individual files also work on hosts that disallow blob: URLs. */ }
  finally{if(url)URL.revokeObjectURL(url)}
 }
 return bounded(loader.loadAsync('quick/'+src+'.webp'),4500,src);
}
function tex(src,color=false){
 if(!textures.has(src)){
  const original=()=>bounded(loader.loadAsync('data/'+src+'.jpg'),9000,src);
  const request=ktx&&src.includes('_')?bounded(ktx.loadAsync('estate/'+src+'.ktx2'),5000,src).catch(original)
    :params.has('full')?original():firstTexture(src).catch(original);
  textures.set(src,request.then(m=>{
   if(color)m.colorSpace=T.SRGBColorSpace;
   if(!params.has('full')&&!ktx&&!software){detailQueue.push([m,src]);sharpen()}
   m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=software?1:Math.min(8,renderer.capabilities.getMaxAnisotropy());m.flipY=false;m.needsUpdate=true;return m;
  }).catch(e=>{textures.delete(src);throw e}));
 }
 return textures.get(src);
}
function animateMaterial(m,k){
 const palm=k.startsWith('Palm')||k==='Bougainvillea',voile=k==='Voile',water=['Water','Atlantic','Foreshore'].includes(k),bird=k==='Ivory stock';

 if(!palm&&!voile&&!water&&!bird)return;
 m.customProgramCacheKey=()=>k;
 m.onBeforeCompile=shader=>{
  shader.uniforms.tick=t;
  const head='uniform float tick; varying vec3 worldCoord;\n';
  if(bird)shader.uniforms.illum=illuminance;
  shader.vertexShader=(bird?'uniform float illum;':'')+head+shader.vertexShader.replace('#include <project_vertex>',`
   vec4 vWorld=modelMatrix*vec4(transformed,1.);
   worldCoord=vWorld.xyz;
   ${voile?'vWorld.z+=.052*sin(tick*1.24+vWorld.x*4.+vWorld.y*1.07)*(1.-smoothstep(.0,3.9,mod(vWorld.y,3.52)));':''}
   ${bird?'if(vWorld.z< -40.){vWorld.x+=12.*sin(tick*.11+vWorld.z*.013);vWorld.y+=.26*sin(tick*1.38+vWorld.z*.4);}':''}
   ${bird?'if(vWorld.z< -40.&&illum<.2)vWorld.y-=40.;':''}
   ${k==='Water'?'vWorld.y+=.005*sin(tick*1.15+vWorld.x*3.+vWorld.z*4.);':''}
   vec4 mvPosition=viewMatrix*vWorld;
   gl_Position=projectionMatrix*mvPosition;
  `);
  shader.fragmentShader=head+shader.fragmentShader;
  if(water)surface(shader,k);
  if(palm)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 p=worldCoord;
   float grain=sin(12.8*p.x+14.*p.y+7.*p.z+.52*sin(p.x*22.3));
   float veins=mix(pow(abs(sin(212.*p.y+111.*p.x+67.*p.z)),21.),.172,smoothstep(.003,.027,length(fwidth(p))));
   diffuseColor.rgb*=vec3(.82,1.,.76)*(.812+.117*grain+.186*veins);
  `);
 };
}
let skyMat,drawDaylight,updateGlass;
function fillAmount(){
 const amount=Number($('fill').value);
 $('fillAmount').value=amount+'%';
 interior.value=amount*.01*[.91,1,.65,.13,.84][$('sky').selectedIndex];dirty=true;
}
$('fill').oninput=fillAmount;
function photograph(){
 renderer.info.reset();
 updateGlass(camera,zones,[lights,interior.value,materials.size,sceneState,renderer.info.memory.textures,software?0:Math.floor(performance.now()/3000)].join(':'),$('quality').selectedIndex);
 drawDaylight(scene,camera,$('sky').selectedIndex,$('quality').selectedIndex,Number($('shafts').value)/100);
}
$('shafts').oninput=()=>{
 $('beamAmount').value=$('shafts').value+'%';dirty=true;
};
async function init(progress){
 const probe=document.createElement('canvas').getContext('webgl2');
 if(!probe)throw Error('WebGL 2 unavailable');
 const debug=probe.getExtension('WEBGL_debug_renderer_info');
 const cpu=debug&&/SwiftShader|llvmpipe/i.test(probe.getParameter(debug.UNMASKED_RENDERER_WEBGL));
 probe.getExtension('WEBGL_lose_context')?.loseContext();
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 software=!!(renderer.getContext().getExtension('WEBGL_debug_renderer_info')&&/SwiftShader|llvmpipe/i.test(renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)));
 if(software)sun.shadow.mapSize.set(1024,1024);else sun.shadow.mapSize.set(3072,3072);
 renderer.toneMapping=T.AgXToneMapping;
 renderer.info.autoReset=false;
 updateGlass=bathMirrors(scene,renderer,software);
 drawDaylight=windowLight(renderer,sun,software);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=software?T.BasicShadowMap:T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 progress(15,'载入天空与室内光照…');
 if($('sky').selectedIndex===4)clouds().catch(()=>{showerData=null});
 if(!params.has('full')&&!params.has('ktx'))firstMaps();
 let completed=0;
 const [hdr,definitions,walk]=await Promise.all([
  bounded(new HDRLoader().loadAsync(params.has('full')?'data/sky.hdr':'quick/sky.hdr'),11500,'天空光照'),
  ...['maps','walk'].map(name=>binary('estate/'+name+'.json',10000).then(buf=>JSON.parse(new TextDecoder().decode(buf)))),readLight()].map(async request=>{
   const result=await request;progress(15+4*++completed);return result;
  }));
 summerSky=hdr;meta=definitions;walker=new Walker(walk);
 if(params.has('ktx')){
  const {KTX2Loader}=await import('three/addons/loaders/KTX2Loader.js');
  ktx=new KTX2Loader().setTranscoderPath('./vendor/three/examples/jsm/libs/basis/').detectSupport(renderer).setWorkerLimit(2);
 }
 hdr.mapping=T.EquirectangularReflectionMapping;scene.environment=hdr;
 skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{night:{value:false},sunDir:solar,sunColor:sunHue,direct:{value:0},sky:{value:hdr},tint:{value:new T.Color()},level:{value:1},angle:{value:0}},
 vertexShader:'varying vec3 v;void main(){v=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform bool night;
 ${nightSky}
 uniform sampler2D sky;uniform vec3 sunDir,sunColor;uniform float direct; uniform vec3 tint;uniform float level;uniform float angle;varying vec3 v;
 void main(){
 vec3 a=normalize(v);vec2 uv=vec2(fract(.5+(atan(-a.z,a.x)+angle)/6.283185),.5+asin(a.y)/3.14159);
 vec3 c=texture2D(sky,uv).rgb*tint*level;
 // Same world-space light as the water and the directional shadow pass.
 float arc=length(a-sunDir);
 float edge=max(fwidth(arc),.00032);
 float disk=1.-smoothstep(.00465-edge,.00465+edge,arc);
 float haze=.58*exp(-arc*6.7)+1.77*exp(-arc*29.)+5.6*exp(-arc*96.);
 float low=direct*(1.-smoothstep(.12,.36,sunDir.y));
 float skyline=exp(-max(.0,a.y)*4.3);
 c=mix(c,c*vec3(.56,.72,1.29),low*(1.-skyline)*.74);
 c+=low*skyline*vec3(.48,.188,.057)*(.32+exp(-arc*1.85));
 c+=direct*sunColor*(disk*52.+haze+low*.72*exp(-arc*3.91))*smoothstep(-.013,.017,a.y);
 if(night){
  float mask=1.-smoothstep(.046,.117,c.b);
  c+=milkyWay(a)*vec3(.39,.50,.69)*(.21+.79*mask);
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 scene.add(new T.Mesh(new T.SphereGeometry(1200,48,24),skyMat));
 resize();ready=true;
}
// Only wait for the envelope and the room occupied by the visitor. Other
// geometry, landscaping and maps can complete after the camera is usable.
const rooms=['salon','landing','dining','dining','study','study','study','landing','landing','suite','suite','suite','suite','guest','guest','drive','deck','deck','beach','landing','guest','study','landing','suite','suite'];
async function openSpace(spot,progress){
 go(spot);
 const requested=desired(),core=new Set(['shell',rooms[spot]]);
 const names={shell:'建筑主体',salon:'客厅家具',landing:'门厅与楼梯',dining:'餐厨空间',study:'书房与阳光房',suite:'主卧套房',guest:'客卧',deck:'泳池露台',beach:'海滩',drive:'前院'};
 const waiting=requested.filter(z=>core.has(z));
 // The two essential models account for 56 points. Reserve the last
 // quarter of each model's share for decompression, parsing and materials.
 const parts=waiting.map(()=>0);
 const status=()=>progress(34+Math.floor(56*parts.reduce((a,b)=>a+b,0)/parts.length),
  waiting.length?'载入'+names[waiting[0]]+'…':'正在布置场景…');
 status();
 const essential=waiting.slice().map(async (z,i)=>{
  await loadZone(z,f=>{parts[i]=Math.max(parts[i],f*.75);status()});
  parts[i]=1;waiting.splice(waiting.indexOf(z),1);status();
 });
 const extras=requested.filter(z=>!core.has(z)).map(z=>loadZone(z));
 const settled=Promise.allSettled(extras);
 await Promise.all(essential);
 await Promise.race([settled,new Promise(resolve=>setTimeout(resolve,330))]);
 sceneState='';syncZones();timeOfDay();
}
const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
function desired(){
 const {x,y,ramp}=walker,up=walker.height>2.1,ax=Math.abs(x);
 const outside=y>8.39||y< -7.25||ax>14.266;
 const front=y< -7.25,back=y>8.39;
 const list=['shell','fittings'];
 // From the upper bath the suite and exterior walls enclose the entire
 // inland view. Keep what the mirror can see through the sea-facing windows.
 if(up&&x>11.55&&x<14.27&&y>.12&&y<8.32){
  list.push('suite','garden','outdoor','deck','beach');
  const aim=new T.Vector3();camera.getWorldDirection(aim);
  if(y<3.34||aim.z>.12)list.push('avenue','drive');
  return list;
 }
 if(outside||ax>12.1||y< -4.1)list.push('roof');
 const dir=new T.Vector3();camera.getWorldDirection(dir);
 const edge=Math.sin(Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)+.15);
 const sea=-dir.z> -edge,land=dir.z> -edge;
 const side=ax>4.31;
 if(front||land&&(y<3||side||doorOpen)||ax>13)list.push('avenue','drive');
 list.push('garden');
 if(side||outside||y>3.8||up||Math.abs(dir.x)>.32)list.push('outdoor');
 if(sea||outside||side||y>5.1)list.push('deck','beach');
 if(!back&&(land||y< -1.1||up||ramp||side))list.push('landing','east','west');
 if(back&&land)list.push('landing','east','west');
 // Four chaises, their cushions and the side tables share salon materials.
 // Keep them in view from the garden side of the open grilles as well.
 if(!up&&(!back||land||y<13.1)||outside&&land||ramp)list.push('salon');
 if(!up||outside){
  const rearView=!back||land;
  if(rearView&&(x< -3.51||dir.x< -.16||front||back||ax>14.26||Math.abs(y-1.55)<1.39&&x< -1.3))list.push('dining');
  if(rearView&&(x>3.51||dir.x>.16||front||back||ax>14.26||Math.abs(y-1.55)<1.39&&x>1.3))list.push('study');
 }
 if(up||ramp||outside&&(land||front)){
  if(x<3||outside)list.push('guest');
  if(x> -3||outside)list.push('suite');
 }
 return list;
}
let refining=false;
function levelFor(name){
 const choice=$('quality').selectedIndex;
 if(params.has('full'))return '';
 if(!refining)return choice===2?'':'-lite';
 if(name==='fittings'||name==='landing')return '';
 if(software||choice===0)return '-lite';
 if(choice===2)return '';
 if(['garden','avenue','guest','suite','study','dining','salon'].includes(name)){
  const [x,y]=({garden:[0,15],avenue:[0,-18],guest:[-9,2],suite:[9,2],study:[9,2],dining:[-9,2],salon:[0,5]})[name];
  if(Math.hypot(walker.x-x,walker.y-y)>8.8)return '-lite';
 }
 return '';
}
function loadZone(zone,onRead){
 const name=zone+levelFor(zone);
 if(!files.has(name))files.set(name,loadGLB(zone,name,onRead).catch(e=>{files.delete(name);throw e}));
 return files.get(name);
}
async function loadGLB(zone,name,onRead){
 const data=await unpack(name+'.glb',onRead);
 const room=await bounded(gltf.parseAsync(data,'estate/'),7500,zone+' 模型解码');
 const jobs=[];
 room.scene.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material,k=m.name,[map,art]=meta[k]||[];
  if(zone==='beach'&&k==='Spindrift'){o.visible=false;return}
  if(k==='Foreshore'){
   // Continuous water sheet slopes below the ocean beyond the sand edge.
   const sheet=new T.PlaneGeometry(240,5.6,1,28).rotateX(-Math.PI/2);
   const v=sheet.attributes.position;
   for(let i=0;i<v.count;i++){
    const z=v.getZ(i)-32.2;
    v.setXYZ(i,v.getX(i),-1.432-.051*Math.max(0,-z-31.65),z);
   }
   o.geometry=sheet;o.position.set(0,0,0);o.scale.setScalar(1);
  }
  const key=k+!!o.geometry.attributes.color+!!o.geometry.attributes.uv;
  o.castShadow=!['Air glass','Voile','Water','Atlantic','Nacre 2','Crystal','Foreshore'].includes(k);
  o.receiveShadow=true;
  if(k.startsWith("Palm")&&o.geometry.attributes.uv)leafShadow(o);
  if(materials.has(key)){o.material=materials.get(key);return}
  materials.set(key,m);mats[key]=m;
  m.shadowSide=T.DoubleSide;
  if(m.transparent)m.depthWrite=false;
  if(k.startsWith('Palm'))m.color.multiplyScalar(.57);
  if(k==='Voile')m.opacity=.71;
  if(k==='Silvered glass')m.roughness=.154;
  if(k==='Etched opal'){m.emissive.setRGB(1,.72,.4);m.emissiveIntensity=1.65}
  if(k==='Living brass'){m.roughness=.24;m.envMapIntensity=1.42}
  if(k==='Crystal')m.opacity=.095;
  if(k==='St Augustine')m.color.multiplyScalar(.44);
  if(k==='Calacatta'){m.color.setRGB(.823,.759,.632);m.roughness=.22}
  if(k==='Air glass')m.opacity=.092;
  if(k==='Water'||k==='Atlantic')m.roughness=.135;
  if(k==='Aged brass'){m.color.multiplyScalar(1.16);m.roughness=.31}
  if(k==='Voile')m.color.multiplyScalar(.935);
  if(k==='Porcelain'||k==='Celadon')m.roughness=.264;
  if(k==='Ivory')m.color.multiplyScalar(.923);
  if(map||art)jobs.push((async()=>{
    const pending=art?[tex(art,true)]:[tex(map+'_Diffuse',true),tex(map+'_nor_gl'),tex(map+'_Rough')];
    const [diffuse,normal,roughness]=await Promise.all(pending);
    m.map=diffuse;m.needsUpdate=true;dirty=true;
    if(art){
     m.color.setScalar(1);
     if(k==='Anatolia'){
       m.color.setRGB(.85,.94,.98);
       m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.265,.16,.098),.31);')};
       m.customProgramCacheKey=()=>'flax';
     }
     if(k==='Delft floral'){
       m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(vec3(.01,.04,.12),vec3(.87,.84,.68),smoothstep(.045,.265,dot(diffuseColor.rgb,vec3(.27,.66,.07))));')};
       m.customProgramCacheKey=()=>'glaze';
     }
     if(k==='Fortuny | ochre')m.color.setRGB(.85,1.56,1.92);
    } else {
     const gain={Marble012:k.endsWith('honed')?[1.198,1.116,.902]:[1.272,1.217,.992],Marble006:[1.4,1.25,.99],american_walnut_veneer:[1,1,1],waffle_pique_cotton:k.endsWith('cotton')?[2.38,2.32,2.16]:[1,1,1],rough_linen:[3.35,2.42,1.72],white_plaster_02:[3.58,3.68,4.1],white_oak_veneer:[2.58,3.14,4.98],marble_01:[2.2,3.13,4.8],coast_sand_01:[4,4,4]};
     m.color.multiply(new T.Color(...gain[map]));
     m.normalMap=normal;m.normalScale.setScalar(map.includes('plaster')?.14:map.startsWith('Marble')?.19:map.startsWith('waffle')?.68:.42);
     m.roughnessMap=roughness;m.roughness=Math.min(1,m.roughness*1.4);
    }
  })());
  animateMaterial(m,k);
  if(k.startsWith("Palm")&&o.geometry.attributes.uv)foliageShader(m);
 });
 // Never let an image decode or a hedge hold the entire visit hostage.
 if(zone==='garden')jobs.push(addGarden(room.scene,t,name.endsWith('-lite')).then(()=>{
  renderer.shadowMap.needsUpdate=true;dirty=true;
 }));
 const detail=Promise.allSettled(jobs).then(results=>{
  for(const row of results)if(row.status==='rejected')console.warn('Optional detail',zone,row.reason);
 });
 // Group fast map updates before first compilation, with a strict time limit.
 await Promise.race([detail,new Promise(resolve=>setTimeout(resolve,90))]);
 room.scene.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.material.userData.indirect)return;
  const m=o.material;applyLight(m,m.name);m.userData.indirect=true;
 });
 const pivot=new T.Group();
 pivot.add(room.scene);
 if(zone==='beach'){
  // Optional furnishings should never delay the shoreline or a first view.
  import('./strand.js').then(({furnishBeach})=>{
   const finishes=furnishBeach(pivot,tex);
   renderer.shadowMap.needsUpdate=true;dirty=true;
   return finishes;
  }).then(()=>{dirty=true}).catch(e=>console.warn('Beach finishes',e));
 }
 if(zone==='west'||zone==='east'){
  const sign=zone==='east'?1:-1;pivot.position.set(sign*1.192,0,7.18);
  room.scene.position.copy(pivot.position).negate();hinges.push([sign,pivot]);
 }
 pivot.name=name;pivot.visible=false;scene.add(pivot);return pivot;
}
const retried=new Set();
function syncZones(){
 const next=desired(),signature=next.map(n=>n+levelFor(n)).join(':');
 if(signature===sceneState)return;
 sceneState=signature;
 for(const [k,group] of zones)group.visible=next.includes(k);
 for(const z of next){
  loadZone(z).then(group=>{
   if(sceneState!==signature)return;
   const old=zones.get(z);if(old)old.visible=false;
   retried.delete(z);zones.set(z,group);group.visible=true;renderer.shadowMap.needsUpdate=true;dirty=true;
   setLights();
  }).catch(e=>{
   if(sceneState!==signature)return;
   console.warn('Zone unavailable',z,e);
   if(retried.has(z))return tell('部分空间未载入，请稍后重新进入');
   retried.add(z);tell('空间载入未完成，正在重试');
   setTimeout(()=>{if(live&&sceneState===signature){sceneState='';dirty=true}},2800);
  });
 }
}
function resize(){
 if(!renderer)return;
 const i=$('quality').selectedIndex;
 renderer.setPixelRatio(Math.min(devicePixelRatio,[.72,1.25,2][i],software?([480,780,1200][i]/Math.max(innerWidth,innerHeight)):Infinity));
 renderer.setSize(innerWidth,innerHeight,false);
 camera.aspect=innerWidth/innerHeight;camera.fov=2*Math.atan(Math.min(.735,.746/Math.max(1.25,camera.aspect)))*180/Math.PI;camera.updateProjectionMatrix();
 renderer.shadowMap.needsUpdate=true;dirty=true;
}
const keys=new Set(),stick=new T.Vector2(),speed=new T.Vector3();
let frames=0;
export function report(){return {frames,triangles:renderer.info.render.triangles,draws:renderer.info.render.calls,pos:camera.position.toArray(),seated,lights,software,door:walker?.door,height:walker?.height,weather:$('sky').selectedIndex,raining:!!fall?.visible,zone:[...zones.values()].filter(z=>z.visible).map(z=>z.name),ktx:!!ktx}}
let prev=0,walk=0,frameTime=0;
const seats=[
 ...cabanas.flatMap(([x,y])=>[-1,1].map(side=>[x+side*.81,y-.28,-.419,0,.034])),
 [-1.387,5.365,1.163,-1.075,-.054],[1.454,4.572,1.16,1.025,-.051],[1.456,6.154,1.16,1.857,-.05],[9.332,2.995,1.144,.04,.08],[10.89,-5.61,1.181,-1.57,.131],
 [2.87,11.138,.871,0,.087],[-2.87,11.138,.871,0,.087],[12.283,16.38,.981,0,.168],[-13.131,16.62,1.13,-1.326,.047],
 [9.219,10.06,4.682,0,-.136],[-9.219,10.06,4.682,0,-.136],
 [1.15,-4.39,4.668,.117,.008],[8.73,1.297,4.672,.256,.016],[-7.843,6.421,4.687,2.33,-.104]
];
function step(dt){
 let v=new T.Vector3(+keys.has('KeyD')-keys.has('KeyA')+stick.x,0,+keys.has('KeyS')-keys.has('KeyW')+stick.y);
 v.clampLength(0,1).multiplyScalar(keys.has('ShiftLeft')||keys.has('ShiftRight')?pace.run:pace.walk).applyAxisAngle(new T.Vector3(0,1,0),camera.rotation.y);
 speed.lerp(v,1-Math.exp(-14*dt));
 const p=camera.position;
 if(!seated){
  const ox=walker.x,oy=walker.y,onStairs=walker.ramp;
  walker.move(speed.x*dt,-speed.z*dt);
  if(onStairs&&!walker.ramp)$('spot').selectedIndex=walker.level?19:7;
  if(onStairs&&!walker.ramp)tell(walker.level?"已到二楼 · 向右是休闲厅和主卧，向左是客卧":"已到门厅 · 左转前往客厅");
  travel+=Math.hypot(ox-walker.x,oy-walker.y);walk=travel*5;
  p.set(walker.x,walker.height+1.65+($('bob').checked?.014*Math.sin(walk)*Math.min(1,speed.length()):0),-walker.y);
 }
 const old=walker.door;
 walker.door=T.MathUtils.clamp(walker.door+(doorOpen?1:-1)*dt*1.387,0,1);
 for(const [sign,pivot] of hinges)pivot.rotation.y=-sign*walker.door*1.582;
 if(old!==walker.door)renderer.shadowMap.needsUpdate=true;
 syncZones();
 if(!body.classList.contains('hidden'))drawRadar(walker,camera.rotation.y,p.x,-p.z);
 listenFrom(p.x,-p.z,p.y,camera.rotation.y,travel);
 const cx=Math.round(p.x/4)*4,cz=Math.round(p.z/4)*4;
 if(sun.target.position.x!==cx||sun.target.position.z!==cz){
  sun.position.sub(sun.target.position);sun.target.position.set(cx,1,cz);sun.position.add(sun.target.position);renderer.shadowMap.needsUpdate=true;
 }
 if(!software&&t.value-lastShadow>.087){renderer.shadowMap.needsUpdate=true;lastShadow=t.value}
}
let lastShadow=-1;
$('radar').onclick=()=>$('map').click();
$('map').onclick=()=>{keys.clear();stick.set(0,0);showPlan(walker)};
let counted=0,t0=0,frameFence,firstFrame;
function frame(now){
 if(!live)return;
 if($('plan').open){prev=now;requestAnimationFrame(frame);return}
 // A synchronous pixel read can block model downloads and decoding while
 // a CPU rasterizer is busy. Wait for the driver without blocking the UI.
 if(frameFence){
  const gl=renderer.getContext();
  if(gl.clientWaitSync(frameFence,0,0)===gl.TIMEOUT_EXPIRED){
   setTimeout(()=>requestAnimationFrame(frame),30);return;
  }
  gl.deleteSync(frameFence);frameFence=null;
 }
 if(!t0)t0=now;
 const dt=Math.min(.09,(now-prev)/1000);prev=now;breeze(dt,$("sky").selectedIndex);step(dt);t.value=now/1000;
 if(dirty||speed.length()>.01||now-frameTime>(software?68:16)){
  photograph();
  if(!frames&&!software&&!params.has('full')){
   setTimeout(()=>{refining=true;dirty=true;sharpen()},950);
  }
  if(software){
    const gl=renderer.getContext();
    frameFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
  }
  if(firstFrame)reportView();
  firstFrame?.();firstFrame=null;
  frames++;frameTime=performance.now();
  if(frameTime-t0>=1700){
   $('fps').textContent=((frames-counted)*1000/(frameTime-t0)).toFixed(1)+' FPS  ·  '+canvas.width+' × '+canvas.height+(software?'  ·  CPU':'');
   t0=frameTime;counted=frames;
  }dirty=false;
 }
 if(software&&speed.length()<.01&&!dirty)setTimeout(()=>requestAnimationFrame(frame),95);
 else requestAnimationFrame(frame);
}
export async function prepareTour(page,progress=()=>{}){
 album=page;
 $('sky').selectedIndex=page===2?terraceHour():book[page][4]??(page===1?0:1);
 if(!ready)await init(progress);
 await openSpace(book[album][3],progress);
 progress(96,'正在绘制首帧…');
}
export function enter(page,view){
 go(book[page][3]);
 if(!view&&page===2)camera.rotation.set(-.071,0,0);
 if(view)camera.rotation.set(view.pitch,-view.yaw,0);
 prev=t0=performance.now();counted=frames;
 body.classList.add('live');live=true;rainSound(rain.value>.5);sharpen();requestAnimationFrame(frame);
 tell('拖动环顾　·　WASD 移动　·　H 隐藏界面');
 return new Promise(resolve=>{firstFrame=resolve});
}
$('close').onclick=()=>{body.className='';live=false;firstFrame?.();firstFrame=null;document.exitPointerLock();keys.clear();rest()};
function reportView(){
 if(live)document.dispatchEvent(new CustomEvent('villa-view',{detail:{
  mode:'walk',spot:$('spot').selectedIndex,sky:$('sky').selectedIndex
 }}));
}
$('sky').onchange=()=>{timeOfDay();reportView()};$('quality').onchange=()=>{resize();sharpen()};$('spot').onchange=e=>{go(e.target.selectedIndex);reportView()};
$('lights').onclick=()=>{lights=!lights;setLights()};
let standPose;
$('sit').onclick=()=>{
 if(seated){
  seated=false;$('sit').textContent='坐下';camera.rotation.copy(standPose);dirty=true;return;
 }
 if(walker.ramp)return tell('请先走到楼层平台');
 const distance=([x,y])=>Math.hypot(walker.x-x,walker.y-y);
 const place=seats.filter(s=>(s[2]>3)===!!walker.level&&(s[2]<0)===(walker.y>=24.09)).sort((a,b)=>distance(a)-distance(b))[0];
 if(!place||distance(place)>6.8)return tell('请靠近沙发、阳台座椅或池畔躺椅');
 const [x,y,h,ry,rx]=place;standPose=camera.rotation.clone();
 seated=true;$('sit').textContent='起身';camera.position.set(x,h,-y);camera.rotation.set(rx,ry,0);dirty=true;
};
$('door').onclick=()=>{
 if(walker.height>1||Math.abs(walker.x)<1.54&&walker.y> -7.51&&walker.y< -5.712)
  return tell(walker.height>1?'请先下楼到门厅':'请退到门扇之外再操作');
 doorOpen=!doorOpen;$('door').textContent=doorOpen?'关门':'开门';dirty=true;
 tell(doorOpen?'前院双门已打开':'前院双门已关闭');
};
$('config').onclick=()=>$('prefs').classList.toggle('open');
$('photo').onclick=()=>{
 photograph();const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='PalmBeach.png';a.click();
};

addEventListener('resize',resize);
addEventListener('keydown',e=>{
 if(live&&!$('plan').open){if(e.code==='KeyM'&&!e.repeat){$('map').click();return}keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)$('door').click();if(e.code==='KeyH'&&!e.repeat)body.classList.toggle('hidden')}});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();stick.set(0,0)});
canvas.ondblclick=()=>canvas.requestPointerLock()?.catch(()=>tell('继续拖动即可环顾'));
let pointers=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,move:e.pointerType==='touch'&&e.clientX<innerWidth/2})};
canvas.onpointerup=canvas.onpointercancel=e=>{if(pointers.get(e.pointerId)?.move)stick.set(0,0);pointers.delete(e.pointerId)};
canvas.onpointermove=e=>{
 const p=pointers.get(e.pointerId);
 if(!p&&!document.pointerLockElement)return;
 if(p?.move){stick.set((e.clientX-p.x)/63,(e.clientY-p.y)/63);return}
 const d=Number($('speed').value)*.00064;
 camera.rotation.y-=e.movementX*d;camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-e.movementY*d,-1.47,1.47);dirty=true;
};
