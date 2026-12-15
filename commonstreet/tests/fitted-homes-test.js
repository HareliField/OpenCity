// Loopback study. Load the live placement functions, construction, reach ray,
// three-light budget and chair bodies. Leave unrelated shop operations out.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const load=id=>read('js/'+id+'.js');
const location={hostname:'elsewhere',search:'?home=review'};
const ctx=vm.createContext({THREE,assert,console,performance,window:{},location,URLSearchParams});
const run=(code,filename)=>vm.runInContext(code,ctx,{filename});
function section(id,a,b){const src=load(id);run(src.slice(src.indexOf(a),src.indexOf(b)),id);}
run(read('lib/cannon.js'));run('const CANNON=window.CANNON');
section('core','const clamp=','const isMobile=');
section('core','function mergeGeos(','function flushBuckets(');
section('world','function setAttrs(','function plainBox(');
section('world','const SIDEANG=','const PASTEL=');
section('game','function traceBox(','const los=');
section('game','function blockOf(','function groundY(');
for(const id of ['vehicles/phys','scenery/assemblies','scenery/street-furniture','buildings/access','streets/street-plan','city-works',
 'city-services','buildings/interiors','buildings/building-construction','buildings/suite-interiors',
 'buildings/domestic-fittings','buildings/room-furniture','buildings/cottage-fittings'])run(load(id),id);
