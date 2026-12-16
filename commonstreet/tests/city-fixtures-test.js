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
