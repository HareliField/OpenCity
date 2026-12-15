// Local elevated-street trial. Exercise the actual game streamer, wheels and mesh.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(dir,p),'utf8');
const THREE=require(dir+'/lib/three.min.js');
const context=vm.createContext({THREE,$:()=>({}),window:{},console,URLSearchParams,assert,location:{hostname:'127.0.0.1',search:'?road=review'}});
const run=src=>vm.runInContext(src,context);
run(read('lib/cannon.js'));
run(`
const CANNON=window.CANNON,V3=THREE.Vector3,CELL=64,N=16,W=N*CELL,HALF=8,ORIGINAL_GRID=8;
const clamp=(v,l,r)=>Math.max(l,Math.min(r,v)),lerp=(a,b,k)=>a+(b-a)*k;
const MAT={column:new THREE.MeshBasicMaterial()},QUALITY={level:2},places=[],STREET={steps:[]};
const blocks=Array.from({length:N*N},(_,k)=>{const i=Math.floor(k/N),j=k%N;
 return {i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,bld:[],residual:[]};});
const scene=new THREE.Scene(),STATIC=[],TREES=[],PALMS=[],LAMPS=[],PROPSPOTS=[];
const pbr=()=>new THREE.MeshBasicMaterial(),lin=n=>new THREE.Color(n);
const cyl=()=>{},makeWet=material=>material;
let triangles=0;
function addGeo(mat,g){
 assert(g.attributes.position.array.every(Number.isFinite));
 assert(g.attributes.normal.array.every(Number.isFinite));
 triangles+=g.index.count/3;
 g.dispose();
}
`);
for(const name of ['environment/weather','environment/weather-cover','vehicles/phys','vehicles/cargen','buildings/access','buildings/building-construction','streets/roads','streets/street-plan','streets/street-surface','game'])run(read('js/'+name+'.js'));
const review=read('js/streets/road-review.js');
for(const [hostname,search] of [['localhost',''],['example.com','?road=review'],['localhost','?road=1']]){
 const isolated=vm.createContext({location:{hostname,search},URLSearchParams});
 vm.runInContext(review,isolated);
 assert.equal(isolated.RoadReview,null);
}
run(review);
run(`
const weather=new CoastalWeather(70,10),weatherCover=new WeatherCoverMap();
// No building lots or coastline in this harness.
constructionMeshes=streamConstructionPhysics=syncDoorRegion=()=>{};
gardenRoofHeight=(a,b,c,d)=>d,storeyGroundAt=(a,b,c,d,e)=>e,truckFloorAt=(a,b,c,d)=>d,
 coveFloorAt=(a,b,c,d)=>d,worksFloorAt=(a,b,c,d)=>d,mosaicFloorAt=(a,b,c)=>c;
weather.wetness=weather.snowCover=0;
physInit();buildGradeRoads();indexStatic();cityTerrainReady=true;
assert(triangles<35000&&STATIC.length<1800);
const surfaces=scene.children.filter(m=>m.name==='Elevated road surface');
function visible(x,z,route){
 const mesh=surfaces[GRADE_ROADS.routes.indexOf(route)];
 const hit=new THREE.Raycaster(new V3(x,15,z),new V3(0,-1,0)).intersectObject(mesh)[0];
 return hit?.point.y;
}
function ray(x,y,z){
 const r=new CANNON.RaycastResult();
 PH.w.raycastClosest(new CV(x,y+.25,z),new CV(x,y-.4,z),{skipBackfaces:true,collisionFilterMask:PHYS_GROUP.world},r);
 assert(r.hasHit&&r.body.material===PH.mat.ground);
 return r.hitPointWorld.y;
}
`);
run(`
assert.equal(surfaces.length,2);
const CITY_WORKS={floors:[]},stampCoveRoof=()=>{};
const cover=buildWeatherCover();
let count=0,rails=0,error=0;
for(const route of GRADE_ROADS.routes){
 for(const s of route.sections){
  if(!s.hasRails)continue;
  const m=s.a.clone().lerp(s.b,.5);
  refreshPhysicalWorld(m.x,m.z);
  if(m.y>3)assert(Math.abs(cover.heightAt(m.x,m.z)-m.y)<.32);
  // Probe both sides of shared edges, plus the centre of each panel.
  for(const t of [.001,.5,.999])for(const u of [-.84,0,.84]){
   const p=s.a.clone().lerp(s.b,t).addScaledVector(s.side,u*s.half);
   const y=visible(p.x,p.z,route),physics=ray(p.x,p.y,p.z),walking=groundY(p.x,p.z,p.y);
   error=Math.max(error,Math.abs(y-physics),Math.abs(y-walking));
   count++;
  }
  for(const sign of [-1,1]){
   const p=m.clone().addScaledVector(s.side,sign*(s.half-.13)),r=.29;
   const n=collideGradeRails(p,r,m.y);
   assert(n&&sign*(s.side.x*n[0]+s.side.z*n[1])<-.99);
   const hit=new CANNON.RaycastResult();
   const v=new CV(p.x,m.y+.35,p.z);
   PH.w.raycastClosest(v,new CV(v.x+sign*s.side.x,v.y,v.z+sign*s.side.z),{skipBackfaces:true},hit);
   assert(hit.hasHit&&Math.abs(hit.distance-r)<.002,'rail pushout at '+[p.x,p.z,hit.distance]);
   if(m.y>2.4)assert.equal(collideGradeRails(p,r,0),null);
   rails++;
  }
 }
}
assert(count>1400&&error<.00001);
const low=STATIC.find(r=>r.asphalt&&r.y0>.45&&r.h<1.7);
const high=STATIC.find(r=>r.asphalt&&r.y0>4);
for(const deck of [low,high]){
 const {verts,center}=deck.convex;
 const p=center.clone();
 assert.equal(!!RoadReview.headroom(p,.29,0,deck),deck===low);
 assert.equal(RoadReview.headroom(center.clone(),.29,deck.h,deck),null);
 const outside=verts[0].clone().add(verts[1]).multiplyScalar(.5);
 const n=deck.convex.planes[2].normal;
 outside.addScaledVector(n,.31);
 assert.equal(RoadReview.headroom(outside,.29,0,deck),null);
}
refreshPhysicalWorld(50,50);
assert.equal(STREETS_PHYS.bodies.size,0);
console.log('Deck and walking samples',count,'wall contacts',rails,'worst error in metres',error);

function drive(route,hz,stall,speed=10){
 const axis=route.axis==='ew'?'x':'z',begin=axis==='x'?620:667,finish=axis==='x'?667:708;
 const lane=d=>route.sections.find(s=>s.b[axis]>d),start=lane(begin);
 const spec=CARSPEC.sport;
 const c={spec,type:'sport',driver:'player',h:Math.atan2(start.dx,start.dz),hp:spec.hp,max:spec.hp,
  vel:new V3(),pos:start.a.clone().addScaledVector(start.side,-start.half*.4),speed};
 refreshPhysicalWorld(c.pos.x,c.pos.z);
 PH.accumulator=0;
 physCarOn(c);
 let gap=0,load=Infinity;
 for(let k=0;k<8*hz&&c.pos[axis]<finish;k++){
  const dt=stall&&k===2*hz?.19:1/hz;
  const s=lane(c.pos[axis]+7),target=s.b.clone().addScaledVector(s.side,-s.half*.4).sub(c.pos);
  const steer=clamp((Math.atan2(target.x,target.z)-c.h)*1.9,-1,1);
  physCarControl(c,.09,steer,false);
  physStep(dt);physCarRead(c);refreshPhysicalWorld(c.pos.x,c.pos.z);
  assert(!PH.w.contacts.some(q=>q.bi===c.body||q.bj===c.body));
  if(k<hz*.6)continue;
  const axle=[0,0];
  for(const [index,w] of c.veh.wheelInfos.entries()){
   c.veh.updateWheelTransform(index);
   const p=w.worldTransform.position;
   assert(w.raycastResult.body&&Number.isFinite(w.suspensionForce));
   axle[index>>1]+=w.suspensionForce;
   assert(Math.abs(w.suspensionLength-w.suspensionRestLength)<=w.maxSuspensionTravel);
   // Vertical hub-bottom proxy, after integration, not the suspension ray.
   gap=Math.max(gap,Math.abs(p.y-w.radius-visible(p.x,p.z,route)));
  }
  load=Math.min(load,...axle);
 }
 assert(c.pos[axis]>=finish&&gap<.006&&load>0,route.name+' '+hz+' gap '+gap+' load '+load);
 physCarOff(c);
 return +gap.toFixed(6);
}
for(const route of GRADE_ROADS.routes)
 console.log(route.name,'peak absolute hub gap, 24, 30, 60, stalled 60 Hz',...[
  drive(route,24),drive(route,30),drive(route,60),drive(route,60,true)]);
for(const hz of [24,30,60])drive(GRADE_ROADS.routes[1],hz,false,13);
`);