section('places/palm-corner','function cornerFlatWall(','function finishPalmCorner(');
run(load('buildings/glazing'));
run(load('buildings/shop-architecture'));
const review=load('buildings/fitted-homes');
run(review);assert.equal(ctx.FittedHomes,null);
location.hostname='127.0.0.1';location.search='';run(review);assert.equal(ctx.FittedHomes,null);
location.search='?home=review';run(review);
run(`
 const scene=new THREE.Scene(),blocks=[],traceCove=()=>1,toast=()=>{},PROPS={list:[],active:new Set()};
 const STATIC=[];
 const material=new THREE.MeshStandardMaterial(),MAT={fac:{},darkMetal:material,metal:material,trim:material,roof:material};
 const lin=c=>new THREE.Color(c).convertSRGBToLinear(),QUALITY={level:2},LOWSHADOW=false;
 for(const id of ['glass','wood','plaster','wallTile','tile','ceiling','darkWood'])INTERIORS.materials[id]=material.clone();
 INTERIORS.lights=[0,1,2].map(()=>new THREE.PointLight(0xffffff,0,10,2));
 function block(j){
  return blocks[15*N+j]={i:15,j,x0:968,x1:1016,z0:j*64+8,z1:j*64+56,bld:[],residual:[],dist:'beach'};
 }
 physInit();
 const cape=block(12),shore=block(10);
 // Fourth lot in the southeast beach block at the current world seed.
 const rect={x0:988.716636,x1:1011.7237985,z0:804.234596,z1:819.596287};
 const building=createStoreys(cape,rect,.15,4.4,[{mat:material,rect,h:17.2,style:4,bay:3.2,fh:3.2}]);
 facadeBox(material,rect.x0,rect.x1,4.4,17.2,rect.z0,rect.z1,{style:4,fh:3.2,bay:3.2,seed:.2,block:cape});
 planUpperRooms(cape);
 finishBuildingProxies(true);
 const level=building.levels[4],unit=level.rooms[1];
 assert.equal(level.fittings.filter(f=>f.id==='apartment-bed').length,1);
 assert.equal(level.fittings.filter(f=>f.id==='bedside-lamp').length,1);
 assert.equal(level.fittings.filter(f=>f.id==='apartment-galley').length,2);
 assert.equal(level.fittings.filter(f=>f.id==='flat-refrigerator').length,2);
 assert.equal(building.levels[3].fittings.filter(f=>f.id==='bedside-lamp').length,2);
 const placed=[];
 function cornerMaterials(){return {blanket:[]};}
 function plainBox(){}
 worksFurniture=(B,id,...args)=>placed.push({id,args});
 worksModel=()=>{};
 function buildBasin(){}
 function installCistern(){}
 furnishCornerFlats(shore,worksRect(972.5,1010.75,654,690),4.25,1);
 assert.equal(placed.filter(p=>p.id==='reading-table').length,2);
 assert.equal(placed.filter(p=>p.id==='seat').length,2);
 assert.equal(placed.filter(p=>p.id==='bookcase').length,3);
 const homes=FittedHomes.homes;
 assert.equal(homes.length,2);
 const [a,b]=homes,stand=a.items.find(i=>i.light);
 const near=(x,y,eps=.0001)=>assert(Math.abs(x-y)<eps,x+' expected '+y);
 near(stand.x,1008.624,.001);near(stand.z,818.756,.001);
 const gap=(x,z,q)=>Math.hypot(x-clamp(x,q.x0,q.x1),z-clamp(z,q.z0,q.z1));
 function walk(boxes,points){
  let closest=Infinity;
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],steps=Math.ceil(50*Math.hypot(x-u,z-v));
   for(let n=0;n<=steps;n++)for(const q of boxes){
    const xx=lerp(x,u,n/steps),zz=lerp(z,v,n/steps),d=gap(xx,zz,q);
    closest=Math.min(d,closest);
    if(d<.36)assert.fail(JSON.stringify({xx,zz,d,q}));
   }
  }
  return closest;
 }
 const capeFurniture=storeyParts(level).filter(q=>q.role!=='trim'&&q.role!=='floor'&&q.y0<15.74&&q.h>14.1);
 for(const f of level.fittings)if(f.assembly)capeFurniture.push(f);
 const route=walk(capeFurniture,[[unit.doorV,unit.partition+.73],[1006,815.7],[1008.35,817.14],
  [1008.35,818.09],[1008.35,817.14],[1008.35,816.4],[1011.12,816.4],[1011.12,818.86],[1009.4,818.86]]);
 for(const door of [unit.door,unit.bath.door,...ACCESS.doors.filter(d=>d.base===4.25)]){
  for(let i=0;i<=32;i++){
   const pose=doorwayPose(door,i/32);
   for(const q of door.base>13?a.solids:b.solids)for(let k=-16;k<=16;k++){
    const x=pose.x+Math.cos(pose.yaw)*door.w*k/32,z=pose.z-Math.sin(pose.yaw)*door.w*k/32;
    assert(gap(x,z,q)>door.thickness*.5);
   }
  }
 }
 const nearLight=(f)=>INTERIORS.lights.find(q=>q.intensity&&Math.abs(q.position.x-f.light.x)<.001&&Math.abs(q.position.z-f.light.z)<.001);
 const feed=serviceSector(1008,818);
 const buildShader=mat=>{
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  mat.onBeforeCompile(shader);return shader;
 };
 const receiver=p=>!!p.mat&&buildShader(p.mat).uniforms.bedsideBulb===level.bedside.source;
 const receivers=storeyParts(level).filter(receiver);
 assert(receivers.length>1&&receivers.some(p=>p.h<14.01));
 assert(receivers.some(p=>p.z0>819.3&&p.h>14.7));
 assert(receivers.every(p=>p.role==='trim'&&p.z0>unit.partition-.001&&p.z1<rect.z1-.19&&p.h<level.h));
 assert(!storeyParts(building.levels[3]).some(receiver));
 assert(!INTERIORS.emitters.includes(stand.light));
 releaseStoreyParts(level);
 assert.equal(storeyParts(level).filter(receiver).length,receivers.length);
 let triangles=0,draws=0;
 for(const home of homes)for(const f of home.items){
  if(!f.light)continue;
  const {x,y,z}=f.target,pos=new V3(home===a?1008.35:x,home.y,z-(f.task?.705:.575));
  const tick=()=>updateInteriors(.31,x,z,home.y);
  tick();
  const check=()=>{
   const on=f.on&&feed.power,actual=nearLight(f);
   if(home===a){
    assert(!actual,'room-local light must never enter the scene point lights');
    const s=buildShader(f.mesh.material);
    assert.equal(s.uniforms.bedsideBulb,level.bedside.source);
    assert.equal(s.uniforms.bedsideBulb.value.w>0,on);
    assert.equal(buildShader(f.rocker.material).uniforms.bedsideBulb,level.bedside.source);
    assert(s.fragmentShader.includes('RE_Direct(readingLight'));
    assert(buildShader(f.diffuser.material).fragmentShader.includes('ringDistance'));
    assert.equal(f.diffuser.material.emissiveMap,f.diffuser.material.map);
   }else assert.equal(!!actual,on);
   assert.equal(f.diffuser.material.emissiveIntensity>0,on);
   assert.equal(f.rocker.rotation.x<0,f.on);
   if(on&&home!==a){near(actual.position.y,f.light.y);near(actual.distance,f.light.reach);assert.equal(actual.decay,2);}
  };
  check();
  if(home===a){
   // Walk down a floor and to the street, keeping the lit room in view.
   for(const [x,y,z] of [[1007,10.8,818],[1022,.15,827],[1006,14,813]]){
    updateInteriors(.31,x,z,y);check();
   }
   tick();
  }
  assert.equal(FittedHomes.interaction(new V3(x,home.y+3,z-.51)),null);
  assert.equal(FittedHomes.interaction(new V3(x,home.y,z-1)),null);
  assert.equal(FittedHomes.interaction(new V3(x,home.y,z+.45)),null);
  const wall={x0:x-.46,x1:x+.46,z0:z-.343,z1:z-.332,y0:home.y,h:home.y+2};
  const B=blockOf(x,z);B.bld.push(wall);assert.equal(FittedHomes.interaction(pos),null);B.bld.pop();
  const use=()=>{const act=suiteFixtureAction(pos);assert(act,'switch at '+JSON.stringify(pos));assert.match(act.label,/LAMP/);act.fn();tick();check();};
  if(!f.on)use();
  use();assert.equal(f.on,false);
  const shade=f.diffuser;
  updateInteriors(.31,900,100,0);assert(!f.group.parent);tick();assert.equal(f.diffuser,shade);check();
  use();feed.power=false;tick();check();assert.equal(f.on,true);
  feed.power=true;tick();check();feed.power=false;use();feed.power=true;tick();check();assert(!f.on);
  use();
  console.log(home.personId,f.id,'approach',pos.toArray().map(v=>+v.toFixed(3)));
 }
 for(const home of homes)for(const f of home.items){
  FittedHomes.refresh(f.x,f.y,f.z);
  f.group.traverse(n=>{
   if(!n.isMesh)return;
   draws++;triangles+=n.geometry.index.count/3;
   for(const a of Object.values(n.geometry.attributes))assert(a.array.every(Number.isFinite));
  });
 }
 const sector=cape.proxies[0].sector,fa=sector.mesh.geometry.attributes;
 const originalPos=fa.position.array.slice(),originalUV=fa.uv.array.slice();
 const transition=(x,z)=>constructionMeshes(x,z);
 const faceHeight=()=>Math.max(...Array.from({length:fa.position.count},(_,i)=>fa.position.getY(i)));
 transition(1054.52,838.79);
 const count=level.lookoutMeshes.reduce((n,m)=>n+m.count*m.geometry.index.count/3,0);
 assert(count<7000);near(faceHeight(),14);assert(!cape.partMeshes);
 const pane=level.parts.find(p=>p.paneKey==='pane4E4a');
 assert(pane&&!pane.sash&&pane.draw.batch.visible);
 near(pane.x1-pane.x0,.012);
 const oldCorner=level.lookoutMeshes;
 transition(1019,818);assert(cape.partMeshes&&!level.lookoutMeshes);
 assert(oldCorner.every(mesh=>!mesh.parent));
 assert(cape.proxies[0].hidden);
 const sight=new V3(1009.32,14.024,817.45);
 Glazing.step(sight);
 let eyes=Glazing.reflectors.filter(q=>q.normal.x===-1);
 assert(eyes.length);for(const panel of eyes)near(panel.center.x,rect.x1-.114);
 Glazing.step(new V3(1013.5,14.024,817.45));
 eyes=Glazing.reflectors.filter(q=>q.normal.x===1);
 assert(eyes.length);for(const panel of eyes)near(panel.center.x,rect.x1-.048);
 const transparent=buildShader(CONSTRUCTION.nearPane);
 assert(transparent.fragmentShader.includes('texture2D(shopMirror'));
 assert.equal(transparent.uniforms.bedsideBulb,undefined);
 const sliding=level.parts.find(p=>p.paneKey==='pane4S3a');assert(sliding.sash);
 level.modified.set(sliding.sash.key,1);
 transition(1057,838.8);assert(!cape.partMeshes&&level.lookoutMeshes);
 assert(!cape.proxies[0].hidden);
 const moved=level.parts.find(p=>p.paneKey===sliding.paneKey);
 near(moved.x0,sliding.origin+sliding.sash.travel);
 transition(920,600);assert(!level.lookoutMeshes);
 assert.deepEqual(fa.position.array,originalPos);assert.deepEqual(fa.uv.array,originalUV);
 console.log('Cove intermediate level',count,'triangles; window grid, pane state and original proxy restored');
 const chair=b.chair;
 const shoreRoute=[...b.solids,...b.loose.map(site=>{
  const [w,,d]=site.source.items[site.t].size;
  return {x0:site.x-w/2,x1:site.x+w/2,z0:site.z-d/2,z1:site.z+d/2};
 })];
 for(const pull of [0,.50]){
  const x=chair.x,z=chair.z-pull;
  walk([...shoreRoute,{x0:x-.231,x1:x+.231,z0:z-.233,z1:z+.233}],
   [[994.81,674.5],[994.81,686.9],[998,686.9],[1006.3,686.9],[1006.65,688.2],
    [1006.3,686.9],[1006.3,685.94],[1009.35,685.94],[1009.35,688.8]]);
  near(.718-.459,.259);
 }
 physBox(999,1003,b.y-.25,b.y,682,687);
 physBox(chair.x-3,chair.x+3,b.y-.25,b.y,chair.z-3,chair.z+3);
 for(const q of b.solids)physBox(q.x0,q.x1,q.y0,q.h,q.z0,q.z1);
 for(const hz of [24,30,60]){
  StreetFurniture.tick(.5,chair.x,chair.z,b.y);
  assert(chair.body);near(chair.body.mass,5.6);chair.body.wakeUp();
  for(let step=0;step<2*hz;step++){const dt=step===5?.09:1/hz;physStep(dt);StreetFurniture.tick(dt,chair.x,chair.z,b.y);}
  near(chair.renderPosition.y,b.y,.01);
  StreetFurniture.tick(.5,900,100,0);assert(!chair.body);
 }
 console.log('Cove route min gap',route,'Both homes fixed close geometry',triangles,'triangles',draws,'draws');
`);
