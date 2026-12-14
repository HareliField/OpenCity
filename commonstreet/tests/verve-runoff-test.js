// Exercise the shipped grid, climate and iron, without building a city.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
globalThis.THREE=require('../lib/three.min.js');
for(const file of ['environment/weather','city-services','streets/verve/works-plan',
 'streets/verve/ironwork','streets/verve/runoff','streets/verve/ground-field','streets/verve/clay']){
 vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),{filename:file});
}
const plan=VerveWorksPlan,create=VerveRunoff.create;
const near=(a,b,tolerance=1e-6)=>assert(Math.abs(a-b)<=tolerance,a+' vs '+b);
const storm=new CoastalWeather(179,12,'storm',()=>.5);
const rain=new CoastalWeather(179,12,'rain',()=>.5);
const clear=new CoastalWeather(179,12,'clear',()=>.5);
const snow=new CoastalWeather(4,12,'snow',()=>.5);
const original=JSON.stringify(CITY_SERVICES);
function audit(model){
 const r=model.report();
 near(r.balanceL,0);
 const spent=r.surfaceL+r.sumpL+r.outfallL+r.overflowL+r.evaporatedL;
 near(r.rainL,spent+(r.soil?.absorbedL||0));
 if(r.soil){
  const b=r.soil;
  near(b.balanceL,0);
  near(r.rainL+b.initialL+b.externalL,spent+b.storedL+b.evaporatedL);
  assert(b.storedL>=0&&b.storedL<=b.capacityL);
  assert(b.absorbedL>=b.runonL&&b.absorbedL<=b.runonL+b.rainL+1e-8);
 }
 near(r.drains.reduce((n,d)=>n+d.capturedL,0),r.sumpL+r.outfallL);
 assert(r.peakDepthM>=0&&r.peakDepthM<.15);
 assert(r.drains.reduce((n,d)=>n+d.outflowLps,0)<=r.maxLps*(1-r.blockage)+1e-7);
 for(const d of r.drains){
  assert(d.sumpL>=0&&d.sumpL<=d.capacityL);
  assert(d.levelM<=1e-9&&d.inflowLps>=0&&d.outflowLps<=d.pipeLps);
  near(d.openM2,VerveIronwork.inspect(d.id).openM2);
 }
 return r;
}
const dry=create();
dry.tick(15,clear);dry.tick(3,snow);
assert.equal(audit(dry).rainL,0);
assert.equal(dry.sample(256,340).wetness,0);
for(const x of [247.999,264.001,NaN])assert.equal(dry.sample(x,350),null);
for(const z of [327.999,376.001,Infinity])assert.equal(dry.sample(256,z),null);
for(const x of [249.94,262.06])assert.equal(dry.sample(x,332.55),null);
for(const x of [249.96,262.04])assert(dry.sample(x,332.55));
assert.throws(()=>dry.setBlockage(plan.cover.id,1),/Unknown/);
for(const n of [NaN,-1,1.1])assert.throws(()=>dry.setBlockage('storm',n),/Blockage/);
const sheltered=create({cover:{heightAt:()=>3}});
sheltered.tick(5,storm);
assert.equal(audit(sheltered).rainL,0);
assert.equal(sheltered.sample(253,352).wetness,0);
// A brief shower ending before a hydraulic step must not vanish. A late
// shower must not claim the preceding dry interval either.
for(const early of [true,false]){
 const m=create();
 m.tick(.1,early?storm:clear);m.tick(.025,early?clear:storm);
 near(audit(m).rainL,768*.08*(early?.1:.025));
}
function repair(cover){
 const m=create({cover}),clay=VerveClay.create();
 m.attachClay(clay);return {m,clay};
}
const underRoof={heightAt:()=>8};
for(const first of [null,underRoof]){
 const {m}=repair();
 globalThis.weatherCover=first;
 m.tick(.0625,storm);
 globalThis.weatherCover=first?null:underRoof;
 m.tick(.0625,storm);
 delete globalThis.weatherCover;
 const r=audit(m);
 near(r.rainL,768*.08*.0625);
 near(r.soil.rainL,2.5*.08*.0625);
}
// Account separately for the pre-wet soil and the street. The roof may
// stop direct rain on the cut while allowing runoff from above the crown.
const cut=plan.repair.cut;
const inside=(x,z)=>x>cut.x0&&x<cut.x1&&z>cut.z0&&z<cut.z1;
for(const [roof,area,soilArea] of [
 [()=>true,0,0],[(x,z)=>z<350,16*26,1.25],
 [inside,768-2.5,0],[(x,z)=>!inside(x,z),2.5,2.5]
]){
 const {m,clay}=repair({heightAt:(x,z)=>roof(x,z)?8:0});
 m.tick(60,storm);
 const r=audit(m);
 near(r.rainL,area*.08*60);near(r.soil.rainL,soilArea*.08*60);
 if(area===0)near(r.soil.absorbedL,0);
 if(roof===inside)assert(r.soil.runonL>0);
 if(area===2.5){
  near(r.soil.absorbedL,r.soil.capacityL-r.soil.initialL);
  assert(r.surfaceL>0);
 }
 const patch=m.sample(250.5,350);
 assert.equal(patch.depthM,0);near(patch.wetness,clay.wet(250.5,350));
}
function intermittent(hz){
 const {m,clay}=repair();
 m.setBlockage('storm',1);
 for(let n=0;n<8;n++){
  // Include frame boundaries that fall between solver ticks, a stall,
  // and a nonlinear intensity change partway through the same tick.
  for(let k=0;k<hz/3;k++)m.tick(1/hz,storm);
  m.tick(.5,{rain:.5});
  for(let k=0;k<hz/6;k++)m.tick(1/hz,clear);
 }
 const r=audit(m),depth=8*.08*(1/3+.5*.5**2);
 near(r.rainL,768*depth);near(r.soil.rainL,2.5*depth);
 m.setPaused(true);m.tick(60,storm);assert.deepEqual(audit(m),{...r,paused:true});
 clay.reset();
 const reset=audit(m);
 near(reset.soil.externalL,r.soil.initialL-r.soil.storedL);
 m.setPaused(false);m.setBlockage('storm',0);m.tick(60,clear);
 const after=audit(m);
 assert(after.soil.evaporatedL>r.soil.evaporatedL);
 return r;
}
const mixed=intermittent(24);
for(const hz of [30,60,120]){
 const r=intermittent(hz);
 for(const key of ['surfaceL','evaporatedL','sumpL','peakDepthM'])near(r[key],mixed[key]);
 near(r.soil.storedL,mixed.soil.storedL);
}
// Rain only over the sealed sewer cover. The runoff must cross cells to
// reach the gutter. An unexposed gutter can get wet from upstream.
const local=create({cover:{heightAt:(x,z)=>Math.hypot(x-plan.cover.x,z-plan.cover.z)<1?0:3}});
local.tick(45,storm);
assert(local.sample(248.2,356).wetness>0);
assert(audit(local).crossL>0);
function replay(hz,stall){
 const m=create();
 for(let frame=0;frame<120*hz;){
  const n=stall&&frame===2*hz?hz/2:1;
  m.tick(n/hz,storm);frame+=n;
 }
 const r=audit(m);
 near(r.rainL,768*.08*120);
 assert(r.alongL>0&&r.crossL>0&&r.outfallL>0);
 assert(r.drains.every(d=>d.inflowLps>0&&d.outflowLps>0&&d.sumpL>d.trapL));
 assert(m.sample(263.75,352).depthM>m.sample(256,352).depthM);
 return r;
}
const baseline=replay(60,false);
for(const hz of [24,30,60])assert.deepEqual(replay(hz,true),baseline);
const sim=create({visual:true}),group=sim.group;
assert.equal(group.children.length,2);
const water=group.getObjectByName('Verve ponding and falling water');
const debris=group.getObjectByName('Verve trapped grit');
const grit=debris.geometry.drawRange.count;
assert(!water.visible&&debris.visible);
assert(water.geometry.index.count/3<3400&&grit/3<1000);
// The dry retained fragments are shaped on the gutter, outside the
// running fit and the walking path. They share the existing grit batch.
const settled=debris.geometry.attributes.position;
for(const inlet of plan.drains){
 let folded=0;
 for(let i=0;i<grit;i++){
  const x=settled.getX(i),y=settled.getY(i),z=settled.getZ(i);
  if(y<0||Math.abs(z-inlet.z)>1)continue;
  assert(x>plan.bounds.x0&&x<plan.bounds.x1);
  assert(z<inlet.z-inlet.frame.length/2);
  if(y>.003){assert(y<.022);folded++;}
 }
 assert(folded>=12);
}
// At rest every triangle of the sheet follows the two road planes,
// even where the Studio flare cuts across a diagonal.
const {position,color}=water.geometry.attributes;
for(let i=0;i<water.geometry.drawRange.start;i+=3){
 const center=new THREE.Vector3();
 for(let j=0;j<3;j++)center.add(new THREE.Vector3().fromBufferAttribute(position,water.geometry.index.getX(i+j)));
 center.divideScalar(3);
 assert(sim.sample(center.x,center.z));
 near(center.y,plan.surface(center.x,center.z),.00001);
}
sim.setPaused(true);sim.tick(20,storm);
assert(audit(sim).paused&&sim.report().elapsed===0);
sim.setPaused(false);sim.tick(120,rain);
const ordinary=audit(sim);
assert(ordinary.rainL<baseline.rainL&&ordinary.evaporatedL>0);
assert(water.visible&&ordinary.drains.every(d=>d.capturedL>0));
for(const mesh of group.children){
 for(const a of Object.values(mesh.geometry.attributes))assert(a.array.every(Number.isFinite));
}
const down=(mesh,x,z)=>new THREE.Raycaster(new THREE.Vector3(x,1,z),
 new THREE.Vector3(0,-1,0)).intersectObject(mesh)[0];
