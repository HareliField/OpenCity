// The ordinary player's own mesh, skeleton and mixer. No city boot or GPU.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3,Q=THREE.Quaternion;
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const ctx=vm.createContext({THREE,V3:V,CV:V,LOWSHADOW:false,scene:new THREE.Scene(),
 clamp:THREE.MathUtils.clamp,console,TextDecoder,window:{},self:{URL}});
const run=src=>vm.runInContext(src,ctx);
for(const script of ['lib/GLTFLoader','lib/SkeletonUtils','js/residents/chars','js/streets/verve/dig-motion'])
 run(read(script+'.js'));
async function asset(name){
 const data=JSON.parse(read('models/'+name+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',resolve,reject));
}
const world=o=>o.getWorldPosition(new V()),rotation=o=>o.getWorldQuaternion(new Q());
const close=(a,b,limit)=>assert(a.distanceTo(b)<limit,`${a.toArray()} to ${b.toArray()}`);
async function verify(){
 ctx.anim=await asset('anim_x');ctx.avatar=await asset('Male_Adult_07');
 run("addAnimSource('x',anim,0,null);addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run'})");
 const c=run("makeChar('Male_Adult_07',{shadow:true})"),B=c.bones;
 const p={c,pos:new V(250.50,.126,349.20),yaw:0};
 const d=ctx.VerveDigMotion.create(),tool=()=>c.root.getObjectByName('Verve garden spade');
 const inspection=ctx.VerveDigMotion.tool();
 const size=new THREE.Box3().setFromObject(inspection).getSize(new V());
 close(size,new V(.186,1.115,.085),.001);
 assert(!inspection.getObjectByName('Wet earth on the blade'));
 const cut=[],tip=[],timings=[];
 const events={cut(amount){cut.push([d.report().time,amount]);},tip(amount,arrivals){tip.push([d.report().time,amount,arrivals]);}};
 function verifyArrivals(target){
  const ids=new Set();let landed=0,volume=0;
  for(const [,fraction,arrivals] of tip){
   assert(arrivals.length>0);
   for(const {id,x,z,radius,weight,delta} of arrivals){
    assert(Number.isInteger(id)&&!ids.has(id),'repeated clump');
    ids.add(id);
    assert(Math.hypot(x-target.pileX,z-target.pileZ)<.14);
    assert(weight>0&&Math.abs(weight-delta)<1e-12);
    const v=4*Math.PI/3*radius**3;
    assert(Math.abs(v-.00411*weight)<1e-11);
    volume+=v;landed+=delta;
   }
   assert(Math.abs(landed-fraction)<1e-12);
  }
  assert.equal(ids.size,64);
  assert(Math.abs(volume*1740-7.15)<.002);
 }
 // Independently integrate the triangles, using the instance scale
 // determinant to compare the full airborne load with the event ledger.
 function verifyVolume(mesh){
  const {index,attributes:{position}}=mesh.geometry;
  const vertex=i=>new V().fromBufferAttribute(position,index.getX(i));
  let source=0,volume=0,flakes=0;
  for(let i=0;i<index.count;i+=3)
   source+=vertex(i).dot(vertex(i+1).cross(vertex(i+2)))/6;
  const matrix=new THREE.Matrix4();
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);
   volume+=source*matrix.determinant();
   const [x,y,z]=new V().setFromMatrixScale(matrix).toArray();
   if(z<.5*Math.max(x,y))flakes++;
  }
  assert(flakes>20&&Math.abs(volume-.00411)<1e-8);
 }
 function progressive(list,phase){
  assert(list.length>=5,phase+' should span several frames');
  let previous=0,peak=0,at=0;
  for(const [t,x] of list){
   assert(x>previous&&x<=1,phase+' monotone absolute fraction');
   if(x-previous>peak){peak=x-previous;at=t;}
   previous=x;
  }
  assert.equal(previous,1);
  assert(peak<.36,phase+' abrupt jump');
  return [list[0][0],at,list.at(-1)[0],peak].map(v=>+v.toFixed(3));
 }
 function flat(shovel){
  // The socket and rear pin must both touch with no hanging blade.
  for(const part of [shovel.children[0],shovel.children[2]]){
   const positions=part.geometry.attributes.position;
   let lowest=Infinity;
   for(let i=0;i<positions.count;i++)
    lowest=Math.min(lowest,part.localToWorld(new V().fromBufferAttribute(positions,i)).y);
   assert(Math.abs(lowest-p.pos.y)<.001);
  }
 }

 const update=dt=>{d.unpose();ctx.updChar(c,0,dt,true);};
 const tick=dt=>{update(dt);d.step(dt,p,events);};
 function transition(dt,lead,shovel){
  update(dt);
  const feet=[world(B.LeftFoot),world(B.RightFoot)];
  d.step(dt,p,events);
  close(feet[0],world(B.LeftFoot),.002);close(feet[1],world(B.RightFoot),.002);
  const shaft=new THREE.Line3(shovel.localToWorld(new V(0,.24,-.058)),shovel.localToWorld(new V(0,1.095,-.058)));
  const knee=world(B[lead+'Calf']);
  assert(shaft.closestPointToPoint(knee,true,new V()).distanceTo(knee)>.13,'shaft clears knee');
  if(d.report().progress>=.36){
   const palm=shovel.worldToLocal(B[lead+'Hand'].localToWorld(new V(.081,.029,0)));
   assert(Math.hypot(palm.x,palm.z+.058)<.002,'shaft grip during transfer');
  }
  assert(shovel.visible&&shovel.children.every(x=>x.material.opacity===1));
 }
 const goal=(reach,side,offset,y,h)=>{
  const at=(x,z)=>new V(x,0,z).applyAxisAngle(new V(0,1,0),p.yaw).add(p.pos);
  const point=at(0,reach),pile=at(side*offset,reach-.06);
  return {x:point.x,z:point.z,y:p.pos.y+y,pileX:pile.x,pileZ:pile.z,pileY:p.pos.y+h,depth:.11};
 };
 c.mixer.setTime(0);c.root.position.copy(p.pos);update(0);
 // Replay the first scoop against the bed without launching a renderer.
 if(process.argv.includes('--arrivals')){
  const frames=[],target=goal(.76,1,.53,-.025,0);
  d.place(p);d.start(p,target);
  const deposit={cut(){},tip(fraction,arrivals){frames.push({time:d.report().time,fraction,arrivals});}};
  for(let i=0;d.busy&&i<110;i++){update(1/30);d.step(1/30,p,deposit);}
  assert.equal(frames.at(-1).fraction,1);
  console.log(JSON.stringify(frames));return;
 }
 const capture=()=>{
  const pose=[];
  c.model.traverse(o=>pose.push(...o.position.toArray(),...o.quaternion.toArray()));
  return pose;
 };
 let cycles=0,maxError=0;
 for(const fps of [24,30,60]){
  for(const [range,sign,offset,y,h,yaw] of [
   [.76,1,.53,-.02,0,0],[.76,1,.53,-.28,.13,0],
   [.65,-1,.48,-.17,.14,1.53],[.88,1,.65,-.28,0,-2.24]
  ]){
   c.yaw=p.yaw=yaw;
   const target=goal(range,sign,offset,y,h);
   d.reset();cut.length=tip.length=0;
   const rear=sign>0?'Right':'Left',lead=sign>0?'Left':'Right';
   d.setReady(p,true,target);
   for(let j=0;j<fps;j++)transition(1/fps,lead,tool());
   assert(tool()?.visible&&!d.busy);
   const shovel=tool(),soil=shovel.getObjectByName('Wet earth on the blade');
   if(cycles===0)for(const part of inspection.children){
    const held=shovel.getObjectByName(part.name);
    assert.equal(held.material.map,part.material.map);
    for(const [name,attr] of Object.entries(part.geometry.attributes)){
     assert(attr.array.every(Number.isFinite));
     assert.deepEqual(held.geometry.attributes[name].array,attr.array);
    }
   }
   assert(d.start(p,target));assert(!d.start(p,target));
   const dt=1/fps;
   let lowest=Infinity,carried=false,broken=false,last=null;
   for(let j=0;j<3*fps&&d.busy;j++){
    update(dt);
    const feet=[world(B.LeftFoot),world(B.RightFoot)];
    d.step(dt,p,events);
    const report=d.report(),edge=world(shovel);
    assert.equal(tool(),shovel);
    assert(shovel.visible&&report.weight===1);
    assert(shovel.matrixWorld.elements.every(Number.isFinite));
    close(feet[0],world(B.LeftFoot),.001);close(feet[1],world(B.RightFoot),.001);
    if(last)assert(edge.distanceTo(last)<4.1*dt,'continuous blade travel');
    last=edge;lowest=Math.min(lowest,edge.y);
    if(report.time>=.82&&report.time<.82+dt){
     assert(edge.y<target.y&&Math.hypot(target.x-edge.x,target.z-edge.z)<.047);
    }
    if(report.time>1.14&&report.time<1.42){
     if(!carried)verifyVolume(soil);
     carried=true;
     assert(soil.visible&&soil.count===64&&soil.isInstancedMesh);
     assert.equal(report.stain,1);
     const clump=new THREE.Matrix4();
     for(let i=0;i<soil.count;i++){
      soil.getMatrixAt(i,clump);
      const pt=new V().setFromMatrixPosition(clump);
      assert(pt.y>.02&&pt.y<.27&&Math.abs(pt.x)<.09&&Math.abs(pt.z)<.12);
     }
    }
    if(report.tip>0&&report.tip<1&&soil.count>0&&soil.count<64)broken=true;
    for(const side of [lead,rear]){
     const hand=B[side+'Hand'],w=world(hand),elbow=world(B[side+'ForeArm']);
     const center=shovel.worldToLocal(hand.localToWorld(new V(.081,.029,0)));
     const error=side===lead?Math.hypot(center.x,center.z+.058):center.distanceTo(new V(0,1.095,-.058));
     maxError=Math.max(maxError,error);
     assert(error<.002,`palm gap ${error} m at ${report.time}`);
     if(side===lead)assert(center.y>.69&&center.y<.80);
     assert(w.clone().sub(elbow).angleTo(world(B[side+'Knuckle']).sub(w))<1.16,'wrist overbent');
     assert(Math.abs(elbow.distanceTo(w)-.271)<.001);
     assert(Math.abs(elbow.distanceTo(world(B[side+'Arm']))-.286)<.001);
     assert(rotation(hand).toArray().every(Number.isFinite));
    }
   }
   assert(carried&&broken&&!soil.visible);
   verifyArrivals(target);
   assert(Math.abs(lowest-(target.y-target.depth))<.005);
   assert(!d.busy);
   const a=progressive(cut,'cut'),b=progressive(tip,'deposit');
   assert(a[0]>=.805&&a[2]<1.19&&b[0]>1.68&&b[2]<2.23);
   if(range===.76)timings.push({fps,y,cut:a,tip:b});
   d.setReady(p,false);
   for(let j=0;j<fps;j++)transition(1/fps,lead,shovel);
   assert(!tool()&&d.parked&&d.canReach(p));
   flat(shovel);
   const at=world(shovel);
   p.pos.x+=2;c.root.position.copy(p.pos);
   d.setReady(p,true,target);tick(1/fps);
   assert(!d.canReach(p)&&!d.collect(p)&&!d.start(p,target));
   close(world(shovel),at,1e-6);
   p.pos.x-=2;c.root.position.copy(p.pos);
   cycles++;
  }
 }
 // Hold, pause, resume and immediately interrupt without another mixer tick.
 c.yaw=p.yaw=0;
 const target=goal(.76,1,.53,-.025,0);
 assert(d.collect(p));tick(1);
 assert(d.held&&tool()&&d.report().stain===1);
 assert(d.setDown(p));tick(1);assert(d.parked);
 d.reset();assert(!d.report()&&!ctx.scene.getObjectByName('Verve garden spade'));
 update(0);const idle=capture();
 cut.length=tip.length=0;assert(d.start(p,target));
 d.step(.96+.93,p,events);const loaded=capture();
 for(let j=0;j<10;j++)d.step(0,p,events);
 assert.deepEqual(capture(),loaded);
 d.cancel();assert.deepEqual(capture(),idle);
 tick(1);assert.equal(cut.length,1);assert(cut[0][1]>0&&cut[0][1]<1);assert(!tip.length&&!tool()&&d.parked);
 // A stall may cross both action markers. Never re-emit on a follow-up frame.
 cut.length=tip.length=0;assert(d.start(p,target));tick(.96+2.25);tick(.52);tick(0);tick(1);
 verifyArrivals(target);
 assert.deepEqual(cut.map(m=>m[1]),[1]);assert.deepEqual(tip.map(m=>m[1]),[1]);
 assert(!d.busy&&!tool()&&d.parked);
 assert(d.start(p,target));tick(.4);d.step(.1,{...p,c:null},events);
 assert(!d.busy&&!tool()&&d.parked);
 // Reuse the parked shovel from different approaches. The new leading
 // hand changes only while the blade rests on the ground.
 const origin=p.pos.clone();
 for(const yaw of [0,.67,1.78,-2.31]){
  d.reset();p.pos.copy(origin);p.yaw=c.yaw=0;c.root.position.copy(origin);update(0);
  d.place(p);const stored=ctx.scene.getObjectByName('Verve garden spade');
  const restore=d.warm();restore();assert(!stored.getObjectByName('Wet earth on the blade').visible);
  const grip=stored.localToWorld(new V(0,.856,-.058));
  p.yaw=c.yaw=yaw;
  p.pos.copy(grip).sub(new V(.1,0,.475).applyAxisAngle(new V(0,1,0),yaw));
  p.pos.y=origin.y;c.root.position.copy(p.pos);update(0);
  assert(d.collect(p));
  for(let j=0;j<30;j++)transition(1/30,'Left',stored);
  const reverse=goal(.76,-1,.53,-.025,0);
  cut.length=tip.length=0;assert(d.start(p,reverse));
  let last=world(stored),planted=0;
  for(let j=0;j<110&&d.busy;j++){
   tick(1/30);
   const {exchange}=d.report(),edge=world(stored);
   if(exchange!=null){
    assert(edge.distanceTo(last)<.085);
    if(exchange>.24&&exchange<.76){
     assert(Math.abs(edge.y-p.pos.y)<.001);
     const holding=[B.RightHand,B.LeftHand].some(hand=>{
      const v=stored.worldToLocal(hand.localToWorld(new V(.081,.029,0)));
      return Math.hypot(v.x,v.z+.058)<.002&&v.y>.69&&v.y<.87;
     });
     assert(holding,'one hand supports the shaft');planted++;
    }
   }
   last=edge;
  }
  assert(planted>=14);verifyArrivals(reverse);
  d.setReady(p,false);
  for(let j=0;j<30;j++)transition(1/30,'Right',stored);
  assert(d.parked);flat(stored);
 }
 d.reset();p.pos.copy(origin);c.root.position.copy(origin);p.yaw=c.yaw=0;update(0);
 // On a synthetic rising bed three consecutive strokes must keep the same
 // dirty tool and deliver independent monotone fractions. Height is sampled
 // at the moving clods, not just once at stroke start.
 d.reset();
 let crest=0,samples=0;
 const repeated=ctx.VerveDigMotion.create({height(x,z){
  if(z<349.5)return p.pos.y;
  samples++;return p.pos.y-.027+.057*crest;
 }});
 repeated.setReady(p,true,target);repeated.step(1,p,events);
 const spade=tool(),shader={...THREE.ShaderLib.standard,uniforms:{}};
 spade.children[0].material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.clayPickup.value,0);
 for(let i=0;i<3;i++){
  let lifted=0,landed=0;
  const aim={...target,y:target.y-.1*i,pileY:p.pos.y-.027+.057*i};
  assert(repeated.start(p,aim));
  for(let j=0;repeated.busy&&j<90;j++){
   repeated.unpose();ctx.updChar(c,0,1/30,true);
   repeated.step(1/30,p,{
    cut(f){assert(f>lifted&&landed===0);lifted=f;},
    tip(f){assert(f>landed&&f-landed<.32&&lifted===1);landed=f;crest=i+f;}
   });
   assert.equal(tool(),spade);
  }
  assert.equal(landed,1);assert.equal(shader.uniforms.clayPickup.value,1);
 }
 assert(samples>90);
 repeated.reset();
 const walking=()=>{c.mixer.setTime(.32);ctx.updChar(c,1.4,.04,true);return capture();};
 const before=walking();assert(d.start(p,target));tick(.47);d.cancel();
 assert.deepEqual(walking(),before);d.reset();
 console.log('First, peak change and final times (s), maximum fractional change per frame',timings);
 console.log(`Verve garden spade: ${cycles} strokes at 24/30/60 Hz, maximum grip error ${(1000*maxError).toFixed(3)} mm. Pause, interruption and walking recovery passed.`);
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
