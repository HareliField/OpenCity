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
 step(meeting.pos);assert(history.at(-1).near,'the directory approach should draw a silent acknowledgement');
 weather.hour=12;step();assert(!jobs.meet(id));assert(!world.size&&!jobs.solids.length&&!scene.children.length);
 const actor={c:{}};cast.assign(actor,'any');assert.equal(actor.personId,id);
 weather.hour=16;step();assert.equal(next,2,'off-shift visit retains ownership until release');
 cast.unbind(actor.c);step();await ready();step();assert.equal(world.size,1);
 step(far);step();callbacks.shift().fail(Error('bad asset'));await settled();
 assert.equal(world.size,0);assert.equal(warnings.length,1);
 const attempts=next;step();assert.equal(next,attempts,'bounded retry');
 jobs.update(21,near);await ready();step();assert.equal(world.size,1);
 step(far);assert.equal(next,released);assert(!cast.active(id));
 // Match the actual sales counter to the same instance in the isolated
 // station. A floor-height-only check misses rotations, depth and offsets.
 const clerk=jobs.records.find(r=>r.id==='AH-R0384');
 const newRow=JSON.parse(read('assets/residents/cast.json')).find(r=>r.personId===clerk.id);
 assert.equal(clerk.name,newRow.name);
 cast.prepare([newRow],'http://127.0.0.1/assets/residents/cast.json');
 const vinyl=ctx.ShoreShops.layout(true);
 const shop=ctx.ShoreShops.build(vinyl);
 const desk=clerk.inspect(clerk);
 function counter(root){
  const matrices=[],m=new THREE.Matrix4(),size=new V();
  for(const mesh of root.children){
   if(mesh.name!=='box/print/0')continue;
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);size.setFromMatrixScale(m);
    if(size.distanceTo(new V(3.931,.066,.912))<.00001)matrices.push(m.clone());
   }
  }
  assert.equal(matrices.length,1);
  return matrices[0];
 }
 const site=counter(shop),preview=counter(desk);
 const center=new V().setFromMatrixPosition(preview);
 const depth=new V().setFromMatrixScale(preview).z;
 assert(Math.abs(center.z-depth/2-.26)<.00001,'actor behind countertop');
 assert(Math.abs(center.y+.033-.950)<.00001,'album rests on wood');
 // Every corner and both LP contact points in metres.
 const station=new THREE.Matrix4().makeRotationY(clerk.yaw).setPosition(clerk.x,clerk.y,clerk.z);
 const toShop=station.clone().multiply(preview);
 const actual=new THREE.Matrix4().makeTranslation(972.5,.17,654).multiply(site);
 for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5]){
  const a=new V(x,y,z);
  assert(a.clone().applyMatrix4(toShop).distanceTo(a.applyMatrix4(actual))<.00001);
 }
 for(const x of [-.1575,.1575]){
  const local=new V(x,.95,.408).applyMatrix4(station).applyMatrix4(actual.clone().invert());
  assert(Math.abs(local.x)<.5&&Math.abs(local.z)<.5&&Math.abs(local.y-.5)<.00001,'both bottom corners touch the real desk');
 }
 ctx.IvyKnight=ctx.MiroQuade;
 for(const [h,working] of [[8.99,false],[9,true],[12.99,true],[13,false],[14,true],[17.99,true],[18,false]]){
  weather.hour=h;assert.equal(jobs.available(clerk.id),working);
 }
 weather.hour=10;
 assert(jobs.meet(clerk.id));
 const visit=meeting.pos.clone();
 const register=vinyl.fixed.find(f=>f.kind==='till');
 const solid=new THREE.Box3(new V(register.x0+972.5,.17,register.z0+654),
  new V(register.x1+972.5,.17+register.h,register.z1+654));
 ctx.rayWorld=(x,z,u,v,y,h,margin)=>{
  const line=new THREE.Line3(new V(x,y,z),new V(u,h,v));
  const ray=new THREE.Ray(line.start,line.delta(new V()).normalize());
  const hit=ray.intersectBox(solid.clone().expandByScalar(margin),new V());
  return hit?hit.distanceTo(line.start)/line.distance():1;
 };
 step(visit);await ready();step(visit);
 assert.equal(jobs.roster().length,1);
 assert.equal(jobs.roster()[0].name,clerk.name);
 assert(history.at(-1).near,'record clerk sees the visitor');
 assert(jobs.solids[0].z0>654+vinyl.till.z+.456,'solid trunk stays behind the wood');
 assert.equal(cast.bind({},clerk.id),null);
 weather.hour=13;step(visit);
 assert(!jobs.meet(clerk.id)&&!world.size&&!jobs.roster().length);
 assert(!cast.active(clerk.id));assert.equal(released,next);
 const tech=jobs.records.find(r=>r.id==='AH-R0101');
 const worker=JSON.parse(read('assets/residents/cast.json')).find(r=>r.personId===tech.id);
 assert.equal(tech.name,worker.name);
 cast.prepare([worker],'http://127.0.0.1/assets/residents/cast.json');
 ctx.SukiMossman=ctx.MiroQuade;
 for(const [h,works] of [[9.49,false],[9.5,true],[13.499,true],[13.5,false],[14.499,false],[14.5,true],[18,false]]){
  weather.hour=h;assert.equal(jobs.available(tech.id),works);
 }
 weather.hour=10;
 assert(jobs.meet(tech.id));const guest=meeting.pos.clone();
 step(guest);await ready();step(guest);
 assert.equal(jobs.roster()[0].personId,tech.id);
 assert.equal(jobs.solids.length,1);
 assert.equal(jobs.solids[0].y0,.174);
 assert(jobs.solids[0].z1<tech.z+.464);
 assert(history.at(-1).near&&history.at(-1).yaw<-.80,'look towards the aisle');
 ctx.DistrictTest={inside:(x,z)=>x>950};
 step(guest);assert(!jobs.meet(tech.id)&&!world.size);
 assert.equal(jobs.solids.length,0);assert.equal(released,next);
 assert(jobs.available(clerk.id));assert(jobs.available(id));
 delete ctx.DistrictTest;
 const reader=jobs.records.find(r=>r.id==='AH-R0061');
 const bookseller=JSON.parse(read('assets/residents/cast.json')).find(r=>r.personId===reader.id);
 assert.equal(bookseller.name,reader.name);
 ctx.MavisYeo=ctx.MiroQuade;ctx.rayWorld=()=>1;
 cast.prepare([bookseller],'http://127.0.0.1/assets/residents/cast.json');
 for(const [h,works] of [[8.999,false],[9,true],[12.499,true],[12.5,false],[13.5,true],[18,false]]){
  weather.hour=h;assert.equal(jobs.available(reader.id),works);
 }
 weather.hour=10;
 assert(jobs.meet(reader.id));
 const maps=meeting.pos.clone();
 step(maps);await ready();await ready();step(maps);
 assert.deepEqual(Array.from(jobs.roster(),r=>r.personId),[tech.id,reader.id]);
 assert(history.at(-1).near&&Math.abs(history.at(-1).yaw)<.21);
 assert.equal(world.size,2);
 assert.equal(cast.bind({},reader.id),null);
 const cue=(x,y,z)=>{jobs.disturb(x,y,z);step(maps);return history.at(-1).startle;};
 assert.equal(cue(reader.x+8,1,reader.z),false,'distant click');
 assert.equal(cue(reader.x+2,4,reader.z),false,'storey above');
 assert.equal(cue(NaN,1,reader.z),false);
 ctx.rayWorld=()=>.5;
 assert.equal(cue(reader.x+2,1,reader.z),false,'party wall');
 ctx.rayWorld=()=>1;
 assert.equal(cue(reader.x+2,1,reader.z),true,'latch');
 assert.equal(cue(reader.x+2,1,reader.z),false,'contact bounce');
 for(let k=0;k<70;k++)step(maps);
 assert.equal(cue(reader.x+2,1,reader.z),true,'recovered');
 step(maps);assert.equal(history.at(-1).startle,false);
 step(far);assert(!world.size&&!jobs.roster().length);assert.equal(released,next);
 console.log('Four split shifts, ticket, album, swatches and atlas, latch recovery, continuity and district release passed.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
