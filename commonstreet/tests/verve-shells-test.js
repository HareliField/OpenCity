// Exercise Verve's two authored shop rows and rear towers with their real
// storeys and glazing. Skip unrelated shop dressing, proxy art and city boot.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../lib/three.min.js'),scene=new T.Scene(),noop=()=>{};
const g=vm.createContext({THREE:T,scene,console,VerveSite:{},QUALITY:{level:2},blocks:[],weatherCeilings:[],
 HARBOR_SUPPLY:{},lin:c=>new T.Color(c).convertSRGBToLinear(),pbr:()=>new T.MeshStandardMaterial()});
const run=code=>vm.runInContext(code,g);
function load(name,a,b,suffix=""){
 const s=fs.readFileSync(path.join(__dirname,'../js/'+name+'.js'),'utf8');
 const start=a?s.indexOf(a):0,end=b?s.indexOf(b,start):s.length;
 assert(start>=0&&end>start,name);
 run(s.slice(start,end)+suffix);
}
load('core','const rnd=','const isMobile=');
load('world','function districtOf(','const PASTEL=');
load('world','function streetSides(','function shopDressing(');
load('world','function building(','function splitLots(');
load('city-works','const worksRect=','function worksGroundMesh(');
for(const name of ['city-view','streets/streets','buildings/interiors','buildings/shop-architecture','buildings/access',
 'buildings/building-construction','buildings/glazing','buildings/suite-interiors','buildings/domestic-fittings',
 'places/palm-corner','buildings/shop-geometry','streets/verve/shells'])load(name);
// Keep each shop's own fixed display windows, omitting the rest of the room.
for(const shop of ['verve-studio','ferris-market','juniper-tailor','mare-coffee'])
 load('buildings/'+shop,null,'function place(block,M,u0,u1,depth)',
  'return {place:(b,m,a,z)=>windows(b,m,(a+z)/2,new THREE.Group())};})();');
for(const name of ('facadeBox rememberShopGlass roofDressing plainBox topQuad referenceFascia buildInterior '+
 'dressReferenceShop buildPassage frontageMasonry worksModel registerGroundLight placeRoomFurniture '+
 'perimeterBand markGroundLight addGeo collectBuildingProxy').split(' '))g[name]=noop;
run(`
 const mat=()=>new THREE.MeshStandardMaterial(),MAT={fac:{brick_tan:mat(),brick_dark:mat(),tiles:mat()},
  darkMetal:mat(),stone:mat(),metal:mat(),roof:mat(),trim:mat()};
 function groundLightMaterial(m){return m;}
 function roomLightMaterial(m){return m;}
 initInteriors();
 STREET.materials.shopStone=mat();STREET.materials.glass=shopGlazing();
 for(const i of [3,4]){
  const j=5,b={i,j,dist:districtOf(i,j),x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,
   z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,bld:[]};
  blocks[i*N+j]=b;buildAuthoredBlock(b);planUpperRooms(b);
 }
 constructionMeshes(253.64,339);
`);
const batches=()=>g.blocks.filter(Boolean).flatMap(b=>b.partMeshes);
function stats(){
 let draws=0,instances=0,triangles=0;
 for(const m of batches())if(m.visible&&m.count){
  draws++;instances+=m.count;triangles+=m.count*m.geometry.index.count/3;
 }
 return {draws,instances,triangles};
}
const all=stats();
console.log('Full',all);
const shells=g.VerveShells;
function camera(x,y,z,dx,dy,dz){
 const c=new T.PerspectiveCamera(56,16/9,.12,2600);
 c.position.set(x,y,z);c.lookAt(x+dx,y+dy,z+dz);c.updateMatrixWorld();return c;
}
const front=camera(253.64,1.70,339,0,0,1),away=camera(253.64,1.70,382,0,0,1),side=camera(253.64,1.70,339,-1,0,0);
const frustum=c=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
const box=new T.Box3(),pose=new T.Matrix4();
function same(a,i,b,j,n){
 for(let k=0;k<n;k++)if(a[i*n+k]!==b[j*n+k])return false;
 return true;
}
// The packed list must be a stable subsequence of the full list. Check each
// skipped instance separately, using its actual transformed geometry bounds.
function check(label,c,shadow){
 const eye=frustum(c),light=shadow&&shadow!==true&&frustum(shadow);
 const original=batches().map(m=>({m,count:m.count,matrix:m.instanceMatrix.array,color:m.instanceColor?.array,
  a:m.instanceMatrix,c:m.instanceColor,version:m.instanceMatrix.version,visible:m.visible}));
 let result;
 try{
  shells.select(c,shadow);
  result=stats();
  for(const {m,count,matrix,color,version} of original){
   let j=0;
   if(m.count&&m.count<count){
    assert(m.instanceMatrix.version>0);
    assert.equal(m.instanceMatrix.updateRange.count,m.count*16);
    if(color)assert.equal(m.instanceColor.updateRange.count,m.count*3);
   }
   for(let i=0;i<count;i++){
    if(j<m.count&&same(matrix,i,m.instanceMatrix.array,j,16)&&(!color||same(color,i,m.instanceColor.array,j,3))){
     j++;continue;
    }
    box.copy(m.geometry.boundingBox).applyMatrix4(pose.fromArray(matrix,i*16));
    assert(!eye.intersectsBox(box),label+' lost an instance');
    if(m.castShadow&&shadow)assert(light&&!light.intersectsBox(box),label+' lost a caster');
   }
   assert.equal(j,m.count,label+' changed order, tint or matrix');
  }
 }finally{shells.restore();}
 for(const {m,count,matrix,color,a,c,version,visible} of original){
  assert.equal(m.instanceMatrix,a);assert.equal(m.instanceColor,c);
  assert.equal(m.instanceMatrix.version,version);
  assert.equal(m.count,count);
  assert.equal(m.visible,visible);
  assert.equal(m.instanceMatrix.array,matrix);
  assert.equal(m.instanceColor?.array,color);
 }
 assert.equal(original.reduce((n,{m})=>n+shells.submitted(m),0),result.instances);
 if(label)console.log(label,result);
 return result;
}
assert(all.instances>29000&&all.triangles>370000);
const down=check('Down Verve',front);
assert(down.instances<all.instances*.35&&down.draws<=all.draws);
assert.equal(check('Looking away',away).instances,0);
assert(check('Toward west shops',side).triangles<all.triangles*.65);
const crop=camera(234.36,1.70,339,1,0,0);
crop.setViewOffset(1920,1080,733,450,870,470);
assert(check('Cropped reflected view',crop).instances>0);
for(const c of [front,side,crop]){
 check('',c);
 const {bytes,packed,reused}=shells.report();
 assert(packed>0&&packed===reused&&bytes===0,'three eye views should stay resident');
}
const shadow=new T.OrthographicCamera(-12,12,12,-12,.1,100);
shadow.position.set(247,40,336);shadow.lookAt(244,0,342);shadow.updateMatrixWorld();
assert(check('Sun only',shadow).instances>0);
assert(check('Main and sun',front,shadow).instances>down.instances);
assert(check('Uncertain shadow',away,true).instances===batches().filter(m=>m.castShadow).reduce((n,m)=>n+m.count,0));

