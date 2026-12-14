// Use r128's own per-pass frustum tests. No renderer or running district.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {pathToFileURL,fileURLToPath}=require('node:url');
const T=require('../lib/three.min.js'),V=T.Vector3,M=T.Matrix4;
const baseURI=pathToFileURL(path.resolve(__dirname,'..')+path.sep).href;
const read=url=>fs.readFileSync(fileURLToPath(new URL(url,baseURI)));
const scene=new T.Scene();
const ctx=vm.createContext({THREE:T,scene,window:{},document:{baseURI},console,navigator:{userAgent:'node'},
 URL,AbortController,Blob,TextDecoder,qp:new URLSearchParams('q=2&staff=trial'),weather:{hour:10},
 PoliceDepartment:{cases:[]},rayWorld:()=>1,QUALITY:{level:2},LOWSHADOW:false,VerveSite:{},power:true});
ctx.self=ctx;
const run=code=>vm.runInContext(code,ctx);
const load=file=>vm.runInContext(read(file+'.js').toString(),ctx,{filename:file});
load('lib/cannon');
run(`
 const CANNON=window.CANNON,V3=THREE.Vector3,PROPS={list:[],active:new Set()};
 const lin=hex=>new THREE.Color(hex).convertSRGBToLinear(),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const cityPowerAt=()=>power,groundY=()=>0;
`);
const core=read('js/core.js').toString();
run(core.slice(core.indexOf('function geometryWithBounds('),core.indexOf('function addGeo(')));
run(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
for(const file of ['vehicles/phys','buildings/access','buildings/building-construction','buildings/suite-interiors',
 'buildings/domestic-fittings','buildings/room-furniture','scenery/assemblies','scenery/street-furniture',
 'streets/verve/bounds','residents/resident-cast','residents/shop-shifts'])load('js/'+file);
run('physInit()');

function frustum(eye,aim,ortho=false){
 const c=ortho?new T.OrthographicCamera(-6,6,6,-6,.1,80):new T.PerspectiveCamera(40,1.2,.1,80);
 c.position.copy(eye);c.lookAt(aim);c.updateMatrixWorld();
 return new T.Frustum().setFromProjectionMatrix(new M().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
}
function passes(mesh,target){
 const eye=target.clone().add(new V(8,2,9));
 const away=frustum(eye,eye.clone().add(new V(1,0,0)));
 const other=frustum(eye,target),shadow=frustum(target.clone().add(new V(-4,20,-8)),target,true);
 assert(mesh.frustumCulled&&mesh.visible);
 assert(!away.intersectsObject(mesh)&&other.intersectsObject(mesh)&&shadow.intersectsObject(mesh));
 const world=mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
 const edge=new T.PerspectiveCamera(50,1.5,.01,100);
 edge.position.copy(world.center).add(new V(0,0,3*world.radius));
 edge.setViewOffset(1200,800,610,0,590,800);edge.updateMatrixWorld();
 const side=new T.Frustum().setFromProjectionMatrix(new M().multiplyMatrices(edge.projectionMatrix,edge.matrixWorldInverse));
 assert(!side.containsPoint(world.center)&&side.intersectsObject(mesh),'off-axis edge retains the silhouette');
 assert(mesh.visible,'the main eye never hides another pass');
}
const point=new V(),pose=new M();
function checkInstances(mesh){
 const g=mesh.geometry,p=g.attributes.position;
 assert(mesh.frustumCulled&&mesh.count>0);
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,pose);
  for(let k=0;k<p.count;k++)
   assert(g.boundingSphere.containsPoint(point.fromBufferAttribute(p,k).applyMatrix4(pose)),mesh.name);
 }
}
function furniture(){
 const svc=ctx.StreetFurniture,place=(x,z,angle)=>svc.furnish(ctx.RoomFurniture,'workstation',
  x,.17,z,angle,{dimensions:[1.56,1.15,.49],variant:0});
 const a=place(249,339,.6),b=place(251,341,-.46),eye=new V(250,1,340);
 const tick=(x=250,z=340)=>svc.tick(.3,x,z,.17);
 tick();
 assert.equal(a.visible,b.visible);assert.equal(a.visible.count,2);
 const initial=a.visible,body=a.body;
 assert(body&&a.rig&&a.powered);
 for(const m of initial.meshes){checkInstances(m);passes(m,eye);}
 ctx.power=false;tick();
 assert(!a.powered&&!initial.meshes[0].visible&&a.visible!==initial);
 assert.equal(a.body,body);
 for(const m of a.visible.meshes)checkInstances(m);
 ctx.power=true;tick();assert.equal(a.visible,initial);
 body.wakeUp();tick();assert(a.moved&&a.rig.root.visible&&!a.visible);
 tick();assert.equal(b.visible.count,1);
 for(const m of b.visible.meshes){checkInstances(m);passes(m,eye);}
 body.sleep();tick(450,800);assert(!b.visible&&!b.body);
 tick();assert(b.visible&&b.body);for(const m of b.visible.meshes)checkInstances(m);
 tick(450,800);
}
function fittings(){
 const src=new T.BoxGeometry(.63,1.5,.065),mat=new T.MeshStandardMaterial();
 const hinge=new M().makeTranslation(-.32,.81,.29);
 const template={dimensions:[1,1,1],primitives:[
  {geo:src,mat,local:new M().makeTranslation(0,.84,-.27)},
  {geo:src,mat,hinge,local:hinge.clone().multiply(new M().makeTranslation(.32,0,0))}]};
 const make=x=>({x,y:4,z:340,dims:[1.34,.82,.74],pitch:.24,roll:-.12,yaw:.71,leaf:{phase:0},tint:0x23adfb});
 const a=make(250),b=make(253),pool=run('BUILDING_FITTINGS');
 const fit=rows=>{pool.batches.length=0;for(const f of rows)f.leaf.draw=null;
  ctx.refreshFittingBatches('flat-refrigerator',rows,template);return pool.batches;};
 const [back,door]=fit([a,b]);
 assert.notEqual(back.geometry,door.geometry);assert.notEqual(back.geometry,src);
 assert.equal(door.geometry.attributes.position,src.attributes.position);assert(!src.boundingSphere);
 assert(back.instanceColor&&door.castShadow&&door.receiveShadow);
 const version=back.instanceMatrix.version;
 for(let i=0;i<=100;i++){
  ctx.moveRefrigeratorDraw(a.leaf.draw[0],i/100);ctx.moveRefrigeratorDraw(b.leaf.draw[0],1-i/100);
  checkInstances(door);
 }
 checkInstances(back);passes(door,new V(251,5,340));
 fit([a,b]);assert.equal(back.instanceMatrix.version,version);
 fit([a]);assert.equal(back.instanceMatrix.version,version);
 assert(back.geometry.boundingSphere.radius<1,'retained prefix drops the old far instance');
 fit([b]);assert.equal(b.leaf.draw[0].batch,door);assert.equal(b.leaf.draw[0].i,0);
 checkInstances(back);checkInstances(door);assert(door.geometry.boundingSphere.radius<2);
 ctx.disposePartBatches(pool.batches);pool.pool.clear();
 ctx.VerveSite=null;
 const [plain]=fit([a]);assert.equal(plain.geometry,src);assert(!plain.frustumCulled);
 ctx.disposePartBatches(pool.batches);pool.pool.clear();ctx.VerveSite={};
}

