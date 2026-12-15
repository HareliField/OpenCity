// Civic square in the compact preview. Test the delivered geometry, ordinary
// counter callback, service graph and pavement sweeps without a renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const js=id=>fs.readFileSync(path.join(__dirname,'../js',id+'.js'),'utf8');
const src=js('places/park-pavilion'),off={};
vm.runInNewContext(src,off);assert.equal(off.ParkPavilion,null);
const ink=[],noop=()=>{},paint={fillRect:noop,fillText:t=>ink.push(t),beginPath:noop,arc:noop,fill:noop};
const ctx=vm.createContext({THREE,console,assert,URLSearchParams,location:{hostname:'localhost',search:'?city=compact'},
 document:{createElement:()=>({getContext:()=>paint})},ink});
const run=s=>vm.runInContext(s,ctx);
function take(id,start,end){
 const s=js(id),a=s.indexOf(start),b=s.indexOf(end,a+1);
 assert(a>=0&&b>a,start);run(s.slice(a,b));
}
run(js('streets/compact-plan'));
take('core','const rnd=','const isMobile=');
run(`
 const scene=new THREE.Scene(),QUALITY={level:2},player={pos:new V3(),cash:80,hp:34},weather={day:3,hour:17,lamps:0};
 const blocks=Array.from({length:N*N},(_,i)=>({i:Math.floor(i/N),j:i%N,bld:[],residual:[]}));
 const B=blocks[4*N+4],INTERIORS={emitters:[]},weatherCeilings=[],STATIC=[],STREET={steps:[]};
 const CITY_MACHINES={washers:[]},CIVIC={cisterns:[]};
 const traceCove=()=>1,groundY=()=>.17,forDoorsNear=()=>{};
 let message,time=0;
 function toast(t){message=t;}
`);
take('buildings/access','const ACCESS=','function initializeDoorMeshes(');
take('game','function indexStatic(','function staticPartsBody(');
take('game','function sweepFootprint(','function collideWorld(');
take('game','function traceBox(','const los=');
take('city-services','const CITY_SERVICES=','function drawServiceNetwork(');
take('city-works','const CITY_WORKS =','const RIVERSIDE_PARKING');
take('city-works','function worksPanel(','function buildLift(');
take('city-works','function worksAction(','function liftDoorOccupied(');
run(js('places/palm-corner').match(/^const PALM_CORNER=.*$/m)[0]);
take('places/palm-corner','function payAtCounter(','function cornerCounterSale(');
run(js('buildings/shop-geometry'));run(src);
run(`
 const park=ParkPavilion;
 assert(!park.build({i:3,j:4},224,288));
 assert(park.build(B,288,288));assert(park.build(B,288,288));
 assert.equal(CITY_WORKS.panels.length,1);assert.equal(CITY_WORKS.fixtures.length,1);
 assert.equal(INTERIORS.emitters.length,2);assert.equal(STREET.steps.length,1);
 assert.equal(scene.children.length,1);
 assert(ink.includes('C I T R O N')&&ink.includes('LEMON TART'));
 buildServiceGraph();updateServiceGraph(0);indexStatic();
 const [kiosk,fountain]=park.places(),root=scene.children[0],lookup=n=>root.getObjectByName(n);
 const jet=lookup('Parabolic flow'),tray=lookup('Lemon tart carousel'),door=lookup('Sliding shutter');
 const sector=serviceSector(kiosk.x,kiosk.z),inlet=CITY_WORKS.fixtures[0];
 function step(dt=1/30){time+=dt;updateServiceGraph(dt);park.tick(dt,player);}
 function go(p){player.pos.set(p.x,.181,p.z);step();return worksAction(player.pos);}
 function stats(){
  let draws=0,triangles=0;
  root.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;
   for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),m.name);
   if(m.instanceMatrix)assert(m.instanceMatrix.array.every(Number.isFinite));
   draws++;triangles+=(g.index?.count||g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
  });
  return {draws,triangles};
 }
 function sweep(x,z,u,v,r=.36){
  return sweepWalk({x:u,y:.17,z:v},r,{startX:x,startZ:z},true);
 }
 assert(!sweep(268,268,284,284));assert(!sweep(308,268,292,284));assert(!sweep(308,308,292,292));
 assert(!sweep(268,308,284,292));assert(!sweep(293,288,kiosk.x,288));
 assert(sweep(kiosk.x,kiosk.z,304.55,288));
 assert(sweep(282,288,289,288));assert(!sweep(293,280,293,296));
 for(const o of STATIC){
  assert(o.y0<o.h&&o.x0<o.x1&&o.z0<o.z1);
  if(o.x0>300)assert(o.x0>=301.1&&o.x1<=307.9&&o.z0>=282.35&&o.z1<=294.3);
 }
 assert.equal(go(fountain),null);
 assert(jet.parent.visible);
 const pool=lookup('Glazed water surface').children[0].geometry;
 const initialY=pool.attributes.position.getY(36);
 const before=jet.geometry.attributes.position.array.slice();
 step();assert(jet.geometry.attributes.position.array.some((v,i)=>v!==before[i]),'flow phase');
 // Average over the pentagonal cross-section: the jet centre ends at
 // water height within the pool. A lower pressure shortens its reach.
 function impact(){
  const a=jet.geometry.attributes.position;
  let y=0,z=0;
  for(let k=95;k<100;k++){y+=a.getY(k)/5;z+=a.getZ(k)/5;}
  assert(Math.abs(y-.673)<.0001,'splash height '+y);return z;
 }
 step(.08);
 assert(Math.abs(pool.attributes.position.getY(36)-initialY)>.00001);
 assert(Math.abs(pool.attributes.position.getY(36)-.673)<.024);
 const full=impact();
 assert(full>3.3&&full<3.75);
 step(.3);assert(supplyAt(288,288).draw>0);
 CITY_WORKS.pressure=.32;step(.3);assert(impact()<full-.4);
 CITY_WORKS.pressure=0;step(.3);assert(!jet.parent.visible);assert.equal(inlet.time,0);
 CITY_WORKS.pressure=1;step(.3);assert(jet.parent.visible);
 weather.lamps=1;step();assert(INTERIORS.emitters[0].intensity>0);
 CITY_WORKS.grid=false;step();assert(!jet.parent.visible&&INTERIORS.emitters[0].intensity===0);
 CITY_WORKS.grid=true;
 const first=go(kiosk);
 assert(first.label.includes('$4')&&first.label.includes('8 LEFT'));
 const near=stats(),M=new THREE.Matrix4();
 tray.getMatrixAt(7,M);const distance=M.elements[14];
 player.cash=0;first.fn();assert.equal(message,'Insufficient cash');
 player.cash=80;first.fn();first.fn();assert.equal(player.cash,76);assert.equal(player.hp,34);
 step(.77);tray.getMatrixAt(7,M);
 assert(door.position.y>.2&&M.elements[14]>distance);
 sector.power=false;step(3);assert(!jet.parent.visible);assert.equal(worksAction(player.pos).label,'CITRON · NO POWER');
 const held=new THREE.Matrix4();tray.getMatrixAt(7,held);assert(held.equals(M));
 sector.power=true;go({x:207,z:226});step(3);
 const far=stats();
 const take=go(kiosk);
 assert.equal(take.label,'TAKE LEMON TART');
 take.fn();take.fn();assert.equal(tray.count,7);assert.equal(player.hp,40);assert.equal(player.cash,76);
 step(2);tray.getMatrixAt(6,M);assert(Math.abs(M.elements[14]-distance)<1e-5);
 assert.equal(door.position.y,0);
 for(let i=1;i<8;i++){
  const action=worksAction(player.pos);action.fn();step(2);action.fn();step(2);
 }
 assert.equal(tray.count,0);assert.equal(player.cash,48);assert.equal(PALM_CORNER.receipts.length,8);
 weather.day++;weather.hour=5.99;step();
 assert(worksAction(player.pos).label.startsWith('SOLD OUT'));
 weather.hour=6;step();
 assert.equal(tray.count,8);assert.equal(player.cash,48);
 // Entire park before camera culling, with the eight tarts included.
 assert(near.draws<=26&&near.triangles<64000);
 assert(far.draws<=9&&far.triangles<12000);
 go({x:126,z:67});assert.equal(stats().triangles,0);
 QUALITY.level=0;go(kiosk);assert.equal(tray.count,8);assert(jet.parent.visible);
 console.log({near,far,solids:STATIC.length});
 console.log('Park Street paths, pressure, powered spray, carousel, repeated use, outage, collection and restock passed.');
`);
