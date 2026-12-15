// Compare the stock centre ray and the local rolling-contact trial. No scene or GPU.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8');
const ctx=vm.createContext({window:{},console,THREE,URLSearchParams,assert,location:{hostname:'localhost',search:'?road=review'}});
const run=src=>vm.runInContext(src,ctx);
run(read('lib/cannon'));
run('const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp;');
for(const name of ['environment/weather','environment/weather-cover','vehicles/phys','vehicles/cargen',
 'streets/street-surface','streets/road-review'])run(read('js/'+name));
run(`
const weather=new CoastalWeather(70,10),weatherCover=new WeatherCoverMap();
weather.wetness=weather.snowCover=0;
const trial=RoadReview,angles=Array.from({length:121},(_,i)=>[Math.cos((i-60)*.02),Math.sin((i-60)*.02)]);
// Sweep the visible rolling profile independently of the contact routine.
// Vertical clearance is measured against the surface below each point,
// including the part of the tyre beyond the hub's centre ray.
function clearance(w,side,high){
 const p=w.worldTransform.position,a=w.axleWorld,d=w.directionWorld,f=d.cross(a);
 let gap=Infinity;
 for(const [offset,radius] of [[0,.345],[.047,.345],[-.047,.345],[.077,.343],[-.077,.343],[.092,.333],[-.092,.333]]){
  for(const [cos,sin] of angles){
   const z=p.z+offset*a.z+radius*(d.z*cos+f.z*sin);
   const y=p.y+offset*a.y+radius*(d.y*cos+f.y*sin);
   const x=p.x+offset*a.x+radius*(d.x*cos+f.x*sin);
   const h=high&&x>=245.4&&side*(z-340)>=0?.15:0;
   if(y-h<gap)gap=y-h;
  }
 }
 return gap;
}
function cross(rate,load,direction,rise,speed=4,mesh='slab',visible=true){
 PH.cars.length=PH.hits.length=PH.accumulator=0;physInit();
 const spec=CARSPEC.sport,side=direction*rise,hz=rate||60;
 const c={type:'sport',spec,h:0,pos:new V3(245,0,340-direction*5),vel:new V3(),
  driver:'player',hp:spec.hp,max:spec.hp,speed:0,mesh:{visible}};
 const [z0,z1]=side===1?[340,384]:[292,340];
 if(mesh==='slab')physBox(245.4,253,0,.15,z0,z1);
 if(mesh==='triangles'){
  const a=[245.4,.15,z0],b=[245.4,.15,z1],u=[253,.15,z0],v=[253,.15,z1];
  terrainBody({concrete:true,faces:[[a,b,u],[b,v,u]],x0:245.4,x1:253,z0,z1});
 }
 physCarOn(c);c.body.mass+=load;c.body.updateMassProperties();
 if(rise<0)c.body.position.y+=.16;
 for(let j=0;j<(rise<0?180:90);j++){physCarControl(c,0,0,false);physStep(1/90);physCarRead(c);}
 c.body.velocity.set(0,0,speed*direction);c.body.wakeUp();
 let low=0,peak=0,compression=0,count=0;
 const path=[];
 for(let k=0;k<8*hz;k++){
  const dt=!rate&&k===Math.round(3*hz/speed)?.2:1/hz;
  const gas=speed===4?.21:Math.max(.17,.19+.5*(speed-Math.abs(c.speed)));
  physCarControl(c,direction*gas,0,false);physStep(dt);physCarRead(c);
  assert(c.upY>.95&&!PH.w.contacts.some(q=>q.bi===c.body||q.bj===c.body));
  for(const i of [0,2]){
   const w=c.veh.wheelInfos[i];
   c.veh.updateWheelTransform(i);
   const p=w.worldTransform.position;
   if(Math.abs(p.z-340)>.75)continue;
   const gap=clearance(w,side,mesh!=='flat');
   low=Math.min(low,gap);peak=Math.max(peak,gap);
   compression=Math.max(compression,spec.rest-9.81/(4*spec.k)-w.suspensionLength);
   assert(w.suspensionForce>=0&&w.suspensionForce<=w.maxSuspensionForce);
   path.push(p.x,p.y,p.z,c.speed,w.suspensionForce);count++;
  }
  if(direction*(c.pos.z-340)>3)break;
 }
 assert(count&&direction*(c.pos.z-340)>3,'incomplete crossing');
 return {low,peak,compression,path};
}
globalThis.RoadReview=null;
const before=cross(60,0,1,1),flat=cross(60,0,1,1,4,'flat');
assert(before.low<-.12);
globalThis.RoadReview=trial;
assert.deepEqual(cross(60,0,1,1,4,'flat'),flat);
const front=cross(60,0,1,1);
assert.deepEqual(front,cross(60,0,1,1,4,'slab',false));
for(const rate of [24,30,60,0])for(const load of [0,210])for(const direction of [-1,1])for(const rise of [-1,1]){
 const r=cross(rate,load,direction,rise);
 assert(r.low>-.003&&r.peak<(rise>0?.006:.08)&&r.compression<.048,[rate,load,direction,rise,r.low,r.peak,r.compression]);
}
for(const speed of [1.5,4,6,9])for(const direction of [-1,1]){
 const r=cross(60,210,direction,1,speed,'triangles');
 assert(r.low>-.003&&r.peak<.04,[speed,direction,r.low,r.peak]);
}
console.log('150 mm kerb, minimum tread clearance in mm',before.low*1000,front.low*1000);
`);
