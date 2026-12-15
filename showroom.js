// The product portraits and their measurements come from AtlanticGarden.
export function showroom(book,choose,showHour,asset=name=>'quick/'+name+'.webp'){
 const el=id=>document.getElementById(id),panel=el('library'),contents=el('contents'),image=el('cover');
 const copy=[
 '海风穿过三扇拱窗。象牙白亚麻与鼠尾草绿扶手椅，围合出面朝大西洋的起居空间。',
 '四柱床围出安静的睡眠区。柔和的蓝白织物与深色木作，衬着清晨的海光。',
 '余晖落在无边泳池上，穿过摇曳的棕榈，沿着石灰岩露台一路铺开。',
 '沿泳池回望双层外廊，拱窗与白色栏杆在棕榈之间勾勒出住宅的轮廓。',
 '车道绕过石雕喷泉。层叠的热带绿植，为临街的入口留出一片荫凉。',
 '天然石阶沿弧线向上展开。柔和的局部灯光照亮楼梯转角和门厅边柜。',
 '长岛台将备餐和闲谈连在一起。藤编高椅、浅色石面与橡木相互映衬。',
 '长桌面向庭院。编织椅背透过斑驳的日光，黄铜与瓷器点亮餐桌。',
 '绿植与画作沿窗而设，在层叠的织物和木作之间，留一处午后阅读的角落。',
 '清淡的织物、温润的木色与一扇通往海景阳台的门，迎接远道而来的客人。',
 '拱镜映出窗外的棕榈。独立浴缸与浅色石材借着天光，呈现柔和的层次。',
 '从沙滩望向宅邸，两排棕榈沿着泳池延伸，海风吹过阳台与回廊。',
 '午后的阵雨掠过露台，水面泛起细小涟漪，倒映着住宅与低垂的云层。',
 '双台盆嵌入整块石材，胡桃木柜体与黄铜龙头为清浅的石色增添暖意。',
 '玻璃隔断让淋浴间与干区共享日光。墙地石纹延续到窗边。',
 '二楼客卫以台下盆配合木质收纳柜，镜前暖光照亮石材和织物的细节。',
 '紧凑的盥洗空间用柔和灯光照亮镜前，细腻的石面与深色木纹形成层次。'
 ];
 const items=[
 ['chair','棕榈湾扶手椅','Sage Armchair','鼠尾草绿提花织物 · 烟熏橡木','宽 92 cm','低矮的木质底座托起饱满的弧形扶手，椅背与腰枕为长时间的阅读提供支撑。',0],
 ['table','椭圆石面茶几','Oval Coffee Table','磨砂石灰岩 · 竖纹橡木 · 黄铜','177 × 106 × 38.4 cm','石材台面沿椭圆轮廓收边，下方以细密的橡木竖棱围合，交接处嵌一圈黄铜。',0],
 ['sofa','亚麻三人沙发','Linen Sofa','象牙白亚麻 · 印花抱枕 · 橡木','宽 285 cm　座高 43.7 cm','三段独立坐垫搭配柔软靠包。珊瑚色花卉从浅色亚麻中显现，呼应地毯的暖色。',0],
 ['lamp','手绘瓷台灯','Porcelain Lamp','花纹陶瓷 · 褶裥亚麻 · 黄铜','高 77 cm　灯罩直径 42 cm','葫芦形瓷身配细褶灯罩，灯罩上下沿以细窄的黄铜饰边收口。',0],
 ['drum','束腰圆边几','Pedestal Table','烟熏橡木 · 仿古黄铜','直径 55 cm　高 51 cm','圆形台面下方的曲线逐渐收窄，再向底部舒展。摆在沙发扶手旁，刚好容纳一盏台灯。',0],
 ['stool','藤编吧椅','Cane Counter Stool','藤编 · 橡木 · 黄铜脚踏','座高 65.2 cm','通透的藤编靠背与浅色坐垫相接，黄铜横杆与厨房五金细节呼应。',6]
 ];
 const finishes=[
 ['rough_linen','天然亚麻','客厅 · 织物',0],['white_oak_veneer','白橡木','厨房 · 木作',6],
 ['american_walnut_veneer','胡桃木','主卫 · 浴室柜',13],['Marble006','浅纹大理石','主卫 · 石材',10],
 ['waffle_pique_cotton','华夫格棉','主卫 · 浴巾',14],['white_plaster_02','白色灰泥','外廊 · 墙面',3]
 ];
 const tabs={spaces:'空间系列',pieces:'家具陈设',finishes:'材质图鉴',day:'光影时刻',saved:'我的收藏'};
 const times=[['first-light','清晨'],['high-sun','午后'],['veranda61','黄昏'],['blue-hour','蓝调夜晚'],['rain121','阵雨']];
 const heart='<svg><use href="#heart"/></svg>';
 let likes=new Set(),page=0,previous='';
 try{likes=new Set(JSON.parse(localStorage.getItem('pb-wishlist')||'[]').filter(i=>items[i]))}catch{}
 function bookmarks(){
  el('countSaved').textContent=likes.size;el('countSaved').hidden=!likes.size;
  document.querySelectorAll('[data-like]').forEach(b=>{
   const on=likes.has(+b.dataset.like);
   b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'取消收藏':'收藏')+items[+b.dataset.like][1]);
   if(b.querySelector('span'))b.querySelector('span').textContent=on?'已收藏':'收藏单品';
  });
 }
 function product(i){
  const [file,name,en]=items[i];
  return `<article><button data-product="${i}"><img loading="lazy" src="${asset('pb-'+file)}" alt=""><strong>${name}</strong><em>${en}</em></button><button class="like" data-like="${i}">${heart}</button></article>`;
 }
 function space(i){
  const [,en,label]=book[i];
  return `<button data-page="${i}"><img loading="lazy" src="${book[i][0]}" alt=""><strong>${label}</strong><em>${en}</em></button>`;
 }
 function display(label,html,from='',variant=''){
  if(panel.open)panel.scrollTop=0;
  previous=from;
  el('previousPanel').hidden=!from;el('shelfTitle').textContent=label;
  contents.innerHTML=html;panel.className=variant;
  if(!panel.open)panel.showModal();
  el('cancel').focus({preventScroll:true});bookmarks();
 }
 function open(id){
  const label=tabs[id];
  if(id==='menu')display('Palm Beach',Object.entries(tabs).map(([k,v])=>`<button data-panel="${k}">${v} <span>↗</span></button>`).join(''),'','side menu');
  if(id==='spaces')display(label,book.map((_,i)=>space(i)).join(''));
  if(id==='pieces')display(label,items.map((_,i)=>product(i)).join(''));
  if(id==='finishes')display(label,finishes.map(([k,name,place,i])=>`<button data-page="${i}"><img loading="lazy" src="${asset(k+'_Diffuse')}" alt=""><strong>${name}</strong><em>${place}　↗</em></button>`).join(''));
  if(id==='day')display(label,times.map(([k,name],i)=>`<button data-hour="${i}"><div style="background-image:url('${asset(k+'-small')}')"></div><strong>${name}</strong><em>池畔露台　360°</em></button>`).join(''));
  if(id==='saved')display(label,likes.size?[...likes].map(product).join(''):'<div class="empty">尚未收藏家具<button data-panel="pieces">浏览家具陈设 →</button></div>','','saved');
 }
 function detail(i){
  const [file,name,en,mat,measure,description,room]=items[i];
  const from=panel.open?Object.keys(tabs).find(k=>tabs[k]===el('shelfTitle').textContent):'';
  display('家具陈设',`<img src="${asset('pb-'+file)}" alt="${name}"><div><em>${en}</em><h3>${name}</h3><p>${description}</p>
   <dl><dt>材质</dt><dd>${mat}</dd><dt>尺寸</dt><dd>${measure}</dd><dt>空间</dt><dd>${book[room][2]}</dd></dl>
   <button data-like="${i}">${heart}<span>收藏单品</span></button><button data-page="${room}">查看所在空间 ↗</button></div>`,from,'side details');
 }
 function go(i){
  panel.close();choose(i);window.scrollTo(0,0);
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.page!==undefined)go(+d.page);
  if(d.panel)open(d.panel);
  if(d.product!==undefined)detail(+d.product);
  if(d.hour!==undefined){go(+d.hour===4?12:2);showHour(+d.hour)}
  if(d.like!==undefined){
   const i=+d.like;if(likes.has(i))likes.delete(i);else likes.add(i);
   try{localStorage.setItem('pb-wishlist',JSON.stringify([...likes]))}catch{}
   if(panel.className==='saved')open('saved');else bookmarks();
  }
 });
 el('stamp').onclick=()=>{if(document.body.matches('.live,.sphere'))return;go(0)};
 el('saved').onclick=()=>open('saved');el('navOpen').onclick=()=>open('menu');
 el('previousPanel').onclick=()=>open(previous);
 el('cancel').onclick=()=>panel.close();
 panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)panel.close()}});
 el('up').onclick=()=>window.scrollTo(0,0);
 el('expand').onclick=()=>display(book[page][2],`<img src="${book[page][0]}" alt="${book[page][2]}">`,'','enlarged');
 el('products').innerHTML=[0,1,2,3].map(product).join('');
 el('edits').innerHTML=[1,7,10,8,2].map(space).join('');
 function pins(){
  const w=el('visual').clientWidth,h=el('visual').clientHeight;
  if(!w||!h)return;
  const origin=el('visual').getBoundingClientRect();
  const avoid=[...document.querySelectorAll('#story>*,#feature .pagination')].map(n=>n.getBoundingClientRect());
  const ratio=16/9,dx=Math.max(w,h*ratio),dy=dx/ratio;
  const marks=page===0?[[2,.322,.76],[1,.505,.82],[0,.739,.751],[3,.252,.604]]:[];
  el('pins').innerHTML=marks.map(([i,x,y])=>{
   const a=(w-dx)*.5+x*dx,b=(h-dy)*.5+y*dy;
   if(a<22||a>w-22||b>h-19)return '';
   const px=origin.left+a,py=origin.top+b;
   if(avoid.some(r=>px>r.left-23&&px<r.right+23&&py>r.top-23&&py<r.bottom+23))return '';
   return `<button data-product="${i}" style="left:${a}px;top:${b}px" aria-label="${items[i][1]}"><span>${items[i][1]}</span></button>`;
  }).join('');
 }
 const resize=new ResizeObserver(pins);
 resize.observe(el('visual'));resize.observe(el('story'));
 document.fonts.ready.then(pins);
 function update(i){
  page=i;el('title').classList.toggle('long',book[i][1].length>10);el('copy').textContent=copy[page];el('pageNo').textContent=String(i+1).padStart(2,'0');el('measure').style.width=((i+1)/book.length*100)+'%';
  document.querySelectorAll('#edits button').forEach(b=>b.setAttribute('aria-current',String(+b.dataset.page===i)));
  pins();
 }
 bookmarks();update(0);return update;
}