assert(!down(water,249,332.55)&&!down(water,263,332.55));
// Ray-check every falling strip against the real slots, including the
// centre brace. Closed slots carry zero alpha and acquire lodged grit.
const iron=VerveIronwork.build('frames');
iron.updateMatrixWorld(true);
function streams(site){
 const grille=iron.getObjectByName(site.id).getObjectByName('Storm grille');
 let n=0;
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i);
  if(Math.abs(x-site.x)>.2||position.getY(i)>-.46||position.getY(i)<-.48||color.getW(i)===0)continue;
  assert(!down(grille,x,z));n++;
 }
 return n/2;
}
const [east,west]=plan.drains;
assert.equal(streams(east),18);assert.equal(streams(west),18);
const open=sim.sample(east.x,east.z).depthM;
sim.setBlockage(east.id,.5);
sim.tick(.25,rain);
assert.equal(streams(east),9);
assert(sim.sample(east.x,east.z).depthM>open);
sim.setBlockage(east.id,1);
const before=sim.report().drains[0].capturedL;
sim.tick(80,storm);
const stopped=audit(sim);
near(stopped.drains[0].capturedL,before);
assert.equal(streams(east),0);assert.equal(streams(west),18);
assert(debris.geometry.drawRange.count>grit);
const backed=sim.sample(east.x,east.z).depthM;
assert(backed>.004);
near(down(water,east.x,east.z).point.y,backed,.0001);
sim.setBlockage(east.id,0);sim.tick(6,storm);
assert(sim.sample(east.x,east.z).depthM<backed);
assert.equal(debris.geometry.drawRange.count,grit);
// A closed main fills both sumps. Rejected water remains on the road,
// while spill at the open ends is accounted separately from pipe flow.
sim.setBlockage('storm',1);
const atClosure=sim.report().outfallL;
group.visible=false;sim.tick(300,storm);group.visible=true;
const full=audit(sim);
near(full.outfallL,atClosure);
assert(full.overflowL>0&&full.drains.every(d=>d.sumpL===d.capacityL&&d.backedUpL>0));
sim.setBlockage('storm',.5);sim.tick(.125,clear);
const clearing=audit(sim);
near(clearing.outfallL-atClosure,.125*full.maxLps*.5);
sim.setBlockage('storm',0);sim.tick(1600,clear);
const recovered=audit(sim);
assert(recovered.outfallL>atClosure&&recovered.evaporatedL>0);
near(recovered.surfaceL,0);
for(const d of recovered.drains)near(d.sumpL,d.trapL);
assert.equal(sim.sample(east.x,east.z).wetness,0);
assert.equal(JSON.stringify(CITY_SERVICES),original);
console.log('Verve stormwater: matched 24/30/60 Hz and 500 ms stalls, both baskets, closure and recovery.',
 'Peak flood',Math.round(full.peakDepthM*1000),'mm, mass error',recovered.balanceL.toExponential(2),'L.');
