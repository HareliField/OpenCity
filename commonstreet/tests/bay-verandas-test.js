// Five compact walkups. Reuse the real slabs, ground-floor openings,
// swinging doors and existing tree locations without running a renderer.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3,noop=()=>{};
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8');
const source=read('places/bay-verandas'),off={};
vm.runInNewContext(source,off);assert.equal(off.BayVerandas,undefined);
const words=[];
const ink=new Proxy({fillText:t=>words.push(t)},{get:(o,k)=>o[k]||noop});
const document={createElement:()=>({getContext:()=>ink})};
const cx=vm.createContext({THREE,console,assert,document,noop,CompactCity:{width:448}});
const run=src=>vm.runInContext(src,cx);
function part(file,start,end){
 const text=read(file),i=text.indexOf(start),j=text.indexOf(end,i+1);
 assert(i>=0&&j>i,file+': '+start);return text.slice(i,j);
}
run(part('core','const rnd=','const isMobile='));
for(const id of ['cvs','ctex','lin'])run(read('core').match(new RegExp('^function '+id+'\\(.*$','m'))[0]);
run(`
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,16/9,.1,400);
 const CITY_WORKS={walkups:[],m:{}},STREET={steps:[],materials:{}},weatherCeilings=[],MAT={};
 const weather={daylight:.78},QUALITY={level:2};
 let power=true;const cityPowerAt=()=>power;
 const plainBox=noop,addGeo=noop,addRoomCollider=noop,rememberShopGlass=noop,worksBeam=noop,
  facadePlane=noop,cornerMaterials=()=>({walls:[0,0,0],blinds:[0,0,0]}),cornerPanel=noop;
 const groundY=()=>.15;
`);
run(part('world','const blocks=[]','const SPECIAL='));
run(part('world','const SIDEANG=','const PASTEL='));
run(part('world','function streetProps(','function beach('));
run(part('buildings/access','const ACCESS=','function initializeDoorMeshes('));
run(part('buildings/access','function doorOverlap(','function collideDoors('));
run(part('game','function pushOut(','function indexStatic('));
run(read('game').match(/const PAVEMENT_CENTRE=[^;]*;/)[0]);
run(read('city-works').match(/^const worksRect=.*$/m)[0]);
run(part('city-works','const CITY_WALKUPS=','function buildCityWalkup('));
run(part('city-works','function worksWall(','function worksPanel('));
run(part('places/palm-corner','function cornerWall(','function payAtCounter('));
run(read('buildings/shop-geometry'));run(source);
const build=cx.BayVerandas.build;
const {camera,scene,weather,ACCESS,pushOut,doorOverlap,doorwayPose,STREET}=run(
 '({camera,scene,weather,ACCESS,pushOut,doorOverlap,doorwayPose,STREET})');
const layout=part('city-works','function buildCityWalkup(B,spec){',' const levels=Array.from({length:spec.floors+1');
run(layout+`
  CITY_WORKS.walkups.push(r);
  for(const side of ['S','N','E','W']){
   if(spec.front)cornerWall(B,r,side,.17,4.09,0,spec);
   else worksWall(B,r,side,.17,4.09,null,side==='S'?[-9,8]:[]);
  }
  if(coffee)TREES.push([r.x0-3.04,r.z1-1.18,1.59],[r.x0+16.10,r.z1+1.86,1.51]);
  return r;
 }
 function lot(i,j,key){
  const B={i,j,bld:[],x0:i*64+8,x1:(i+1)*64-8,z0:j*64+8,z1:(j+1)*64-8};
  SEED=4242+i*7381+j*7793+i*j*127;streetProps(B);
  const spec=CITY_WALKUPS[key],r=buildCityWalkup(B,spec);
  return {B,r,spec};
 }
`);
const sites=[];
const player={pos:new V()};
function visit(x,z,y=1.79){
 camera.position.set(x,y,z);player.pos.set(x,.15,z);
 cx.BayVerandas.tick(1/30,player);
}
function measure(group){
 let meshes=0,triangles=0;
 group.traverseVisible(m=>{
  if(m.isMesh){meshes++;triangles+=m.geometry.index.count/3*(m.count||1);}
 });
 return {meshes,triangles};
}
for(const [i,j,key] of [[3,6,'9,9'],[4,6,'10,9'],[6,3,'14,5'],[6,4,'15,9'],[6,5,'15,10']]){
 const start=ACCESS.doors.length,{B,r,spec}=cx.lot(i,j,key);
 const doors=ACCESS.doors.slice(start),shell=build(B,spec);assert(shell);
 assert.equal(shell.children.length,4);assert.equal(build(B,spec),undefined);
 assert.equal(doors.length,spec.kind==='coast'?2:3);
 sites.push(shell);
 const path=B.bld.filter(row=>row.y0<1.86&&row.h>.37);
 function clear(x,z,radius,where){
  for(const row of path)assert(!pushOut(new V(x,.15,z),radius,row),spec.kind+' '+where+' '+x+','+z+' '+JSON.stringify(row));
 }
 for(const door of doors){
  assert(doorOverlap(door,0,new V(door.ox,.15,door.oz),.36));
  assert(!doorOverlap(door,1,new V(door.ox,.15,door.oz),.36));
  for(let k=0;k<=15;k++){
   const pose=doorwayPose(door,k/15);
   for(let j=-4;j<=4;j++){
    const u=j*door.w/8;
    clear(pose.x+u*Math.cos(pose.yaw),pose.z-u*Math.sin(pose.yaw),.041,'swing');
   }
  }
  for(let a=0;a<5.1;a+=.09)clear(door.ox+Math.sin(door.yaw)*a,door.oz+Math.cos(door.yaw)*a,.42,'entry');
 }
 for(let i=0;i<450;i++){
  const u=1.7+i*.099;
  for(const v of [1.7,46.3]){
   clear(B.x0+u,B.z0+v,.45,'pedestrian');
   clear(B.x0+v,B.z0+u,.45,'pedestrian');
  }
 }
 visit((r.x0+r.x1)/2,spec.front==='N'?r.z0-7:r.z1+7);
 shell.traverse(o=>{
  if(!o.isMesh)return;
  for(const attr of ['position','normal','uv','color'])
   assert(o.geometry.attributes[attr].array.every(Number.isFinite),o.name+' '+attr);
 });
 assert(B.bld.every(r=>[r.x0,r.z0,r.y0,r.x1,r.z1,r.h].every(Number.isFinite)));
 console.log(spec.kind,measure(shell),{contacts:B.bld.length,street:path.length});
}
assert.equal(scene.children.length,5);
assert(STREET.steps.length>9&&STREET.steps.every(s=>s.elevated&&s.y>=4.24));
assert(words.includes('LISTEN   INSIDE')&&words.includes('FRUIT    /    $5'));
visit(288,440);weather.daylight=0;visit(288,440);
const bulbs=[];sites[1].traverseVisible(m=>{if(m.material?.name==='Local lighting')bulbs.push(m.material);});
assert(bulbs.length&&bulbs.every(m=>m.emissiveIntensity>1));
run('power=false');visit(288,440);assert(bulbs.every(m=>m.emissiveIntensity===0));
visit(152,88);assert(sites.every(g=>!g.visible));
console.log('Signals, doors, normal approaches, perimeter paths and culling passed.');
