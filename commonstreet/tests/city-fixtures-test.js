// Check a shelf shared across districts through independent main and reflected eyes.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js');
const read=p=>fs.readFileSync(path.join(__dirname,'../js',p+'.js'),'utf8');
const camera=new THREE.PerspectiveCamera(56,1.6,.12,2600),scene=new THREE.Scene();
const ctx=vm.createContext({THREE,scene,camera,renderer:{},QUALITY:{level:2},qp:new URLSearchParams(),Float32Array});
const run=s=>vm.runInContext(s,ctx);
run(read('city-view'));
const core=read('core');
run(core.slice(core.indexOf('function geometryWithBounds('),core.indexOf('function flushBuckets(')));
const view=ctx.CityView,mat=new THREE.MeshStandardMaterial(),geo=new THREE.BoxGeometry(.4,.5,.7);
const source=new THREE.Mesh(geo,mat);
function at(z,sourceMesh=source){
 const m=new THREE.Matrix4().makeRotationY(Math.PI/2).scale(new THREE.Vector3(.97,1.06,1.12));
 m.setPosition(0,.2,z);
 const g=sourceMesh.geometry.clone().applyMatrix4(m);g.computeBoundingBox();
 view.placeFixture(g,sourceMesh,m);assert.equal(g.userData,sourceMesh.geometry.userData);
 return g;
}
const row=z=>({mat,geos:[at(z)],shadow:false});
const close=[at(-8),at(10)],far=row(402);
assert.equal(view.batch({mat,geos:close,shadow:false},ctx.mergeGeos),null);
assert.equal(view.batch(far,ctx.mergeGeos),null);
const glass=new THREE.MeshStandardMaterial({transparent:true});
const ordinary=view.batch({mat:glass,geos:[at(8,new THREE.Mesh(geo,glass))],shadow:false},ctx.mergeGeos);
assert(ordinary.isMesh&&!ordinary.isInstancedMesh);
scene.add(ordinary);
view.indexCity(ctx.mergeGeos);
camera.updateMatrixWorld();
view.collect(camera.position,2);
const mesh=scene.children.find(o=>o.isInstancedMesh);
assert.equal(scene.children.filter(o=>o.isInstancedMesh).length,1);
assert.equal(mesh.geometry,geo);assert.equal(mesh.material,mat);
assert.equal(mesh.count,2);assert.equal(mesh.castShadow,false);assert(mesh.receiveShadow);
function check(z,g){
 const m=new THREE.Matrix4();mesh.getMatrixAt(0,m);assert.equal(m.elements[14],z);
 for(let i=0;i<geo.attributes.position.count;i++){
  const point=new THREE.Vector3().fromBufferAttribute(geo.attributes.position,i).applyMatrix4(m);
  assert(point.distanceTo(new THREE.Vector3().fromBufferAttribute(g.attributes.position,i))<.00003);
 }
}
view.selectFull(camera,false);assert.equal(mesh.count,1);check(-8,close[0]);
view.restoreEye();assert.equal(mesh.count,2);
const rear=camera.clone();rear.rotation.y=Math.PI;rear.updateMatrixWorld();
view.selectFull(rear,false);assert.equal(mesh.count,1);check(10,close[1]);
view.restoreEye();
view.collect(new THREE.Vector3(0,.5,400),2);assert.equal(mesh.count,1);check(402,far.geos[0]);
view.collect(camera.position,2);assert.equal(mesh.count,2);
const plain=new THREE.BoxGeometry();
view.packSurface(plain,mat);assert(!plain.attributes.uv);
const textured=new THREE.MeshStandardMaterial({map:new THREE.Texture()}),box=geo.clone();
const original=box.attributes.uv,positions=box.attributes.position,index=box.index;
const colours=new Float32Array(positions.count*3).map((v,i)=>(i%7)/6);
box.setAttribute('color',new THREE.BufferAttribute(colours,3));
view.packSurface(box,textured);
assert.equal(box.attributes.position,positions);assert.equal(box.index,index);
assert(box.attributes.uv.normalized&&box.attributes.color.normalized);
for(const [i,v] of original.array.entries())assert.equal(box.attributes.uv.array[i]/255,v);
for(const [i,v] of colours.entries())assert(Math.abs(box.attributes.color.array[i]/65535-v)<.0000077);
const custom=new THREE.MeshStandardMaterial();custom.onBeforeCompile=()=>{};
const wide=geo.clone(),uv=wide.attributes.uv;uv.setX(0,3.1);
wide.setAttribute('color',new THREE.BufferAttribute(colours.slice().fill(1.5),3));
view.packSurface(wide,custom);
assert.equal(wide.attributes.uv,uv);assert.equal(wide.attributes.color.getX(0),1.5);
console.log('Shared stock, placement, reverse view, return, glass and static vertex data passed.');

