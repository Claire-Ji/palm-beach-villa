import {showroom} from './showroom.js';
import book from './book.js';
import {ambientOn,rest} from './coast.js';
import {welcome} from './soundtrack.js';
import {showHour,lookWhileLoading,finishLoading} from './panorama.js';
const $=id=>document.getElementById(id),body=document.body;
let album=0,swipe,upgrade;
const updateStore=showroom(book,choose,showHour);
function choose(index){
 if($('enter').disabled)return;
 album=(index+book.length)%book.length;
 updateStore(album);
 const [img,title,name]=book[album];
 $('cover').style.setProperty('--focus',[50,28,59,49,50,29,41,59,54,34,50,64,53,48,52,50,49][album]+'%');
 $('cover').src=img;$('cover').alt=name+' · Cycles';
 $('title').textContent=title;$('subtitle').textContent=name;
 $('rainChoice').setAttribute('aria-pressed',String(album===12));
 $('rainChoice').querySelector('span').textContent=album===12?'返回晴天':'午后阵雨';
 $('counter').textContent=String(album+1).padStart(2,'0')+'　/　'+book.length;
}
let dry=0;
$('rainChoice').onclick=()=>{
 if(album!==12)dry=album;
 choose(album===12?dry:12);window.scrollTo(0,0);
};
$('next').onclick=()=>choose(album+1);$('back').onclick=()=>choose(album-1);
$('cover').onpointerdown=e=>swipe=e.clientX;
$('cover').onpointerup=e=>{if(Math.abs(swipe-e.clientX)>45)choose(album+Math.sign(swipe-e.clientX))};
addEventListener('keydown',e=>{
 if(body.classList.contains('live')||body.classList.contains('sphere')||$('library').open||e.target.tagName==='INPUT')return;
 if(e.key==='ArrowLeft')choose(album-1);
 if(e.key==='ArrowRight')choose(album+1);
});
if(!navigator.connection?.saveData){
 $('cover').decode().then(()=>{
  upgrade=setTimeout(async()=>{
   if(album||body.className||$('enter').disabled||innerWidth*devicePixelRatio<=1080)return;
   const image=new Image();image.fetchPriority='low';image.src=book[0][0];
   try{await image.decode()}catch{return}
   if(!album&&!body.className&&!$('enter').disabled)$('cover').src=image.src;
  },630);
 }).catch(()=>{if(!album)choose(0)});
}
function audio(){
 try{welcome();ambientOn()}catch(e){console.warn('Audio unavailable',e)}
}
$('enter').onclick=async event=>{
 clearTimeout(upgrade);
 const el=$('enter'),normal=el.innerHTML;
 $('explore').disabled=el.disabled=true;
 const panel=$('transfer'),bar=$('walkProgress');
 let cancelled=false;
 function progress(value,label){
  if(cancelled)return;
  bar.value=value;$('percent').textContent=value+'%';
  if(label)$('progressText').textContent=label;
 }
 progress(2,'正在载入引擎…');panel.hidden=false;
 el.textContent='载入中…';
 let engineTimer;
 const engine=Promise.race([import('./residence.js'),new Promise((_,reject)=>{
  engineTimer=setTimeout(()=>reject(Error('引擎下载超时')),18000);
 })]);
 const delayed=setTimeout(()=>lookWhileLoading(album),380);
 const cancel=()=>{cancelled=true;panel.hidden=true};
 $('leave360').addEventListener('click',cancel);
 if(event.isTrusted)audio();
 else document.addEventListener('pointerdown',audio,{once:true});
 try{
  const tour=await engine;
  clearTimeout(engineTimer);
  if(cancelled)return;
  progress(10,'正在准备光照…');
  await tour.prepareTour(album,progress);
  clearTimeout(delayed);
  if(!cancelled){
   // Paint the last loading status before GPU compilation occupies the thread.
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(!cancelled){
    $('leave360').removeEventListener('click',cancel);
    await tour.enter(album,finishLoading());
    progress(100,'漫游就绪');
    await new Promise(resolve=>setTimeout(resolve,220));
   }
  }
 }catch(e){
  if(cancelled)return;
  finishLoading();console.warn('Walk unavailable',e);rest();
  const hint=$('hint');
  hint.textContent=String(e).includes('WebGL')?'自由漫游需要 WebGL 2，仍可选择全景看房':'漫游资源未能载入，请点「自由漫游」重试';
  hint.style.display='block';setTimeout(()=>hint.style.display='',6000);
 }finally{
  clearTimeout(engineTimer);panel.hidden=true;clearTimeout(delayed);$('leave360').removeEventListener('click',cancel);
  $('explore').disabled=el.disabled=false;el.innerHTML=normal;
 }
};
const entry=new URLSearchParams(location.search);
if(entry.has('rain')||entry.get('view')==='rain')choose(12);
else if(['sunset','morning','afternoon','night'].includes(entry.get('view')))choose(2);
else if(entry.get('view')==='spa')choose(10);
if(new URLSearchParams(location.search).get('walk')==='1')$('enter').click();
else if(entry.get('pano')==='1')$('explore').click();
