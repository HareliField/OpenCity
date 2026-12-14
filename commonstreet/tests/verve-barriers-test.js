// Verify the installed closure against the real sidewalk fans and flares.
// The review assembly test separately checks the street routes and physics.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..','js',file+'.js'),'utf8');
const context=vm.createContext({THREE,scene:new THREE.Scene(),STATIC:[],MAT:{sidewalk:{},curb:{}},
 CELL:64,N:16,HALF:8,ORIGINAL_GRID:8,STREET_OPENINGS:[],makeWet:m=>m,addGeo:(_,g)=>g.dispose(),
 cellKey:(x,z)=>Math.floor(x/64)*16+Math.floor(z/64),registerPavementField(){}});
const run=s=>vm.runInContext(s,context);
const world=read('world');
run(world.slice(world.indexOf('function districtOf('),world.indexOf('const SPECIAL=')));
for(const f of ['street-plan','street-surface','verve/works-plan','verve/edges','verve/barriers'])run(read('streets/'+f));
run(`
 const VervePaving={materials:()=>({curb:{},sidewalk:{},warning:{}})};
 globalThis.VerveSite={owns:VerveWorksPlan.owns};
 PAVING.warning={};
 for(const i of [3,4])buildSidewalk({i,j:5,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:328,z1:376});
`);
const {builtStreetHeight,VerveWorksPlan:plan,STATIC}=context;
const group=context.VerveBarriers.install(),mesh=group.children[0];
const {parts,pins}=group.userData;
assert.equal(parts.length,STATIC.length);
assert.equal(pins.length,parts.length);
assert.equal(mesh.material.side,THREE.FrontSide);
const {uv}=mesh.geometry.attributes;
assert.equal(mesh.material.roughnessMap,mesh.material.metalnessMap);
assert.equal(uv.normalized,true);
const swatches=new Set();
for(let i=0;i<uv.count;i++)swatches.add(Math.floor(uv.array[2*i]/64));
assert.equal(swatches.size,4);
const clearance=(a,b)=>Math.hypot(Math.max(a.x0-b.x1,b.x0-a.x1,0),Math.max(a.z0-b.z1,b.z0-a.z1,0));
const markings=plan.markings.filter(r=>r.id.includes('-cross-'));
const frames=plan.drains.map(({x,z,frame:f})=>({x0:x-f.width/2,x1:x+f.width/2,z0:z-f.length/2,z1:z+f.length/2}));
let contacts=0,maxError=0,slopes=0;
for(const {rect:r,pads,id} of parts){
 assert(STATIC.includes(r));
 for(const t of STATIC){
  if(r===t)continue;
  assert(r.x0>=t.x1-1e-8||r.x1<=t.x0+1e-8||r.z0>=t.z1-1e-8||r.z1<=t.z0+1e-8,id+' interpenetration');
 }
 assert(r.x1<=plan.bounds.x0||r.x0>=plan.bounds.x1||r.z1<=plan.bounds.z0||r.z0>=plan.bounds.z1,id+' over cut');
 for(const stripe of markings)assert(clearance(r,stripe)>.16,id+' crossing clearance');
 for(const frame of frames)assert(clearance(r,frame)>.099,id+' grate clearance');
 for(const pad of pads){
  const [a,b,c,d]=pad;
  if(Math.abs(a[1]-c[1])>.001)slopes++;
  for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
   const u=i/8,v=j/8;
   const [x,y,z]=a.map((h,k)=>h+u*(b[k]-h)+v*(d[k]-h));
   const error=Math.abs(y-builtStreetHeight(x,z));
   assert(error<.00005,id+' sole at '+[x,z]+' error '+error);
   maxError=Math.max(maxError,error);contacts++;
  }
 }
}
assert(slopes>0);
const {index,attributes:{position,normal}}=mesh.geometry;
const vertex=i=>new THREE.Vector3().fromBufferAttribute(position,index.getX(i));
// Each closed solid must balance directed edges, including the end caps and
// annular eyes. No reliance on a double-sided material to hide inverted faces.
const balance=new Map();
let volume=0,origin;
for(let i=0;i<index.count;i+=3){
 const tri=[vertex(i),vertex(i+1),vertex(i+2)];
 const a=tri[1].clone().sub(tri[0]),b=tri[2].clone().sub(tri[0]);
 const n=a.cross(b);
 assert(n.length()>1e-8,'degenerate triangle '+i/3);
 if(!balance.size)origin=tri[0];
 volume+=tri[0].clone().sub(origin).dot(n)/6;
 n.normalize();
 for(let j=0;j<3;j++){
  const v=tri[j],w=tri[(j+1)%3];
  assert(v.y>=builtStreetHeight(v.x,v.z)-.00005,'vertex below grade at '+v.toArray());
  const expected=new THREE.Vector3().fromBufferAttribute(normal,index.getX(i+j));
  assert(n.dot(expected)>.999,'folded face '+i/3);
  const p=v.toArray().join(),q=w.toArray().join(),k=p<q?p+'/'+q:q+'/'+p;
  const count=(balance.get(k)||0)+(p<q?1:-1);
  if(count)balance.set(k,count);else balance.delete(k);
 }
 if(!balance.size){
  assert(volume>0,'inside-out shell ending at triangle '+i/3);
  volume=0;
 }
}
assert.equal(balance.size,0);
// Probe both ends and the center of every run section at waist height.
// Each joint should hit the outer web with the pin on its inside.
for(const {id,rect:r} of parts){
 const alongZ=/^(west|east)-/.test(id),s=/^(west|north)-/.test(id)?1:-1;
 const inward=new THREE.Vector3(alongZ?s:0,0,alongZ?0:s);
 const center=new THREE.Vector3((r.x0+r.x1)/2,.55,(r.z0+r.z1)/2);
 const normal=alongZ?'x':'z',axis=alongZ?'z':'x';
 const check=(at,label)=>{
  const source=at.clone().addScaledVector(inward,-.25);
  const hit=new THREE.Raycaster(source,inward,0,.25).intersectObject(mesh)[0];
  assert(hit,id+' open at '+label);
  return hit.point;
 };
 check(center,'center');
 if(id.endsWith('-turn'))continue;
 for(const end of [r[axis+'0'],r[axis+'1']]){
  const at=center.clone();at[axis]=end;
  const hit=check(at,'joint');
  const pin=pins.find(p=>Math.abs(p[alongZ?2:0]-end)<1e-5&&Math.abs(p[alongZ?0:2]-at[normal])<.02);
  assert(pin&&s*(pin[alongZ?0:2]-hit[normal])>.06,id+' missing worker-side pin');
 }
}
console.log('Verve barriers:',parts.length,'tanks,',index.count/3,'triangles,',contacts,
 'sole samples, max error',(maxError*1000).toFixed(4),'mm');
