// Review-only Wash House. Load the actual catalog GLB and Ida's production rig.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const game=path.resolve(__dirname,'..'),text=f=>fs.readFileSync(path.join(game,f),'utf8');
const exercise=require('./resident-test.js');

function basket(run){
 const {root,player,basket,shop}=run(`({root:WashHouse.root,player,basket:scene.getObjectByName('Ida Mercer | Laundry basket'),shop:WashHouse})`);
 assert(root&&basket);
 const hands=['l','r'].map(s=>root.getObjectByName('hand_'+s));
 const pads=['l','r'].map(s=>root.getObjectByName('middle_02_'+s));
 const grips=['left','right'].map(s=>basket.getObjectByName('Ida basket '+s+' grip'));
 player.pos.set(4,.174,0);
 for(const hz of [24,30,60]){
  const previous=basket.position.clone(),modes=new Set();
  let peak=0,error=0,min=Infinity,max=0;
  for(let i=0;i<26*hz;i++){
   shop.tick(1/hz);
   const row=shop.record()[0];
   peak=Math.max(peak,previous.distanceTo(basket.position)*hz);
   previous.copy(basket.position);
   if(!row.basketHeld)continue;
   modes.add(row.activity);
   for(let k=0;k<2;k++){
    const d=hands[k].getWorldPosition(new V()).distanceTo(grips[k].getWorldPosition(new V()));
    min=Math.min(min,d);max=Math.max(max,d);
    const finger=basket.worldToLocal(pads[k].getWorldPosition(new V()));
    const at=grips[k].position.clone().add(new V(k?.013:-.013,0,0));
    error=Math.max(error,at.distanceTo(finger));
   }
  }
  assert(['PickUp','Carry','SetDown'].every(m=>modes.has(m)));
  assert(error<.003&&min>.14&&max<.16&&peak<2.85);
  console.log(hz,'Hz | held grip error, wrist range (m), peak basket speed (m/s)',error,min,max,peak);
 }
 for(let i=0;i<900&&shop.record()[0].activity!=='Carry';i++)shop.tick(1/30);
 assert.equal(shop.record()[0].activity,'Carry');
 player.pos.copy(root.position).add(new V(0,0,1.7));
 shop.interaction(player.pos).fn();
 assert.equal(shop.record()[0].activity,'SetDown');
 for(let i=0;i<110&&shop.record()[0].activity!=='Talk';i++)shop.tick(1/30);
 assert.equal(shop.record()[0].activity,'Talk');
 assert.equal(shop.record()[0].basketHeld,false);
}
async function verify(){
 const study=text('js/places/wash-trial.js');
 for(const search of ['?district=verve','?laundry=trial','?district=shore&laundry=trial']){
  const sandbox={URLSearchParams,location:{search}};
  vm.runInNewContext(study,sandbox);assert.equal(sandbox.WashTrial,null);
 }
 const context=vm.createContext({THREE,URL,TextDecoder,Blob,URLSearchParams,self:{URL},console,
  location:{search:'?district=verve&laundry=trial'},navigator:{userAgent:'node'}});
 const run=src=>vm.runInContext(src,context);
 run(text('lib/GLTFLoader.js'));
 THREE.TextureLoader.prototype.load=function(uri,done){const t=new THREE.Texture();queueMicrotask(()=>done(t));return t;};
 const raw=fs.readFileSync(path.join(game,'models/scenery/laundry-machine.glb'));
 const {scene:model}=await new Promise((ok,no)=>new THREE.GLTFLoader().parse(
  raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'',ok,no));
 const core=text('js/core.js');
 run(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
 run(text('js/scenery/city-fixtures.js'));
 run(study);
 for(const hz of [24,30,60]){
  const room={M:new THREE.Matrix4().makeRotationY(Math.PI/2),block:{bld:[]},u0:-21.5,u1:-9.1,depth:8};
  const panels=[],scene=new THREE.Scene();
  let powered=true;
  Object.assign(context,{scene,lpt:(M,u,v)=>new V(u,0,-v).applyMatrix4(M),
   addRoomCollider:(b,M,...bounds)=>b.bld.push(bounds),shadeFixture(){},
   cityPowerAt:()=>powered,pressureAtFixture:()=>1,worksPanel:(x,y,z,label,use)=>panels.push(use),toast(){}});
  run('CITY_MACHINES.washers.length=0');
  const row=[];
  for(let j=0;j<4;j++){
   const p=context.lpt(room.M,room.u0+1+j*1.1,room.depth-.74);
   row.push(context.placeCityMachine('laundry-machine',p.x,.172,p.z,Math.PI/2,[.96,1.12,.90]));
  }
  const other=context.placeCityMachine('laundry-machine',500,.172,400,0,[.96,1.12,.90]);
  context.WashTrial.furnish(room);
  assert(!other.laundry&&room.block.bld.length===2);
  const [a,b,c]=row;
  assert(!a.laundry.state.loaded&&b.laundry.state.loaded&&c.laundry.state.finished);
  const drawing=model.clone(),drum=drawing.getObjectByName('Drum'),z=drum.position.z;
  context.bindCityMachine(a,drawing);
  context.bindCityMachine(b,model.clone());
  assert(!drawing.getObjectByName('Wash House | Behind glass').visible);
  let maxOffset=0;
  function advance(seconds){
   for(let i=0;i<Math.round(seconds*hz);i++){
    context.updateCityMachines(1/hz,a);
    const s=a.laundry.state;
    maxOffset=Math.max(Math.abs(s.wobble),maxOffset);
    assert(s.level>=-.219&&s.level<=.029&&Math.abs(s.wobble)<=.00191);
   }
  }
  panels[0]();advance(4);panels[1]();
  assert(Math.abs(a.water-6)<1e-6&&drawing.getObjectByName('Wash liquor').visible);
  assert(drawing.getObjectByName('Suds').visible);
  for(let i=0;i<3;i++){
   const piece=drawing.getObjectByName('Cotton '+(i+1));
   const box=new THREE.Box3().setFromObject(piece);
   assert(box.min.z>drum.position.z+.023&&box.max.z<.447);
  }
  advance(5);assert(Math.abs(a.water-12)<1e-6&&Math.abs(b.water-7.5)<1e-6);
  powered=false;
  const frozen=[a.phase,a.remaining,b.water];advance(2);assert.deepEqual([a.phase,a.remaining,b.water],frozen);
  context.unbindCityMachine(a);assert.equal(drum.position.z,z);assert(!drawing.getObjectByName('Wash liquor'));
  powered=true;advance(4);context.bindCityMachine(a,drawing);
  assert(drawing.getObjectByName('Wash liquor').visible&&a.phase!==frozen[0]);
  panels[1]();advance(30);
  assert(a.laundry.state.finished&&a.laundry.state.wet>0&&a.water===0&&!b.laundry.state.finished&&b.water===0);
  assert(maxOffset>.001&&maxOffset<.002);
  assert(!drawing.getObjectByName('Wash liquor').visible);
  for(const m of [a,b])context.unbindCityMachine(m);
  console.log(hz,'Hz | fill, adjacent start and stop, outage, streaming, drain and spin offset (m)',maxOffset);
 }
 await exercise(basket);
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
