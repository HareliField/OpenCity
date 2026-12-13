/* One workshop scene at a time. Reject accidental ground stops and empty tests. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const THREE = require('../lib/three.min.js');
const context = vm.createContext({THREE,window:{}});
const load = f => vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),context);
load('lib/cannon.js');
vm.runInContext('const CANNON=window.CANNON;',context);
for (const f of ['vehicles/phys','scenery/assemblies','scenery/esplanade','ui/workshop-impact']) load('js/'+f+'.js');
const {PH,physInit,physStep,physRemove,StreetAssembly,WorkshopImpact,Esplanade} =
 vm.runInContext('({PH,physInit,physStep,physRemove,StreetAssembly,WorkshopImpact,Esplanade})',context);
let runs=0;
for (const item of Object.keys(Esplanade.items)) {
 const summary={};
 for (const lod of [0,1,2]) for (const fps of [24,30,60]) for (const speed of [0,1,6,32]) {
  physInit();PH.accumulator=0;
  const root=Esplanade.build(item,{lod,variant:(lod+fps)%3});
  const scene=new THREE.Scene();scene.add(root);
  const size=new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  const rig=StreetAssembly.create(root,{resting:true});
  const mass=()=>rig.chunks.reduce((sum,c)=>sum+c.body.mass,0);
  const initial=mass();
  const impact=speed && WorkshopImpact.launch(size,speed,rig);
  if (!impact) for(const {body} of rig.chunks) {
   body.position.y+=1;body.previousPosition.copy(body.position);body.aabbNeedsUpdate=true;body.wakeUp();
  }
  for (let i=0;i<fps*1.25;i++) {
   physStep(i===4?.1:1/fps);rig.update();
   for(const c of rig.chunks) {
    assert(c.root.position.toArray().every(Number.isFinite),item+' nonfinite transform');
    assert(c.body.position.y>-.05,item+' fell through floor');
    assert(c.body.velocity.length()<100,item+' gained unphysical speed');
   }
   assert(Math.abs(initial-mass())<1e-6,item+' mass lost');
  }
  if (impact) {
   assert(impact.contacts>0,item+' missed at '+speed+' m/s, '+fps+' fps LOD '+lod);
   assert(impact.firstSpeed>speed*.90,item+' lost initial speed before reaching fixture');
   if(speed===1)assert.equal(rig.broken.length,0,item+' broke on gentle nudge');
   physRemove(impact.body);
  }
  summary[speed]=Math.max(summary[speed]||0,rig.broken.length);
  rig.dispose();assert.equal(PH.w.bodies.length,1);assert.equal(scene.children.length,0);runs++;
 }
 assert(summary[32]>0,item+' did not release any joint at maximum test speed');
 console.log(item,'maximum joints released, drop and cart speeds',summary);
}
console.log(runs+' isolated drop and impact runs passed');
