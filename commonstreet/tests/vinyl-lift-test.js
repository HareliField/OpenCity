// Vinyl House only. Build the walkup floor plates and actual lift, leaving
// adjoining flats, walls and shop furnishings out of the physics exercise.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),noop=()=>{};
const load=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function walkup(review){
 const location={hostname:'localhost',search:review?'?vinyl=review':''};
 const ctx=vm.createContext({console,window:{},URLSearchParams,location,THREE,noop,assert,review});
 const run=js=>vm.runInContext(js,ctx);
 run(load('lib/cannon.js'));
 run(`
 const CANNON=window.CANNON,CV=CANNON.Vec3,V3=THREE.Vector3,W=1024,CELL=64,ROAD_SECTIONS={local:{parking:1}};
 const scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),STATIC=[],STREETS_PHYS={bodies:new Map()};
 const PH={w:new CANNON.World(),mat:{},ground:new CANNON.Body()},PHYS_GROUP={world:1};
 const HARBOR={basin:{x0:1024,x1:1094,z0:128,z1:196,bed:-1}};
 const player={car:null},toast=noop,rayWorld=()=>1,lerp=(a,b,t)=>a+(b-a)*t,clamp=THREE.MathUtils.clamp;
 const material=()=>new THREE.MeshStandardMaterial();
 const MAT={metal:material(),darkMetal:material(),stone:material()};
 const plainBox=noop,addGeo=noop,physBox=noop,finishPalmCorner=noop,cornerWall=noop,cornerMaterials=noop;
 const lotFace=()=>({width:38,depth:36}),lrect=()=>({x0:0,x1:1,z0:0,z1:1});
 const furnishCornerFlats=noop,furnishCornerShop=noop,shopLightingRoom=noop;
 `);
 for(const file of ['city-works','city-services','places/vinyl-lift'])run(load('js/'+file+'.js'));
 const game=load('js/game.js');run(game.slice(game.indexOf('function pushOut('),game.indexOf('function indexStatic(')));
 run(`
 worksModel=noop;
 CITY_WORKS.m={lamp:material(),panel:material(),enamel:material(),service:material()};
 buildCityWalkup({x0:968,x1:1016,z0:648,z1:696},CITY_WALKUPS['15,10']);
 installWorksPhysics();
 const lift=CITY_WORKS.lifts[0],r=lift.shaft,x=(r.x0+r.x1)/2,z=r.z1;
 const floors=CITY_WORKS.floors.filter(p=>worksInside(p,x,z-1));
 assert.equal(floors.length,review?0:1);
 assert.equal(lift.gates.length,review?32:8);
 assert.equal(lift.cabDoors.length,review?8:2);
 assert.equal(!!lift.syncPanels,review);
 `);
 if(!review)return;
 run(`
 const pos=new V3(x,.17,z-1),power=serviceSector(x,z),matrix=new THREE.Matrix4();
 const gates=scene.getObjectByName('Landing leaves'),doors=lift.cab.getObjectByName('Car leaves');
 const close=(a,b,t=1e-7)=>assert(Math.abs(a-b)<t,[a,b]);
 for(const g of lift.gates){
  const body=new CANNON.Body({mass:0});body.position.x=(g.box.x0+g.box.x1)/2;
  STREETS_PHYS.bodies.set(g.box,body);
 }
 function step(dt){
  updateWorksLift(lift,dt,pos);
  close(lift.y,lift.cab.position.y);close(lift.y,lift.body.position.y+.08);
  if(pos.z<z-.5)close(worksFloorAt(pos.x,pos.z,pos.y,0),lift.y);
  if(!lift.levels.includes(lift.y))assert.equal(lift.doors,0);
  for(const [i,leaf] of lift.cabDoors.entries()){
   const shape=lift.body.shapes[leaf.shape],offset=lift.body.shapeOffsets[leaf.shape];
   doors.getMatrixAt(i,matrix);
   close(matrix.elements[12],offset.x);close(matrix.elements[14],offset.z);
   close(shape.halfExtents.z,leaf.depth/2);
   assert(Math.abs(offset.x)+shape.halfExtents.x<1.455);
   assert(offset.z+shape.halfExtents.z<r.z1-lift.cab.position.z-.06);
  }
  for(const [i,g] of lift.gates.entries()){
   gates.getMatrixAt(i,matrix);
   const a=g.box,mid=(a.x0+a.x1)/2;
   close(matrix.elements[12],mid,.00005);close(matrix.elements[14],g.trackZ,.00005);
   close(STREETS_PHYS.bodies.get(a).position.x,mid);
   assert(a.x0>r.x0&&a.x1<r.x1&&a.z0>z-.0325&&a.z1<z+.053);
   if(g.k===0){
    const gap=g.y===lift.y?lift.doors*1.12:0;
    close(Math.abs(mid-x)-g.width/2,gap);
    if(gap===0)assert(pushOut({x,z},.36,a),'shaft not guarded');
   }
  }
 }
 function through(level){
  for(const lane of [-.65,0,.65])for(let j=-28;j<=28;j++){
   const p={x:x+lane,z:z+j*.025};
   assert(!STATIC.some(a=>a.y0<level+1.85&&a.h>level+.05&&pushOut({...p},.45,a)));
   close(worksFloorAt(p.x,p.z,level,0),level);
  }
 }
 function travel(index,hz){
  for(let k=0;k<hz*16;k++){
   step(k===7?.18:1/hz);
   if(lift.y===lift.levels[index]&&lift.doors===1)return;
  }
  assert.fail('lift did not arrive');
 }
 for(const hz of [24,30,60]){
  through(.17);
  const action=worksAction(pos);assert.equal(action.label,'LIFT · FLOOR 2');action.fn();
  step(.1);assert(lift.doors<1);
  pos.z=z-.11;
  for(let i=0;i<hz;i++)step(1/hz);
  close(lift.doors,1);close(lift.y,.17);
  pos.z=z-1;
  for(let i=0;i<hz*2;i++)step(1/hz);
  assert(lift.y>.17&&lift.y<4.25);
  power.power=false;const halted=lift.y;
  for(let i=0;i<hz;i++)step(1/hz);
  assert(lift.indicators.every(l=>l.material.emissiveIntensity===0));
  close(lift.y,halted);close(pos.y,halted);
  power.power=true;travel(1,hz);through(4.25);
  assert(lift.indicators[1].material.emissiveIntensity>1);
  for(const i of [2,0]){
   pos.set(r.x1-.33,lift.levels[i],z+.67);
   const call=worksAction(pos);assert.equal(call.label,'CALL LIFT');call.fn();
   travel(i,hz);through(lift.levels[i]);
  }
  pos.set(x,.17,z-1);
 }
 console.log('Vinyl House lift • four landings, two calls, threshold, power loss and return at 24/30/60 Hz');
 `);
}
walkup(false);
walkup(true);
