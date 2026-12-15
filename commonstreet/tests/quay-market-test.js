// Load the real hall and its retail, access and collision contracts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const js=id=>fs.readFileSync(path.join(__dirname,'../js',id+'.js'),'utf8');
const slice=(id,start,end)=>{
 const src=js(id),a=src.indexOf(start),b=src.indexOf(end,a+1);
 assert(a>=0&&b>a,start);return src.slice(a,b);
};
const src=js('places/quay-market');
const ordinary={};
vm.runInNewContext(src,ordinary);assert.equal(ordinary.QuayMarket,null);
const ink=[],noop=()=>{};
const paint={fillRect:noop,clearRect:noop,fillText:t=>ink.push(t),save:noop,restore:noop,rotate:noop,translate:noop,
 createRadialGradient:()=>({addColorStop:noop})};
const ctx=vm.createContext({THREE,console,assert,URLSearchParams,location:{hostname:'localhost',search:'?city=compact'},
 document:{createElement:()=>({getContext:()=>paint})},ink});
const run=s=>vm.runInContext(s,ctx);
run(js('streets/compact-plan'));
run(`
const V3=THREE.Vector3,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),CELL=64,HALF=8,N=16,W=448;
const scene=new THREE.Scene(),QUALITY={level:2},player={pos:new V3(),cash:500,hp:40},weather={day:50,hour:10};
const blocks=[],weatherCeilings=[],INTERIORS={emitters:[]},MAT={},floors=[],time=0;
function topQuad(mat,x0,x1,y,z0,z1){floors.push({x0,x1,z0,z1,y});}
let message;
function toast(t){message=t;}
const traceCove=()=>1,groundY=()=>.15;
const B=blocks[6*N+6]={i:6,j:6,x0:392,x1:440,z0:392,z1:440,bld:[],residual:[]};
`);
run(js('world').match(/^const lpt=.*$/m)[0]);
run(slice('buildings/access','const ACCESS=','function initializeDoorMeshes('));
run(slice('game','function blockOf(','function groundY('));
run(slice('game','function traceBox(','const los='));
run(slice('streets/street-surface','const DRIVEWAYS=','const GROUND_FACES='));
run(slice('city-services','const CITY_SERVICES=','function liftPowered('));
run(slice('city-works','const CITY_WORKS =','const RIVERSIDE_PARKING'));
run(slice('city-works','function worksPanel(','function buildLift('));
run(slice('city-works','function worksAction(','function liftDoorOccupied('));
run(js('places/palm-corner').match(/^const PALM_CORNER=.*$/m)[0]);
run(slice('places/palm-corner','function payAtCounter(','function cornerCounterSale('));
run(js('buildings/shop-geometry'));run(src);
run(`
const hall=QuayMarket;
assert.equal(hall.build({i:6,j:5}),false);
assert(hall.build(B));assert(hall.build(B));
assert.equal(scene.children.length,1);
const root=scene.children[0];
const places=hall.places(),[fish,fruit,roll]=places;
assert.equal(places.length,3);
assert.equal(CITY_WORKS.panels.length,3);assert.equal(INTERIORS.emitters.length,5);
assert(ink.includes('Q U A Y    M A R K E T'));
function go({x,z}){player.pos.set(x,.15,z);hall.tick(1/60,player);return worksAction(player.pos);}
function stats(){
 let draws=0,triangles=0;
 root.traverseVisible(o=>{
  if(!o.isMesh)return;
  const g=o.geometry;
  draws++;
  triangles+=Math.min(g.index.count,g.drawRange.count)/3;
  assert(Number.isInteger(triangles));
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),o.name);
 });
 return {draws,triangles};
}
// The hall itself retains the 7,414-triangle budget. Its four fabric
// canopies, three goods racks and two packing tables share finish batches.
// At the centre, detailed trays on BOTH sides can be active at once.
const tray=(p,detail)=>root.getObjectByName(p.name.split(' · ')[1]+(detail?' | close':' | aisle'));
const chips=root.getObjectByName('Ice chips');
function checkStock(p,fraction){
 for(const detail of [true,false]){
  const layer=tray(p,detail);
  assert(layer);
  for(const mesh of layer.children){
   const g=mesh.geometry;
   assert.equal(g.drawRange.count,Math.round(g.index.count*fraction));
   assert.equal(g.drawRange.count%3,0);
  }
 }
}
go(fish);
const near=stats();
assert(chips.visible&&tray(fish,true).visible&&!tray(fish,false).visible);
assert(tray(fruit,false).visible&&!tray(fruit,true).visible);
const ice=chips.children[0];
assert(ice.material.transparent&&ice.material.opacity<1&&!ice.material.depthWrite);
const skin=tray(fish,true).children.find(m=>m.material.name==='Kiln-bronzed skin');
assert(skin&&skin.material.roughness<.35&&skin.material.map.image.data.length===128*512*4);
skin.geometry.computeBoundingBox();
const bounds=skin.geometry.boundingBox;
assert(bounds.min.y<1.133&&bounds.min.y>1.096&&bounds.max.y>1.194);
assert(bounds.min.x>-.964&&bounds.max.x<.964&&bounds.min.z>-.364&&bounds.max.z<.364);
go({x:421,z:416});const centre=stats();
go({x:438,z:416});const approach=stats();
assert(!chips.visible&&tray(fish,false).visible&&tray(fruit,false).visible);
for(const label of ['SMOKED FISH','FRESH FRUIT','PRESERVES','CITRUS'])assert(ink.includes(label));
go({x:208,z:151});const far=stats();
console.log({near,centre,approach,far,solids:B.bld.length});
assert(near.draws<=17&&near.triangles<=87000);
assert(centre.draws<=17&&centre.triangles<=100000);
assert(approach.draws<=16&&approach.triangles<=68000);
assert(far.draws<=3&&far.triangles<=7414);
for(const row of B.bld){
 assert(row.x0<row.x1&&row.y0<row.h&&row.z0<row.z1);
 assert(row.x0>=396&&row.x1<=436&&row.z0>=396&&row.z1<=436);
}
const cast=(x,z,u,v,h=1.15,r=.32)=>rayWorld(x,z,u,v,h,h,r);
for(const z of [415,416,417]){
 assert.equal(cast(438,z,402,z,1.14,.48),1);
 assert.equal(cast(438,z,402,z,1.89,.36),1);
}
assert(cast(414,416,414,412.75)<1&&cast(414,416,414,419.2)<1);
assert(cast(425,416,425,412.75)<1&&cast(425,416,425,419.2)<1);
assert.equal(cast(410.75,395,410.75,437),1);
assert.equal(cast(438,408,roll.x,roll.z),1);
assert.equal(cast(421,416,fish.x,fish.z),1);
assert.equal(cast(421,416,fruit.x,fruit.z),1);
assert(cast(421,416,421,411)<1&&cast(421,416,421,421)<1);
assert(cast(420,416,420,416,7,.01)===1);
assert(rayWorld(420,416,420,416,.3,12)<1);
assert.equal(ACCESS.doors.length,1);
surveyDriveways();assert(nearDriveway(391.3,416));
const gate=ACCESS.doors[0];
assert(cast(396,416,409,416)<1);
gate.phase=1;
for(const z of [414.25,416,417.75])assert.equal(cast(396,z,415,z,2.5),1);
assert(cast(396,413,415,413)<1);
assert(cast(396,416,415,416,3.91)<1);
for(const [i,p] of places.entries()){
 const cost=[6,3,8][i],hp=[8,5,12][i],count=[8,10,8][i];
 const a=go(p),initial=stats().triangles;
 checkStock(p,1);
 assert(tray(p,true).visible&&!tray(p,false).visible);
 assert(a.label.includes('$'+cost)&&a.label.includes(count+' LEFT'));
 assert.equal(worksAction({...p,y:4}),null);
 const cash=player.cash;player.cash=0;player.hp=40;
 a.fn();assert.equal(message,'Insufficient cash');
 assert.equal(stats().triangles,initial);assert.equal(player.hp,40);
 player.cash=cash;
 const grid=serviceSector(p.x,p.z);grid.power=false;
 assert.equal(go(p).label,'REGISTER OFFLINE');
 assert.equal(root.getObjectByName('Opal lamps and readers').material.emissiveIntensity,0);
 a.fn();assert.equal(message,'Register offline');
 assert.equal(player.cash,cash);assert.equal(stats().triangles,initial);
 grid.power=true;go(p).fn();
 assert.equal(player.hp,40+hp);assert.equal(player.cash,cash-cost);
 assert.equal(PALM_CORNER.receipts.at(-1).price,cost);
 checkStock(p,(count-1)/count);
 assert(root.getObjectByName('Opal lamps and readers').material.emissiveIntensity>0);
 const portion=initial-stats().triangles;assert(portion>0);
 go({x:438,z:416});checkStock(p,(count-1)/count);
 go({x:170,z:122});assert(go(p).label.includes((count-1)+' LEFT'));
 for(let n=2;n<=count;n++){
  go(p).fn();assert.equal(stats().triangles,initial-portion*n);
 }
 checkStock(p,0);
 assert(go(p).label.startsWith('SOLD OUT'));
 a.fn();assert.equal(player.cash,cash-count*cost);
}
weather.day++;weather.hour=4.99;
assert(go(fish).label.startsWith('SOLD OUT'));
weather.hour=5;
assert(go(fish).label.includes('8 LEFT'));
assert.equal(stats().triangles,near.triangles);
for(const p of places)checkStock(p,1);
console.log('Quay Market entrance, loading, power, stock and receipts passed.');
`);