// Landing gates and cabin parts share the unit mesh, but have independent
// poses, shadows, visibility and lights. Fitted review lifts stay separate.
{
 const scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),mat=new THREE.MeshStandardMaterial();
 const lifts=[];
 for(let i=0;i<4;i++){
  const cab=new THREE.Group(),gate=new THREE.Mesh(unitBox,mat),sliding=new THREE.Mesh(unitBox,mat);
  const light=mat.clone(),panel=new THREE.Mesh(unitBox,light);
  gate.position.set(20*i,1.2,-10);gate.scale.set(1.2,2.4,.072);gate.castShadow=true;
  cab.position.set(20*i,0,-11);sliding.scale.set(1.1,2.38,.064);
  cab.add(sliding,panel);scene.add(gate,cab);
  lifts.push({cab,light,sliding,panel,gates:[{node:gate}],syncPanels:i===3?()=>{}:null});
 }
 const test=vm.createContext({scene,THREE,unitBox,CityView:null,QUALITY:{level:2},
  CITY_WORKS:{lifts},qp:new URLSearchParams('q=2'),sun:new THREE.DirectionalLight(),
  renderer:{shadowMap:{}},camera:new THREE.PerspectiveCamera()});
 vm.runInContext(read('city-view'),test);
 const city=test.CityView;
 city.indexCity();
 const groups=scene.children.filter(o=>o.isInstancedMesh);
 assert.equal(groups.length,2);
 const panels=groups.find(o=>!o.castShadow),gates=groups.find(o=>o.castShadow);
 function sample(t){
  city.prepare(t);
  try{
   const matrix=new THREE.Matrix4();
   for(const [i,l] of lifts.entries()){
    assert.equal(l.panel.visible,true);
    assert.equal(l.sliding.visible,i===3);assert.equal(l.gates[0].node.visible,i===3);
    if(i===3)continue;
    for(const [source,group]of [[l.sliding,panels],[l.gates[0].node,gates]]){
     group.getMatrixAt(i,matrix);
     assert.deepEqual(matrix.elements,source.matrixWorld.elements.map(Math.fround));
     assert.equal(group.count,3);
    }
   }
  }finally{city.restore();}
  assert(lifts.every(l=>l.sliding.visible&&l.gates[0].node.visible));assert(groups.every(o=>!o.visible));
 }
 sample(1);
 const old=gates.instanceMatrix.version;sample(2);assert.equal(gates.instanceMatrix.version,old);
 lifts[0].cab.position.y=6.341;lifts[0].sliding.position.x=1.18;
 lifts[2].gates[0].node.position.x+=.39;sample(3);
 assert(gates.instanceMatrix.version>old);
 lifts[0].cab.visible=false;lifts[1].gates[0].node.visible=false;
 city.prepare(4);assert.equal(panels.count,2);assert.equal(gates.count,2);
 city.restore();assert(!lifts[1].gates[0].node.visible);assert(!lifts[0].cab.visible);
 console.log('Moving cabin, independent gates, lighting, masks and review lift passed.');
}

