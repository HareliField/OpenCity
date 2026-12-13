// Real roster leasing and workstation location, with a deliberately slow
// appearance loader. The outfit itself has a separate skinned contact test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const base=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(base,file),'utf8');
const scene=new THREE.Scene(),world=new Set(),weather={hour:10};
const source=JSON.parse(read('assets/residents/cast.json')).filter(r=>r.personId==='AH-R0046');
const callbacks=[],history=[],warnings=[];
let next=0,released=0,occluded=false,meeting;
const ctx=vm.createContext({THREE,V3:V,scene,weather,URL,qp:new URLSearchParams(),
 console:{warn:msg=>warnings.push(msg)},PoliceDepartment:{cases:[]},peds:[],PROPS:{active:new Set()},
 MiroQuade:{acquire(){
  next++;
  return {root:new THREE.Group(),activity:'count',ready:new Promise((ok,fail)=>callbacks.push({ok,fail})),
   update(dt,cue){history.push(cue);},release(){released++;}};
 }},
 rayWorld:()=>occluded?.4:1,physBox(...bounds){const b={bounds};world.add(b);return b;},
 physRemove:b=>{assert(world.delete(b));},relocatePlayer:(pos,yaw)=>{meeting={pos,yaw};}});
for(const script of ['residents/resident-cast','residents/shop-shifts','places/shore-shops'])
 vm.runInContext(read('js/'+script+'.js'),ctx);
const {ShopShifts:jobs,ResidentCast:cast}=ctx;
const id=source[0].personId;
cast.prepare(source,'http://127.0.0.1/assets/residents/cast.json');
const near=new V(982.30,.17,608.4),far=new V(765,.15,63);
const step=(pos=near)=>jobs.update(1/30,pos);
const settled=()=>new Promise(resolve=>setImmediate(resolve));
const ready=async()=>{callbacks.shift().ok(true);await settled();};
async function test(){
 const trial=jobs.records[0];
 if(!trial.approved){step();assert.equal(next,0);}
 ctx.qp.set('staff','trial');
 const studio=ctx.ShoreShops.inspectRack(trial);
 const {fixed}=ctx.ShoreShops.layout(false);
 const shelf=fixed.find(f=>f.kind==='rack'&&Math.abs(f.x+972.5-983.203)<.001&&Math.abs(f.z+590-606.6)<.001);
 assert(shelf&&Math.abs(shelf.yaw+Math.PI/2)<1e-6);
 assert(Math.abs(shelf.x+972.5-.271-trial.x-.574)<.00001);
 // Use the real instance matrices. A coordinate-only test passed even
 // when the intended product slot correctly generated no stock.
 function actualTickets(root,target){
  const cards=[];
  const m=new THREE.Matrix4();
  for(const child of root.children){
   if(child.name!=='plane/print/2')continue;
   const uv=child.geometry.attributes.printArea;
   for(let k=0;k<child.count;k++){
    child.getMatrixAt(k,m);
    const location=new V().setFromMatrixPosition(m);
    if(location.distanceTo(target)>.0001)continue;
    const size=new V().setFromMatrixScale(m);
    assert(Math.abs(size.x-.094)<1e-5&&Math.abs(size.y-.025)<1e-5);
    assert(uv.getX(k)*2048>=1540-1e-4&&Math.abs(uv.getZ(k)*2048-91)<1e-4);
    cards.push(location);
   }
  }
  return cards;
 }
 const studioCard=actualTickets(studio,new V(-.151,1.278,.574));
 assert.equal(studioCard.length,1,'one physical price ticket within reach in inspection mode');
 const fullStore=ctx.ShoreShops.build(ctx.ShoreShops.layout(false));
 const real=actualTickets(fullStore,new V(982.932-972.5,1.278,606.60-590));
 assert.equal(real.length,1,'retain one ticket on the empty bay');
 const worldCard=real[0].clone().add(new V(972.5,.17,590));
 const fromHand=studioCard[0].clone().applyAxisAngle(new V(0,1,0),trial.yaw).add(new V(trial.x,trial.y,trial.z));
 assert(worldCard.distanceTo(fromHand)<.00002,'workshop uses the real bay');
 const testPool=()=>cast.assign({c:{}},'any');
 for(const [h,active] of [[6.49,false],[6.5,true],[11.49,true],[11.5,false],[15.49,false],[15.5,true],[19.49,true],[19.5,false]]){
  weather.hour=h;assert.equal(jobs.available(id),active);
 }
 weather.hour=10;
 step(far);assert.equal(next,0);
 assert.equal(testPool(),null,'no random appearance while scheduled');
 const car={};cast.seat(car,{name:'driver'});assert(!car.castDriver);
 step();step();assert.equal(next,1);assert(cast.active(id)?.shopShift);
 assert.equal(cast.bind({},id),null,'no second lease');
 assert(!jobs.solids.length&&!world.size);
 step(far);assert.equal(released,1);assert(!cast.active(id));
 await ready();step(far);assert.equal(scene.children.length,0,'late resolution must not reattach');
 step();await ready();
 step(new V(trial.x,.17,trial.z));
 assert.equal(scene.children.length,0,'do not place inside arriving player');
 ctx.peds.push({pos:new V(trial.x,.17,trial.z-.26)});
 step();assert(!world.size);ctx.peds.length=0;
 const crate={body:{position:new V(trial.x,.4,trial.z),aabb:{lowerBound:new V(982,.17,606),upperBound:new V(982.56,.61,606.7)}}};
 ctx.PROPS.active.add(crate);step();assert(!world.size);ctx.PROPS.active.clear();
 step();assert.equal(world.size,1);assert.equal(jobs.solids.length,1);
 assert.equal(jobs.roster()[0].personId,id);assert.equal(jobs.roster()[0].name,source[0].name);
 assert.equal(scene.children.length,1);assert(history.at(-1).near);
 assert(Math.abs(history.at(-1).yaw)<=.65);occluded=true;
 step();assert(!history.at(-1).near,'shop wall occludes acknowledgement');
 occluded=false;step(new V(near.x,4.25,near.z));assert(!history.at(-1).near);
 assert(jobs.meet(id));assert(meeting.pos.distanceTo(near)<1);
 weather.hour=12;step();assert(!jobs.meet(id));assert(!world.size&&!jobs.solids.length&&!scene.children.length);
 const actor={c:{}};cast.assign(actor,'any');assert.equal(actor.personId,id);
 weather.hour=16;step();assert.equal(next,2,'off-shift visit retains ownership until release');
 cast.unbind(actor.c);step();await ready();step();assert.equal(world.size,1);
 step(far);step();callbacks.shift().fail(Error('bad asset'));await settled();
 assert.equal(world.size,0);assert.equal(warnings.length,1);
 const attempts=next;step();assert.equal(next,attempts,'bounded retry');
 jobs.update(21,near);await ready();step();assert.equal(world.size,1);
 step(far);assert.equal(next,released);assert(!cast.active(id));
 console.log('Split shifts, shelf clearance, zero duplicate occupants, arrival, cancellation, visual response and recovery passed.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
