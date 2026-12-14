// No city or infinite ground plane. Only the shipped fittings can catch rays.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const ctx=vm.createContext({THREE,window:{},console,N:16,GL2:true,
 lin:value=>new THREE.Color(value).convertSRGBToLinear(),makeWet:m=>m,cellKey:(x,z)=>Math.floor(x/64)*16+Math.floor(z/64)});
const run=src=>vm.runInContext(src,ctx);
const load=name=>run(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'));
load('lib/cannon');
run(`const CANNON=window.CANNON,CV=CANNON.Vec3,PHYS_GROUP={world:1},
 PH={w:new CANNON.World(),mat:{concrete:new CANNON.Material('concrete')}};`);
for(const name of ['street-surface','verve/works-plan','verve/paving','verve/ironwork'])load('js/streets/'+name);
const p=ctx.VerveWorksPlan,m=ctx.VerveIronwork,d=p.cover;
const near=(a,b,e=.00001)=>assert(Math.abs(a-b)<e,a+' versus '+b);
const down=new THREE.Vector3(0,-1,0);
function ray(root,s,x,z,y=1){
 return new THREE.Raycaster(new THREE.Vector3(s.x+x,y,s.z+z),down).intersectObject(root,true)[0];
}
assert.throws(()=>m.build('typo'),/Unknown/);
assert.throws(()=>m.build('trench',{support:true}),/incomplete/);
assert.throws(()=>m.build('markings',{support:true,cutZ:351.25}),/incomplete/);
assert.equal(m.build('bedding').children.length,0);
const underground=m.build('utilities',{cutZ:351.25});
assert(!underground.getObjectByName('east-inlet'));
assert(underground.getObjectByName('Sanitary riser')&&underground.getObjectByName('Galvanized strainer'));
assert(!underground.getObjectByName('CITY SEWER'));
assert(!underground.getObjectByName('Wearing course over collar'));
const works=m.build('frames');
works.updateMatrixWorld(true);
assert.equal(run('STREET_TERRAIN.size'),0);
const lid=works.getObjectByName('CITY SEWER');
const gasket=works.getObjectByName('Seating seal');
const parts=works.children.map(c=>c.getObjectByName(c.name===d.id?'CITY SEWER':'Storm grille'));
let triangles=0;
works.traverse(o=>{
 if(!o.isMesh)return;
 triangles+=o.geometry.index.count/3;
 assert(o.userData.kg>0&&o.userData.centroid.every(Number.isFinite),o.name);
 for(const k of ['position','normal','color','uv'])assert(o.geometry.attributes[k].array.every(Number.isFinite));
});
assert(triangles<24000);
near(ray(lid,d,.032,.283).point.y,p.surface(d.x+.032,d.z+.283)-.022);
near(ray(lid,d,0,.27).point.y,d.y-.008);
near(ray(lid,d,.126,.0255).point.y,p.surface(d.x+.126,d.z+.0255));
near(ray(gasket,d,.322,.012).point.y,p.surface(d.x+.322,d.z+.012)-d.lid.depth);
assert(!ray(gasket,d,.28,.012));
const collar=works.getObjectByName('Reinstatement collar');
assert(!ray(collar,d,.282,.024));
// The wearing course reaches the wavy seal. The concrete stops one
// wearing-course thickness below the surface throughout the repair.
const paving=ctx.VervePaving.materials();
const widths=[];
for(let i=0;i<64;i++){
 const a=2*Math.PI*(i+.5)/64,u=Math.cos(a),v=Math.sin(a);
 const hit=r=>ray(works,d,u*r,v*r);
 for(const r of [.418,.514,.577]){
  const h=hit(r);
  assert.equal(h.object.material,paving.asphalt);
  near(h.point.y,p.surface(d.x+u*r,d.z+v*r));
  near(h.point.y-ray(collar,d,u*r,v*r).point.y,.04);
 }
 const r=d.frame.radius*Math.cos(Math.PI/64);
 let lo=.001,hi=.010;
 assert.equal(hit(r+lo).object.name,'Frame seal');
 for(let j=0;j<6;j++){
  const mid=(lo+hi)/2;
  if(hit(r+mid).object.name==='Frame seal')lo=mid;else hi=mid;
 }
 widths.push(lo);
}
assert(Math.min(...widths)>.0015&&Math.max(...widths)<.0095);
assert(Math.max(...widths)-Math.min(...widths)>.004);
// Sight through both sides of the riser and exactly down the two laterals.
// A pipe painted over an intact wall would intercept these centre rays.
for(const s of [d,...p.drains]){
 const ns=s===d,run=ns?p.utilities.mains[0]:p.utilities.branches.find(b=>b.id===s.outlet);
 const grid=ns?2:0,center=ns?s.z:s.x;
 const slope=(run.b[1]-run.a[1])/(run.b[grid]-run.a[grid]);
 const y=run.a[1]+slope*(center-run.a[grid]);
 for(const sign of ns?[-1,1]:[s.x>256?-1:1]){
  const dir=new THREE.Vector3(ns?0:sign,slope*sign,ns?sign:0).normalize();
  const hits=offset=>new THREE.Raycaster(new THREE.Vector3(s.x,y+offset,s.z),dir,0,ns?.585:.28)
   .intersectObject(works.getObjectByName(s.id),true);
  assert.equal(hits(0).length,0);assert.equal(hits(run.radius-run.wall-.001).length,0);
  assert(hits(run.radius+.008).length);
 }
}
let seamRays=0;
function casing(s,lip,grille){
 const f=s.frame,box=grille.geometry.boundingBox;
 const A=f.width/2,C=f.length/2,a=box.max.x+.0006;
 const north=box.min.z-.0006,south=box.max.z+.0006;
 assert(north>-C&&south<C);
 // Front-side hits on both skins. Start just off the face so the other
 // side, the moving grille, the gutter and the sump cannot hide a hole.
 function wall(x,z,dx,dz){
  for(const y of [-.00005,-.006,-.022,-f.seatDepth+.00005]){
   const dest=new THREE.Vector3(s.x+x,y+p.surface(s.x+x,s.z+z),s.z+z);
   const origin=dest.clone().add(new THREE.Vector3(dx,.00008,dz));
   const dir=dest.clone().sub(origin).normalize();
   const hit=new THREE.Raycaster(origin,dir,0,.022).intersectObject(lip)[0];
   assert(hit,s.id+' open wall '+[x,y,z,dx,dz]);
   near(hit.point.distanceTo(dest),0);
   seamRays++;
  }
 }
 for(const side of [-1,1]){
  const stop=side<0?north:south;
  for(let i=0;i<31;i++){
   const t=(i+.5)/31;
   wall(side*A,C*(2*t-1),side*.01,0);
   wall(side*a,north+(south-north)*t,-side*.01,0);
   wall(A*(2*t-1),side*C,0,side*.01);
   wall(a*(2*t-1),stop,0,-side*.01);
   // The running fit is open at the top and solid at the bearing face.
   for(const [x,z] of [[side*(a-.0003),north+(south-north)*t],[a*(2*t-1),stop-side*.0003]]){
    assert(!ray(grille,s,x,z));
    near(ray(lip,s,x,z).point.y,-f.seatDepth);
    seamRays++;
   }
  }
  for(const end of [-1,1]){
   const stop=end<0?north:south;
   wall(side*(A-.0001),end*C,side*.01,end*.01);
   wall(side*A,end*(C-.0001),side*.01,end*.01);
   wall(side*(a-.0001),stop,-side*.01,-end*.01);
   wall(side*a,stop-end*.0001,-side*.01,-end*.01);
   near(ray(lip,s,side*(a-.0003),stop-end*.0003).point.y,-f.seatDepth);
   seamRays++;
  }
 }
 // The two survey eyes look in opposite directions along the short
 // edges. Aim into both end seams with the grate seated, without a road.
 if(s.id==='east-inlet')for(const eye of [[263.16,.33,341.32],[262.94,.82,339.3]]){
  const origin=new THREE.Vector3(...eye);
  for(let i=-64;i<=64;i++)for(const z of [north+.0003,south-.0003]){
   const dir=new THREE.Vector3(s.x+(a-.0002)*i/64,0,s.z+z).sub(origin).normalize();
   const hit=new THREE.Raycaster(origin,dir).intersectObjects([lip,grille])[0];
   assert(hit&&hit.point.y>=-f.seatDepth-.00001,'open end seam '+[eye,i,z]);
   seamRays++;
  }
 }
}
for(const s of p.drains){
 const site=works.getObjectByName(s.id),grille=site.getObjectByName('Storm grille'),g=s.grate;
 const lip=site.getObjectByName('Storm angle seat');
 casing(s,lip,grille);
 for(const side of [-1,1])for(let j=0;j<26;j++){
  const z=-.392+.03*j;
  const depth=x=>p.surface(s.x+side*x,s.z+z)-ray(lip,s,side*x,z).point.y;
  assert(depth(.212)>.0016&&depth(.212)<.004);
  near(depth(.198),.0007,.0001);
  assert(depth(.2149)<.0004);
 }
 assert(m.inspect(s.id).openM2>.155&&m.inspect(s.id).openM2<.158);
 for(let i=0;i<g.count;i++){
  const z=g.firstCenterZ-s.z+i*g.pitch;
  for(const x of [-.079,.079]){
   near(ray(grille,s,x,z).point.y,0);
   if(i+1===g.count)continue;
   assert(!ray(grille,s,x,z+g.pitch/2));
   assert(ray(site,s,x,z+g.pitch/2).point.y<-.09);
   near(ray(grille,s,0,z+g.pitch/2).point.y,0);
   near(ray(grille,s,.171,z+g.pitch/2).point.y,0);
   near(ray(site.getObjectByName('Storm angle seat'),s,.171,z).point.y,-g.depth);
  }
 }
}
for(const [i,s] of [d,...p.drains].entries()){
 const part=parts[i],site=works.getObjectByName(s.id),{maxLift}=m.inspect(s.id);
 assert.throws(()=>m.service(works,s.id,.2,false),/closed/);
 for(const invalid of [NaN,Infinity,'1'])assert.throws(()=>m.service(works,s.id,invalid,true),/Invalid/);
 const base=ray(part,s,.002,.006).point.y;
 const staged=m.service(works,s.id,0,true,{staged:true});
 assert(staged.rigged&&staged.seated);near(staged.workJ,0);
 const rig=site.getObjectByName('Portable screw lift'),hooks=rig.getObjectByName('Spindles and clevises');
 const nuts=rig.children.filter(c=>c.name.startsWith('Turning nut'));
 assert.equal(nuts.length,2);near(hooks.position.y,0);
 const feet=rig.getObjectByName('Bridge and nuts');
 const span=s===d?.49:.536;
 for(const side of [-1,1])for(const x of [-.11,.11]){
  const y=p.surface(s.x+x,s.z+side*span);
  const probe=new THREE.Vector3(s.x+x,y-.01,s.z+side*span);
  near(new THREE.Raycaster(probe,new THREE.Vector3(0,1,0)).intersectObject(feet)[0].point.y,y);
 }
 let rigTriangles=0;
 rig.traverse(o=>{
  if(!o.isMesh)return;
  assert(o.userData.kg>0&&o.userData.centroid.every(Number.isFinite));
  rigTriangles+=o.geometry.index.count/3;
 });
 assert(rigTriangles<7000);
 for(const amount of [.0001,.02,.06,.3,maxLift,1e30,.25,-100,0]){
  const state=m.service(works,s.id,amount,true),lift=Math.max(0,Math.min(maxLift,amount));
  assert.equal(state.seated,lift===0);near(state.lift,lift);
  near(ray(part,s,.002,.006).point.y,base+lift);
  assert.equal(site.children.filter(c=>c.name==='Portable screw lift').length,lift?1:0);
  if(lift>0){
   assert(state.rigged);
   for(const nut of nuts)near(nut.rotation.y,2*Math.PI*lift/.01);
   assert.equal(rig,site.getObjectByName('Portable screw lift'));
   assert.equal(hooks,rig.getObjectByName('Spindles and clevises'));
   near(hooks.position.y,lift);
   // From inside the pocket or below a bar, the next upward-facing
   // surface of the hoist must be exactly at the underside of its load.
   const pick=s===d?{x:.024,z:.27,bottom:.016}:
    {x:.075,z:s.grate.firstCenterZ-s.z+2*s.grate.pitch,bottom:s.grate.depth};
   const y=p.surface(s.x+pick.x,s.z+pick.z)+lift-pick.bottom;
   near(ray(site.getObjectByName('Portable screw lift'),s,pick.x,pick.z,y+.001).point.y,y);
   const hit=new THREE.Raycaster(new THREE.Vector3(s.x+pick.x,y-.001,s.z+pick.z),new THREE.Vector3(0,1,0)).intersectObject(part)[0];
   near(hit.point.y,y);
  }
  assert(state.kg>(s===d?67:39)&&state.kg<(s===d?75:42));
  near(state.workJ,state.kg*9.81*lift);
 }
 const held=m.service(works,s.id,0,true,{staged:true});
 assert(held.seated&&held.rigged);near(hooks.position.y,0);
 for(const nut of nuts)near(nut.rotation.y,0);
 if(s!==d){
  m.service(works,s.id,maxLift,true);
  const seat=site.getObjectByName('Storm angle seat');
  for(const x of [-.08,.08])for(const z of [-.34,0,.34]){
   assert(!ray(seat,s,x,z),'return closes the bore');
   const hit=ray(site,s,x,z,.1);
   assert(hit.point.y<s.sump.top&&hit.point.y>s.sump.bottom);
  }
 }
 assert(!m.service(works,s.id,0,true).rigged);
 const shape=hooks.geometry,bridge=rig.getObjectByName('Bridge and nuts').geometry;
 for(const hz of [24,30,60])for(let frame=0;frame<=2*hz;frame++){
  const lift=maxLift*(1-Math.abs(frame/hz-1));
  m.service(works,s.id,lift,true);
  assert.equal(rig.parent,lift>0?site:null);
  assert.equal(shape,hooks.geometry);
  assert.equal(bridge,rig.getObjectByName('Bridge and nuts').geometry);
  if(lift>0)near(hooks.position.y,part.position.y);
 }
}
const live=m.build('markings',{support:true});
assert.throws(()=>m.service(live,d.id,.3,true),/closed/);
assert.throws(()=>m.service(live,d.id,0,true,{staged:true}),/closed/);
live.updateMatrixWorld(true);
const tiles=run('[...new Set([...STREET_TERRAIN.values()].flat())]');
assert.equal(tiles.length,3);
const world=run('PH.w'),C=ctx.window.CANNON;
const height=run('builtStreetHeight'),body=run('terrainBody');
for(let iteration=0;iteration<2;iteration++){
 const bodies=tiles.map(tile=>{
  const b=body(tile);b.updateAABB();near(b.aabb.lowerBound.y,tile.bottom);
  return b;
 });
 for(const s of [d,...p.drains]){
  const points=s===d?[[.126,.0255],[.353,.16],[-.515,.123]]:[[0,.11],[.15,-.3295],[-.196,.19],[.196,-.1]];
  for(const [dx,dz] of points){
   const x=s.x+dx,z=s.z+dz,y=p.surface(x,z);
   near(height(x,z),y,p.checks.tolerance);
   const result=new C.RaycastResult();
   world.raycastClosest(new C.Vec3(x,1,z),new C.Vec3(x,-.3,z),{skipBackfaces:true},result);
   assert(result.hasHit);near(result.hitPointWorld.y,y,p.checks.tolerance);
   near(ray(live,s,dx,dz).point.y,y,.002);
  }
  if(s!==d){
   const result=new C.RaycastResult();
   world.raycastClosest(new C.Vec3(s.x+.083,1,s.z+.089),new C.Vec3(s.x+.083,-.08,s.z+.089),{},result);
   assert(!result.hasHit);
  }
 }
 // A resting test mass spans the grate. A single ray can still pass
 // through the opening. Recheck after the tiles have streamed out.
 world.gravity.set(0,-9.81,0);
 for(const hz of [24,30,60]){
  const s=p.drains[0],ball=new C.Body({mass:8,shape:new C.Sphere(.12)});
  ball.position.set(s.x+.083,.20,s.z+.089);
  world.addBody(ball);
  for(let k=0;k<hz;k++)world.step(1/hz);
  assert(ball.position.y>.10&&ball.position.y<.125);
  world.removeBody(ball);
 }
 for(const b of bodies)world.removeBody(b);
 assert.equal(world.bodies.length,0);
}
console.log('Verve ironwork:',triangles,'triangles,',seamRays,'seam rays, 36 through slots, staged screw lifts and streamed supports OK');
