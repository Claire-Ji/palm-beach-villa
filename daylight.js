import {cabanas} from './walk.js';
import * as T from 'three';
import {foliageShader,leafShadow} from './breeze.js';
import {rain,fillHue,gold} from './shore.js';
import {unpack} from './stream.js';
let field;
export const interior={value:1};
export async function readLight(){
 const buf=await unpack('indirect.bin');
 field=new T.DataTexture(new Uint8Array(buf),1024,1024,T.RGBAFormat);
 field.magFilter=field.minFilter=T.LinearFilter;
 field.needsUpdate=true;
}
export function applyLight(m,k){
 if(['Atlantic','Foreshore','Water','Spindrift','Air glass','Crystal','Opaline'].includes(k))return;
 const original=m.onBeforeCompile, key=m.customProgramCacheKey();
 const damp=['Honed | sand','Limestone | rain film','St Augustine','Sand','Seal coat','Barrel clay'].includes(k);
 const polished=['Honed | sand','Limestone | rain film','Calacatta','Oak | parquet','Living brass','Aged brass','Pearl grey | slab','Pearl grey | honed'].includes(k);
 m.customProgramCacheKey=()=>key+polished+'-estate-'+(damp||k.startsWith('Pique |')?k:'dry')+(k==='Calacatta'?'vein':k==='St Augustine'?'grass':'soft');
 m.onBeforeCompile=(shader,r)=>{
  original(shader,r);
  shader.uniforms.indirectField={value:field};
  shader.uniforms.interiorFill=interior;
  shader.uniforms.fillHue=fillHue;
  shader.uniforms.goldenHour=gold;
  if(polished)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=max(.135,roughnessFactor*(1.-.245*goldenHour));
  `);
  if(k.startsWith('Pique |'))shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #ifdef USE_MAP
     diffuseColor.rgb*=dot(texture2D(map,vMapUv).rgb,vec3(.2126,.7152,.0722));
    #endif
  `);
  if(damp){
   shader.uniforms.wetness=rain;
   shader.fragmentShader='uniform float wetness;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     vec2 slab=estatePosition.xz;
     float edge=max(abs(slab.x)-14.56,max(-slab.y-9.27,slab.y-7.53));
     float film=wetness*smoothstep(-.02,.74,edge);
     ${k==='Sand'?`
      vec2 cabana=slab.x<0.?vec2(${cabanas[0].join(',')}):vec2(${cabanas[1].join(',')});
      vec2 local=vec2(slab.x,-slab.y)-cabana;
      vec2 chaise=vec2(abs(local.x)-.81,local.y);
      float shade=1.-smoothstep(.0,.53,length(max(abs(chaise)-vec2(.21,.81),vec2(0.))));
      float tableShade=1.-smoothstep(.06,.41,length(local-vec2(0.,.25)));
      diffuseColor.rgb*=1.-.52*shade-.42*tableShade;
      float wash=-slab.y-.36*sin(.41*slab.x)-.19*cos(1.07*slab.x);
      float tide=smoothstep(29.55,30.63,wash+.047*sin(11.*slab.x));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.57,.50),tide);
      roughnessFactor=mix(roughnessFactor,.26,tide);
     `:''}
     float pool=.48+.19*sin(2.3*slab.x+sin(slab.y*2.))+.134*sin(3.34*slab.y+.77*slab.x)+.097*cos(6.37*slab.x-2.5*slab.y);
     diffuseColor.rgb*=1.-film*(.241+.271*pool);
     roughnessFactor=mix(roughnessFactor,${k==='Honed | sand'||k==='Limestone | rain film'||k==='Seal coat'?'.24-.186*pool':'.44-.093*pool'},film);
   `);
  }
  shader.vertexShader='varying vec3 estatePosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    estatePosition=(modelMatrix*vec4(transformed,1.)).xyz;
  `);
  shader.fragmentShader='varying vec3 estatePosition;uniform sampler2D indirectField;uniform float interiorFill,goldenHour;uniform vec3 fillHue;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 locationUV=estatePosition.xz*vec2(1.,-1.)/48.+.5;
   vec4 terms=texture2D(indirectField,locationUV);
   float up=smoothstep(3.24,3.49,estatePosition.y);
   float ground=estatePosition.y-3.52*up;
   vec2 bounce=mix(terms.rg,terms.ba,up);
   float contact=mix(bounce.r,1.,smoothstep(.048,.23,ground));
   // Warm diffuse light from the ceiling, falling off across the thresholds.
   vec3 room=estatePosition*vec3(1.,1.,-1.);
   float inside=(1.-smoothstep(14.09,14.44,abs(room.x)))*(1.-smoothstep(7.82,8.16,abs(room.z-.9)))*(1.-smoothstep(6.49,6.76,room.y))*smoothstep(-.13,0.,room.y);
   vec3 returnLight=fillHue*(.309+.473*(1.-bounce.g)+.137*up);
   vec2 spot=(up>.5?(room.x>0.?vec2(11.85,5.61):vec2(-10.63,-4.72)):vec2(6.62,-4.93));
   vec3 dist=(room-vec3(spot.x,1.86+3.52*up,spot.y))*vec3(1.48,1.08,.56);
   returnLight+=.71*vec3(1.,.832,.592)*exp(-dot(dist,dist));
   // Cove and joinery lights. Local ellipses avoid raising the exposure of
   // the bright seaside rooms. Fade towards windows and across lit surfaces.
   if(inside>.0 && room.z<4.6){
    vec2 hall=(room.xz-vec2(-2.81,-3.26))/vec2(1.46,2.83);
    vec2 gallery=(room.xz-vec2(1.57,-3.86))/vec2(2.12,2.4);
    vec2 closet=(room.xz-vec2(11.3,-1.79))/vec2(2.8,1.43);
    vec2 library=(room.xz-vec2(10.7,-1.82))/vec2(2.41,1.84);
    vec2 kitchen=(room.xz-vec2(-8.49,-4.73))/vec2(2.31,1.67);
    vec2 bath=(room.xz-vec2(11.95,2.52))/vec2(1.64,1.83);
    float island=.83*exp(-dot(hall,hall))+.71*exp(-dot(gallery,gallery));
    island+=mix(.58*exp(-dot(kitchen,kitchen))+.62*exp(-dot(library,library)),
                1.19*exp(-dot(closet,closet))+.54*exp(-dot(bath,bath)),up);
    float sheltered=1.-smoothstep(.39,.87,bounce.g);
    float lit=dot(outgoingLight,vec3(.2126,.7152,.0722));
    float reflected=(.29+.49*sheltered)*(1.-smoothstep(.28,1.3,lit));
    float wash=.71+.29*max(0.,inverseTransformDirection(normal,viewMatrix).y);
    returnLight+=vec3(1.,.827,.665)*(island+.46*exp(-dot(dist,dist)))*reflected*wash;
   }
   // Respect dark contact shadows, metallic objects, the sky and specular peaks.
   ${polished?'outgoingLight+=.84*goldenHour*reflectedLight.directSpecular;':''}
   outgoingLight+=inside*interiorFill*returnLight*diffuseColor.rgb*(1.-metalnessFactor)/(1.+outgoingLight*.62);
   outgoingLight*=mix(.996,contact*(.18+.92*bounce.g),1.-smoothstep(.481,.499,max(abs(locationUV.x-.5),abs(locationUV.y-.5))));
   ${k==='Calacatta'?`
    vec3 p=estatePosition;
    float q=p.x+p.z*.634+p.y*1.41;
    float f=q*4.81+.396*sin(p.z*2.68+q*3.15)+.217*sin(q*7.7+p.z*8.97)+.078*sin(p.z*34.+p.y*36.+p.x*13.32);
    outgoingLight*=1.-.38*pow(abs(cos(f)),76.)-.135*pow(abs(cos(f*.371)),11.);
   `:''}
   ${k==='St Augustine'?`
    vec2 p=estatePosition.xz;
    float blade=fract(sin(dot(floor(p*89.),vec2(12.9898,78.233)))*43758.5453);
    outgoingLight*=.885+.14*sin(2.8*p.x+.28*cos(p.y*2.))+ .087*cos(p.y*4.3)+.274*blade;
   `:''}
   #include <opaque_fragment>
  `);
 };
}
let shrubs;
export async function addGarden(parent,tick,lite){
 shrubs??=unpack('shrubs.json').then(data=>JSON.parse(new TextDecoder().decode(data)));
 for(const row of await shrubs){
  const geo=new T.BufferGeometry(),m=new T.MeshStandardMaterial({color:new T.Color(...row.color),roughness:.73,side:T.DoubleSide});
  geo.setAttribute('position',new T.Float32BufferAttribute(row.pos,3));geo.setIndex(row.index);
  geo.computeVertexNormals();
  if(lite)geo.setDrawRange(0,Math.floor(row.index.length/36)*12);
  foliageShader(m,true);
  const plants=new T.InstancedMesh(geo,m,row.instances.length);
  row.instances.forEach((matrix,i)=>plants.setMatrixAt(i,new T.Matrix4().fromArray(matrix)));
  leafShadow(plants,true);
  plants.receiveShadow=plants.castShadow=true;
  plants.computeBoundingSphere();parent.add(plants);
 }
}
