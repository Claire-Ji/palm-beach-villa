// Standalone module. The tour works even if the metrics provider is blocked.
import {spots} from './walk.js';
const measurementId='G-4W28JQRZSR';
const site='https://claire-ji.github.io/palm-beach-villa/';
const key='pbv.analytics.v1',choiceLifetime=90*86400000;
const $=id=>document.getElementById(id);
const skyNames=['清晨','午后','日落','蓝调夜晚','阵雨'];
let active=false,current,last,loaded=false;
function preference(){
 try{
  const p=JSON.parse(localStorage.getItem(key));
  if(p?.until>Date.now()&&typeof p.allow==='boolean')return p.allow;
 }catch{}
 return null;
}
function gtag(){window.dataLayer.push(arguments)}
function send(name,props){
 if(active)gtag('event',name,{...props,send_to:measurementId});
}
function report(){
 if(!current||!active)return;
 const {mode,spot,sky}=current;
 const props={tour_mode:mode,room_name:spots[spot][0],weather:skyNames[sky]};
 if(last?.mode!==mode)send('tour_start',props);
 if(last?.mode!==mode||last.spot!==spot)send('room_view',props);
 else if(last.sky!==sky)send('weather_change',props);
 last=current;
}
function enable(){
 if(active)return;
 window['ga-disable-'+measurementId]=false;
 window.dataLayer=window.dataLayer||[];
 window.gtag=gtag;
 gtag('consent',loaded?'update':'default',{
  ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'
 });
 if(!loaded){
  gtag('js',new Date());
  gtag('config',measurementId,{
   page_location:site,page_referrer:'',page_title:'Palm Beach Residence',
   cookie_prefix:'pbv',cookie_domain:'none',cookie_path:'/palm-beach-villa/',cookie_update:false,cookie_expires:choiceLifetime/1000,
   cookie_flags:'SameSite=Lax;Secure',allow_google_signals:false,allow_ad_personalization_signals:false
  });
  const script=document.createElement('script');
  script.async=true;script.referrerPolicy='no-referrer';
  script.src='https://www.googletagmanager.com/gtag/js?id='+measurementId;
  document.head.append(script);
  loaded=true;
 }
 active=true;report();
}
function disable(){
 active=false;last=null;
 window['ga-disable-'+measurementId]=true;
 if(loaded)gtag('consent','update',{analytics_storage:'denied'});
 try{
  for(const pair of document.cookie.split(';')){
   const name=pair.trim().split('=')[0];
   if(/^pbv_/.test(name))for(const path of ['/palm-beach-villa/','/']){
    document.cookie=name+'=; Max-Age=0; Path='+path+'; Secure; SameSite=Lax';
   }
  }
 }catch{}
}
function setup(){
 const settings=document.createElement('button');
 settings.id='privacySettings';settings.textContent='隐私设置';
 $('colophon').prepend(settings);
 const panel=document.createElement('aside');
 panel.id='privacyPanel';panel.setAttribute('aria-label','可选的访问统计');
 panel.innerHTML=`<div><strong>允许访问统计？</strong>
 <span>同意后，Google Analytics 将使用 Cookie 统计访问、设备、粗略地区和漫游互动。数据可能在境外处理。可在页脚撤回。</span>
 <button id="privacyInfo" aria-expanded="false">了解详情</button>
 <p id="privacyDetails" hidden>为改善看房体验，本站仅在同意后加载 Google Analytics。Google 会处理浏览器标识、网络信息、访问时长、所选房间和天气等数据，可能在美国等地处理。本站不启用广告个性化。本站会在本设备记住选择 90 天，统计 Cookie 有效期最长 90 天。拒绝不影响使用。撤回后停止后续统计并清除本站统计 Cookie。
 <a href="https://policies.google.com/technologies/partner-sites?hl=zh-CN" target="_blank" rel="noopener noreferrer">Google 如何处理数据 ↗</a></p></div>
 <div class="privacyChoices"><button id="declineStats">拒绝</button><button id="allowStats">同意</button></div>`;
 $('feature').after(panel);
 function show(){
  $('privacyDetails').hidden=true;
  $('privacyInfo').setAttribute('aria-expanded','false');
  panel.hidden=false;
 }
 function choose(allow){
  try{localStorage.setItem(key,JSON.stringify({allow,until:Date.now()+choiceLifetime}))}catch{}
  panel.hidden=true;
  if(allow)enable();else disable();
 }
 $('privacyInfo').onclick=()=>{
  const info=$('privacyDetails');info.hidden=!info.hidden;
  $('privacyInfo').setAttribute('aria-expanded',String(!info.hidden));
 };
 $('allowStats').onclick=()=>choose(true);
 $('declineStats').onclick=()=>choose(false);
 settings.onclick=()=>{
  show();panel.scrollIntoView({block:'center'});$('declineStats').focus({preventScroll:true});
 };
 addEventListener('storage',e=>{
  if(e.key!==key&&e.key!==null)return;
  const allow=preference();
  if(allow)enable();else disable();
  panel.hidden=allow!==null;
 });
 document.addEventListener('villa-view',({detail})=>{
  if(!detail||!['walk','panorama'].includes(detail.mode)||!Number.isInteger(detail.spot)||
     !spots[detail.spot]||!Number.isInteger(detail.sky)||!skyNames[detail.sky])return;
  current={mode:detail.mode,spot:detail.spot,sky:detail.sky};
  report();
 });
 for(const id of ['leave360','close'])$(id).addEventListener('click',()=>{current=last=null});
 const prior=preference();
 panel.hidden=prior!==null;
 if(prior===true)enable();else disable();
}
if(location.origin+location.pathname.replace(/\/index\.html$/,'/')===site&&/^G-[A-Z0-9]{6,15}$/.test(measurementId))setup();
