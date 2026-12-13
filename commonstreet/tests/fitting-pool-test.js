// Exercise r128 instance buffers, streamed GLB parts and live appliance doors.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const context=vm.createContext({THREE,assert,console});
const run=code=>vm.runInContext(code,context);
run(`
 const V3=THREE.Vector3,scene=new THREE.Scene(),CELL=64,N=3;
 const blocks=Array.from({length:N*N},()=>({})),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const lin=hex=>new THREE.Color(hex).convertSRGBToLinear();
 const pending=new Map(),requestScenery=id=>new Promise(resolve=>pending.set(id,resolve));
`);
for(const name of ['access','building-construction','suite-interiors','domestic-fittings']){
 run(fs.readFileSync(path.join(__dirname,'../js/buildings',name+'.js'),'utf8'));
}
run(`
 const a=BUILDING_FITTINGS,geo=new THREE.BoxGeometry(),mat=new THREE.MeshStandardMaterial();
 const primitive={geo,mat,local:new THREE.Matrix4()};
 const template={dimensions:[1,1,1],primitives:[primitive]};
 let geometryDisposals=0;
 geo.addEventListener('dispose',()=>geometryDisposals++);
 const go=(x,y,z=20)=>streamBuildingFittings(new V3(x,y,z));
 const batch=(id,i=0)=>a.batches.filter(m=>m.userData.partKind===id)[i];
 const read=(mesh,i=0)=>{const m=new THREE.Matrix4();mesh.getMatrixAt(i,m);return m;};
 const ceiling=new THREE.MeshStandardMaterial({transparent:true});
 a.templates.set('canvas-beach-parasol',{dimensions:[2,3,2],primitives:[primitive,{...primitive,mat:ceiling}]});
 mat.name='Tinted sailcloth';
 const farModel={visible:true},f=registerStreetFitting('canvas-beach-parasol',20,0,20,[4,3,4],.42,
  {pitch:-.18,roll:.09,farModel,tint:0x765432,tintMaterial:mat.name});
 go(20,0);
 const canopy=batch(f.id),glass=batch(f.id,1);
 assert.equal(farModel.visible,false);
 assert.equal(glass.instanceColor,null);
 assert(!glass.castShadow&&canopy.castShadow&&canopy.receiveShadow);
 const expected=new THREE.Matrix4().compose(new V3(20,0,20),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(-.18,.42,.09,'YXZ')),new V3(2,1,2));
 assert.deepEqual(read(canopy).elements,expected.elements.map(Math.fround));
 const version=canopy.instanceMatrix.version,tintVersion=canopy.instanceColor.version;
 go(25,0);
 assert.equal(batch(f.id),canopy);
 assert.equal(canopy.instanceMatrix.version,version);
 assert.equal(canopy.instanceColor.version,tintVersion);
 f.tint=0x123456;
 go(30,0);
 assert.equal(canopy.instanceMatrix.version,version);
 assert.equal(canopy.instanceColor.version,tintVersion+1);
 assert.deepEqual(Array.from(canopy.instanceColor.array),Array.from(lin(f.tint).toArray(),Math.fround));

 // A late template must replace its own fallback without recreating neighbours.
 const shadow={visible:true};
 registerStreetFitting('municipal-cover',26,0,20,[1,1,1],0,{farModel:shadow});
 go(25,0);
 assert(shadow.visible);
 const imported=new THREE.Group();imported.userData.dimensions=[1,1,1];
 imported.add(new THREE.Mesh(geo,mat));
 pending.get('municipal-cover')(imported);
`);
Promise.resolve().then(()=>run(`
 go(25,0);
 assert(!shadow.visible&&!batch('municipal-cover').castShadow);
 assert.equal(batch(f.id),canopy);
 assert.equal(canopy.instanceMatrix.version,version);
 let removed=0;
 canopy.addEventListener('dispose',()=>removed++);
 go(155,0);
 assert.equal(removed,1);assert(farModel.visible&&shadow.visible);
 assert.equal(scene.children.length,0);assert.equal(a.pool.size,0);

 // Reuse a live buffer as a door moves from slot one to slot zero, then
 // leave the floor while it swings and come back to the completed pose.
 const hinge=new THREE.Matrix4().makeTranslation(-.3,1.2,.3);
 const door={...primitive,hinge,local:hinge.clone().multiply(new THREE.Matrix4().makeTranslation(.3,0,0))};
 const id='flat-refrigerator';
 a.templates.set(id,{dimensions:[1,1.6,1],primitives:[primitive,door,{...door,local:hinge}]});
 function fridge(x,y){
  return {id,x,y,z:20,dims:[1,1.6,1],leaf:{x:x-.3,z:20.3,base:y+.4,w:.6,h:1.6,thickness:.05,
   yaw:0,opensOut:true,owner:{},part:{},phase:0,target:0}};
 }
 const first=fridge(10,4),second=fridge(30,4),upstairs=fridge(30,20);
 const light={x:20,y:5,z:20},desk={id:'workstation',x:25,y:4,z:20,dims:[1,1,1],assembly:{},light};
 CONSTRUCTION.near.add({structures:[{x0:9,x1:39,z0:17,z1:24,levels:[
  {y0:4,h:7,fittings:[first,second,desk]},{y0:20,h:23,fittings:[upstairs]}]}]});
 go(20,4);
 const leaf=second.leaf,front=batch(id,1);
 assert.equal(front.count,2);assert.equal(leaf.draw.length,2);assert.equal(leaf.draw[0].i,1);
 assert.equal(a.lamps[0],light);assert(!batch(desk.id));
 residentialFixtureAction(second).fn();
 animateRefrigerators(.2,new V3(20,4,20));
 const partlyOpen=read(front,1);
 assert(leaf.phase>0&&leaf.phase<1);
 desk.assembly.broken=true;
 go(36,4);
 assert.equal(first.leaf.draw,null);assert.equal(leaf.draw[0].i,0);assert.equal(front.count,1);
 assert.equal(batch(id,1),front);assert(read(front).equals(partlyOpen));assert.equal(a.lamps.length,0);
 go(36,20);
 assert.equal(leaf.draw,null);assert.equal(upstairs.leaf.draw[0].batch,front);
 const upperPose=read(front);
 animateRefrigerators(1,new V3(36,20,20));
 assert.equal(leaf.phase,1);assert(read(front).equals(upperPose));
 go(36,4);
 assert.equal(upstairs.leaf.draw,null);
 const translation=new V3().setFromMatrixPosition(read(front));
 assert(translation.distanceTo(leaf.part.obb.p)<1e-5);
 go(155,0);assert.equal(leaf.draw,null);

 // A large temporary deck must not pin its peak capacity across the city.
 const board='pier-board';
 a.templates.set(board,template);
 const place=x=>registerStreetFitting(board,x,0,100,[2,.1,.2],0,{reach:18,tint:0xafab88});
 place(90);go(90,0,100);
 const single=batch(board);let retired=0;
 single.addEventListener('dispose',()=>retired++);
 for(let i=0;i<500;i++)place(100+i/100);
 go(100,0,100);
 assert.equal(retired,1);
 const full=batch(board);
 assert.equal(full.count,501);assert(full.instanceColor.count>=501);
 assert(!full.castShadow);
 go(75,0,100);
 assert.equal(batch(board).count,1);assert.equal(batch(board).instanceMatrix.count,1);
 assert.equal(full.parent,null);
 go(155,0,100);
 assert.equal(geometryDisposals,0);assert.equal(scene.children.length,0);
 console.log('Fitting buffers, asynchronous arrivals, tints, shadows, moving doors and eviction passed');
`)).catch(error=>{console.error(error);process.exitCode=1;});
