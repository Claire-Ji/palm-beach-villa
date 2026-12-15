import {spots} from './walk.js';
const $=id=>document.getElementById(id),dialog=$('plan');
let level=0,boxes;
const labels=[
 [[0,0,4.79],[1,1,-3.4],[2,-9.62,-3.58],[3,-9.6,4.62],[4,9.57,4.62],[5,9.61,-1.54],[6,10.77,-5.35],[21,5.99,-5.35,'客卫'],[7,-2.86,-4.18,'楼梯'],[22,0,-7.12,'双门']],
 [[8,1.33,-3.78],[9,7.91,4.56],[10,12.93,4.91],[11,11.414,-1.55],[12,9.66,10.04],[13,-9.6,4.5],[14,-7.12,-3.6],[19,-2.9,-3.72,'楼梯'],[20,-12.34,-3.6,'客卫']],
 [[15,0,-14.66],[16,0,15.67],[17,12.24,16.76],[18,1.42,27.96],[0,0,1.15,'住宅']]
];
function plan(){
 const l=level===2?0:level,W=level===2?52:31,H=level===2?55:20.5,origin=level===2?32:12;
 const px=x=>100*(x/W+.5),py=y=>100*(origin-y)/H;
 const rect=(x,y,w,h,color,rx=0)=>'<rect x="'+x+'" y="'+(-y-h)+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+color+'"/>';
 let base=rect(-W/2,origin-H,W,H,level===2?'#d4dcba':'#d9e4dd');
 if(level===2){
  base+=rect(-W/2,20.46,W,11.54,'#f5e8cd')+rect(-W/2,30.49,W,2,'#7ec2c1')+rect(-18,9,36,11.52,'#eee6d6')+rect(-8.5,12.97,17,7.57,'#76c0c1');
  for(const x of [-13.48,10.31])base+=rect(x,20.49,3.18,3.59,'#efe0c4');
  base+=rect(-4.25,-21,8.5,14,'#f5ecd9')+'<circle cx="0" cy="14.67" r="1.88" fill="#68a5a4"/>';
 }
 base+=rect(-14.4,-7.2,28.8,16.2,'#fff9ef');
 if(l)base+=rect(-4.8,0,9.6,9,'#d9e4dd')+rect(-14.39,9,9.58,2.12,'#fff9ef')+rect(4.81,9,9.58,2.12,'#fff9ef');
 if(l)base+='<text text-anchor="middle" x="0" y="-4.3" fill="#7e9189" font-size=".67">客厅上空</text>';
 for(const [a,b,c,d] of boxes[l]){
  if(level!==2&&(a< -14.68||b>14.68||c< -7.66||d>(l?11.13:9.2)))continue;
  const long=(b-a>1.1&&d-c<.34)||(d-c>1.1&&b-a<.34);
  base+=rect(a,c,Math.max(.045,b-a),Math.max(.045,d-c),long?'#968571':'#e0d3bc',long?0:.048);
 }
 for(let i=0;i<20;i++)base+=rect(-3.25-.58*Math.sin(i*.157),-6.18+i*.25,1.42,.22,'#bca487');
 const view=$('floor');
 view.style.aspectRatio=W+'/'+H;
 view.innerHTML='<svg width="100%" height="100%" viewBox="'+(-W/2)+' '+(-origin)+' '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg">'+base+'</svg>';
 for(const [i,x,y,label] of labels[level]){
  const button=document.createElement('button');button.textContent=label||spots[i][0];button.style.left=px(x)+'%';button.style.top=py(y)+'%';
  button.onclick=()=>{dialog.close();$('spot').selectedIndex=i;$('spot').dispatchEvent(new Event('change'))};
  view.appendChild(button);
 }
 for(const [i,button] of Array.from($('levels').children).entries())button.classList.toggle('current',level===i);
}
export function showPlan(w){
 document.exitPointerLock();level=w.level?1:(Math.abs(w.x)>14.5||w.y< -7.25||w.y>9)?2:0;
 boxes=w.boxes;plan();dialog.showModal();
}
for(const [i,btn] of Array.from($('levels').children).entries())btn.onclick=()=>{level=i;plan()};
$('dismiss').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};

// Draw the collision plans once. Camera yaw and metres of travel are the
// only inputs to the moving HUD, so it never needs a second WebGL pass.
const atlas=[],radar=$('localMap').getContext('2d');
let lastPose='';
function survey(w,storey){
 const tile=document.createElement('canvas');
 tile.width=tile.height=1536;
 const ctx=tile.getContext('2d');
 ctx.translate(768,768);ctx.scale(16,-16);
 const paint=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b)};
 paint(-48,-48,96,96,'#343942');
 paint(-48,24,96,24,'#797978');
 paint(-48,30,96,18,'#548490');
 paint(-48,-21,96,11,'#626269');
 paint(-4.3,-21,8.6,14,'#b8b6b9');
 paint(-17.6,9,35.2,11.5,'#a7a5a7');
 paint(-8.48,13,16.96,7.5,'#619ea7');
 for(const x of [-13.48,10.32])paint(x,20.5,3.16,3.5,'#b3b5b6');
 ctx.fillStyle='#619ea7';ctx.beginPath();ctx.arc(0,-14.67,2,0,Math.PI*2);ctx.fill();
 paint(-14.4,-7.2,28.8,16.2,'#dcdbd9');
 if(storey){
  paint(-4.8,0,9.6,9,'#454854');
  for(const x of [-14.4,4.8])paint(x,9,9.6,2.1,'#dcdbd9');
 }
 for(const [x,X,y,Y] of w.boxes[storey]){
  const wall=(X-x>1.1&&Y-y<.38)||(Y-y>1.1&&X-x<.38);
  paint(x,y,Math.max(.14,X-x),Math.max(.14,Y-y),wall?'#1b1b24':'#7b7c84');
 }
 for(let i=0;i<20;i++)paint(-3.25-.58*Math.sin(i*.157),-6.18+i*.25,1.42,.12,'#333740');
 return tile;
}
export function drawRadar(w,yaw,x,y){
 const floor=w.ramp?+(w.height>1.76):w.level;
 const pose=[floor,Math.round(x*30),Math.round(y*30),Math.round(yaw*160)].join();
 if(lastPose===pose)return;
 lastPose=pose;
 const tile=atlas[floor]??=survey(w,floor);
 const z=(!floor&&(Math.abs(x)>14.5||y< -7.25||y>9))?12:17;
 radar.setTransform(1,0,0,1,0,0);
 radar.drawImage(tile,768+16*x-240*16/z,768-16*y-148*16/z,480*16/z,296*16/z,0,0,480,296);
 radar.translate(240,148);radar.rotate(-yaw);
 radar.fillStyle='#00d8f333';radar.beginPath();radar.moveTo(0,0);radar.arc(0,0,80,-2.21,-.93);radar.fill();
 radar.fillStyle='#75fff4';radar.strokeStyle='#151320';radar.lineWidth=5;radar.lineJoin='round';
 radar.beginPath();radar.moveTo(0,-22);radar.lineTo(16,17);radar.lineTo(0,10);radar.lineTo(-16,17);radar.closePath();radar.fill();radar.stroke();
}
