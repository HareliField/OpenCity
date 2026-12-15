// Exercise the shipped landmark layout, shell openings, door sweeps and
// new exterior contacts. Substitute unrelated interior dressing, tall
// storey meshes, atlas paint and neighboring structures with bounds.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const js=id=>fs.readFileSync(path.join(__dirname,'../js',id+'.js'),'utf8');
const src=js('places/civic-fronts'),off={};
vm.runInNewContext(src,off);assert.equal(off.CivicFronts,null);
const printedLabels=[],noop=()=>{},draw=new Proxy({fillText:t=>printedLabels.push(t)},{get:(o,k)=>o[k]||noop});
const ctx=vm.createContext({THREE,console,assert,URLSearchParams,location:{hostname:'localhost',search:'?city=compact'},
 document:{createElement:()=>({getContext:()=>draw})},printedLabels,draw,noop});
const run=s=>vm.runInContext(s,ctx);
function take(id,start,end){
 const s=js(id),a=s.indexOf(start),b=s.indexOf(end,a+1);
 assert(a>=0&&b>a,start);run(s.slice(a,b));
}
run(js('streets/compact-plan'));
take('core','const rnd=','const isMobile=');
take('world','function districtOf(','const PASTEL=');
run(`
 const scene=new THREE.Scene(),QUALITY={level:2},weather={hour:10.25,lamps:0},player={pos:new V3()};
 const blocks=Array.from({length:N*N},(_,k)=>{
  const i=Math.floor(k/N),j=k%N;
  return {i,j,x0:i*CELL+8,x1:i*CELL+56,z0:j*CELL+8,z1:j*CELL+56,bld:[],residual:[]};
 });
 const INTERIORS={emitters:[],materials:{}},weatherCeilings=[],STATIC=[],STREET={steps:[]},PROPSPOTS=[],places=[];
 const MAT={fac:{}},ATLAS={special:{}},HQ_STOREY=3.65;
 const cvs=()=>[{},draw],ctex=()=>new THREE.Texture(),pbr=()=>({}),lin=c=>new THREE.Color(c);
 const fills=[],facadeBox=noop,extendStoreys=noop,roofDressing=noop,signQuad=noop,addGeo=noop,
  cyl=noop,plainBox=noop,topQuad=noop,markGroundLight=noop,registerGroundLight=noop,placeRoomFurniture=noop,
  groundLightMaterial=x=>x,rectDistance=()=>Infinity;
 function groundGlazing(B,M,from,to,sill,top){addRoomCollider(B,M,from,to,.012,.15,top,sill,true)}
 function createStoreys(B,r,base,first,[tier]){
  const s={...r,levels:[{ground:true,rect:r,tier}]};
  const n=Math.max(1,Math.round((tier.h-first)/tier.fh));
  for(let j=1;j<=n;j++)s.levels.push({rect:r,tier,h:first+(tier.h-first)*j/n});
  (B.structures??=[]).push(s);return s;
 }
 function fillDistrict(B,r){
  fills.push({B,x0:Math.max(B.x0+4,r.x0),x1:Math.min(B.x1-4,r.x1),z0:Math.max(B.z0+4,r.z0),z1:Math.min(B.z1-4,r.z1)});
 }
 function buildPoliceOffice(B,M){
  for(const x of [-6.2,6.2])addRoomCollider(B,M,x-.18,x+.18,.88,1.24,3.4,.15);
  return {name:'Old Town headquarters',desk:lpt(M,0,8.6)};
 }
 const groundY=(x,z)=>STREET.steps.reduce((h,s)=>x>=s.x0&&z>=s.z0&&x<=s.x1&&z<=s.z1?Math.max(h,s.y):h,.15);
 const worksRect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
`);
take('buildings/access','const ACCESS=','function initializeDoorMeshes(');
take('buildings/access','function forDoorsNear(','function doorInteraction(');
take('city-works','function subtractCityOpenings(','function worksGroundMesh(');
take('buildings/interiors','function addRoomCollider(','function makeFixture(');
take('buildings/access','function buildAccessibleShell(','function placeRoomFurniture(');
take('game','function sweepFootprint(','function collideWorld(');
take('city-services','const CITY_SERVICES=','function liftPowered(');
take('places/headquarters','function hqCirculation(','function furnishHeadquarters(');
take('world','const HQ_WINDOW_BAYS=','function park(B)');
run(js('buildings/shop-geometry'));run(src);
run(`
 const fronts=CivicFronts;
 assert(!fronts.build(blocks[10*N+3],SPECIAL['10,3']));
 function metrics(object){
  let draws=0,triangles=0;
  object.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;
   for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),m.name);
   draws++;triangles+=g.index.count/3;
  });
  return {draws,triangles};
 }
 function survey(i,j){
  const B=blocks[i*N+j],sp=SPECIAL[i+','+j],M=sideFrame(B,sp.side);
  const point=(x,z)=>lpt(M,x,-z),key=i+','+j;
  const before=ACCESS.doors.length;
  special(B,sp);
  const doors=ACCESS.doors.slice(before);
  const old=B.bld.length,seed=SEED,entries=places.length;
  assert(fronts.build(B,sp)&&fronts.build(B,sp));
  assert.equal(places.length,entries);assert.equal(SEED,seed);
  assert.equal(ACCESS.doors.length,before+doors.length);
  const root=scene.children.at(-1);
  assert(root.name.endsWith(sp.kind));
  // Check triangle extents in the same facade frame as special() signs.
  const boards={bank:[[24,13.4,15.6,-1.55]],hospital:[[18,7.4,9.6,-4.95],[7,4.15,5.25,.52]],
   jewelry:[[14,4.2,5.6,.06]],police:[[8.36,3.535,4.065,-.48],[2.15,6.17,8.67,-3.91]]};
  root.traverse(m=>{
   if(!m.isMesh)return;
   const g=m.geometry,p=g.attributes.position;
   for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)];
    for(const [width,lo,hi,depth] of boards[sp.kind]){
     if(Math.max(p.getZ(a),p.getZ(b),p.getZ(c))<=depth+.001)continue;
     if(Math.min(p.getY(a),p.getY(b),p.getY(c))>=hi||Math.max(p.getY(a),p.getY(b),p.getY(c))<=lo)continue;
     if(Math.min(p.getX(a),p.getX(b),p.getX(c))>=width/2||
        Math.max(p.getX(a),p.getX(b),p.getX(c))<=-width/2)continue;
     const area=new THREE.Box3(new V3(-width/2,lo,depth+.001),new V3(width/2,hi,2));
     const tri=new THREE.Triangle(...[a,b,c].map(k=>new V3().fromBufferAttribute(p,k)));
     assert(!area.intersectsTriangle(tri),'obscured sign '+key+' '+m.name);
    }
   }
  });
  const additions=B.bld.slice(old);assert(additions.length>0);
  for(const r of additions){
   assert(r.x0>=B.x0&&r.x1<=B.x1&&r.z0>=B.z0&&r.z1<=B.z1&&r.y0<r.h,key);
   for(const f of fills)if(f.B===B&&f.x0<f.x1&&f.z0<f.z1)
    assert(f.x0>=r.x1||r.x0>=f.x1||f.z0>=r.z1||r.z0>=f.z1,'neighbor '+key);
  }
  for(const d of doors){
   const dx=Math.sin(d.yaw),dz=Math.cos(d.yaw);
   const from={startX:d.ox+1.56*dx,startZ:d.oz+1.56*dz};
   const to={x:d.ox-1.56*dx,z:d.oz-1.56*dz,y:d.base};
   assert(sweepWalk(to,.34,from,true),'closed entry '+key);
   d.phase=1;
   assert(!sweepWalk(to,.34,from,true),'open entry '+key);
  }
  function cast(u,v,x,z){
   const p=point(u,v),q=point(x,z);
   return sweepWalk({x:q.x,z:q.z,y:groundY(p.x,p.z)},.36,{startX:p.x,startZ:p.z},true);
  }
  assert(!cast(-18,2.51,18,2.51),'pedestrian path '+key);
  if(sp.kind==='hospital'){
   for(const x of [-6,-3,0,3,6])assert(!cast(x,2.1,x,-4.38),'canopy '+x);
   assert(cast(13,0,13,-3.3));assert(!cast(0,2.1,0,-6));
  }
  if(sp.kind==='police'){assert(cast(11,0,11,-3));assert(!cast(0,2.1,0,-5));}
  if(sp.kind==='bank')assert(!cast(0,-2.41,0,-8));
  if(sp.kind==='jewelry')assert(cast(-5,2,-5,.22));
  player.pos.copy(point(0,2.1));fronts.tick(0,player);
  const near=metrics(root);
  weather.lamps=1;fronts.tick(.1,player);
  const lit=root.getObjectByName('Opal glass');
  assert(lit&&lit.material.emissiveIntensity>1);
  const utility=serviceSector(root.position.x,root.position.z);
  utility.power=false;fronts.tick(.1,player);assert.equal(lit.material.emissiveIntensity,0);
  utility.power=true;weather.lamps=0;
  if(sp.kind==='jewelry'){
   const hand=root.getObjectByName('Coast minute hand'),angle=hand.rotation.z;
   weather.hour+=.25;fronts.tick(.1,player);
   assert(Math.abs(hand.rotation.z-angle+Math.PI/2)<1e-6);
  }
  player.pos.copy(point(0,69));fronts.tick(0,player);
  const far=metrics(root);
  player.pos.copy(point(0,180));fronts.tick(0,player);
  assert.equal(metrics(root).draws,0);
  player.pos.copy(point(0,2));fronts.tick(0,player);
  assert.deepEqual(metrics(root),near);
  assert(near.draws<=8&&near.triangles<=19500);
  assert(far.draws<=4&&far.triangles<=3900);
  console.log(sp.kind,{near,far,contacts:additions.length});
 }
 survey(2,2);survey(4,2);survey(4,3);survey(5,1);
 assert.equal(scene.children.length,4);
 assert.equal(ACCESS.doors.length,5);
 assert(printedLabels.includes('PUBLIC RECORDS')&&printedLabels.includes('Check in'));
 console.log('Public doors, sidewalks, service canopy, neighboring fill, clock and service-sector lighting passed.');
`);