// Both container lengths keep the liner, deck contacts, winding, tint
// and per-face UVs. Check placements on either side of a sector boundary.
{
 const scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),m=new THREE.MeshStandardMaterial({vertexColors:true});
 const cases=[[126.473,643.291,.15,0x8a5940,6.06],[132.233,641.217,2.75,0x536c78,6.06],
  [711.833,1040.19,.15,0x667799,12.16],[724.1,1037.56,5.35,0x7f7755,12.16]];
 const reference=[],ctx=vm.createContext({scene,THREE,unitBox,Float32Array,camera,MAT:{container:m},QUALITY:{level:2},
  qp:new URLSearchParams('q=2'),freightMarkings(){},plainBox(){},lin:h=>new THREE.Color(h).convertSRGBToLinear()});
 const run=s=>vm.runInContext(s,ctx);
 const world=read('world');
 run(world.slice(world.indexOf('function buildCargoContainer('),world.indexOf('/* ---- landmarks')));
 ctx.addGeo=(mat,g)=>reference.push(g);
 const contacts=[];
 for(const [x,z,y,c,l] of cases){
  const b={bld:[]};ctx.buildCargoContainer(b,x,z,y,c,null,false,l);
  contacts.push(JSON.stringify([b.bld,b.cargoDecks]));
 }
 assert.equal(reference.length,8);
 run(read('city-view'));
 run(core.slice(core.indexOf('const buckets=new Map()')));
 for(const [i,[x,z,y,c,l]] of cases.entries()){
  const b={bld:[]};ctx.buildCargoContainer(b,x,z,y,c,null,false,l);
  assert.equal(JSON.stringify([b.bld,b.cargoDecks]),contacts[i]);
 }
 // All four prototypes pass through the same bucket owner as normal geometry.
 run('flushBuckets()');
 const meshes=scene.children.filter(o=>o.name==='Corrugated steel');
 const sources=new Set(),matched=new Set();
 let deviation=0,normalError=0;
 for(const mesh of meshes){
  const g=mesh.geometry;
  sources.add(g.attributes.position);
  assert.equal(mesh.material,m);assert(mesh.receiveShadow&&mesh.castShadow);
  for(let j=0;j<mesh.count;j++){
   const matrix=new THREE.Matrix4(),tint=new THREE.Color();mesh.getMatrixAt(j,matrix);mesh.getColorAt(j,tint);
   const p=g.attributes.position;
   const pt=new THREE.Vector3().fromBufferAttribute(p,0).applyMatrix4(matrix);
   const old=reference.find(candidate=>new THREE.Vector3().fromBufferAttribute(candidate.attributes.position,0).distanceTo(pt)<.0002);
   assert(old&&!matched.has(old));matched.add(old);
   assert.deepEqual(g.index.array,old.index.array);
   const uv=g.attributes.uv.array;
   for(let i=0;i<uv.length;i++)assert(Math.abs(uv[i]-old.attributes.uv.array[i])<1e-6);
   for(let i=0;i<p.count;i++){
    const a=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(matrix);
    const b=new THREE.Vector3().fromBufferAttribute(old.attributes.position,i);
    deviation=Math.max(deviation,a.distanceTo(b));
    const na=new THREE.Vector3().fromBufferAttribute(g.attributes.normal,i);
    const nb=new THREE.Vector3().fromBufferAttribute(old.attributes.normal,i);
    normalError=Math.max(normalError,na.distanceTo(nb));
    const paint=new THREE.Color().fromBufferAttribute(g.attributes.color,i).multiply(tint);
    assert(paint.equals(new THREE.Color().fromBufferAttribute(old.attributes.color,i)));
    assert(g.boundingSphere.containsPoint(a));
   }
  }
 }
 assert.equal(matched.size,reference.length);assert.equal(sources.size,4);
 assert(deviation<.0002&&normalError<.0035);
 ctx.CityView.collect(new THREE.Vector3(-100,3,-100),2);assert(!meshes.some(o=>o.visible));
 ctx.CityView.collect(new THREE.Vector3(131,3,646),2);assert(meshes.some(o=>o.visible&&o.castShadow));
 console.log('Container geometry, contact records and shared buffers passed.',{deviation,normalError});
}
