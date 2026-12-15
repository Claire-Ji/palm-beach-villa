// Dimensions are metres. A shared wind field travels across the garden. The
// clock slows down gracefully on low frame rates and pauses with the tour.
import * as T from 'three';
const clock={value:0},gain={value:0},motion=matchMedia('(prefers-reduced-motion: reduce)');
const strengths=[.38,.56,.44,.25,1];
export function breeze(dt,mode){
 clock.value=(clock.value+Math.min(.061,Math.max(dt,0)));
 gain.value=motion.matches?0:gain.value+(strengths[mode]-gain.value)*(1-Math.exp(-1.35*dt));
}
function deform(shader,hedge){
 shader.uniforms.windTime=clock;shader.uniforms.windGain=gain;
 shader.vertexShader='uniform float windTime,windGain;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  mat4 framePlant=modelMatrix;
  ${hedge?'framePlant*=instanceMatrix;':''}
  vec3 anchor=(framePlant*vec4(transformed,1.)).xyz;
  ${hedge?`
    float weight=.013*smoothstep(.045,.87,position.y);
    float delay=.5+.48*sin(framePlant[3].x*1.752-framePlant[3].z*.731);
  `:`
    float weight=.08*clamp(uv.x,0.,1.);
    float delay=uv.y;
  `}
  float wave=windTime-dot(anchor.xz,vec2(.241,.118))-delay*.69;
  float gust=.74+.16*sin(.517*wave)+.1*cos(.294*wave+.37*anchor.z);
  float flex=wave-.18*anchor.y-2.7*weight;
  float sweep=.21+.56*sin(1.08*flex)+.155*sin(1.57*flex+.67)+.069*sin(2.88*flex-delay);
  vec3 offset=vec3(.90*sweep,-.139*sweep+.048*sin(2.16*flex),.32*sweep+.123*cos(.79*wave));
  transformed+=inverse(mat3(framePlant))*offset*(weight*windGain*gust);
 `);
}
export function foliageShader(material,hedge=false){
 const previous=material.onBeforeCompile;
 const key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-wind-'+hedge;
 material.onBeforeCompile=(s,r)=>{previous(s,r);deform(s,hedge)};
}
const depth=new Map();
export function leafShadow(mesh,hedge=false){
 if(!depth.has(hedge)){
  const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  foliageShader(m,hedge);depth.set(hedge,m);
 }
 mesh.customDepthMaterial=depth.get(hedge);
}
