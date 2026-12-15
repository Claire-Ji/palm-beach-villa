// Keep playback independent from expensive WebGL frames and location changes.
const $=id=>document.getElementById(id);
const songs=[
 {name:'Porcelain & Salt',file:'porcelain',gain:1}
];
let player=null,channel=null,ctx=null,index=0,wanted=false,chosen=false,pausedByTab=false;
const gain=()=>Number($('scoreLevel').value)/100*songs[index].gain;
function display(){
 $('music').checked=wanted;
 $('scorePlay').setAttribute('aria-pressed',String(wanted));
 $('scorePlay').setAttribute('aria-label',wanted?'暂停音乐':'播放音乐');
 $('scorePlay').classList.toggle('playing',wanted);
 $('scoreStatus').textContent=wanted?'音乐开':'音乐关';
 $('tune').textContent=songs[index].name;
}
function fade(g,d=.48){
 if(!channel)return;
 const t=ctx.currentTime;
 channel.gain.cancelScheduledValues(t);channel.gain.setValueAtTime(channel.gain.value,t);channel.gain.linearRampToValueAtTime(g,t+d);
}
function selectSong(i){
 index=(i+songs.length)%songs.length;
 const prior=player;
 if(prior){fade(0,.56);setTimeout(()=>{prior.pause();prior.removeAttribute('src');prior.load()},720)}
 const sourceUrl='audio/'+songs[index].file+'.mp3';
 player=new Audio();
 player.src=player.canPlayType('audio/mp4; codecs="mp4a.40.2"')?'quick/porcelain.m4a':sourceUrl;
 const medium=player;
 medium.addEventListener('error',()=>{
  if(player===medium&&medium.src.endsWith('.m4a')){medium.src=sourceUrl;if(wanted)start()}
 });
 player.preload='auto';player.loop=songs.length===1;
 if(ctx){
  const source=ctx.createMediaElementSource(player);
  channel=ctx.createGain();channel.gain.value=0;
  source.connect(channel).connect(ctx.destination);
 }
 player.addEventListener('ended',()=>{if(wanted)selectSong(index+1)});
 display();if(wanted)start();
}
function start(){
 if(!player){
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(AudioCtx)ctx=new AudioCtx();
  selectSong(index);return;
 }
 ctx?.resume().catch(()=>{});
 if(ctx)fade(gain(),1.35);else player.volume=gain();
 const current=player;
 current.play().catch(()=>{
  if(player===current&&wanted){wanted=false;display();$('scoreStatus').textContent='重试'}
 });
}
function change(state){
 wanted=state;chosen=true;display();
 if(wanted)start();
 else{
  fade(0,.17);const current=player;
  setTimeout(()=>{if(!wanted)current?.pause()},190);
 }
}
export function welcome(){if(!chosen)change(true)}
$('scorePlay').onclick=()=>change(!wanted);
$('music').onchange=e=>change(e.target.checked);
$('scoreLevel').oninput=()=>{if(wanted){if(ctx)fade(gain(),.14);else if(player)player.volume=gain()}};
$('trackNext').onclick=()=>{selectSong(index+1);if(!wanted)change(true)};
$('trackNext').hidden=songs.length<2;
$('soundPanel').onclick=()=>{
 $('record').hidden=!$('record').hidden;
 $('soundPanel').setAttribute('aria-expanded',String(!$('record').hidden));
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#soundSystem')){$('record').hidden=true;$('soundPanel').setAttribute('aria-expanded','false')}});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pausedByTab=!!(wanted&&player);if(pausedByTab)player.pause()}
 else if(pausedByTab&&wanted){pausedByTab=false;start()}
});
display();
