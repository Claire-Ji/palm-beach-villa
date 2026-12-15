// World-space capillary waves, shoaling colour and sky reflections.
import * as T from 'three';
export const rain={value:0};
const reflectionMap={value:null},ready={value:0};
export const gold={value:0},fillHue={value:new T.Color()};
const probes=new Map();
let current=-1;
export function setWaterTime(i){
 current=i;ready.value=0;
 gold.value=[.32,.0,1,0,0][i];
 fillHue.value.setHex([0xfff6ec,0xfffdf4,0xffdbb3,0xffcca0,0xe1eeff][i]);
 const file=['first-light','high-sun','veranda61','blue-hour','rain121'][i];
 if(!probes.has(i))probes.set(i,new T.TextureLoader().loadAsync('quick/'+file+'-small.webp').then(t=>{
  t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.needsUpdate=true;
  return t;
 }));
 probes.get(i).then(t=>{
  if(current===i){reflectionMap.value=t;ready.value=1}
 }).catch(()=>probes.delete(i));
}
export const solar={value:new T.Vector3()}, sunHue={value:new T.Color()}, illuminance={value:1};
export function surface(s,k){
 s.uniforms.shower=rain;s.uniforms.goldenHour=gold;
 if(k==='Water'){
  s.uniforms.probeMap=reflectionMap;s.uniforms.hasProbe=ready;
 }
 s.uniforms.solar=solar;s.uniforms.sunHue=sunHue;s.uniforms.illuminance=illuminance;
 s.fragmentShader=`
 ${k==='Water'?'uniform sampler2D probeMap;uniform float hasProbe;':''}
 uniform vec3 solar;
 uniform float shower,goldenHour;
 // Slopes of concentric capillary waves with stochastic impacts in world metres.
 vec2 impact(vec2 pos, float t){
   vec2 cell=floor(pos);
   vec2 slope=vec2(0.);
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 ix=cell+vec2(float(i),float(j));
    vec3 p3=fract(ix.xyx*vec3(.1031,.103,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    vec3 seed=fract((p3.xxy+p3.yzz)*p3.zyx);
    vec2 v=pos-ix-seed.xy;
    float r=length(v),age=fract(t+seed.z);
    float d=r-age*.68;
    float envelope=exp(-d*d*137.)*(1.-age)*smoothstep(0.,.038,r);
    slope+=v/max(.001,r)*cos(d*53.)*envelope;
   }
   return slope;
 }
 uniform vec3 sunHue;
 uniform float illuminance;
 mat2 shear(float t){float c=cos(t),s=sin(t);return mat2(c,s,-s,c);}
 float surfaceWave(vec2 uv,float t){
   return sin(uv.x+sin(uv.y*1.2+t*.735)*.61+t)+.58*sin(uv.y*1.813-uv.x*.24-t*.84)+.25*cos(uv.x*3.13+uv.y*.66+t*.992);
 }
 `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 q=worldCoord.xz;
   float distToEye=length(cameraPosition-worldCoord);
   float nearFade=1.-smoothstep(20.,80.,distToEye);
   vec2 p=q;
   p.x+=.38*sin(p.y*1.822+sin(p.x*.7)+tick*.49);
   p.y+=.21*cos(p.x*2.06+.62*p.y+tick*.85)+.146*sin(p.y*1.62+tick*.37);
   float a=surfaceWave(shear(.74)*p*vec2(3.6,5.1),tick*1.166);
   float b=surfaceWave(shear(2.93)*p*vec2(5.68,6.72),-tick*1.511);
   float c=surfaceWave(shear(1.18)*p*vec2(11.11,12.33),tick*1.28);
   float wk=surfaceWave(vec2(p.x*.84,p.y*2.86),tick*.58);
   float ripple=nearFade*(.58*a+.45*b+.26*c)+wk*.46;
   vec3 nw=normalize(vec3((a+.38*c)*.050*nearFade+.011*wk,1.,(b-.46*c)*.07*nearFade+.022*wk));
   if(shower>.01&&distToEye<24.){
    vec2 waves=impact(q*3.02,tick*1.94);
    nw.xz+=waves*.173*shower*(1.-smoothstep(9.,24.,distToEye));
    nw=normalize(nw);
   }
   normal=normalize(mat3(viewMatrix)*nw);
   vec3 eye=normalize(cameraPosition-worldCoord);
   float fresnel=pow(1.-max(0.,dot(eye,nw)),4.);
   float spec=max(dot(reflect(-solar,nw),eye),0.);
   // Only waves facing the solar half-vector catch the sun. At grazing
   // incidence the same distribution of slopes forms a long broken path.
   vec3 bisector=normalize(eye+solar);
   vec2 mismatch=bisector.xz/max(.1,bisector.y)-nw.xz;
   float miss=dot(mismatch,mismatch);
   float glitter=(.54*pow(spec,183.)+exp(-miss*46.)*1.31+exp(-miss*285.)*5.7);
   glitter*=smoothstep(.18,.45,illuminance)*(1.-shower)*(.65+1.11*goldenHour);

   ${k==='Water'?`
    vec2 cell=p*4.23;
    vec2 tex=cell+vec2(.61*cos(cell.y*1.1+tick*.73),.63*sin(cell.x*.71-tick*.69));
    float v1=sin(tex.x+.27*sin(tex.y*3.12+tick*.22))+cos(tex.y+.23*sin(tex.x*2.381));
    float v2=cos(tex.x*.88-tex.y*1.71+tick*.381)+.64*sin(tex.y*1.61+.35*tick);
    float caustic=exp(-8.5*abs(v1))+.68*exp(-9.*abs(v2));
    vec3 shallow=mix(vec3(.006,.168,.192),vec3(.021,.492,.451),.55+.24*ripple);
    vec3 baseWater=shallow*(.52+.14*ripple)+vec3(.039,.24,.216)*caustic;
    diffuseColor.a=.90;
   `:`
    float shoal=smoothstep(31.,67.,-q.y);
    vec3 baseWater=mix(vec3(.018,.355,.356),vec3(.003,.093,.16),shoal)*(.83+.20*ripple);
    baseWater+=.018*vec3(.72,1.,1.)*sin(dot(q,vec2(.01,2.3))+tick*.82);
    baseWater=mix(baseWater,vec3(.045,.147,.191),smoothstep(110.,480.,-q.y));
   `}
   baseWater=mix(baseWater,baseWater*vec3(.44,.47,.53)+vec3(.008,.026,.033),shower);
   baseWater*=mix(vec3(1.),vec3(1.09,.57,.49),goldenHour);
   diffuseColor.rgb=baseWater;
 `).replace('#include <opaque_fragment>',`
   vec3 reflection=mix(vec3(.179,.36,.51),vec3(.462,.641,.717),.5+.17*ripple)*sunHue;
   reflection=mix(reflection,vec3(.69,.312,.156)*(.85+.114*ripple),goldenHour*.77);
   reflection=mix(reflection,vec3(.35,.451,.503)*(.9+.052*ripple),shower);
   ${k==='Water'?`
   if(hasProbe>.5){
    vec3 ray=reflect(-eye,nw);
    ray.y=max(.015,ray.y);
    // Correct the probe direction for the approximate facade and palms.
    vec3 boundary=vec3(ray.x<0.?-10.6:10.6,10.1,ray.z<0.?-28.5:-8.37);
    vec3 times=(boundary-worldCoord)/(sign(ray)*max(abs(ray),vec3(.00001))+vec3(.000001));
    vec3 hit=worldCoord+ray*max(.01,min(times.x,min(times.y,times.z)));
    vec3 v=normalize(hit-vec3(-.23,1.65,-9.78));
    v.y=max(.01,v.y);
    vec2 uv=vec2(.5+atan(v.x,-v.z)*.159154943,.5+asin(v.y)*.318309886);
    reflection=textureLod(probeMap,uv,.71).rgb*(.88+.79*goldenHour+.34*shower);
   }`:''}
   vec3 waterBright=mix(baseWater,reflection,min(.942,.071+.71*fresnel+goldenHour*.132+shower*.109))*illuminance;
   waterBright+=shower*vec3(.055,.072,.079)*smoothstep(.09,.245,length(nw.xz));
   outgoingLight=mix(waterBright,outgoingLight,.14-.072*shower)+sunHue*glitter*illuminance*(1.-shower*.953);
   ${k==='Water'?'outgoingLight+=vec3(.013,.172,.21)*(1.-smoothstep(.12,.38,illuminance))*(.86+.13*ripple);':''}
   ${k==='Foreshore'?`
    float line=30.72+.34*sin(q.x*.41)+.19*cos(q.x*1.07);
    float swash=.29*sin(tick*.95+q.x*.126)+.082*sin(3.3*q.x-tick*.75);
    float depth=-q.y-line+swash+.026*ripple;
    if(depth<0.)discard;
    // Fragmented foam is carried up the beach and thins as it drains.
    vec2 cell=p*vec2(17.,38.);
    float bubbles=.48+.17*sin(cell.x+2.*a)+.19*cos(cell.y+b)+.12*c;
    float front=exp(-depth*4.4);
    float breaker=pow(max(0.,cos(depth*5.8+tick*1.64+wk*.46)),5.);
    float lace=front*(.44+.68*bubbles)+.52*breaker*smoothstep(.27,.85,bubbles);
    vec3 foamColor=vec3(.92,.98,1.)*sunHue*illuminance;
    outgoingLight=mix(outgoingLight,foamColor,clamp(lace,0.,.9));
   `:''}
   #include <opaque_fragment>
 `);
}
