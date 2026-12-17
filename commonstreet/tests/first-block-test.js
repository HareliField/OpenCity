// Startup after the user presses Play. The title and workshop tests cover
// the two paths which must never allocate any world.
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const main=fs.readFileSync(path.join(__dirname,'../js/main.js'),'utf8');
const functions=main.slice(main.indexOf('async function settleFirstBlock('),main.indexOf('async function boot('));
const later=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(){
 const order=[],timers=new Map();
 const zero=name=>(dt)=>{assert.equal(dt,0,name);order.push(name);};
 const car=x=>({pos:new THREE.Vector3(x,.174,345),mesh:{visible:false}});
 const player={pos:new THREE.Vector3(242,0,345),yaw:1.74,c:{root:new THREE.Group()}};
 const ctx=vm.createContext({
  player,cars:[car(246),car(550)],QUALITY:{level:0},
  groundY:()=>.174,updChar(c,speed,dt,show){assert(show&&speed===0&&dt===0);order.push('idle');},
  dist2:(a,b)=>a.distanceTo(b),refreshPhysicalWorld(x,z){assert.deepEqual([x,z],[242,345]);order.push('solids');},
  streamBuildingFittings(pos){assert.equal(pos,player.pos);order.push('rooms');},
  updateForestLOD:zero('forest'),updateDoorMeshes:()=>order.push('doors'),
  updateInteriors:zero('inside'),updateOutdoorModels:zero('outside'),syncCarMesh:()=>{},
  wheelBegin:()=>{},pushWheels:(c,dt)=>assert.equal(dt,0),wheelEnd:()=>{},
  updateMarkers:()=>order.push('markers'),moveCamera:zero('camera'),renderFrame:zero('draw'),
  ResidentCast:{tick(dt,pos,cap){assert.equal(cap,ctx.QUALITY.level===2?9:5);assert.equal(dt,0);assert.equal(pos,player.pos);}},
  PlayerStudy:{tick:zero('outfit')},ShopShifts:{records:[],update:zero('shops')},
  setLoad:(_,pct)=>assert(pct<1),sceneryModels:new Map(),
  setTimeout(cb,ms){timers.set(cb,ms);return cb;},clearTimeout(cb){timers.delete(cb);}
 });
 vm.runInContext(functions,ctx);
 return {ctx,player,order,timers};
}
async function test(){
 assert(main.includes('await prepareFirstBlock();'));
 assert(!main.includes('camera.position.set(302,52,390)'));
 const {ctx,player,order,timers}=fixture();
 await ctx.prepareFirstBlock();
 assert.equal(timers.size,0);
 assert.equal(player.c.yaw,player.yaw);
 assert.equal(player.c.root.position.distanceTo(player.pos),0);
 assert.equal(player.pos.y,.174);
 assert(ctx.cars[0].mesh.visible&&!ctx.cars[1].mesh.visible);
 assert(order.indexOf('solids')<order.indexOf('rooms'));
 assert(order.indexOf('inside')<order.indexOf('camera'));
 assert.deepEqual(order.slice(-3),['camera','shops','draw']);
 const full=fixture();
 full.ctx.CityView={full:true};
 full.ctx.QUALITY.level=2;
 full.ctx.yieldToBrowser=async()=>full.order.push('yield');
 let lost=false;
 full.ctx.renderer={getContext:()=>({isContextLost:()=>lost})};
 full.ctx.sceneryModels.set('pending',new Promise(()=>{}));
 const opening=full.ctx.prepareFirstBlock();await later();
 const [[resume,budget]]=full.timers;
 assert.equal(budget,80);resume();await opening;
 assert.deepEqual(full.order.slice(-2),['yield','draw']);
 full.ctx.sceneryModels.clear();lost=true;
 await assert.rejects(full.ctx.prepareFirstBlock(),/Graphics memory/);
 const active=fixture();
 let attach;
 active.ctx.ShopShifts.records.push({live:{actor:{ready:new Promise(resolve=>{attach=resolve;})}}});
 active.ctx.sceneryModels.set('cafe',Promise.reject(new Error('Offline sample')));
 const loading=active.ctx.prepareFirstBlock();
 await later();
 assert.equal(active.timers.size,1);
 assert(!active.order.includes('draw'));
 attach();await loading;
 assert.equal(active.timers.size,0);
 assert.equal(active.order.at(-1),'draw');
 const stale=fixture();
 stale.ctx.sceneryModels.set('plant',new Promise(()=>{}));
 const blocked=stale.ctx.prepareFirstBlock();await later();
 const [[callback,ms]]=stale.timers;
 assert.equal(ms,1200);callback();await blocked;
 assert.equal(stale.timers.size,0);
 assert.equal(stale.order.at(-1),'draw');
 console.log('Opening block placement, camera, queues, missing asset, timeout and no time advance passed.');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
