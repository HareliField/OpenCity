// Compare the isolated survey with shipped geometry, without booting a city.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8');
const plan=read('streets/verve/works-plan');
const isolated=vm.createContext({});
vm.runInContext(plan,isolated);
const p=isolated.VerveWorksPlan;
assert.deepEqual(Object.keys(isolated),['VerveWorksPlan']);
assert(Object.isFrozen(p.layers[0])&&Object.isFrozen(p.utilities.mains[0].a));
assert(p.owns('ns',4,5)&&!p.owns('ew',4,5)&&!p.owns('ns',4,6));
assert.equal(p.height(264.001,350),null);
assert.equal(p.surface(249,327.999),null);
assert.throws(()=>p.column(256,342,'missing'),/Unknown/);
const near=(a,b,t=1e-8)=>assert(Math.abs(a-b)<=t,a+' vs '+b);
const scene=new THREE.Scene(),roads=[],stamps=[],covers=[],paint=[];
const context=vm.createContext({
 THREE,V3:THREE.Vector3,N:16,CELL:64,W:1024,HALF:8,scene,
 blocks:Array.from({length:256},(_,i)=>({i:Math.floor(i/16),j:i%16})),
 clamp:(a,b,c)=>Math.min(c,Math.max(a,b)),lerp:(a,b,k)=>a+(b-a)*k,
 cellKey:(x,z)=>Math.floor(x/64)*16+Math.floor(z/64),MAT:{asphalt:{}},
 STREET:{materials:{}},CoastalGround:{drain:(x,z)=>stamps.push([x,z])},
 registerStreetFitting:(...args)=>covers.push(args),plainBox(){},worksBeam(){},
 addGeo:(mat,geo)=>roads.push(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}))),
 CITY_WORKS:{gallery:{z0:299.8},m:{}},paint,sampleGrade:()=>null,districtOf:()=>'downtown'
});
const run=source=>vm.runInContext(source,context);
for(const name of ['streets/street-plan','streets/street-surface','city-services'])run(read(name));
run('PAVING.gutter={}; buildCarriageway("ns",4,5); cityTerrainReady=true;');
const wheelPath=run('builtStreetHeight');
const casts=new THREE.Raycaster();
let comparisons=0;
for(let i=1;i<p.widths.length;i++)for(let j=1;j<p.stations.length;j++){
 for(const [u,v] of [[.2,.8],[.8,.2],[.5,.5]]){
  const x=p.widths[i-1]*(1-u)+p.widths[i]*u,z=p.stations[j-1]*(1-v)+p.stations[j]*v;
  casts.set(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0));
  const hit=casts.intersectObjects(roads,false)[0];
  assert(hit);
  near(p.surface(x,z),hit.point.y,p.checks.tolerance);
  near(wheelPath(x,z),p.surface(x,z),p.checks.tolerance);
  comparisons++;
 }
}
near(p.surface(256,352),.151);
for(const x of p.widths)for(const z of [328,376])near(p.surface(x,z),0);
assert.equal(run('utilityCut(4,5)'),0);
assert.equal(p.repair.active,false);
run('utilityHardware("ns",4,5)');
for(const d of p.drains){
 assert(stamps.some(([x,z])=>Math.hypot(x-d.x,z-d.z)<1e-8));
 assert(d.sump.width>=d.frame.width&&d.sump.length>=d.frame.length);
 assert((d.grate.count-1)*d.grate.pitch+d.grate.barWidth<=d.frame.length);
 near(d.sump.top,d.frame.bottom);
 const cut=p.opening(d.x,d.z);
 assert(cut.openBore);
 near(cut.seat+d.grate.depth,cut.top);
 assert(!p.opening(d.x+.2,d.z).openBore);
}
const [,x,y,z,dims]=covers[0];
near(x,p.cover.x);near(z,p.cover.z);near(y+.067,p.cover.y);near(dims[0],p.cover.frame.radius*2);
near(p.cover.frame.seatRadius,p.cover.lid.radius);
assert(p.cover.frame.boreRadius<p.cover.lid.radius);
near(p.cover.chamber.top,p.cover.collar.bottom);
for(const dx of [-.32,0,.32]){
 const hole=p.opening(x+dx,z);
 near(hole.collarTop+p.cover.frame.depth,hole.top);
 near(hole.seat+p.cover.lid.gasketThickness+p.cover.lid.depth,hole.top);
 assert.equal(hole.openBore,dx===0);
}
assert.equal(p.opening(256,356),null);
// Capture the original paint polygons before batching. A mark can consist of
// several station fragments, so compare both coverage and summed area.
run(`
 paintSheet=()=>({finish(){},face(points){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[2]);
  paint.push({x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
 }});
 buildCurbExtension=()=>{};
 stripeSegment('ns',4,5);intersectionMarkings(4,5);intersectionMarkings(4,6);
`);
const area=r=>(r.x1-r.x0)*(r.z1-r.z0);
const local=paint.filter(r=>r.x0>=248&&r.x1<=264&&r.z0>=328&&r.z1<=376);
for(const mark of p.markings){
 const parts=local.filter(r=>r.x0>=mark.x0-1e-6&&r.x1<=mark.x1+1e-6&&r.z0>=mark.z0-1e-6&&r.z1<=mark.z1+1e-6);
 near(parts.reduce((sum,r)=>sum+area(r),0),area(mark));
}
near(local.reduce((sum,r)=>sum+area(r),0),p.markings.reduce((sum,r)=>sum+area(r),0));

