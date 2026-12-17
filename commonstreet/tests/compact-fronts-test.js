// Build the nine compact blocks, then exercise their normal door and panel
// actions. No full renderer, powered city, street population or browser.
// All test helpers and observations stay outside the runtime VM.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const source=id=>fs.readFileSync(path.join(__dirname,'../js',id+'.js'),'utf8');
const scripts=['streets/compact-fronts','streets/home-entrances','streets/portico','streets/verve-commons','places/urban-works'];
for(const id of scripts){
 const off={};
 vm.runInNewContext(source(id),off);
 assert.deepEqual(Object.values(off),[null]);
}
const texts=[],notices=[],noop=()=>{},scene=new THREE.Scene();
let power=true,prints=0;
const canvasContext=new Proxy({fillText:s=>texts.push(s),createRadialGradient:()=>({addColorStop:noop})},
 {get:(target,key)=>target[key]??noop});
const material=()=>new THREE.MeshStandardMaterial();
const MAT={trim:material(),stone:material(),darkMetal:material(),metal:material(),roof:material(),plaza:material(),fac:{}};
for(const k of ['brick_red','brick_tan','brick_dark','plaster','stone_light','stucco','brick_factory','brick_orange','concrete'])MAT.fac[k]=material();
const player={pos:new THREE.Vector3(),cash:200,hp:71,down:0,car:null};
const ctx=vm.createContext({THREE,console,scene,player,MAT,URLSearchParams,
 location:{hostname:'localhost',search:'?city=compact&arrival=verve'},
 QUALITY:{level:2},weather:{hour:10.15,lamps:0,gust:3,clockText:'10:09',description:'Clouds'},
 cvs:(w,h)=>[{width:w,height:h},canvasContext],ctex:()=>new THREE.Texture(),lin:n=>new THREE.Color(n).convertSRGBToLinear(),
 shopGlazing:material,pbr:material,addGeo:(m,g)=>{if(m?.name==='Local prints')prints++;g.dispose();},
 roofDressing:noop,groundLightMaterial:m=>m,markGroundLight:g=>g,
 weatherCeilings:[],STREET:{steps:[]},STATIC:[],TREES:[],PALMS:[],places:[],cars:[],peds:[],
 PALM_CORNER:{receipts:[]},cityPowerAt:()=>power,toast:text=>notices.push(text),time:71,
 state:'play',shopOpen:false,robbing:false,PoliceDepartment:{touch:noop},noise:noop,traceCove:()=>1,
 groundY:(x,z)=>x>462?.25:.15});
const run=s=>vm.runInContext(s,ctx);
function take(id,start,end){
 const js=source(id),a=js.indexOf(start),b=js.indexOf(end,a+1);
 assert(a>=0&&b>a,start);run(js.slice(a,b));
}
run(source('streets/compact-plan'));
take('core','const rnd=','const isMobile=');
take('core','function mergeGeos(','function flushBuckets(');
take('world','function setAttrs','function cyl(');
take('world','function districtOf(','const PASTEL=');
take('places/harbor','const HARBOR=','function inDockYard');
const blocks=ctx.blocks=Array.from({length:256},(_,k)=>{
 const i=Math.floor(k/16),j=k%16;
 return {i,j,x0:i*64+8,x1:i*64+56,z0:j*64+8,z1:j*64+56,bld:[],residual:[],omitted:!ctx.CompactCity.block(i,j)};
});
for(const id of ['streets/street-plan','city-works','buildings/access','buildings/building-construction',
 'buildings/suite-interiors','buildings/shop-geometry','buildings/room-furniture','buildings/retail-fixtures',
 'scenery/street-furniture','buildings/interiors'])run(source(id));
