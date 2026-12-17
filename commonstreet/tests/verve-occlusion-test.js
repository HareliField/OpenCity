// One real shop at a time. Build the city version including its detached
// doors and chairs. Keep rendering, physics, checkout and stock delivery idle.
const assert=require('node:assert/strict'),path=require('node:path');
const T=require('../lib/three.min.js'),fs=require('node:fs'),vm=require('node:vm'),noop=()=>{};
const document={createElement:()=>({getContext:()=>({
 save:noop,restore:noop,translate:noop,moveTo:noop,bezierCurveTo:noop,
 fillRect:noop,clearRect:noop,beginPath:noop,lineTo:noop,stroke:noop,fillText:noop})})};
const scene=new T.Scene(),ctx=vm.createContext({THREE:T,console,document,QUALITY:{level:2},VerveSite:{},scene,
 weatherCeilings:[],registerLooseFixture:noop,placeCityMachine:noop,bindCityMachine:noop,cornerCounterSale:noop,worksPanel:noop,
 V3:T.Vector3,lin:c=>new T.Color(c).convertSRGBToLinear(),clamp:T.MathUtils.clamp,lerp:T.MathUtils.lerp,
 MAT:{darkMetal:new T.MeshStandardMaterial()},CELL:64,N:16,SW:4,W:1024,blocks:[],_v:new T.Vector3()});
const read=f=>fs.readFileSync(path.join(__dirname,'../js/'+f+'.js'),'utf8');
const load=f=>vm.runInContext(read(f),ctx,{filename:f});
function region(f,a,b){const s=read(f);vm.runInContext(s.slice(s.indexOf(a),s.indexOf(b)),ctx);}
region('world','const SIDEANG=','const PASTEL=');
region('core','function geometryWithBounds(','function addGeo(');
for(const f of ['city-view','buildings/shop-geometry','buildings/interiors','buildings/access','buildings/shop-architecture',
 'buildings/building-construction','buildings/glazing','streets/verve/parcel-plan','streets/verve/occlusion'])load(f);
