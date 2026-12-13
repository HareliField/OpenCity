// Exercise the shipped geometry, compound bodies and clock. The canvas stub
// records atlas construction only. Actual finishes need a workshop review.
const assert=require('node:assert/strict');
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const THREE=require('../lib/three.min.js');
const noop=()=>{},sheets=[];
let grainSamples=0;
const context=vm.createContext({THREE,window:{},document:{createElement(tag){
 assert.equal(tag,'canvas');
 const canvas={getContext:()=>({fillRect:noop,beginPath:noop,lineTo:(x,y)=>{if(x>915&&x<995&&y>0&&y<512)grainSamples++;},ellipse:noop,stroke:noop})};
 sheets.push(canvas);return canvas;
}}});
const run=code=>vm.runInContext(code,context);
const load=name=>run(fs.readFileSync(path.resolve(__dirname,'..',name),'utf8'));
load('lib/cannon.js');run('const CANNON=window.CANNON');
load('js/vehicles/phys.js');load('js/scenery/assemblies.js');load('js/buildings/room-furniture.js');
const {StreetAssembly,RoomFurniture,physStep,physInit,physBox}=context;
const {PH,CANNON}=run('({PH,CANNON})');
const {build,items,powerMaterial}=RoomFurniture;
const ids=['sofa','coffee-table','workstation'];
assert.deepEqual(Object.keys(items),ids);
assert.throws(()=>build('unavailable'),/Unknown/);
assert.throws(()=>build('sofa',{lod:3}),/detail/);
assert.throws(()=>build('workstation',{variant:NaN}),/variant/);
const vector=()=>new THREE.Vector3();
function inspect(mesh){
 const g=mesh.geometry,{position,uv,color,normal}=g.attributes,mat=mesh.material;
 assert(mat.isMeshStandardMaterial);
 if(!mat.userData.roomPower){
  assert.equal(mat.map.encoding,THREE.sRGBEncoding);
  assert(mat.bumpMap&&mat.roughnessMap&&mat.metalnessMap);
 }
 for(const a of [normal,color,uv])assert.equal(a.count,position.count);
 const a=vector(),b=vector(),c=vector(),n=vector();
 for(let i=0;i<position.count;i++){
  assert(Number.isFinite(a.fromBufferAttribute(position,i).length()));
  assert(Math.abs(a.fromBufferAttribute(normal,i).length()-1)<.0001,mesh.name+' invalid normal');
  assert(a.fromBufferAttribute(color,i).toArray().every(x=>x>=0&&x<=1));
  assert(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1);
 }
 const indices=g.index.array;
 assert(indices.length>0&&indices.length%3===0);
 for(let i=0;i<indices.length;i+=3){
  const x=indices[i],y=indices[i+1],z=indices[i+2];
  assert(Math.max(x,y,z)<position.count);
  const area=(uv.getX(y)-uv.getX(x))*(uv.getY(z)-uv.getY(x))-(uv.getY(y)-uv.getY(x))*(uv.getX(z)-uv.getX(x));
  assert(Math.abs(area)>1e-12,mesh.name+' collapsed UV triangle '+i/3);
  a.fromBufferAttribute(position,x);b.fromBufferAttribute(position,y);c.fromBufferAttribute(position,z);
  b.sub(a).cross(c.sub(a));
  assert(b.length()>1e-10,mesh.name+' collapsed triangle '+i/3);
  n.fromBufferAttribute(normal,x).add(a.fromBufferAttribute(normal,y)).add(c.fromBufferAttribute(normal,z));
  assert(b.dot(n)>-1e-9,mesh.name+' reversed triangle '+i/3);
 }
 return indices.length/3;
}
function hit(model,p,dir=[0,-1,0]){
 return new THREE.Raycaster(vector().fromArray(p),vector().fromArray(dir)).intersectObject(model,true)[0];
}
for(const id of ids){
 const budget=[],variants=new Set();
 for(let variant=0;variant<3;variant++){
  let last=Infinity,record;
  for(let lod=0;lod<3;lod++){
   const model=build(id,{variant,lod}),info=id+' '+variant+' LOD '+lod;
   model.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(model);
   const parts=StreetAssembly.describe(model);
   assert.equal(parts.reduce((s,p)=>s+p.mass,0),items[id].mass);
   for(const p of parts){
    assert(Number.isFinite(p.strength)&&p.strength>0);
    const b=new THREE.Box3().setFromObject(p.node);
    for(const shape of p.boxes){
     const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(shape.rotation||[])));
     m.setPosition(...shape.center);
     assert(new THREE.Box3().setFromCenterAndSize(vector(),vector().fromArray(shape.size)).applyMatrix4(m).intersectsBox(b),p.name+' collider');
    }
   }
   const snapshot=JSON.stringify(model.children.map(node=>[node.name,node.userData.physics]));
   if(record)assert.equal(snapshot,record);
   record=snapshot;variants.add(snapshot);
   assert(Math.abs(bounds.min.y)<.0001);
   bounds.getSize(vector()).toArray().forEach((s,i)=>assert(Math.abs(s-items[id].size[i])<.012,info+' dimension '+i+' = '+s));
   let draws=0,tris=0;
   model.traverse(m=>{if(m.isMesh){draws++;tris+=inspect(m);}});
   assert(tris<last&&tris<[14000,3000,1000][lod]&&draws<=10,info+' '+tris+' triangles and '+draws+' draws');
   last=tris;
   if(!variant)budget.push(tris+' tris, '+draws+' draws');
   const twin=build(id,{variant:variant+3,lod});
   assert.notEqual(model.children[0].userData.physics,twin.children[0].userData.physics);
   assert.equal(model.children[0].children[0].geometry,twin.children[0].children[0].geometry);
   assert.equal(model.children[0].children[0].material,twin.children[0].children[0].material);
   function restingOn(names,height){
    for(const name of names){
     const part=model.getObjectByName(name),b=new THREE.Box3().setFromObject(part);
     assert(Math.abs(b.min.y-height)<.001,name+' support gap');
    }
   }
   if(id==='sofa'){
    for(const side of [-1,1]){
     const seat=hit(model,[side*.417,1,.267]);
     assert(seat.point.y>.439&&seat.point.y<.49&&seat.object.parent.name.includes('seat pad'));
     assert(hit(model,[side*.906,1,0]).point.y>.65);
     const label=side<0?'Left ':'Right ',x=side*.42;
     const join=hit(model.getObjectByName(label+'seat pad'),[x,1,-.19]).point.y;
     const lower=hit(model.getObjectByName(label+'back cushion'),[x,0,-.19],[0,1,0]).point.y;
     assert(Math.abs(lower-join)<.026,info+' cushion contact '+(lower-join));

    }
    const lower=hit(model,[0,.21,-1],[0,0,1]),upper=hit(model,[0,.56,-1],[0,0,1]);
    assert(Math.abs(lower.point.z-upper.point.z)<.005,'back panel ledge');
    const pillow=model.getObjectByName('Lumbar pillow'),x=pillow.userData.physics.boxes[0].center[0];
    const pad=model.getObjectByName((x<0?'Left':'Right')+' seat pad');
    let overlap=-Infinity;
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
     const a=hit(pad,[x+i*.04,1,.02+j*.021]),b=hit(pillow,[x+i*.04,0,.02+j*.021],[0,1,0]);
     if(a&&b)overlap=Math.max(overlap,a.point.y-b.point.y);
    }
    assert(overlap>=-.002&&overlap<.035,'lumbar compression '+overlap);
    assert.equal(hit(model,[0,.065,1],[0,0,-1]),undefined);
   }else if(id==='coffee-table'){
    restingOn(['Coastal photography volumes','Stoneware and cork coaster','Remote control'],.43);
    const top=model.getObjectByName('Bullnose oak top');
    // Cross the contact gradients, including the transitions between each footprint.
    for(let j=-4;j<=4;j++)for(let i=-9;i<=9;i++){
     const sample=hit(top,[i*.043,.6,j*.046]);
     assert(sample&&Math.abs(sample.point.y-.43)<.001,'top discontinuity');
     assert(Math.abs(sample.uv.x-(518+500*(.5+i*.043/1.10))/1024)<.0001,'top grain bends');
    }
    if(lod<2)assert(model.getObjectByName('Remote control').children[0].geometry.index.count/3>=172,'remote bevel');
    assert(Math.abs(hit(model,[.01,1,.21]).point.y-.43)<.001);
    for(const side of [-1,1]){
     const corner=hit(model.getObjectByName('Splayed trestle'),[side*.398,.187,.43],[0,0,-1]);
     assert(corner&&corner.point.z>.16&&corner.point.z<.198,'shelf and leg contact');
    }
    assert.equal(hit(model,[0,.31,1],[0,0,-1]),undefined);
    assert.equal(hit(model,[0,.34,0]).object.parent.name,'Lower folio shelf');
   }else{
    restingOn(['LCD and swivel stand','Keyboard and wired mouse','Tabbed client folders','Pen pot and stationery','Pivoting task lamp'],.76);
    const files=new THREE.Box3().setFromObject(model.getObjectByName('Tabbed client folders'));
    const pens=new THREE.Box3().setFromObject(model.getObjectByName('Pen pot and stationery'));
    assert(!files.intersectsBox(pens),'pot overlapping files');
    const veneers=[.19,.443,.636].map(y=>hit(model,[-.58,y,.5],[0,0,-1]).uv.y.toFixed(3));
    assert.equal(new Set(veneers).size,3,'repeated drawer knots');
    assert(Math.abs(hit(model,[.53,1,.22]).point.y-.76)<.001);
    assert.equal(hit(model,[.17,.27,1],[0,0,-1]),undefined);
    assert.equal(hit(model,[0,1.034,1],[0,0,-1]).object.material.userData.roomPower,true);
    const dark=build(id,{lod,variant,powered:false});
    let switched=0;
    dark.traverse(m=>{
     if(!m.isMesh||!m.material.userData.roomPower)return;
     switched++;assert.equal(m.material.emissive.getHex(),0);
     const lit=powerMaterial(m.material,true);
     assert(lit.emissiveMap&&lit.emissive.getHex()!==0);
     assert.equal(powerMaterial(lit,false),m.material);
    });
    assert.equal(switched,2);
   }
  }
 }
 assert.equal(variants.size,3);
 console.log(id,budget.join(' | '));
}
assert.equal(sheets.length,2);
assert(grainSamples>1500,'wood grain reaches the far edge of the atlas');
// Exercise resting, oblique and high-speed contacts. A temporary low-speed
// drop on the actual floor must settle without stripping cushions or supplies.
for(const id of ids)for(const fps of [24,30,60])for(const speed of [0,9,23]){
 physInit();PH.accumulator=0;
 const variant=[24,30,60].indexOf(fps);
 const scene=new THREE.Scene(),model=build(id,{variant,lod:variant});
 model.position.set(0,speed?.095:.002,variant*.116);
 model.rotation.y=variant*.087;
 scene.add(model);
 const wall=physBox(1.42,1.48,0,5,-3,3);
 const breaks=[];
 const rig=StreetAssembly.create(model,{onBreak:(chunk,energy)=>{
  assert(energy>0);breaks.push(chunk.parts[0].name);
 }});
 assert.equal(rig.main.body.mass,items[id].mass);
 rig.main.body.velocity.x=speed;
 for(let i=0;i<fps*3;i++){
  physStep(i===3?.09:1/fps);rig.update();
  assert.equal(rig.chunks.reduce((sum,c)=>sum+c.body.mass,0),items[id].mass);
  for(const c of rig.chunks){
   assert(c.root.position.toArray().every(Number.isFinite));
   assert(c.root.quaternion.toArray().every(Number.isFinite));
   assert(c.body.position.y>-.1,id+' floor');
   assert(c.body.velocity.length()<55,id+' excess velocity');
  }
  assert(rig.main.body.position.x<wall.position.x+.05,id+' escaped wall');
 }
 if(!speed){
  assert.equal(breaks.length,0);
  assert.equal(rig.main.body.sleepState,CANNON.Body.SLEEPING,id+' rest');
  const ground=new THREE.Box3().setFromObject(model).min.y;
  assert(Math.abs(ground)<.002,id+' gap '+ground);
 }else{
  assert(breaks.length>0,id+' impact');
  assert.equal(new Set(breaks).size,breaks.length);
  assert.equal(rig.chunks.length,breaks.length+1);
 }
 rig.main.body.wakeUp();assert.equal(rig.suspend(),false);
 const saved=rig.chunks.map(c=>c.root.position.clone());
 rig.chunks.forEach(c=>c.body.sleep());
 assert(rig.suspend());assert.equal(PH.w.bodies.length,2);
 rig.resume();rig.update();
 rig.chunks.forEach((c,i)=>assert(c.root.position.distanceTo(saved[i])<.00001));
 rig.dispose();assert.equal(scene.children.length,0);assert.equal(PH.w.bodies.length,2);
}
console.log('Room furniture dimensions, power, meshes, colliders, settling, impacts and streaming passed at 24, 30 and 60 fps.');
