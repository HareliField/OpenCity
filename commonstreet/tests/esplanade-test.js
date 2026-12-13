// Geometry and construction checks using the shipped renderer. A recorded paint
// command is a UV/content check only. Review actual colour and lighting in the workshop.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const labels=[],sheets=[];
const noop=()=>{};
const document={createElement(tag){
 assert.equal(tag,'canvas');
 const canvas={getContext:()=>({
  save:noop,restore:noop,beginPath:noop,rect:noop,clip:noop,fill:noop,stroke:noop,
  lineTo:noop,moveTo:noop,translate:noop,rotate:noop,ellipse:noop,quadraticCurveTo:noop,
  bezierCurveTo:noop,fillRect:noop,fillText:label=>labels.push(label)
 })};
 sheets.push(canvas);
 return canvas;
}};
const ctx=vm.createContext({THREE,document});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/scenery/esplanade.js'),'utf8'),ctx);
const {build,items}=ctx.Esplanade;
const ids=['bench','bin','news','menu'];
assert.deepEqual(Object.keys(items),ids);
assert.throws(()=>build('unknown'),/fixture/);
assert.throws(()=>build('bin',{lod:3}),/detail/);

const vector=()=>new THREE.Vector3();
function inspect(mesh,part){
 const {index,attributes}=mesh.geometry;
 const {position:p,normal:n,uv,color}=attributes;
 assert(mesh.material.isMeshStandardMaterial);
 assert(p.count&&n.count===p.count&&uv.count===p.count);
 if(!mesh.material.transparent){
  assert.equal(color.count,p.count);
  assert.equal(mesh.material.map.encoding,THREE.sRGBEncoding);
  assert(mesh.material.bumpMap&&mesh.material.roughnessMap&&mesh.material.metalnessMap);
 }
 assert(index.count>0&&index.count%3===0);
 const a=vector(),b=vector(),c=vector(),N=vector();
 for(let i=0;i<p.count;i++){
  assert(Number.isFinite(a.fromBufferAttribute(p,i).length()));
  assert(Math.abs(a.fromBufferAttribute(n,i).length()-1)<.001,part+' unit normals');
  assert(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1,part+' UV bounds');
  if(color)assert(a.fromBufferAttribute(color,i).toArray().every(t=>t>=0&&t<=1));
 }
 for(let i=0;i<index.count;i+=3){
  const A=index.getX(i),B=index.getX(i+1),C=index.getX(i+2);
  assert(Math.max(A,B,C)<p.count);
  a.fromBufferAttribute(p,A);b.fromBufferAttribute(p,B);c.fromBufferAttribute(p,C);
  b.sub(a).cross(c.sub(a));
  assert(b.length()>1e-10,part+' collapsed triangle '+i/3);
  N.fromBufferAttribute(n,A).add(a.fromBufferAttribute(n,B)).add(c.fromBufferAttribute(n,C));
  assert(b.dot(N)>-1e-9,part+' reversed triangle '+i/3);
 }
 return index.count/3;
}
function hit(root,from,dir){
 return new THREE.Raycaster(vector().fromArray(from),vector().fromArray(dir)).intersectObject(root,true)[0];
}
for(const id of ids){
 const budget=[];
 for(let variant=0;variant<3;variant++){
  let previous=Infinity,contract;
  for(let lod=0;lod<3;lod++){
   const model=build(id,{lod,variant});
   model.updateMatrixWorld(true);
   const bounds=new THREE.Box3(),parts=new Set(),litter=[];
   let tris=0,draws=0,mass=0;
   for(const part of model.children){
    assert(part.name&&!parts.has(part.name));parts.add(part.name);
    const ph=part.userData.physics;
    assert(ph.mass>0&&ph.strength>0&&ph.boxes.length);
    const partBox=new THREE.Box3().setFromObject(part);
    for(const shape of ph.boxes){
     assert(shape.center.length===3&&shape.center.every(Number.isFinite));
     assert(shape.size.length===3&&shape.size.every(x=>x>0));
     if(shape.rotation)assert(shape.rotation.every(Number.isFinite));
     const collider=new THREE.Box3().setFromCenterAndSize(vector().fromArray(shape.center),vector().fromArray(shape.size));
     assert(collider.intersectsBox(partBox),part.name+' misplaced collider');
    }
    if(part.userData.litter){
     litter.push(part.name);assert(Math.abs(partBox.min.y)<.002);
    }else{
     mass+=ph.mass;bounds.union(partBox);
    }
    part.traverse(node=>{if(node.isMesh){draws++;tris+=inspect(node,part.name);}});
   }
   assert.deepEqual(litter,id==='bin'&&!variant?['Cup','Receipt']:[]);
   assert.equal(mass,items[id].mass);
   assert(Math.abs(bounds.min.y)<.001);
   bounds.getSize(vector()).toArray().forEach((x,i)=>assert(Math.abs(x-items[id].size[i])<.013,id+' dimension '+i+' = '+x));
   const record=JSON.stringify(model.children.map(p=>[p.name,p.userData.physics]));
   if(contract)assert.equal(record,contract);
   contract=record;
   assert(draws<=10);
   assert(tris<previous&&tris<[11500,3500,1450][lod],id+' LOD '+lod+' triangles '+tris);
   previous=tris;
   if(!variant)budget.push(tris+' triangles / '+draws+' draws');
   // Trace through intentional openings as well as onto solid supporting surfaces.
   if(id==='bench'){
    assert.equal(parts.size,9);
    assert.equal(hit(model,[2,.55,0],[-1,0,0]),undefined,'arm opening filled');
    assert.equal(hit(model,[0,2,.092],[0,-1,0]).object.parent.name,'Seat plank 3');
    // A backwards-wound inner return can leave a convincing side silhouette
    // but vanish from an oblique view. Look out from inside the casting holes.
    for(const x of [-.965,.965])for(const z of [-1,1]){
     const arm=hit(model,[x,.546,0],[0,0,z]);
     assert(arm&&arm.distance<.20&&arm.distance>.13,'open edge in curved arm');
     if(lod!==2)for(const leg of [-.127,.127]){
      const wall=hit(model,[x,.35,leg],[0,0,z]);
      assert(wall&&wall.distance<.04,'open edge under seat');
     }
    }
   }else if(id==='bin'){
    // Sample both sides of the aperture. A single centre ray can miss a half-closed seam.
    for(const x of [-.146,-.087,0,.087,.146])for(const y of [.726,.77,.807]){
     const mouth=hit(model,[x,y,1],[0,0,-1]);
     assert(mouth&&mouth.point.z<-.14,'bin opening blocked or missing back at '+x+', '+y);
    }
    assert(hit(model,[0,1,.07],[0,-1,0]).point.y>.94);
    const {position,normal,uv}=model.getObjectByName('Rolled hood').children[0].geometry.attributes;
    const seam=[];
    for(let i=0;i<position.count;i++)
     if(Math.abs(position.getX(i))<1e-6&&position.getZ(i)>.17&&Math.abs(position.getY(i)-.925)<1e-5)seam.push(i);
    assert.equal(seam.length,2,'cap ends');
    for(const attr of [normal,uv]){
     const Vec=attr.itemSize===2?THREE.Vector2:THREE.Vector3;
     const [left,right]=seam.map(k=>new Vec().fromBufferAttribute(attr,k));
     assert(left.distanceTo(right)<1e-6,'discontinuous finish across cap');
    }
   }else if(id==='news'){
    const cover=hit(model,[0,.82,1],[0,0,-1]);
    assert.equal(cover.object.name,lod<2?'Glass':'Morning edition • finish');
    assert.equal(hit(model,[.174,.37,1],[0,0,-1]),undefined,'pedestal clearance');
   }else{
    assert.equal(hit(model,[0,.63,1],[0,0,-1]).object.parent.name,'Chalk leaf');
    assert.equal(hit(model,[.038,.63,-1],[0,0,1]).object.parent.name,'Planked rear leaf');
    assert.equal(hit(model,[0,.09,1],[0,0,-1]),undefined,'A-frame ground clearance');
   }
   const twin=build(id,{lod,variant:variant+3});
   assert.notEqual(model.children[0],twin.children[0]);
   assert.notEqual(model.children[0].userData.physics,twin.children[0].userData.physics);
   assert.equal(model.children[0].children[0].geometry,twin.children[0].children[0].geometry);
  }
 }
 console.log(id,budget.join(', '));
}
assert.equal(sheets.length,2,'reused colour and PBR sheets');
assert(labels.join('').includes('MARINA'));
for(const word of ['Marina','Gazette','PAPER','& PINE','CAFÉ'])assert(labels.includes(word));
console.log('All 36 fixture variants, topology samples, clearances, physics contracts and shared surfaces passed.');

