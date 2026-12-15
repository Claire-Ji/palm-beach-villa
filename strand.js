import * as T from 'three';
import {cabanas} from './walk.js';

// Seats face the water (-Z). Dimensions are metres above the sand.
export function furnishBeach(parent,tex){
 const root=new T.Group();
 root.position.y=-1.444;parent.add(root);
 let seed=412;
 const random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
 const teak=0x94613e,linen=0xfff2d9,spruce=0x285856,brass=0xbc9159;
 // Bake the repeated parts into three batches with per-vertex colour.
 const fabric=[],timber=[],ground=[];
 function part(batch,g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  const v=g.attributes.position;
  const c=new T.Color(color),rgb=new Float32Array(v.count*3);
  for(let i=0;i<v.count;i++)c.toArray(rgb,i*3);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z);
  batch.push(g);
 }
 function box(x,y,z,w,h,d,rx=0){
  part(timber,new T.BoxGeometry(w,h,d),teak,x,y,z,rx);
 }
 function post(x,z,y0,y1,r,color=teak){
  part(timber,new T.CylinderGeometry(r,r,y1-y0,16),color,x,(y0+y1)/2,z);
 }
 function pad(x,y,z,w,h,d,ang,col){
  const geo=new T.BoxGeometry(w,h,d,12,6,12),p=geo.attributes.position;
  const radius=Math.min(h*.41,.057),a=new T.Vector3(),b=new T.Vector3();
  const hi=new T.Vector3(w,h,d).multiplyScalar(.5).addScalar(-radius),lo=hi.clone().negate();
  for(let i=0;i<p.count;i++){
   a.fromBufferAttribute(p,i);b.copy(a).clamp(lo,hi);
   a.sub(b).setLength(radius).add(b);
   p.setXYZ(i,a.x,a.y,a.z);
  }
  geo.computeVertexNormals();
  part(fabric,geo,col,x,y,z,ang);
 }
 function parasol(x,z){
  post(x,z,-.03,2.61,.032);post(x,z,2.59,2.67,.044,brass);
  post(x,z,1.87,1.98,.055,brass);
  const at=(a,h,r)=>[x+r*Math.cos(a),h,z+r*Math.sin(a)];
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8;
   const rib=new T.Vector3(...at(a,2.093,1.467)).sub(new T.Vector3(x,2.56,z));
   const g=new T.CylinderGeometry(.009,.013,rib.length(),6);
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),rib.clone().normalize()));
   part(timber,g,teak,x+rib.x/2,2.56+rib.y/2,z+rib.z/2);
   const pts=[],uv=[],idx=[];
   for(let j=0;j<=10;j++){
    const u=j/10,t=a+u*Math.PI/8,scallop=Math.sin(u*Math.PI);
    for(let k=0;k<=8;k++){
     const f=Math.min(k/6,1),r=1.48*f*(1-.015*scallop);
     const drop=k===8?.09+.075*scallop:0;
     pts.push(...at(t,2.585-.467*f**1.45-.035*f*scallop-drop,r));
     uv.push(u*.64,f*1.58+drop);
     const n=j*9+k;
     if(j&&k&&k!==7)idx.push(n-10,n-1,n,n-10,n,n-9);
    }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setIndex(idx);geo.computeVertexNormals();
   part(fabric,geo,i%2?linen:spruce);
  }
 }
 for(const [x,s] of cabanas){
  const z=-s;
  parasol(x,z+.52);
  for(const side of [-1,1]){
   const a=x+side*.81;
   for(const sign of [-1,1]){
    box(a+sign*.358,.254,z,.055,.099,2.05);
    for(const end of [-1,1])box(a+sign*.334,.12,z+end*.823,.069,.26,.076);
   }
   for(let n=0;n<13;n++)box(a,.285,z-.962+n*.156,.696,.031,.105);
   pad(a,.366,z-.353,.754,.131,1.32,0,linen);
   pad(a,.548,z+.652,.754,.13,.752,-.535,linen);
   // A folded Turkish towel with contrast bands near the foot.
   if(side===1){
    pad(a,.45,z-.684,.674,.047,.35,0,linen);
    for(const stripe of [-1,1])for(const offset of [.093,.122]){
     part(fabric,new T.BoxGeometry(.635,.003,.011),spruce,a,.474,z-.684+offset*stripe);
    }
   }
   pad(a,.734,z+.734,.552,.151,.251,-.535,spruce);
   for(const sign of [-1,1]){
    box(a+sign*.338,.467,z+.682,.052,.055,.75,-.535);
    box(a+sign*.338,.432,z+.85,.037,.037,.307,.98);
   }
  }
  post(x,z-.25,.0,.42,.048);post(x,z-.25,.018,.061,.224);post(x,z-.25,.42,.455,.30);
  post(x,z-.25,.455,.471,.285,linen);
  post(x+.13,z-.25,.471,.647,.035,spruce);post(x+.13,z-.25,.647,.702,.016,brass);
  post(x-.096,z-.173,.471,.571,.042,0xb88a58);
  part(timber,new T.TorusGeometry(.044,.003,5,16),brass,x-.096,.572,z-.173,Math.PI/2);
 }
 // Bent leaves, seed stalks and a sparse line of wind-sorted shell fragments.
 const blades=[],faces=[],tones=[];
 for(let i=0;i<100;i++){
  const x=(random()<.5?-1:1)*(13.9+random()*15),z=-24.15-random()**2*2.4;
  for(let j=0;j<18;j++){
   const a=random()*6.283,w=.009+.013*random(),h=.24+random()*.59;
   const dx=Math.cos(a),dz=Math.sin(a),reach=.14+random()*.37;
   const ox=x+random()*.26,oz=z+random()*.26;
   const color=new T.Color().setHSL(.157+random()*.061,.28+random()*.26,.225+random()*.22);
   for(let k=0;k<=4;k++){
    const f=k/4,r=f*f*reach,b=w*(1-f*f),p=blades.length/3;
    for(const side of [-1,1]){
     blades.push(ox+dx*r+side*b*dz,-.016+h*f*(1-.84*reach*f),oz+dz*r-side*b*dx);
     color.clone().multiplyScalar(.38+.69*f).toArray(tones,tones.length);
    }
    if(k)faces.push(p-2,p-1,p,p,p-1,p+1);
   }
  }
  if(i%2===0){
   const h=.62+random()*.27;
   part(ground,new T.CylinderGeometry(.003,.006,h,4),0xa18d48,x,h*.48,z,0,0,-.14);
   for(let j=0;j<6;j++)part(ground,new T.SphereGeometry(1,5,3).scale(.012,.034,.007),0xdabb76,x+.14*h+j*.012,h*.966+j*.024,z,0,0,j%2?-.24:-.66);
  }
 }
 const leaves=new T.BufferGeometry();
 leaves.setAttribute('position',new T.Float32BufferAttribute(blades,3));
 leaves.setAttribute('color',new T.Float32BufferAttribute(tones,3));
 leaves.setIndex(faces);leaves.computeVertexNormals();ground.push(leaves);
 for(let i=0;i<330;i++){
  const x=random()*54-27,z=-29.82-.36*Math.sin(.41*x)+random()**3*1.3,r=.006+.029*random()**2;
  const shell=new T.SphereGeometry(1,7,3,0,Math.PI*2,0,1.78).scale(r,r*.43,r*.82);
  part(ground,shell,[0xe7d8b7,0xb0997e,0xe0b997,0xf7ebdc][i%4],x,.002,z,0,random()*6);
 }
 function batch(list,material){
  const geo=new T.BufferGeometry(),indices=[],arrays={position:[],normal:[],color:[],uv:[]};
  for(const g of list){
   const start=arrays.position.length/3;
   for(let i=0;i<g.index.count;i++)indices.push(start+g.index.getX(i));
   for(const name in arrays){
    const values=g.attributes[name]?.array;
    if(values)for(const v of values)arrays[name].push(v);
    else for(let i=0;i<g.attributes.position.count;i++)arrays.uv.push(0,0);
   }
  }
  for(const key in arrays)geo.setAttribute(key,new T.Float32BufferAttribute(arrays[key],key==='uv'?2:3));
  geo.setIndex(indices);
  const mesh=new T.Mesh(geo,material);
  mesh.receiveShadow=true;mesh.castShadow=list!==ground;root.add(mesh);
 }
 const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9});
 const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.47});
 batch(fabric,cloth);batch(timber,wood);
 batch(ground,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95}));
 return Promise.all([[cloth,'rough_linen'],[wood,'american_walnut_veneer']].map(async ([m,k])=>{
  m.normalMap=await tex(k+'_nor_gl');m.normalScale.setScalar(.37);m.needsUpdate=true;
 }));
}