vm.runInContext('INTERIORS.materials.glass=shopGlazing();INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight())',ctx);
const mod=ctx.VerveOcclusion;
ctx.qp=new URLSearchParams('bays=off');
load('streets/verve/occlusion');
const original=ctx.VerveOcclusion;
delete ctx.qp;
ctx.VerveOcclusion=mod;
const shops=[['studio','verve-studio','VerveStudio'],['deli','ferris-market','FerrisMarket'],['tailor','juniper-tailor','JuniperTailor'],['cafe','mare-coffee','MareCoffee']];
function build([id,script,global]){
 load('buildings/'+script);
 const p=ctx.VerveParcels.parcels.find(q=>q.id===id);
 const z=(p.rect.z0+p.rect.z1)/2,w=p.rect.z1-p.rect.z0;
 const west=p.side==='W',b={i:west?3:4,j:5,x0:west?200:264,x1:west?248:312,z0:328,z1:376,bld:[]};
 ctx.blocks[b.i*16+b.j]=b;
 const M=new T.Matrix4().makeRotationY(west?Math.PI/2:-Math.PI/2).setPosition(west?p.rect.x1:p.rect.x0,0,z);
 const root=ctx[global].place(b,M,-w/2,w/2,6.65);
 scene.updateMatrixWorld(true);
 return root;
}
function camera(z,d,x=253.64,dx=0){
 const c=new T.PerspectiveCamera(58,1398/1181,.12,2600);
 c.position.set(x,1.7,z);c.lookAt(x+dx,1.7,z+d);c.updateMatrixWorld();return c;
}
const frustum=c=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
const v=new T.Vector3(),hit=new T.Vector3(),ray=new T.Ray();
function panels(meshes,view){
 const pairs=[];
 for(const m of meshes){
  const {geometry:g,material:a}=m;
  if(!m.visible||a.transparent||a.alphaTest||!a.depthWrite||a.side===T.BackSide||
   g.drawRange.count<g.index.count||!view.intersectsObject(m))continue;
  for(let i=0;i+5<g.index.count;i+=6){
   const vertices=[];
   for(let k=0;k<6;k++)vertices.push(new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i+k)).applyMatrix4(m.matrixWorld));
   if(vertices.some(v=>view.planes[4].distanceToPoint(v)<=0||view.planes[5].distanceToPoint(v)<=0))continue;
   const [p,q,r]=vertices;
   if(new T.Triangle(p,q,r).getArea()>.2)pairs.push([...vertices,a.side===T.FrontSide]);
  }
 }
 return pairs;
}
// Independent world-space check. Project all eight corners through the
// original triangles, requiring the same pair to block the entire box.
function covered(box,c,pairs){
 return pairs.some(([a,b,d,e,f,g,front])=>{
  for(let k=0;k<8;k++){
   v.set((k&1?box.max:box.min).x,(k&2?box.max:box.min).y,(k&4?box.max:box.min).z);
   const length=v.distanceTo(c.position);
   ray.set(c.position,v.sub(c.position).normalize());
   if(!(ray.intersectTriangle(a,b,d,front,hit)||ray.intersectTriangle(e,f,g,front,hit))||
    hit.distanceTo(c.position)>=length-.01)return false;
  }
  return true;
 });
}
const box=new T.Box3();
function audit(shell,c,standardSun=false,pass=mod){
 const view=frustum(c),pairs=panels(shell,view),all=[];
 scene.traverseVisible(m=>{
  if(!m.isMesh||!m.layers.test(c.layers)||!m.material.visible)return;
  all.push({m,g:m.geometry,inView:view.intersectsObject(m),range:{...m.geometry.drawRange}});
 });
 let calls=0,triangles=0;
 try{
  pass.select(scene,c,standardSun);
  for(const {m,g,inView} of all){
   if(standardSun&&m.castShadow)assert(m.visible&&m.geometry===g,'missing fallback caster');
   if(!inView||m.visible&&m.geometry===g)continue;
   const range=m.geometry.drawRange,start=m.visible?range.start:0,end=m.visible?start+range.count:0;
   if(m.visible){
    assert.equal(m.geometry.attributes.position,g.attributes.position);
    assert.equal(m.geometry.boundingSphere,g.boundingSphere);
    assert.equal(start%3,0);assert.equal(end%3,0);
   }else calls++;
   let next=start;
   for(let i=0;i<g.index.count;i+=384){
    const hi=Math.min(g.index.count,i+384);
    if(next<end&&g.index.getX(i)===m.geometry.index.getX(next)){
     for(let j=i;j<hi;j++)assert.equal(g.index.getX(j),m.geometry.index.getX(next++));
     continue;
    }
    triangles+=(hi-i)/3;
    box.makeEmpty();
    for(let j=i;j<hi;j++)box.expandByPoint(v.fromBufferAttribute(g.attributes.position,g.index.getX(j)));
    box.applyMatrix4(m.matrixWorld);
    assert(!view.intersectsBox(box)||covered(box,c,pairs),m.name+' missing at '+i);
   }
   assert.equal(next,end);
  }
 }finally{pass.restore();}
 for(const {m,g,range} of all){
  assert(m.visible);assert.equal(m.geometry,g);assert.deepEqual(g.drawRange,range);
 }
 return {calls,triangles};
}
for(const shop of shops){
 const room=build(shop),walls=room.children[0].children;
 const c=camera(375,-1),south=camera(329.9,1),a=audit(walls,c),b=audit(walls,south),mid=audit(walls,camera(349,1));
 const gain=a.triangles+b.triangles-audit(walls,c,false,original).triangles-audit(walls,south,false,original).triangles;
 console.log(shop[0],{north:a,south:b,mid,gain});
 assert(a.triangles>10000);
 if(shop[0]==='tailor'){
  assert(b.calls>=1&&gain>30000);
  const snapshots=[];
  try{
   mod.select(scene,south);
   room.traverseVisible(m=>{
    const index=m.geometry?.index;
    if(index?.usage===T.DynamicDrawUsage)snapshots.push({m,index,version:index.version});
   });
  }finally{mod.restore();}
  assert(snapshots.length>0);
  try{
   mod.select(scene,south);
   for(const {m,index,version} of snapshots){
    assert.equal(index,m.geometry.index);assert.equal(index.version,version);
   }
  }finally{mod.restore();}
 }
 if(shop[0]==='cafe')assert(mid.calls>=5&&mid.triangles>50000);
 vm.runInContext('INTERIORS.lights[0].intensity=2',ctx);
 ctx[shop[2]].setPower(room,false);
 assert.deepEqual(audit(walls,c),a);
 audit(walls,c,true);
 scene.clear();
}
// Leave a real gap between two wall sections. A moving prop, an edge
// case and transparent material use the same opening as the player.
const room=new T.Group(),shell=new T.Group(),contents=new T.Group();
room.add(shell,contents);scene.add(room);
vm.runInContext('SHOP_ROOMS',ctx).push({verve:room});
const material=new T.MeshStandardMaterial();
const glass=new T.MeshStandardMaterial({transparent:true,opacity:.4,depthWrite:false});
function cube(parent,x,z,w=.18,h=.18,depth=.18,mat=material){
 const g=new T.BoxGeometry(w,h,depth).translate(x,1.7,z).clone();
 g.clearGroups();g.computeBoundingSphere();
 const m=new T.Mesh(g,mat);parent.add(m);return m;
}
const left=cube(shell,-1.75,0,2.5,3,.2),right=cube(shell,1.75,0,2.5,3,.2);
const table=cube(contents,-1.8,-1.5),lamp=cube(contents,1.8,-1.5,.2,.3,.2,glass);
const edge=cube(contents,-.66,-1.5),door=cube(contents,0,-1.5);
const nearWall=cube(contents,-1.8,-.016),off=cube(contents,-1.8,-1.5);
table.castShadow=true;off.visible=false;
const rig=new T.SkinnedMesh(table.geometry,material);
const instances=new T.InstancedMesh(table.geometry,material,1);
const chair=new T.Group(),seat=cube(chair,0,0);
chair.position.set(-1.8,0,-1.5);scene.add(chair);room.userData.chairs=[chair];
contents.add(rig,instances);
const street=camera(5,-1,0);
function check(c,tableSeen,lampSeen=tableSeen,shadow=false){
 scene.updateMatrixWorld(true);
 try{
  mod.select(scene,c,shadow);
  assert.equal(table.visible,tableSeen);
  assert.equal(lamp.visible,lampSeen);
  assert(rig.visible&&instances.visible&&!off.visible&&left.visible&&right.visible);
  assert(door.visible&&edge.visible);assert.equal(nearWall.visible,frustum(c).intersectsObject(nearWall));
 }finally{mod.restore();}
 assert(table.visible&&lamp.visible&&seat.visible&&!off.visible);
}
check(street,false);check(street,true,false,true);
material.transparent=true;check(street,true);material.transparent=false;
material.alphaTest=.1;check(street,true);material.alphaTest=0;
left.layers.set(2);check(street,true,false);left.layers.set(0);
left.geometry.setDrawRange(0,6);check(street,true,false);left.geometry.setDrawRange(0,Infinity);
shell.visible=false;check(street,true);shell.visible=true;
try{mod.select(scene,camera(-.25,-1,-1.8));assert(table.visible&&seat.visible);}finally{mod.restore();}
ctx.QUALITY.level=1;check(street,true);ctx.QUALITY.level=2;
ctx.VerveSite=null;check(street,true);ctx.VerveSite={};
const eye=camera(5,-1,0);
eye.setViewOffset(1400,1180,35,50,1330,1080);
check(eye,false);
// Use the game's oblique near-plane projection. A mirror just behind
// the wall clips the wall away while the furnishings still render.
const core=read('core'),a=core.indexOf('_rp.setFromNormalAndCoplanarPoint'),b=core.indexOf('rc.layers.mask',a);
assert(a>0&&b>a);
Object.assign(ctx,{rc:eye,normal:new T.Vector3(.015,0,-1).normalize(),point:new T.Vector3(0,0,-.28),
 _rp:new T.Plane(),_rc:new T.Vector4(),_rq:new T.Vector4()});
