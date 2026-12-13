/* Exercise workshop-sized assemblies with the shipped Three.js and Cannon.
 * The fake canvas records print commands. Colour, exposure and readability
 * still need visual review in the workshop and in a furnished room. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const labels=[],sheets=[];
const noop=()=>{},document={createElement(tag){
 assert.equal(tag,'canvas');
 const sheet={getContext:()=>({
  save:noop,restore:noop,translate:noop,rotate:noop,beginPath:noop,rect:noop,clip:noop,
  fillRect:noop,lineTo:noop,ellipse:noop,fill:noop,stroke:noop,fillText:t=>labels.push(t)
 })};
 sheets.push(sheet);return sheet;
}};
const ctx=vm.createContext({THREE,window:{},document});
const run=s=>vm.runInContext(s,ctx);
const load=f=>run(fs.readFileSync(path.join(__dirname,'..',f),'utf8'));
load('js/buildings/retail-fixtures.js');
const {build,items,setPower,powerMaterial}=ctx.RetailFixtures;
assert.deepEqual(Object.keys(items),['bookcase','pantry-shelf','patisserie-case','coffee-counter','cafe-table','diner-table']);
assert.throws(()=>build('unknown'),/fixture/);
assert.throws(()=>build('bookcase',{lod:3}),/detail/);
assert.throws(()=>build('bookcase',{variant:1.5}),/variant/);
const vector=()=>new THREE.Vector3(),hash=()=>require('node:crypto').createHash('sha256');
function hit(root,p,d=[0,-1,0]){
 return new THREE.Raycaster(vector().fromArray(p),vector().fromArray(d)).intersectObject(root,true)[0];
}
function geometry(mesh,part){
 const {index,attributes:{position:p,normal:n,uv,color}}=mesh.geometry;
 assert.equal(index.count%3,0);
 assert(p.count&&p.count===n.count&&p.count===uv.count&&p.count===color.count);
 const a=vector(),b=vector(),c=vector(),N=vector();
 const boxes=part.userData.physics.boxes.map(({center,size,rotation})=>({
  mat:new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(rotation||[]))).setPosition(...center).invert(),
  half:size.map(x=>x/2)
 }));
 let gap=0;
 for(let i=0;i<p.count;i++){
  a.fromBufferAttribute(p,i);assert(Number.isFinite(a.length()));
  assert(Math.abs(N.fromBufferAttribute(n,i).length()-1)<1e-4,part.name+' non-unit normal');
  assert(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1,part.name+' UV bounds');
  assert(b.fromBufferAttribute(color,i).toArray().every(x=>x>=0&&x<=1));
  let outside=Infinity;
  for(const {mat,half} of boxes){
   b.copy(a).applyMatrix4(mat);
   outside=Math.min(outside,Math.max(Math.abs(b.x)-half[0],Math.abs(b.y)-half[1],Math.abs(b.z)-half[2]));
  }
  gap=Math.max(gap,outside);
 }
 assert(gap<.04,part.name+' outside compound by '+gap+' m');
 for(let i=0;i<index.count;i+=3){
  const A=index.getX(i),B=index.getX(i+1),C=index.getX(i+2);
  assert(Math.max(A,B,C)<p.count);
  a.fromBufferAttribute(p,A);b.fromBufferAttribute(p,B);c.fromBufferAttribute(p,C);
  b.sub(a).cross(c.sub(a));assert(b.length()>1e-10,part.name+' collapsed face '+i/3);
  N.fromBufferAttribute(n,A).add(a.fromBufferAttribute(n,B)).add(c.fromBufferAttribute(n,C));
  assert(b.dot(N)>-1e-9,part.name+' inverted winding '+i/3);
 }
 return index.count/3;
}
function contact(id,model){
 const {worktop}=items[id];
 if(id==='bookcase'||id==='pantry-shelf'){
  const heights=id==='bookcase'?Array.from({length:6},(_,i)=>.175+i*.334):[.175,.56,.83,1.22,1.47,1.74];
  for(const [i,y] of heights.entries()){
   const shelf=model.children[i+1];
   assert(Math.abs(hit(shelf,[0,y+.01,id==='bookcase'?.181:.202]).point.y-y)<.001);
   assert(hit(shelf,[.265,y+.089,.6],[0,0,-1])?.point.z>0,shelf.name+' inventory missing');
  }
 }else if(id==='patisserie-case'){
  const glint=hit(model,[0,.793,1],[0,0,-1]).object.material;
  assert.equal(glint.transparent,true);
  const shader={fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  glint.onBeforeCompile(shader);
  assert(shader.fragmentShader.includes('float grazing='),'r128 glazing shader patch missed');
  let previous=1;
  for(let j=0;j<12;j++){
   const pane=hit(model,[.334,.67+j*.052,1],[0,0,-1]);
   assert.equal(pane.object.material,glint);
   assert(pane.point.z>0&&pane.point.z<previous,'front glass should curve continuously');
   previous=pane.point.z;
  }
  // Trace the centreline of a croissant. Gaps used to appear between
  // disconnected folds when the street mesh replaced the high-detail one.
  const tray=model.getObjectByName('Butter pastries');
  for(let j=-7;j<=7;j++){
   const dx=.009*j;
   const p=hit(tray,[.373+dx,1.5,-.108+.462*.196+.036*(dx/.09)**2]);
   assert(p.point.y>1.136,'croissant gap at '+dx);
  }
  for(let i=0;i<3;i++){
   const shelf=model.children[i+2];
   assert(hit(shelf,[.377,1.5,.128-i*.065]).point.y>.68+i*.242,shelf.name+' tray missing');
  }
 }else{
  const table=id!=='coffee-counter';
  const x=table?.22:.506,z=table?.17:.31;
  assert(Math.abs(hit(model,[x,worktop+.002,z]).point.y-worktop)<.0001,id+' support height');
  for(const part of model.children.slice(2)){
   const bottom=new THREE.Box3().setFromObject(part).min.y;
   assert(Math.abs(bottom-worktop)<.001,part.name+' hovering or sunk by '+(bottom-worktop));
  }
  if(id==='diner-table'&&model.userData.lod<2){
   for(let j=0;j<4;j++){
    const rib=hit(model,[0,.706+j*.011,1],[0,0,-1]);
    assert(rib.point.z>.383,'rib missing at street distance');
   }
  }
  if(id==='cafe-table'){
   const water=model.getObjectByName('Corked water bottle');
   assert(new THREE.Box3().setFromObject(water).min.x>.18,'water in front of cup');
  }
  if(table)assert(!hit(model,[.14,.444,1],[0,0,-1]),'blocked knee space');
  else assert(hit(model,[.76,1.28,1],[0,0,-1]).object.material.userData.roomPower);
 }
}
for(const id of Object.keys(items)){
 const costs=[],signatures=[new Set(),new Set(),new Set()];
 for(let variant=0;variant<3;variant++){
  let contract,prior=Infinity;
  for(let lod=0;lod<3;lod++){
   const model=build(id,{variant,lod}),twin=build(id,{variant:variant+3,lod});
   model.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(model);
   assert(Math.abs(bounds.min.y)<.0001,id+' floor');
   bounds.getSize(vector()).toArray().forEach((v,i)=>assert(Math.abs(v-items[id].size[i])<.012,id+' dimension '+i+' = '+v));
   const current=JSON.stringify(model.children.map(part=>[part.name,part.userData.physics]));
   if(contract)assert.equal(current,contract);
   contract=current;
   const mats=new Set(),parts=new Set(),lit=[],digest=hash();
   let mass=0,tris=0,draws=0;
   for(const part of model.children){
    const {mass:m,strength,boxes}=part.userData.physics;
    assert(part.name&&!parts.has(part.name));parts.add(part.name);
    assert(m>0&&strength>0&&boxes.length);mass+=m;
    const same=twin.getObjectByName(part.name);
    assert.notEqual(part.userData.physics,same.userData.physics);
    assert.equal(part.children[0].geometry,same.children[0].geometry);
    for(const mesh of part.children){
     assert(mesh.isMesh&&mesh.material.isMeshStandardMaterial);
     const mat=mesh.material;
     if(mat.userData.roomPower)lit.push(mesh);
     if(!mat.transparent){
      assert.equal(mat.map.encoding,THREE.sRGBEncoding);
      if(!mat.userData.roomPower)assert(mat.bumpMap&&mat.roughnessMap&&mat.metalnessMap);
     }
     mats.add(mat);tris+=geometry(mesh,part);draws++;
     for(const k of ['position','color','uv'])digest.update(mesh.geometry.attributes[k].array);
    }
   }
   assert.equal(mass,items[id].mass);
   assert(mats.size<=3&&draws<=9);
   assert(tris<prior&&tris<[24000,7000,2900][lod],id+' LOD '+lod+' triangles '+tris);
   if(!variant)costs.push(tris+' triangles / '+draws+' draws');
   prior=tris;
   contact(id,model);
   if(id==='coffee-counter'||id==='patisserie-case'){
    assert(lit.length);
    const active=lit[0].material;
    setPower(model,false);
    for(const m of lit){
     assert.equal(m.material,powerMaterial(active,false));assert.equal(m.material.emissive.getHex(),0);
     assert.equal(twin.getObjectByName(m.name).material,active);
    }
    setPower(model,true);assert(lit.every(m=>m.material===active));
   }else assert(!lit.length);
   signatures[lod].add(digest.digest('hex'));
  }
 }
 for(const sig of signatures)assert.equal(sig.size,3,id+' repeated finish');
 console.log(id,costs.join(', '));
}
assert.equal(sheets.length,2);
for(const label of ['NIGHT BUS','Ferry St.','TEA','OIL','ORDER AT THE COUNTER'])assert(labels.includes(label));

// Shared physical descriptions do not change with camera distance. Try each
// draw level with a different initial angle and a real stall in the frame loop.
load('lib/cannon.js');
run('const CANNON=window.CANNON;');
for(const file of ['vehicles/phys','scenery/assemblies','ui/workshop-impact'])load('js/'+file+'.js');
const {PH,StreetAssembly,WorkshopImpact,physInit,physStep,physRemove}=
 run('({PH,StreetAssembly,WorkshopImpact,physInit,physStep,physRemove})');
for(const id of Object.keys(items)){
 for(const [lod,fps] of [24,30,60].entries()){
  physInit();PH.accumulator=0;
  const scene=new THREE.Scene(),root=build(id,{lod,variant:lod});
  root.rotation.y=[0,.11,-.13][lod];scene.add(root);
  const rig=StreetAssembly.create(root);
  const tick=i=>{physStep(i===5?.097:1/fps);rig.update();};
  const mass=()=>rig.chunks.reduce((s,c)=>s+c.body.mass,0);
  for(let i=0;i<fps*3;i++)tick(i);
  assert.equal(rig.broken.length,0,id+' broke at rest');
  assert(Math.abs(new THREE.Box3().setFromObject(root).min.y)<.002,id+' ground gap');
  assert(rig.suspend(),id+' failed to sleep');assert.equal(PH.w.bodies.length,1);
  rig.resume();assert.equal(mass(),items[id].mass);
  const speed=[1,8,24][lod];
  const cart=WorkshopImpact.launch(vector().fromArray(items[id].size),speed,rig);
  for(let i=0;i<fps*1.25;i++){
   tick(i);
   assert.equal(mass(),items[id].mass,id+' lost mass');
   for(const chunk of rig.chunks){
    assert(chunk.root.position.toArray().every(Number.isFinite));
    assert(chunk.body.position.y>-.05&&chunk.body.velocity.length()<80,id+' unstable impact');
   }
  }
  // The first grazing normal on a splayed claw may be transverse to travel.
  assert(cart.contacts>0&&cart.peak>speed*.85,id+' missed collision');
  if(speed===1)assert.equal(rig.broken.length,0,id+' broke on a nudge');
  else assert(rig.broken.length,id+' expected joint release');
  assert.equal(new Set(rig.broken).size,rig.broken.length);
  physRemove(cart.body);rig.dispose();assert.equal(scene.children.length,0);assert.equal(PH.w.bodies.length,1);
 }
}
console.log('54 retail variants and 18 real resting, suspend, resume and impact runs passed.');