// Real skinned poses including compressed cloth, page and fan tracks.
// Decode texture references only, as in the individual resident tests.
const bytes=url=>{const b=read(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
T.FileLoader.prototype.load=function(url,done,progress,fail){
 queueMicrotask(()=>{try{done(bytes(url));}catch(error){fail(error);}});
};
T.TextureLoader.prototype.load=function(url,done){const t=new T.Texture();queueMicrotask(()=>done(t));return t;};
ctx.fetch=async url=>({ok:true,arrayBuffer:async()=>bytes(url)});
for(const file of ['lib/GLTFLoader','js/residents/resident-assets','js/residents/suki'])load(file);
const additional=ctx.ShopShifts.records.some(r=>r.factory==='MavisYeo');
if(additional)load('js/residents/mavis');
async function workers(){
 const jobs=ctx.ShopShifts,cast=ctx.ResidentCast,rows=jobs.records.filter(r=>ctx[r.factory]);
 const people=JSON.parse(read('assets/residents/cast.json')).filter(p=>rows.some(row=>p.personId===row.id));
 cast.prepare(people,baseURI);
 const visitor=new V(244,.17,342);
 jobs.update(0,visitor);
 await Promise.all(rows.map(row=>row.live.actor.ready));
 jobs.update(0,visitor);
 assert.equal(jobs.roster().length,additional?2:1);
 assert(rows.some(row=>row.id==='AH-R0101'),'the studio worker is required');
 for(const row of rows){
  const {actor,body}=row.live,root=actor.root,meshes=[],states=new Set();
  root.traverse(mesh=>{if(mesh.isSkinnedMesh)meshes.push(mesh);});
  assert(meshes.length>=13);
  const center=root.position.clone().add(new V(0,.86,0));
  for(const m of meshes)passes(m,center);
  let peak=0;
  for(let i=0;i<=12*30;i++){
   const angle=row.yaw+(i<120?-1.12:1.15),near=i<32||i>=150&&i<191;
   visitor.set(row.x+Math.sin(angle)*(near?2:5),row.y,row.z+Math.cos(angle)*(near?2:5));
   if(i===220&&row.reacts)jobs.disturb(row.x+1,row.y+1,row.z);
   jobs.update(1/30,visitor);states.add(actor.activity);
   if(i%4)continue;
   root.updateMatrixWorld(true);
   for(const mesh of meshes){
    const g=mesh.geometry,p=g.attributes.position,morphs=g.morphAttributes.position;
    const sphere=g.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
    // Three r128's CPU boneTransform reads base positions. Feed a private
    // morphed position array to the same skinning function for facial poses.
    let model=mesh;
    if(morphs){
     assert(g.morphTargetsRelative);
     const pos=p.clone();
     for(let j=0;j<morphs.length;j++){
      const w=mesh.morphTargetInfluences[j],d=morphs[j].array;
      for(let k=0;k<d.length;k++)pos.array[k]+=w*d[k];
     }
     model=Object.create(mesh);
     model.geometry={attributes:{...g.attributes,position:pos}};
    }
    for(let k=0;k<p.count;k++){
     model.boneTransform(k,point).applyMatrix4(mesh.matrixWorld);
     peak=Math.max(peak,point.distanceTo(sphere.center));
     assert(sphere.containsPoint(point),mesh.name);
    }
   }
  }
  assert(states.has(row.reacts?'turn':'offer'));
  if(row.reacts)assert(states.has('startle'));
  assert.equal(cast.active(row.id),row.live);assert.equal(row.live.body,body);
  console.log(row.name,meshes.length,'meshes, sampled reach',peak.toFixed(3),'m');
 }
 jobs.update(.1,new V(400,.17,400));
 assert.equal(jobs.roster().length,0);assert.equal(jobs.solids.length,0);
 assert.equal(ctx.ResidentAssets.resourceCount(),0);
}
furniture();fittings();
workers().then(()=>console.log('Verve High bounds, independent views, movement and streaming passed.'))
 .catch(error=>{console.error(error);process.exitCode=1;});
