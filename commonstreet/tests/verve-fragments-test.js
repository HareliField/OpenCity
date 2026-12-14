// The six loose plates use the shipped physics and one local test field.
// Compare their moving visual geometry to the actual CANNON hulls. GPU
// lighting and tyre response require a separate muted street inspection.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const g=vm.createContext({window:{},THREE,console});
function load(file){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),g,{filename:file});
}
load('lib/cannon.js');
vm.runInContext('const CANNON=window.CANNON;',g);
load('js/vehicles/phys.js');
for(const name of ['works-plan','ground-field','section','fragments'])load('js/streets/verve/'+name+'.js');
vm.runInContext('physInit();physRemove(PH.ground);globalThis.world=PH.w;',g);
const {VerveField,VerveWorksPlan,VerveFragments,world}=g;
const field=VerveField.create({x0:256.5,x1:260.5,z0:353.5,z1:357.5},.05,VerveWorksPlan.surface);
const x=258.45,z=355.52;
field.brush(x,z,.84,(n,dx,dz)=>{
 const r=Math.hypot(dx,dz);
 const cut=.15*(1-VerveField.ramp(.27,.64,r));
 const lip=.013*VerveField.ramp(.57,.64,r)*(1-VerveField.ramp(.65,.81,r));
 field.set(n,field.datum[n]-cut+lip);
});
field.flush();field.install();
const root=new THREE.Group(),debris=VerveFragments.create(root,field.height);
const visible=()=>root.children.filter(o=>o.visible&&o.isMesh);
const done=debris.warm(),primed=visible()[0].material;
assert.equal(visible().length,1);
const shader={...THREE.ShaderLib.standard,uniforms:{}};
primed.onBeforeCompile(shader);
assert(shader.fragmentShader.includes('float quartz'));
assert(shader.vertexShader.includes('margin=plateEdge'));
assert(shader.fragmentShader.includes('float ragged=')&&shader.fragmentShader.includes('float branch='));
assert.equal(shader.fragmentShader.split('#include <color_fragment>').length,2);
assert(!shader.fragmentShader.includes('vColor.r'),'avoid multiplying colour twice');
done();assert.equal(visible().length,0);
let worst=0,triangles=0;
function inspect({mesh,p,b}){
 assert.equal(mesh.geometry,p.geo);assert.equal(mesh.material,primed);assert.equal(b.shapes.length,1);
 const hull=b.shapes[0];
 const points=p.all.map((v,i)=>{
  assert.deepEqual(hull.vertices[i].toArray(),v);
  return new THREE.Vector3(...v);
 });
 const trianglesOfHull=[];
 let volume=0;
 for(const [i,f] of p.faces.entries()){
  assert.deepEqual(hull.faces[i],f);
  for(let k=1;k<f.length-1;k++){
   const tri=new THREE.Triangle(points[f[0]],points[f[k]],points[f[k+1]]);
   trianglesOfHull.push(tri);volume+=tri.a.dot(tri.b.clone().cross(tri.c))/6;
  }
 }
 assert(Math.abs(b.mass-volume*VerveWorksPlan.materials.asphalt.kgM3)<1e-8);
 const geo=p.geo,attr=geo.attributes.position;
 const edge=geo.attributes.plateEdge;
 assert(edge.count===attr.count&&edge.itemSize===4);
 assert.equal(edge.getZ(0),0);assert.equal(edge.getZ(1),0);
 assert(edge.getW(0)>=0&&edge.getW(0)<=1);
 const cornerDistances=points.map(()=>Infinity);
 const q=new THREE.Vector3(),near=new THREE.Vector3();
 for(let i=0;i<attr.count;i++){
  q.fromBufferAttribute(attr,i);
  let d=Infinity;
  for(const t of trianglesOfHull)d=Math.min(d,q.distanceTo(t.closestPointToPoint(q,near)));
  worst=Math.max(worst,d);
  for(let j=0;j<points.length;j++)cornerDistances[j]=Math.min(cornerDistances[j],points[j].distanceTo(q));
  assert(d<.002,'visual relief more than two millimetres from rigid shell');
  assert(near.fromBufferAttribute(geo.attributes.normal,i).length()>.999);
 }
 assert(cornerDistances.every(d=>d<1e-6),'contact corners preserved');
 triangles+=geo.index.count/3;
}
for(const hz of [24,30,60]){
 debris.release(x,z,7);assert.equal(world.bodies.length,7);
 assert.equal(visible().length,6);assert.equal(debris.pieces.length,6);
 if(hz===24){
  debris.pieces.forEach(inspect);
  assert.equal(new Set(debris.pieces.map(({p})=>p.geo.attributes.plateEdge.getW(0))).size,6);
 }
 for(let frame=0;frame<hz*5;frame++){
  const dt=frame===5?.103:1/hz;
  g.physStep(dt);debris.step(dt);
  for(const {mesh,b} of debris.pieces){
   assert(mesh.position.distanceTo(b.position)<1e-7);
   for(const component of ['x','y','z','w'])assert.equal(mesh.quaternion[component],b.quaternion[component]);
   assert(Math.abs(mesh.quaternion.length()-1)<1e-5);
   assert(field.contains(b.position.x,b.position.z)&&b.position.y>-.10);
  }
 }
 const r=debris.report();
 assert(r.plates.every(p=>p.speed<.07&&Math.abs(p.gap)<.002),JSON.stringify(r));
 debris.reset();assert.equal(visible().length,0);assert.equal(world.bodies.length,1);
}
assert(worst>.001&&triangles<3500);
debris.release(x,z,7);debris.release(x,z,8);debris.release(x,z,9);debris.release(x,z,10);
assert.equal(visible().length,18);assert.equal(world.bodies.length,19);
debris.reset();assert.equal(world.bodies.length,1);
console.log('Verve fragments: 6 hulls,',triangles,'triangles, max relief', (1000*worst).toFixed(3),
 'mm, 24/30/60 Hz with stall, settling, reset and reserve passed.');
