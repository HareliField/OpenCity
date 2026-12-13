// Exercise the same fixed clock and compound fracture used in the inspection room and city.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('../lib/three.min.js');
const context = vm.createContext({window:{}, THREE});
const load = f => vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),context);
load('lib/cannon.js');
vm.runInContext('const CANNON=window.CANNON;',context);
load('js/vehicles/phys.js');
load('js/scenery/assemblies.js');
const {PH,physInit,physStep,physBox,StreetAssembly} =
 vm.runInContext('({PH,physInit,physStep,physBox,StreetAssembly})',context);

function sample() {
 const root = new THREE.Group();
 for(const [name,x,w,mass,strength] of [['frame',-.2,.4,8,1e8],['end',.2,.4,2,25]]) {
  const node = new THREE.Group();
  node.name = name;
  node.userData.physics = {mass,strength,boxes:[{center:[x,.2,0],size:[w,.4,.4]}]};
  root.add(node);
 }
 return root;
}
for (const fps of [24,30,60,90]) for (const speed of [0,1,10,42]) {
 physInit();
 PH.accumulator=0;
 const scene = new THREE.Scene(), root=sample();
 // Lift the test slide clear of static floor friction for the horizontal impact.
 root.position.y = .15;
 scene.add(root);
 const wall=physBox(1,1.06,0,6,-3,3);
 let breaks = 0;
 const rig = StreetAssembly.create(root,{onBreak:()=>breaks++});
 const start = rig.main.body;
 assert.equal(start.mass,10);
 assert.equal(start.shapes.length,2);
 assert(Math.abs(start.position.x+.12)<1e-7);
 start.velocity.x=speed;
 for (let i=0; i<fps*2; i++) {
  physStep(1/fps);rig.update();
  assert.equal(rig.chunks.reduce((v,c)=>v+c.body.mass,0),10);
  for (const c of rig.chunks) {
   assert(c.root.position.toArray().every(Number.isFinite));
   assert(c.body.position.x<wall.position.x+.05,'escaped wall at '+speed+' m/s');
   assert(c.body.position.y>-.1,'escaped ground');
  }
 }
 assert.equal(breaks,speed>=10?1:0, 'breaks at '+speed+' m/s, '+fps+' fps');
 assert.equal(rig.chunks.length,breaks+1);
 const saved = rig.chunks.map(c=>c.root.position.clone());
 rig.chunks[0].body.wakeUp();
 assert.equal(rig.suspend(),false);
 rig.chunks.forEach(c=>c.body.sleep());
 assert(rig.suspend());
 assert.equal(PH.w.bodies.length,2);
 rig.resume();rig.update();
 rig.chunks.forEach((c,i)=>assert(c.root.position.distanceTo(saved[i])<1e-6));
 assert.equal(rig.main.body.shapes.length,2-breaks);
 rig.dispose();
 assert.equal(scene.children.length,0);
 assert.equal(PH.w.bodies.length,2);
}
const broken = sample();
broken.children[1].name='frame';
assert.throws(()=>StreetAssembly.describe(broken), /part/);
console.log('Compound mass, safe joints, detached collision, streaming and disposal passed at four frame rates.');
// A tilted rack fitted to a real room becomes a skewed box. Verify the eight
// actual corners even for unequal scale and rotations about multiple axes.
for(const [ax,ay,az] of [[0,0,0],[0,.61,0],[.2,.9,-.34],[-1,1.95,.28]]){
 for(const dims of [[.7,1.2,2.4],[1,1,1],[.56,.39,.9]]){
  const scale=new THREE.Vector3(...dims),volume=scale.x*scale.y*scale.z;
  const object=sample(),entry=object.children[1].userData.physics;
  const box=entry.boxes[0],center=new THREE.Vector3(...box.center);
  const euler=new THREE.Euler(ax,ay,az);
  box.rotation=euler.toArray().slice(0,3);
  StreetAssembly.fit(object,scale);
  const [frame,end]=StreetAssembly.describe(object);
  const bound=end.boxes[0];
  assert(Math.abs(frame.mass+end.mass-10*volume)<1e-7);
  assert(Math.abs(end.strength-entry.strength*volume**(2/3))<1e-6);
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
   const corner=new THREE.Vector3(x,y,z).multiply(new THREE.Vector3(...box.size)).multiplyScalar(.5);
   corner.applyEuler(euler).add(center).multiply(scale).sub(new THREE.Vector3(...bound.center));
   corner.applyQuaternion(new THREE.Quaternion().setFromEuler(euler).invert());
   assert(corner.toArray().every((c,i)=>Math.abs(c)<=bound.size[i]/2+1e-7));
  }
 }
}
assert.throws(()=>StreetAssembly.fit(sample(),new THREE.Vector3(0,1,2)),/scale/);
console.log('Twelve nonuniform and rotated fits passed all collider corner and material-mass checks.');