const clip='{'+core.slice(a,b)+'}';
vm.runInContext(clip,ctx);
check(eye,true);
assert.throws(()=>{
 try{
  mod.select(scene,street);
  assert(!seat.visible&&!table.visible);
  throw Error('interrupted');
 }finally{mod.restore();}
},/interrupted/);
assert(seat.visible&&table.visible);
chair.position.x=0;scene.updateMatrixWorld(true);
try{mod.select(scene,street);assert(seat.visible);}finally{mod.restore();}
console.log('Verified room openings, oblique clip, layers, moving props, caster fallback and recovery');

// Exercise the real CityView wall batches and Wash House stock. Decode
// the cabinet and rotating drum with the shipped loader, skipping bitmaps.
scene.clear();
vm.runInContext('SHOP_ROOMS.length=0',ctx);
Object.assign(ctx,{worksModel:noop,performance,URL,Blob,TextDecoder,ArrayBuffer,
 fetch:async file=>({ok:true,json:()=>JSON.parse(fs.readFileSync(path.join(__dirname,'..',file)))}),
 navigator:{userAgent:'node'},cityPowerAt:()=>true,pressureAtFixture:()=>1});
ctx.self=ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../lib/GLTFLoader.js'),'utf8'),ctx);
T.FileLoader.prototype.load=function(file,done){
 const bytes=fs.readFileSync(path.join(__dirname,'..',file));
 queueMicrotask(()=>done(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)));
};
T.TextureLoader.prototype.load=function(file,done){
 const texture=new T.Texture();queueMicrotask(()=>done?.(texture));return texture;
};
region('world','const TLD=', '/* ---- facade shader');
region('world','function plainBox(','/* ---- sign atlas');
region('streets/streets','const RETAIL=', 'function initStreetMaterials');
vm.runInContext(read('core').slice(read('core').indexOf('const buckets=')),ctx);
for(const file of ['places/wash-house','buildings/atlas-desk','scenery/scenery-library','scenery/city-fixtures'])load(file);
vm.runInContext(`
 INTERIORS.lights=[];
 initInteriors();
 const west={i:3,j:5,x0:200,x1:248,z0:328,z1:376,bld:[]},M=sideFrame(west,'E');
 for(const [row,u0,u1] of [[RETAIL.laundry,-21.5,-9.1],[RETAIL.books,2.95,11.1]]){
  const mid=(u0+u1)/2;
  buildInterior({block:west,M,u0,u1,row,depth:6.65,door0:mid-.645,door1:mid+.645});
 }
 flushBuckets();CityView.indexCity(mergeGeos);CityView.collect(new V3(253,1,347),2);
`,ctx);
async function auditFixtures(){
 const fixtures=vm.runInContext('INTERIORS.fixtures',ctx);
 const template=await ctx.requestScenery('laundry-machine');
 for(const f of fixtures)if(f.id==='laundry-machine'){
  f.model=ctx.modelInstance(template,f.dims);
  ctx.shadeFixture(f.model,f.x,.172,f.z);
  ctx.bindCityMachine(f.device,f.model);f.fallback.visible=false;f.node.add(f.model);
 }
 scene.updateMatrixWorld(true);
 const walls=vm.runInContext('[INTERIORS.materials.plaster,INTERIORS.materials.brick].flatMap(m=>Array.from(ROOM_LIGHT_MATERIALS.get(m).values()))',ctx);
 const shell=scene.children.filter(m=>walls.includes(m.material));
 assert.equal(shell.length,2);
 const road=camera(339,1),wash=camera(367.4,0,251,-1),books=camera(331,1,246);
 const baseline=audit(shell,road,false,original),a=audit(shell,road),b=audit(shell,books);
 // Reflection from the east storefront. Its clip plane leaves only
 // part of the opposite machine bank behind the return.
 const mirror=camera(329.9,1,272,-.79);
 Object.assign(ctx,{rc:mirror,normal:new T.Vector3(-1,0,0),point:new T.Vector3(267.94,1.7,346)});
 vm.runInContext(clip,ctx);
 const glass=audit(shell,mirror);
 console.log('Wash House and Paper & Pine',{baseline,road:a,books:b,glass});
 assert(glass.triangles>24000&&glass.triangles<34000);
 assert.equal(baseline.triangles,0);
 assert(a.triangles>54000&&b.triangles>78000);
 for(const c of [wash,camera(345,0,247,-1)])assert.equal(audit(shell,c).triangles,0);
 for(const [i,d] of vm.runInContext('CITY_MACHINES.washers',ctx).entries()){
  d.remaining=25;d.phase=i*.47;
 }
 ctx.updateCityMachines(.05,wash.position);scene.updateMatrixWorld(true);
 audit(shell,road);audit(shell,books,true);
 // With the actual wall absent or partially submitted, only off-frustum
 // parts can disappear. Both eyes must retain the complete bank.
 for(const m of shell)m.visible=false;
 const offscreen=audit(shell,road);
 assert(offscreen.triangles<500);
 for(const m of shell){
  m.visible=true;m.geometry.setDrawRange(0,6);
 }
 assert.deepEqual(audit(shell,road),offscreen);
}
auditFixtures().catch(e=>{console.error(e);process.exitCode=1;});