// An operable pane moves while outside the view, comes back partway open,
// then another pane breaks. Glazing fills the gap from the last live index.
const holder=g.blocks[3*16+5].lightsGlazing[0],sash=holder.sashes[0];
const pane=sash.parts.find(p=>p.role==='glass'),handle=pane.draw,owner=handle.batch;
const focus=camera(holder.x1+1.2,sash.y0+.7,(holder.z0+holder.z1)/2,-1,0,0);
const visitor=new T.Vector3(253.64,.17,339);
sash.target=1;run('CONSTRUCTION.moving').add(sash);
for(let step=0;step<10;step++){
 g.advanceSashes(.05,visitor);
 assert.equal(pane.draw,handle);
 handle.batch.getMatrixAt(handle.i,pose);
 assert(Math.abs(pose.elements[14]-(pane.z0+pane.z1)/2)<.00005);
 check('',step<5?away:focus);
}
assert(sash.phase>.999);
const broken=holder.parts.find(p=>p.role==='glass'&&!p.sash),last=owner.panes.at(-1),slot=broken.draw.i;
broken.damage={missing:true};holder.modified.set(broken.paneKey,broken.damage);g.Glazing.removeLite(broken);
assert.equal(last.draw.i,slot);assert(!broken.draw);
assert.equal(stats().instances,all.instances-1);
check('',front);check('',focus);
g.constructionMeshes(512,512);
assert(!pane.draw&&!owner.parent&&shells.submitted(owner)===undefined);
g.constructionMeshes(253.64,339);
assert(pane.draw&&pane.draw.batch!==owner&&!broken.draw);
assert.equal(stats().instances,all.instances-1);
check('',focus);
const hidden=pane.draw.batch;hidden.visible=false;
shells.select(focus);shells.restore();
assert(!hidden.visible&&shells.submitted(hidden)===0);
hidden.visible=true;
g.camera=away;g.QUALITY.level=1;
g.CityView.collect(away.position,1);
const medium=stats();
assert(medium.instances<all.instances-1);
shells.select(away);assert.deepEqual(stats(),medium);shells.restore();
assert.equal(shells.submitted(hidden),undefined);
g.QUALITY.level=2;g.CityView.collect(away.position,2);
assert.equal(stats().instances,all.instances-1);
check('',front);
g.VerveSite=null;
g.constructionMeshes(512,512);g.constructionMeshes(253.64,339);
shells.select(away);assert.equal(stats().instances,all.instances-1);shells.restore();
assert.equal(shells.submitted(pane.draw.batch),undefined);
console.log('Construction order, live handles, damage, streaming and ordinary play passed');