take('places/palm-corner','function payAtCounter(','function cornerCounterSale(');
take('game','function blockOf(','function groundY(');
take('game','function indexStatic(','function staticPartsBody(');
take('game','function sweepFootprint(','function collideWorld(');
take('game','function traceBox(','const los=');
take('main','function nearestCar(','function carDoorSpot(');
run('initInteriors()');
for(const id of scripts)run(source(id));
for(const key of ['ink','draw','material','noop','assert','notices','texts'])assert.equal(run('typeof '+key),'undefined',key);
const fronts=ctx.CompactFronts,doors=run('ACCESS.doors'),panels=run('CITY_WORKS.panels');
const lots=[],plots=[];
for(const b of blocks){
 const address=fronts.lots(b);
 if(!address.length)continue;
 const before=doors.length;
 assert(fronts.block(b));
 lots.push(...address);
 plots.push({b,address,doors:doors.slice(before)});
}
fronts.finish();
ctx.indexStatic();
console.log('Blocks',plots.length,'addresses',lots.length,'doors',doors.length,'panels',panels.length,'prints',prints);
assert.equal(plots.length,9);
assert.equal(lots.length,34);
assert(prints>10);
assert.equal(fronts.block(blocks[0]),false);
const places=fronts.places();
const point=(M,u,v)=>new THREE.Vector3(u,.15,-v).applyMatrix4(M);
function at(x,z,y=.15){
 player.pos.set(x,y,z);fronts.tick(1/30,player);return ctx.actionCtx();
}
function sweep(a,b,r=.36){
 return ctx.sweepWalk({x:b.x,y:a.y??.15,z:b.z},r,{startX:a.x,startZ:a.z,continuous:true},true);
}
function stand(x,z,y=.15){
 const v={x,y,z},from={x:x-.025,y,z};
 return !sweep(from,v)&&!sweep(v,from);
}
const failures=[];
for(const {b,address,doors:localDoors} of plots){
 const key=b.i+','+b.j;
 assert.equal(localDoors.length,address.reduce((n,l)=>n+l.addresses.length,0),key);
 assert.equal(b.structures.length,address.length,key);
 for(const r of b.bld){
  if(!(r.x0>=b.x0&&r.x1<=b.x1&&r.z0>=b.z0&&r.z1<=b.z1&&r.x0<r.x1&&r.z0<r.z1&&r.y0<r.h))
   failures.push(['bounds',key,[r.x0,r.x1,r.z0,r.z1,r.y0,r.h]]);
 }
 const [axis,pattern]=fronts.plans[key],horizontal=axis==='N'||axis==='S';
 const mid=pattern===3?(axis==='W'||axis==='N'?-3.946:3.946):0;
 const axisPoint=t=>({x:64*b.i+32+(horizontal?t:mid),z:64*b.j+32+(horizontal?mid:t),y:.15});
 if(sweep(axisPoint(-20),axisPoint(20)))failures.push(['passage',key]);
 for(const l of address){
  const site=places.find(s=>s.id===l.code);
  assert(site&&l.name===site.name,l.name);
  assert(ctx.CompactCity.inside(site.x,site.z,.36));
  if(!stand(site.x,site.z))failures.push(['landing',l.name]);
  for(const side of l.addresses){
   const M=ctx.lotFace(l.rect,side).matrix,centre=point(M,0,.015);
   const door=localDoors.find(d=>Math.hypot(d.ox-centre.x,d.oz-centre.z)<.0001);
   assert(door,l.name+' '+side);
   const outside=point(M,0,-1.512),inside=point(M,0,1.64);
   if(side===l.front)assert(Math.hypot(site.x-outside.x,site.z-outside.z)<.0001);
   const action=at(outside.x,outside.z);
   if(action?.label!=='OPEN DOOR')failures.push(['door action',l.name,side,action?.label]);
   else{ctx.useContextAction();assert.equal(door.target,1);}
   assert(sweep(outside,inside),'closed '+l.name+' '+side);
   door.phase=1;
   if(sweep(outside,inside)||sweep(inside,outside))failures.push(['open door',l.name,side]);
   door.target=door.phase=0;
  }
 }
}
console.log('Geometry problems',JSON.stringify(failures.slice(0,12)),failures.length);
for(const p of panels){
 const name=p.label(),act=at(p.x,p.z,p.y);
 if(act?.label!==name||!stand(p.x,p.z,p.y))failures.push(['panel',name,act?.label,p.x,p.z]);
}
console.log('All failures',JSON.stringify(failures.slice(-12)),failures.length);
assert.deepEqual(failures,[]);
assert.equal(places.length,37);
assert.equal(new Set(places.map(p=>p.id)).size,places.length);
for(const site of places){
 assert.match(site.id,/^town-[a-z0-9]+(?:-[a-z0-9]+)*$/);
 assert(ctx.CompactCity.inside(site.x,site.z,.36)&&stand(site.x,site.z,ctx.groundY(site.x,site.z)),site.name);
}
assert.equal(panels.length,35);
for(const l of lots){
 assert(texts.some(t=>t.toUpperCase()===l.name.toUpperCase()),l.name);
 if(l.type==='home')continue;
 const face=ctx.lotFace(l.rect,l.front);
 const p=point(face.matrix,-Math.min(face.width*.273,4.31),1.989);
 const action=at(p.x,p.z);
 assert(action.hot&&action.label===action.label.toUpperCase(),l.name);
 const before=notices.length;
 ctx.useContextAction();
 assert.equal(notices.length,before+1,'missing HUD response at '+l.name);
 if(l.type==='lighting')assert.match(notices.at(-1),/lamp/i);
}
for(const [id,label] of [['paint','COMPARE PAINT'],['air','FILL AIR TANK'],['launch-board','CHECK LAUNCH']]){
 const p=places.find(q=>q.id==='town-'+id),action=at(p.x,p.z,ctx.groundY(p.x,p.z));
 assert.equal(action.label,label);
 const n=notices.length;
 ctx.useContextAction();
 assert.equal(notices.length,n+1);
 fronts.tick(.5,player);
 if(id==='air')assert.equal(ctx.actionCtx().label,'VENT AIR');
 power=false;fronts.tick(.5,player);
 if(id==='launch-board'){ctx.useContextAction();assert.match(notices.at(-1),/offline/i);}
 else assert.match(ctx.actionCtx().label,/OFFLINE/);
 power=true;
}
const cart=panels.find(p=>p.label()==='BUY TWO BOOKS · $5');
assert(cart);
const books=scene.getObjectByName('Secondhand cart · two books per sale').children[0].geometry;
const step=books.index.count/27;
assert.equal(step,2*4*36);
assert(sweep(cart,{x:244,z:cart.z}),'solid cart');
assert(!sweep({x:245.68,z:cart.z-1.3},{x:245.68,z:cart.z+1.3}),'pass cart');
assert.equal(at(cart.x,cart.z).label,cart.label());
const hp=player.hp,receipts=ctx.PALM_CORNER.receipts;
receipts.length=0;
for(const [online,cash,message] of [[false,5,'Register offline'],[true,4,'Insufficient cash']]){
 power=online;player.cash=cash;
 ctx.useContextAction();
 assert.equal(notices.at(-1),message);assert.equal(player.cash,cash);
 assert.equal(ctx.VerveCommons.booksLeft(),27);assert.equal(receipts.length,0);
 assert.equal(Math.min(books.drawRange.count,books.index.count),27*step);
}
player.cash=140;
for(let i=26;i>=0;i--){
 ctx.useContextAction();
 assert.equal(ctx.VerveCommons.booksLeft(),i);
 assert.equal(books.drawRange.count,i*step);
 assert.equal(player.cash,i*5+5);assert.equal(player.hp,hp);
 assert.equal(receipts.at(-1).shop,'Secondhand cart');assert.equal(receipts.at(-1).price,5);
}
assert.equal(ctx.actionCtx().label,'SOLD OUT');
ctx.useContextAction();assert.equal(player.cash,5);
 player.pos.set(440,.15,420);fronts.tick(.1,player);assert.equal(at(cart.x,cart.z).label,'SOLD OUT');
assert.equal(books.drawRange.count,0);
console.log('Compact fronts passed: gates, passages, sites, HUD, power and 27 book sales.');
