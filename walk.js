// Coordinates use Blender's XY ground plane, in metres. Aim points are separate from spawn positions.
export const spots=[
 ['挑高客厅',0,-.58,0,0,8,-.069],
 ['门厅',2.541,-5.952,0,-1.881,-2.581,-.056],
 ['厨房',-6.162,-.646,0,-10.184,-4.925,-.12],
 ['海景餐厅',-5.374,1.189,0,-10.37,5.221,-.09],
 ['阳光房',7.633,8.44,0,9.881,3.641,-.069],
 ['书房',5.67,-1.381,0,10.941,-1.524,-.076],
 ['家庭影院',9.162,-4.186,0,12.468,-5.2,-.039],
 ['楼梯下口',-2.544,-6.626,0,-2.544,-1.165,.322],
 ['楼上客厅',4.182,-1.643,1,-.58,-4.196,-.114],
 ['主卧套房',10.243,2.481,1,6.78,5.86,-.107],
 ['主卫',13.242,3.779,1,12.528,7.441,-.195],
 ['衣帽间',9.014,-1.07,1,12.232,-2.082,-.12],
 ['海景阳台',10.59,10.14,1,7.2,19.01,-.229],
 ['客卧',-5.484,1.094,1,-10.684,4.877,-.07],
 ['阅读廊',-6.468,-1.493,1,-7.48,-5.2,-.111],
 ['喷泉前院',-5.077,-18.162,0,.41,-5.17,.119],
 ['池畔露台',-.23,9.78,0,-5.38,15.16,-.141],
 ['躺椅区',10.4,14.55,0,12.163,17.647,-.202],
 ['私人沙滩',-10.88,24.88,0,-6.36,27.8,-.084],
 ['楼梯上口',-2.544,-.718,1,-2.544,-6.181,-.42],
 ['二楼客卫',-11.859,-1.216,1,-11.963,-5.481,-.174],
 ['一楼客卫',5.505,-4.043,0,6.484,-5.907,-.258],
 ['入户双门',0,-4.53,0,0,-8.9,-.074],
 ['主卫 · 洗漱台',13.79,4.11,1,11.51,5.75,-.111],
 ['主卫 · 淋浴间',12.422,3.413,1,12.936,.548,-.196]
];
const bottom=-6.181,top=-1.165,mid=-2.544,rad=.181,H=3.52;
const centre=y=>mid-.582*Math.sin(Math.PI*(y-bottom)/(top-bottom));
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
// Metres per second, shared by keyboard and touch.
export const pace=Object.freeze({walk:1.93*1.5,run:4*1.5});
export const cabanas=[[-6.45,26.76],[6.8,26.33]];
export class Walker{
 constructor(boxes){this.boxes=boxes;this.door=0;this.warp(0)}
 warp(i){const [,x,y,level]=spots[i];Object.assign(this,{x,y,level,ramp:false});return this}
 blocked(x,y,level=this.level){
  const ax=Math.abs(x);
  if(level){
   if(ax>14.264||y< -7.03||y>10.88||(y>-.035&&ax<4.86))return true;
   if(x> -3.98&&x< -1.632&&y> -6.71&&y<top)return true;
  }else{
   if(y>31.05||y< -20.55||ax>(y>24.13?28:20.94))return true;
   for(const [cx,cy] of cabanas){
    const gap=Math.abs(x-cx);
    if(Math.abs(gap-.81)<.4+rad&&Math.abs(y-cy)<1.04+rad)return true;
    if(Math.hypot(gap,y-cy-.25)<.30+rad||Math.hypot(gap,y-cy+.52)<.04+rad)return true;
   }
   if(y>12.77&&y<20.53&&ax<8.602)return true;
   if(y>=20.345&&y<24.09&&Math.abs(ax-11.91)>1.406)return true;
   if(Math.hypot(x,y+14.673)<2.129)return true;
   if(y>bottom&&y<top+.088&&Math.abs(x-centre(y))<.905)return true;
   const a=this.door*1.582,dx=ax-1.192,dy=y+7.18;
   const u=clamp(-dx*Math.cos(a)+dy*Math.sin(a),0,1.192);
   if(Math.hypot(dx+u*Math.cos(a),dy-u*Math.sin(a))<.27)return true;
  }
  for(const [a,b,c,d] of this.boxes[level])if(x>a-rad&&x<b+rad&&y>c-rad&&y<d+rad)return true;
  return false;
 }
 move(dx,dy){
  const count=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.049));
  for(let i=0;i<count;i++)this.segment(dx/count,dy/count);
 }
 segment(dx,dy){
  const y=this.y+dy;
  if(this.ramp){
   if(y<=bottom||y>=top){
    const level=+(y>=top);
    if(!this.blocked(this.x,y,level)){this.level=level;this.ramp=false;this.y=y}
    return;
   }
   const offset=this.x-centre(this.y);
   this.x=centre(y)+clamp(offset+dx,-.384,.384);
   this.y=y;return;
  }
  if(!this.blocked(this.x+dx,this.y))this.x+=dx;
  if(Math.abs(this.x-mid)<.41&&((!this.level&&this.y<=bottom&&y>bottom)||(this.level&&this.y>=top&&y<top))){
   this.ramp=true;this.y=y;return;
  }
  if(!this.blocked(this.x,y))this.y=y;
 }
 get height(){
  if(this.ramp)return (this.y-bottom)*H/(top-bottom);
  if(this.level)return H;
  return -1.438*clamp((this.y-20.51)/3.392,0,1);
 }
}
