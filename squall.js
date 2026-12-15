// A camera-centred volume of world-space drops. The depth buffer hides rain
// behind walls and trees, while covered parts of the house stay dry.
import * as T from 'three';
export function shower(clock,lite){
 const count=lite?12700:34000;
 const points=new Float32Array(count*6),seeds=new Float32Array(count*2);
 for(let i=0;i<count;i++){
  const x=Math.random()*46,y=Math.random()*11,z=Math.random()*46;
  points.set([x,y,z,x,y,z],i*6);
  const seed=.15+.85*Math.random();seeds.set([-seed,seed],i*2);
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.BufferAttribute(points,3));
 geom.setAttribute('tip',new T.BufferAttribute(seeds,1));
 const mat=new T.ShaderMaterial({
  uniforms:{clock},transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
  vertexShader:`
   attribute float tip;
   uniform float clock;
   varying float strength;
   void main(){
    float seed=abs(tip);
    float fall=mod(position.y-clock*(6.35+seed*2.63),11.);
    vec2 offset=position.xz+vec2(-.149,-.039)*fall;
    vec2 ground=mod(offset-cameraPosition.xz+23.,46.)-23.+cameraPosition.xz;
    float y=fall-1.64;
    vec3 p=vec3(ground.x,y,ground.y);
    if(tip>0.)p+=vec3(.162,-1.,.042)*(.048+seed*.094);
    float x=abs(p.x),siteY=-p.z;
    bool home=x<14.85 && siteY>-7.65 && siteY<9.34;
    bool arcade=siteY>=9.34&&siteY<11.22&&x>4.74&&x<14.54&&y<3.45;
    bool portico=x<2.94&&siteY<-7.15&&siteY>-10.34&&y<3.6;
    bool canopy=(distance(p.xz,vec2(-3.44,-10.72))<1.36||distance(p.xz,vec2(3.65,-11.24))<1.36)&&y<2.45;
    float d=length(cameraPosition-p);
    strength=(home||arcade||portico||canopy)?0.:smoothstep(.56,2.,d)*(1.-smoothstep(4.,21.,d));
    strength*=mix(.045,.275,seed)*(tip>0.?1.:.08);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float strength;
   void main(){gl_FragColor=vec4(.77,.846,.9,strength);}
  `
 });
 const fall=new T.LineSegments(geom,mat);fall.frustumCulled=false;fall.renderOrder=4;
 return fall;
}
