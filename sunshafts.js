// Single scattering integrated between the camera and the visible surface.
// Reuse Three's sun shadow atlas, so the fanlights, palms and blinds all cut
// the same holes in the light field as in the floor shadows.
import * as T from 'three';
const vertexShader=`
 varying vec2 screen;
 void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const integrate=`
 #include <packing>
 varying vec2 screen;
 uniform sampler2D depths,occluders;
 uniform mat4 inverseViewProjection,lightMatrix;
 uniform vec3 eye,sunDir;
 uniform int steps;
 uniform float strength;
 float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
  float depth=texture2D(depths,screen).r;
  vec4 world=inverseViewProjection*vec4(screen*2.-1.,2.*depth-1.,1.);
  vec3 toHit=world.xyz/world.w-eye;
  float distanceToHit=length(toHit);
  vec3 ray=toHit/max(.0001,distanceToHit);
  // Clip to the house envelope, with a short atmospheric tail in the loggia.
  vec3 inv=1./(ray+vec3(.000001));
  vec3 p0=(vec3(-14.38,.028,-11.07)-eye)*inv;
  vec3 p1=(vec3(14.38,6.65,7.08)-eye)*inv;
  vec3 lo=min(p0,p1),hi=max(p0,p1);
  float start=max(0.,max(lo.x,max(lo.y,lo.z)));
  float end=min(min(hi.x,min(hi.y,hi.z)),min(21.,distanceToHit));
  float span=end-start;
  float zGuide=clamp(distanceToHit/18.,0.,1.);
  if(span<=.0){gl_FragColor=vec4(0.,0.,0.,zGuide);return;}
  float delta=span/float(steps);
  float dist=start+noise(gl_FragCoord.xy)*delta;
  vec3 p=eye+ray*dist;
  vec3 texel=(lightMatrix*vec4(p,1.)).xyz;
  vec3 advance=(lightMatrix*vec4(ray*delta,0.)).xyz;
  float integrated=0.;
  for(int i=0;i<64;i++){
   if(i>=steps)break;
   float blocker=unpackRGBAToDepth(texture2D(occluders,texel.xy));
   float sunlit=step(texel.z-.000038,blocker);
   vec2 mask=abs(texel.xy-.5);
   float bounds=1.-smoothstep(.47,.5,max(mask.x,mask.y));
   // Dry, sea-facing rooms carry the strongest window light.
   float passage=smoothstep(-10.15,-8.9,p.z)*(1.-smoothstep(-5.5,-1.5,p.z));
   // Trace the incoming ray back to the curtain plane. Light penetrating
   // translucent folds is weaker than the unobstructed part of the window.
   vec2 entry=p.xy+(p.z+8.49)*sunDir.xy/max(.1,-sunDir.z);
   float edge=abs(mod(entry.x+1.6,3.2)-1.6);
   float sheer=smoothstep(.87,1.36,edge);
   float density=passage*(1.-.73*sheer);
   // Fine window divisions and gathered sheers separate the wider shafts.
   float folded=.5+.5*sin(entry.x*26.1+entry.y*.44+sin(entry.x*9.27));
   density*=1.-.59*folded*smoothstep(.52,1.08,edge);
   integrated+=sunlit*bounds*(.028+.972*density)*max(.18,1.-.041*dist);
   texel+=advance;p+=ray*delta;dist+=delta;
  }
  float mu=clamp(dot(ray,sunDir),-1.,1.);
  // Henyey–Greenstein phase function for forward scattering by humid air.
  float g=.58;
  float phase=(1.-g*g)*.07957747/pow(1.+g*g-2.*g*mu,1.5);
  // Favor continuous paths of sunlight over scattered, isolated samples.
  float path=integrated*delta;
  float beam=path*(.56+1.22*smoothstep(.42,2.9,path))*(.023+.277*phase)*strength;
  gl_FragColor=vec4(beam,span*.004*strength,0.,zGuide);
 }
