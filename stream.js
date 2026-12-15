// A timeout also covers responses whose headers arrived but whose body stalled.
export function bounded(promise,ms,label,abort){
 let timer;
 const timeout=new Promise((_,reject)=>{
  timer=setTimeout(()=>{abort?.();reject(Error('超时 · '+label))},ms);
 });
 return Promise.race([promise,timeout]).finally(()=>clearTimeout(timer));
}
export function binary(url,ms=6500,onRead){
 const controller=new AbortController();
 return bounded(fetch(url,{signal:controller.signal}).then(async r=>{
  if(!r.ok)throw Error(url+' HTTP '+r.status);
  const size=Number(r.headers.get('Content-Length'));
  if(!onRead||!size||!r.body||r.headers.has('Content-Encoding'))return r.arrayBuffer();
  const reader=r.body.getReader(),data=new Uint8Array(size);
  let offset=0;
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   data.set(value,offset);offset+=value.length;onRead(offset/size);
  }
  if(offset!==size)throw Error('Incomplete '+url);
  return data.buffer;
 }),ms,url,()=>controller.abort());
}
function validate(name,buf){
 const bytes=new DataView(buf);
 if(name.endsWith('.glb')&&(bytes.getUint32(0,true)!==0x46546c67||bytes.getUint32(8,true)!==buf.byteLength))throw Error('Invalid GLB '+name);
 if(name==='indirect.bin'&&buf.byteLength!==4194304)throw Error('Incomplete light map');
 if(name.endsWith('.json')&&![91,123].includes(bytes.getUint8(0)))throw Error('Invalid JSON '+name);
 return buf;
}
export async function unpack(name,onRead){
 const url='quick/'+name+'.gzbin';
 let bytes;
 try{
  if(!window.DecompressionStream)throw Error('Use JS decoder');
  bytes=await binary(url,12000,onRead);
  const gz=new Uint8Array(bytes);
  if(gz[0]!==31||gz[1]!==139)return validate(name,bytes);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return validate(name,await bounded(new Response(stream).arrayBuffer(),3500,name));
 }catch(e){
  const {gunzipSync}=await import('./vendor/three/examples/jsm/libs/fflate.module.js');
  const gz=new Uint8Array(bytes || await binary(url,18000,onRead));
  return validate(name,gz[0]===31&&gz[1]===139?gunzipSync(gz).buffer:gz.buffer);
 }
}
let packed;
export function firstMaps(){
 if(!packed)packed=binary('quick/finishes.bin',4500).then(buffer=>{
  const size=new DataView(buffer).getUint32(0,true);
  const table=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)));
  const blob=new Blob([buffer]);
  return key=>{
   if(!table[key])return null;
   const [offset,length]=table[key];
   return blob.slice(4+size+offset,4+size+offset+length,'image/webp');
  };
 }).catch(()=>null);
 return packed;
}
