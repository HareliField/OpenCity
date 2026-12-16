// A fitting samples the static shirt, never the moving actor. The front
// and back can overlap in X/Y and come from different indexed surfaces.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const file=fs.readFileSync(path.join(__dirname,'../js/residents/chars.js'),'utf8');
const code=file.slice(file.indexOf('const fittingSurfaces='),file.indexOf('function attachDepartmentClip'));
const scene=new THREE.Group(),spine=new THREE.Bone(),neck=new THREE.Bone();
spine.name='Bip01_Spine2';neck.name='Bip01_Neck';neck.position.y=1;
spine.add(neck);scene.add(spine);
let reads=0;
function shirt(at,indexed){
 const g=new THREE.BufferGeometry(),a=new THREE.Int16BufferAttribute([
  -17000,14000,at, 17000,14000,at, 0,32000,at
 ],3,true);
 const get=a.getX.bind(a);
 a.getX=i=>{reads++;return get(i);};
 g.setAttribute('position',a);
 g.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(new Uint8Array(12),4));
 g.setAttribute('skinWeight',new THREE.Uint8BufferAttribute([255,0,0,0,255,0,0,0,255,0,0,0],4,true));
 if(indexed)g.setIndex([0,1,2]);
 const mat=new THREE.MeshStandardMaterial();mat.name='Jersey_body';
 const mesh=new THREE.SkinnedMesh(g,mat);
 mesh.bind(new THREE.Skeleton([spine]),new THREE.Matrix4());scene.add(mesh);
}
shirt(3200,true);shirt(-2900,false);shirt(1200,false);
const tasks=[],ctx={THREE,Int16Array,Int8Array,Uint16Array,V3:THREE.Vector3,TPL:{left:{scene},right:{scene}},departmentMounts:new Map(),
 queueMicrotask:fn=>tasks.push(fn),nodeMap:()=>({Bip01_Neck:neck,Bip01_Spine2:spine})};
vm.runInNewContext(code,ctx);
for(const side of [-1,1])for(const x of [-.09,.09])for(const y of [.12,.19,.32]){
 const matrix=ctx.uniformMount('left',x,y,side);
 assert.equal(ctx.uniformMount('right',x,y,side),matrix);
 const p=new THREE.Vector3().setFromMatrixPosition(matrix);
 assert(p.distanceTo(new THREE.Vector3(x,1-y,(side>0?3200:-2900)/32767))<1e-12);
 assert(new THREE.Vector3(0,0,1).transformDirection(matrix).z*side>.99999);
}
assert.equal(tasks.length,1);assert.equal(reads,9);
assert.equal(new THREE.Vector3().setFromMatrixPosition(ctx.uniformMount('left',2,.4)).z,.14);
tasks.shift()();
assert.equal(vm.runInNewContext('fittingSurfaces.has(TPL.left.scene)',ctx),false);
ctx.uniformMount('left',.082,.2);
assert.equal(reads,18);
console.log('Indexed and plain shirt surfaces, signed positions, aliases, fallback and release passed.');