// Run the shipped r128 WebGLAttributes and WebGLObjects against a buffer
// recorder. It captures allocation, range updates and deletion without a GPU.
const lib=fs.readFileSync(path.join(__dirname,'../lib/three.min.js'),'utf8');
function factory(signature,end){
 const start=lib.indexOf(signature),stop=lib.indexOf(end,start);
 assert(start>=0&&stop>start,'review buffer ownership when upgrading Three');
 return vm.runInNewContext('('+lib.slice(start,stop)+')');
}
const attributes=factory('function li(t,e){const n=e.isWebGL2,i=new WeakMap','class ci extends');
const objects=factory('function Ei(t,e,n,i){let r=new WeakMap','di.physical=');
function buffers(enabled,disposeDuringDraw=false){
 const held=new Set();
 let bytes=0;
 const gl={
  createBuffer(){const handle={};held.add(handle);return handle;},
  deleteBuffer(handle){assert(held.delete(handle));},
  bindBuffer:noop,
  bufferData(target,array){bytes+=array.byteLength;},
  bufferSubData(target,start,array,offset,count){bytes+=count*array.BYTES_PER_ELEMENT;}
 };
 const gpu=objects(gl,{get:(m,geo)=>geo,update:noop},attributes(gl,{isWebGL2:true}),{render:{frame:0}});
 g.qp=new URLSearchParams(enabled?'':'instanceViews=off');g.VerveSite={};
 load('streets/verve/shells');
 const pass=g.VerveShells,mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),6);
 for(let i=0;i<6;i++){
  mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(i*10,0,0));
  mesh.setColorAt(i,new T.Color(i/6,0,0));
 }
 pass.register(mesh,Array.from({length:6},()=>({})));
 const a=mesh.instanceMatrix,c=mesh.instanceColor,add=mesh.addEventListener,has=mesh.hasEventListener;
 gpu.update(mesh); // As in the preview warmup, the live buffers exist already.
 function draw(eye,start,count,expected){
  const revision=pass.revision(mesh);
  bytes=0;
  try{
   pass.select(eye);
   assert.equal(pass.revision(mesh),revision);
   assert.equal(mesh.count,count);
   assert.equal(mesh.instanceMatrix.array[12],start*10);
   assert.equal(mesh.instanceColor.array[0],Math.fround(start/6));
   gpu.update(mesh);gpu.update(mesh);
   assert.equal(bytes,expected);
   assert.equal(pass.report().bytes,expected);
   return mesh.instanceMatrix;
  }finally{
   pass.restore();
   assert.equal(mesh.instanceMatrix,a);assert.equal(mesh.instanceColor,c);
   assert.equal(mesh.count,6);assert.equal(pass.revision(mesh),revision);
   assert.equal(mesh.addEventListener,add);assert.equal(mesh.hasEventListener,has);
  }
 }
 const main=camera(0,0,4,0,0,-1),glass=camera(10,0,4,0,0,-1),road=camera(20,0,4,0,0,-1);
 const first=draw(main,0,1,76);
 draw(glass,1,1,76);draw(road,2,1,76);
 assert.equal(draw(main,0,1,enabled?0:76),first);
 if(enabled){
  assert.notEqual(first,a);assert.equal(held.size,8);
  c.needsUpdate=true;draw(main,0,1,12);
  mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,.1,0));a.needsUpdate=true;
  draw(main,0,1,64);
  main.position.x=30;main.updateMatrixWorld();
  draw(main,3,1,76); // Same number, different member.
  main.position.z=12;main.updateMatrixWorld();
  assert.notEqual(draw(main,2,3,4*76),first);
  assert.equal(held.size,8,'growth must release the previous pair');
  assert.throws(()=>{try{pass.select(glass);throw Error('draw failed');}finally{pass.restore();}},/draw failed/);
  assert.equal(mesh.instanceMatrix,a);assert.equal(mesh.instanceColor,c);assert.equal(mesh.count,6);
  assert.equal(a.version,1);assert.equal(c.version,1);
 }else{
  assert.equal(first,a);assert.equal(held.size,2);
 }
 if(disposeDuringDraw)pass.select(road);
 try{mesh.dispose();}finally{pass.restore();}
 assert.equal(mesh.instanceMatrix,a);assert.equal(mesh.instanceColor,c);
 assert.equal(held.size,0);assert.equal(pass.revision(mesh),undefined);
}
buffers(true);buffers(true,true);buffers(false);
console.log('r128 compact upload sizes, three eyes, range growth, rollback, disposal and comparison mode passed');