// Settle the actual compounds on the shipped floor. Check the mesh contact height
// after sleep, especially the tapered cup and the splayed rubber feet.
ctx.window={};
const load=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx);
load('lib/cannon.js');
vm.runInContext('const CANNON=window.CANNON;',ctx);
load('js/vehicles/phys.js');
load('js/scenery/assemblies.js');
for(const id of ids)for(const fps of [24,30,60]){
 ctx.physInit();
 const scene=new THREE.Scene(),model=build(id);
 scene.add(model);
 const rig=ctx.StreetAssembly.create(model);
 assert.equal(rig.main.body.mass,items[id].mass);
 assert.equal(rig.chunks.length,id==='bin'?3:1);
 for(let i=0;i<3*fps;i++){
  ctx.physStep(i===6?.09:1/fps);
  rig.update();
 }
 assert.equal(rig.broken.length,0);
 for(const chunk of rig.chunks){
  assert.equal(chunk.body.sleepState,ctx.window.CANNON.Body.SLEEPING);
  const ground=new THREE.Box3().setFromObject(chunk.root).min.y;
  assert(Math.abs(ground)<.002,chunk.root.name+' resting gap '+ground);
 }
 rig.dispose();
 assert.equal(scene.children.length,0);
}
console.log('Resting contacts and cleanup passed at 24, 30 and 60 fps with a stalled frame.');
