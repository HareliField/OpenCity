/* Real Three geometry, physics and fixed steps. No renderer, city or audio. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=read('index.html');
const study=['js/places/quay-review.js','js/places/quay-craft.js'];
assert(html.includes(study[0])&&html.indexOf(study[0])>html.indexOf('js/places/harbor.js')&&
 html.indexOf(study[1])>html.indexOf(study[0]));
for(const [hostname,search] of [['example.org','?quay=review'],['localhost',''],['127.0.0.1','?quay=1']]){
 const g=vm.createContext({location:{hostname,search},URLSearchParams});
 for(const file of study)vm.runInContext(read(file),g);
 assert.equal(g.QuayReview,null);assert.equal(g.QuayCraft,undefined);
}
const noop=()=>{},ink={fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,stroke:noop,
 fill:noop,strokeRect:noop,save:noop,restore:noop,translate:noop,scale:noop,fillText:noop,measureText:s=>({width:22*s.length})};
const document={createElement:()=>({getContext:()=>ink})};
const ctx=vm.createContext({window:{},console,THREE,URLSearchParams,noop,ink,document,
 location:{hostname:'127.0.0.1',search:'?quay=review'}});
const run=source=>vm.runInContext(source,ctx);
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,clamp=THREE.MathUtils.clamp,V3=THREE.Vector3,lerp=THREE.MathUtils.lerp;
 const W=1024,HALF=8,CELL=64,COVE={z:838.8},QUALITY={level:2};
 const scene=new THREE.Scene(),MAT={},STATIC=[],STREET={materials:{},steps:[]};
 const ATLAS={mat:new THREE.MeshStandardMaterial()},atlasSlot=fn=>{fn(ink,512,128);return {u0:0,u1:1,v0:0,v1:1};};
 const signQuad=noop,plainBox=noop,cyl=noop,registerDeckBoards=noop,addGeo=noop;
 const player={pos:new V3(1086,.25,960.8)},camera={position:player.pos};
 const weather={windX:0,windZ:0,gust:0,wetness:0},events=[];
 globalThis.commonstreetAgentEvent=(name,data)=>events.push({name,...data});
 let time=0;
 function tick(dt){time+=dt;physStep(dt);}
`);
const core=read('js/core.js');
run(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
run(core.match(/function lin\(h\).*$/m)[0]);
for(const name of ['vehicles/phys','scenery/props','places/harbor','places/quay-review','places/quay-craft',
 'environment/microclimate','environment/coast','environment/flotation','scenery/soundings']){
 const file='js/'+name+'.js';if(html.includes(file))run(read(file));
}
run(`
 sampleBeachRelief();
 buildDockSeawall=noop;buildHarborBreakwater=noop;
 buildMooredBoat=()=>{throw Error('duplicate hull in study')};
 buildHarbor();physInit();
 for(const r of STREET.steps)physBox(r.x0,r.x1,.005,r.y,r.z0,r.z1);
 for(const r of STATIC)physBox(r.x0,r.x1,r.y0,r.h,r.z0,r.z1);
 const rim=STATIC.find(r=>r.x1===HARBOR.quay.x1&&r.h===.46&&r.z0<960.8&&r.z1>960.8);
 streamProp(QuayReview.landing.row);
`);
const {PH,PROPS,HARBOR,player,weather,tick,CANNON,events,rim}=run('({PH,PROPS,HARBOR,player,weather,tick,CANNON,events,rim})');
const {fleet,landing}=ctx.QuayReview;
const near=(a,b,t=.00001)=>assert(Math.abs(a-b)<=t,a+' vs '+b);
assert.equal(fleet.length,4);assert.equal(landing.edges.length,15);
assert.equal(rim.x0,1086.88);assert.equal(rim.y0,.25);
const shaders={uniforms:{},fragmentShader:'float sunTrail=1.;'};
ctx.QuayReview.waterContact(shaders);
assert.equal(shaders.uniforms.quayFrame.value.length,4);assert.match(shaders.fragmentShader,/occlusion=max/);
let triangles=0,bytes=0,draws=0;
for(const group of [landing.root,landing.row.node])group.traverse(o=>{
 if(!o.isMesh)return;
 draws++;const g=o.geometry;
 triangles+=(g.index?.count??g.attributes.position.count)/3;
 for(const a of Object.values(g.attributes)){assert(a.array.every(Number.isFinite));bytes+=a.array.byteLength;}
 bytes+=g.index?.array.byteLength||0;
});
console.log('Harbor candidate excluding existing world batches',{triangles,bytes,draws});
assert(triangles<100000&&bytes<8000000&&draws<100);
const trolley=landing.row.body;
tick(1/60);assert.equal(trolley.shapes.length,8);
const parked=trolley.position.clone();
assert(parked.z+.347<955-.12&&parked.z-.347>953.5);
trolley.wakeUp();trolley.velocity.x=1.2;
let clearance=Infinity,min=Infinity,max=-Infinity,tension=0,compressed=0;
for(const hz of [24,30,60]){
 for(const side of [-1,1]){
  Object.assign(weather,{windZ:16*side,windX:6*side,gust:17.09,wetness:side>0?.88:0});
  for(let i=0;i<5*hz;i++){
   tick(i===hz&&hz===30?.37:1/hz);
   for(const a of fleet){
    near(a.body.position.distanceTo(a.root.position),0,.0001);
    assert(a.body.shapes.length>17&&a.body.type===CANNON.Body.KINEMATIC);
    const {state:s}=a;
    assert(Object.values(s).every(Number.isFinite));
    min=Math.min(s.heave,min);max=Math.max(s.heave,max);
    assert(Math.abs(s.roll)<=.067&&Math.abs(s.pitch)<=.067&&Math.abs(s.yaw)<=.016);
    for(const r of a.stations){
     const p=new V(r.x,r.y-.027,-a.b.side*r.w).applyQuaternion(a.root.quaternion).add(a.root.position);
     clearance=Math.min(clearance,a.b.side*(p.z-a.edge)-.044);
    }
    for(const f of a.fenders)compressed=Math.max(compressed,f.compression);
    for(const l of a.lines){
     const p=l.local.clone().applyQuaternion(a.root.quaternion).add(a.root.position);
     near(p.distanceTo(l.current),0);tension=Math.max(tension,-l.slack);
    }
   }
  }
  assert.equal(ctx.QuayCraft.rain.value,weather.wetness);
  assert(fleet.every(a=>Math.sign(a.state.across)===side),'wind change visible in sway');
 }
}
console.log('Gust bounds in metres',{min,max,clearance,compressed,tension,travel:trolley.position.x-parked.x});
assert(max-min>.08&&clearance>.12&&compressed>.01&&tension>0&&tension<.146);
assert(trolley.position.x>parked.x+.04&&landing.wheels[0].rotation.z<-.1);
near(trolley.position.y,parked.y,.012);
for(const wheel of landing.wheels){
 const p=trolley.pointToWorldFrame(new CANNON.Vec3(wheel.position.x,wheel.position.y-.42,wheel.position.z));
 near(p.y-.091,.25,.004);
}
const identities=fleet.map(a=>a.body);
player.pos.set(1098,1,1019);tick(1/30);
assert(fleet.every(a=>!a.detail.visible));
player.pos.set(101,1,405);tick(1/30);
assert(!landing.root.visible);
player.pos.set(1101,.25,953);tick(1/30);
assert(landing.root.visible&&fleet[0].detail.visible&&fleet.every((a,i)=>a.body===identities[i]));
// When the returned bottle is installed, use that exact fixture and its
// real water solver. Keep the harbor independent of optional loose cargo.
if(ctx.Soundings&&ctx.CoastalFloat){
 run(`
  PH.w.removeBody(PH.ground);
  physBox(1038,1200,-2.62,-2.42,880,1032);
  const shoreBarrier=physBox(1087.1,1088,-1,.47,955,969);
  shoreBarrier.shoreBoundary=true;
 `);
 player.pos.set(1086.18,.25,960.8);
 Object.assign(weather,{windX:2,windZ:0,gust:2});
 const bottle=PROPS.list.find(p=>p.t==='sealed-bottle');
 assert(bottle);near(bottle.x,1086.76);near(bottle.z,960.8);
 run("streamProp(PROPS.list.find(p=>p.t==='sealed-bottle'));");
 const b=bottle.body,p=b.position;
 near(b.mass,ctx.Soundings.mass);near(p.y,.356);
 const results=[];
 for(const hz of [24,30,60])for(const [attitude,angle] of [['flat',Math.PI/2],['cap',Math.PI-.07],['base',.07]]){
  run('time=0;PH.accumulator=0;');events.length=0;bottle.sea=null;bottle.inWater=false;
  p.set(1087.9,1.17,960.8);b.velocity.set(.4,-1,0);b.angularVelocity.setZero();
  b.quaternion.setFromEuler(0,0,angle);b.aabbNeedsUpdate=true;b.wakeUp();
  for(let i=0;i<hz*6;i++)tick(1/hz);
  const axis=b.quaternion.vmult(new CANNON.Vec3(0,1,0));
  const tilt=Math.acos(Math.min(1,Math.abs(axis.y)))*180/Math.PI;
  const lift=p.y-ctx.CoastalSea.sample(p.x,p.z,6,weather).y;
  const contact=ctx.CoastalSea.cityContact().uniforms.contactState.value;
  assert(bottle.inWater&&events.length===1&&contact.x===1&&contact.y===1);
  assert(tilt>60&&lift>0&&lift<.08);
  results.push({hz,attitude,tilt:+tilt.toFixed(2),lift:+lift.toFixed(4),splash:events.length});
 }
 console.table(results);
 // Use the same fixture against the installed toe rail without a barrier
 // between it and the timber. Count the first rebound, not resting contacts.
 for(const hz of [24,30,60]){
  p.set(1086.94,.89,960.8);b.velocity.set(0,-1.7,0);b.angularVelocity.setZero();
  b.quaternion.setFromEuler(Math.PI/2,0,0);b.aabbNeedsUpdate=true;b.wakeUp();
  let rebounds=0,vy=b.velocity.y;
  const count=()=>{
   if(vy<-.5&&b.velocity.y>.04)rebounds++;
   vy=b.velocity.y;
  };
  PH.w.addEventListener('postStep',count);
  for(let i=0;i<hz;i++)tick(1/hz);
  PH.w.removeEventListener('postStep',count);
  console.log('Rail',hz,{rebounds,base:p.y-.0335});
  assert(rebounds<4);near(p.y-.0335,.46,.004);
 }
}
console.log('Quay gate, four hulls, protected access, contact and return passed.');