`;
const combine=`
 varying vec2 screen;
 uniform sampler2D picture,air,depths;
 uniform vec2 pitch,viewScale;
 uniform vec3 tint;
 uniform float nearZ,farZ;
 void main(){
  vec3 color=texture2D(picture,screen).rgb;
  float z=texture2D(depths,screen).r;
  float dist=nearZ*farZ/max(.001,farZ-z*(farZ-nearZ));
  float guide=min(dist*length(vec3((screen-.5)*viewScale,1.))/18.,1.);
  vec2 light=vec2(0.);float total=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec4 tap=texture2D(air,screen+vec2(float(i),float(j))*pitch);
   float weight=(i==0&&j==0?3.:1.)/(1.+38.*abs(tap.a-guide));
   light+=tap.rg*weight;total+=weight;
  }
  light/=total;
  // Preserve detail in bright skies and in backlit white fabric.
  float luminance=dot(color,vec3(.2126,.7152,.0722));
  color=color*exp(-light.y)+light.x*tint*vec3(1.,.936,.775)/(1.+.72*luminance);
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;
// Slow indoor convection. Motes share both the sun map and the room's depth
// buffer. Unlit motes, as well as those beyond the nearest surface, disappear.
function dust(uniforms){
 let seed=872481;
 const sample=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const coords=new Float32Array(3*4600);
 for(let i=0;i<coords.length;i+=3){
  coords[i]=28.5*(sample()-.5);coords[i+1]=.15+6.4*sample();
  coords[i+2]=-8.94+7.93*sample();
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(coords,3));
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   #include <packing>
   uniform float elapsed,scalePixels,strength;
   uniform sampler2D occluders;
   uniform mat4 lightMatrix;
   varying float brightness;
   void main(){
    vec3 p=position;float phase=dot(p,vec3(12.4,5.9,3.37));
    float t=elapsed*(.14+.034*cos(phase));
    p.x+=.105*sin(phase+1.27*t);
    p.y+=.106*cos(1.67*phase+t);
    p.z+=.13*sin(t*.74-phase);
    vec3 uvw=(lightMatrix*vec4(p,1.)).xyz;
    float z=unpackRGBAToDepth(texture2D(occluders,uvw.xy));
    vec4 view=modelViewMatrix*vec4(p,1.);
    float d=length(view.xyz);
    float sunlit=step(uvw.z,z)*step(max(abs(uvw.x-.5),abs(uvw.y-.5)),.495);
    float mote=.5+.5*cos(18.8*phase);
    brightness=strength*sunlit*(.014+.32*pow(mote,3.))*(.7+.3*cos(t*3.+phase));
    brightness*=smoothstep(.53,1.47,d)*(1.-smoothstep(3.,8.5,d));
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp(scalePixels*(.55+1.32*mote)/max(.8,d),1.,4.6);
   }`,
  fragmentShader:`
   uniform vec3 tint;
   varying float brightness;
   void main(){
    vec2 uv=gl_PointCoord-.5;
    gl_FragColor=vec4(tint,brightness*exp(-18.*dot(uv,uv)));
   }`
 });
 const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;return cloud;
}
const val=value=>({value});
export function windowLight(renderer,sun,software){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
 const picture=new T.WebGLRenderTarget(1,1,{
  type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1),
  samples:!hdr?0:Math.min(4,renderer.capabilities.maxSamples)
 });
 const air=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:hdr?T.HalfFloatType:T.UnsignedByteType});
 const geometry=new T.PlaneGeometry(2,2);
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 function quad(fragmentShader,uniforms){
  const q=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,depthTest:false}));
  q.frustumCulled=false;return q;
 }
 const u={depths:val(picture.depthTexture),occluders:val(null),lightMatrix:val(sun.shadow.matrix),
  eye:val(new T.Vector3()),sunDir:val(new T.Vector3()),inverseViewProjection:val(new T.Matrix4()),
  steps:val(32),strength:val(1)};
 const f={depths:u.depths,picture:val(picture.texture),air:val(air.texture),pitch:val(new T.Vector2()),viewScale:val(new T.Vector2()),
  tint:val(new T.Color()),nearZ:val(.042),farZ:val(1600)};
 const grains=dust({elapsed:val(0),scalePixels:val(1),strength:u.strength,tint:f.tint,
  lightMatrix:u.lightMatrix,occluders:u.occluders});
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const rays=quad(integrate,u),finish=quad(combine,f),size=new T.Vector2();
 return function render(scene,view,mode,quality,amount){
  if(!amount||mode>=3||!hdr){
   renderer.render(scene,view);return;
  }
  renderer.getDrawingBufferSize(size);
  const ratio=Math.min(.58,(software?[200,312,432]:[336,548,816])[quality]/Math.max(size.x,size.y));
  picture.setSize(size.x,size.y);
  air.setSize(Math.max(1,Math.round(size.x*ratio)),Math.max(1,Math.round(size.y*ratio)));
  renderer.setRenderTarget(picture);
  renderer.render(scene,view);
  u.occluders.value=sun.shadow.map.texture;
  u.inverseViewProjection.value.multiplyMatrices(view.matrixWorld,view.projectionMatrixInverse);
  u.eye.value.copy(view.position);
  u.sunDir.value.subVectors(sun.position,sun.target.position).normalize();
  u.steps.value=(software?[14,24,36]:[22,40,60])[quality];
  u.strength.value=amount*[.92,1,.65][mode];
  f.viewScale.value.set(2/view.projectionMatrix.elements[0],2/view.projectionMatrix.elements[5]);
  f.nearZ.value=view.near;f.farZ.value=view.far;
  f.pitch.value.set(.92/air.width,.92/air.height);
  f.tint.value.copy(sun.color);
  if(!motion.matches&&quality>0&&view.position.z> -10.5&&view.position.z<4){
   const props=grains.material.uniforms;
   props.elapsed.value=performance.now()*.001;
   props.scalePixels.value=size.y*.0038;
   renderer.autoClear=false;
   try{renderer.render(grains,view)}finally{renderer.autoClear=true}
  }
  renderer.setRenderTarget(air);renderer.render(rays,camera);
  renderer.setRenderTarget(null);renderer.render(finish,camera);
 };
}
