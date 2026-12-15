// Mirrors along the same vanity share one reflection pass. Each arch matches
// the brass arris in scripts/baths.py. The GLB has silvering behind the glass.
import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
export function bathMirrors(scene,renderer,software){
 const supported=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
 if(!supported)return ()=>{};
 const rows=[
  ['suite',11.381,5.61,3.536,1,2.37,2],
  ['guest',-10.176,-4.716,3.536,-1,2.688,2],
  ['study',7.091,-4.928,.016,-1,1.425,1]
 ];
 const planes=new Map();
 function create([zone,x,y,h,sign,width,count]){
  const shapes=[];
  for(let i=0;i<count;i++){
   const c=width*((i+.5)/count-.5),r=.356;
   const shape=new T.Shape();
   shape.moveTo(c-r,1.219);shape.lineTo(c+r,1.219);shape.lineTo(c+r,1.95);
   shape.absarc(c,1.95,r,0,Math.PI,false);shape.closePath();shapes.push(shape);
  }
  const glass=new Reflector(new T.ShapeGeometry(shapes,24),{
   color:new T.Color(.461,.477,.476),textureWidth:software?336:960,textureHeight:software?240:704,
   clipBias:.0001,multisample:0
  });
  glass.position.set(x+sign*.0685,h,-y);glass.rotation.y=sign*Math.PI*.5;
  glass.name='Vanity mirror '+zone;
  const draw=glass.onBeforeRender;
  let last='';
  glass.onBeforeRender=function(r,s,eye){
   // Avoid redrawing an empty, stationary room on every water animation tick.
   const key=eye.matrixWorld.elements.join()+eye.projectionMatrix.elements.join()+this.userData.state;
   if(key===last)return;
   last=key;draw.call(this,r,s,eye);
  };
  scene.add(glass);planes.set(zone,glass);
  return glass;
 }
 return (camera,zones,state,quality)=>{
  for(const glass of planes.values())glass.visible=false;

  const p=camera.position;
  for(const row of rows){
   const [zone,x,y,h,sign,width]=row;
   if(!zones.get(zone)?.visible||p.y-h<.1||p.y-h>3.2)continue;
   const d=(p.x-x)*sign;
   if(d<.084||d>({guest:4.11,study:2.18,suite:2.9})[zone]||Math.abs(p.z+y)>width*.5+3.06)continue;
   const glass=planes.get(zone)||create(row);
   // Preserve the correct room even at Medium. The smaller reflection only
   // needs to resolve the opposite frame, not every leaf on the horizon.
   const w=quality?(software?336:960):(software?192:416);
   const height=quality?(software?240:704):(software?144:304);
   const target=glass.getRenderTarget();
   if(target.width!==w||target.height!==height)target.setSize(w,height);
   glass.userData.state=state+':'+quality;
   glass.visible=true;
   break;
  }
 };
}