// Actual instance transforms include the existing straight sewer chord.
run('buildServiceGraph();drawServiceNetwork();');
const pipes=run('CITY_SERVICES.pipes');
for(const [k,id] of ['water','power','sanitary'].entries()){
 const main=p.utilities.mains.find(item=>item.id===id);
 const matrix=new THREE.Matrix4();pipes[k].getMatrixAt(5,matrix);
 const start=new THREE.Vector3(0,-.5,0).applyMatrix4(matrix);
 const end=new THREE.Vector3(0,.5,0).applyMatrix4(matrix);
 const point=start.clone().lerp(end,(main.a[0]-start.x)/(end.x-start.x));
 assert(point.distanceTo(new THREE.Vector3(...main.a))<p.checks.tolerance);
 near(new THREE.Vector3().setFromMatrixScale(matrix).x,main.radius,p.checks.tolerance);
}
for(const branch of p.utilities.branches){
 const trunk=p.utilities.mains.find(m=>m.id===branch.from);
 const line=new THREE.Line3(new THREE.Vector3(...trunk.a),new THREE.Vector3(...trunk.b));
 const a=new THREE.Vector3(...branch.a);
 near(line.closestPointToPoint(a,true,new THREE.Vector3()).distanceTo(a),0);
 if(['sanitary','storm'].includes(branch.service))assert(branch.b[1]>branch.a[1]);
 assert(branch.shellKg>0&&branch.wall>0&&branch.radius>branch.wall);
}
// Crossings of different services must not intersect each other's envelope.
for(const branch of p.utilities.branches)for(const main of p.utilities.mains){
 if(branch.from===main.id)continue;
 const dx=main.a[0]-branch.a[0],span=branch.b[0]-branch.a[0];
 if(dx/span<0||dx/span>1)continue;
 const y=branch.a[1]+(branch.b[1]-branch.a[1])*dx/span;
 const v=(branch.a[2]-main.a[2])/(main.b[2]-main.a[2]);
 const gap=Math.abs(y-main.a[1]-(main.b[1]-main.a[1])*v)-branch.radius-main.radius;
 assert(gap>p.utilities.bedding,branch.id+' crossing '+main.id);
}
for(const c of p.layers)near(c.kgM2,p.massKg(c.material,c.thickness));
near(p.edge.thickness,.260);
assert(p.beds(253.1,350).length===2);
for(const x of [...p.widths,253.1,258.9,261.3,...p.drains.map(d=>d.x)]){
 for(const z of [...p.stations,...p.checks.samples]){
  for(const stage of p.stages){
   const column=p.column(x,z,stage.id);
   let bottom=p.sectionFloor;
   for(const row of column){
    near(row.bottom,bottom);
    assert(row.top>row.bottom&&p.materials[row.material]);
    bottom=row.top;
   }
   near(bottom,p.height(x,z,stage.id));
  }
  near(p.height(x,z),p.surface(x,z));
  near(p.height(x,z,'formation'),p.surface(x,z)-.62);
 }
}
near(p.height(253.1,356,'trench'),p.cover.chamber.bottom-p.utilities.bedding);
near(p.height(253.1,356,'bedding'),p.cover.chamber.bottom);
near(p.height(256,350,'edge'),p.surface(256,350)-.12);
near(p.height(256,350,'binder'),p.surface(256,350)-.04);
near(p.height(248.2,354,'edge'),0);
console.log('Verve plan passed:',comparisons,'road samples,',p.markings.length,'markings, three bank ties, two inlets,',p.stages.length,'stages.');
