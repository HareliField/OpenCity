// Execute the review-only horizon against the real district and street grid.
// A ray sees the shell, but no collision or gameplay registry is provided.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..','js',file+'.js'),'utf8');
function slice(file,start,end){
 const source=read(file),a=source.indexOf(start),b=source.indexOf(end,a);
 assert(a>=0&&b>a);
 return source.slice(a,b);
}
function measure(level){
 const surface=vertexColors=>new THREE.MeshStandardMaterial({vertexColors});
 const g=vm.createContext({
  THREE,QUALITY:{level},scene:new THREE.Scene(),ORIGINAL_GRID:8,N:16,W:1024,CELL:64,HALF:8,
  document:{getElementById(){return null;}},qp:new URLSearchParams('district=verve'),
  VerveReview:{},VerveSite:null,PAVING:{paint:surface(true)},
  MAT:{grass:surface(false),asphalt:surface(false),sidewalk:surface(false),fac:{brick_tan:surface(true),panels:surface(true)}},
  TLD:{load(src){assert(fs.existsSync(path.join(__dirname,'..',src)));return new THREE.Texture();}}
 });
 for(const code of [
  read('streets/street-plan'),slice('world','function districtOf','const SIDEANG'),
  slice('city-works','const CITY_WORKS','const RIVERSIDE_PARKING'),
  slice('core','function mergeGeos','function flushBuckets'),
  slice('streets/street-surface','const LINE_WHITE','function stripeSegment'),
  slice('scenery/city-vegetation','function bindFallbackCanopy','function forestSurface'),
  'function forestSurface(){}',read('ui/district-test'),read('streets/verve/sightlines')
 ])vm.runInContext(code,g);
 const {DistrictTest:d,VerveSightlines:v}=g;
 assert.equal(v.install(d),null,'survey view unchanged');
 g.VerveSite={revision:'street'};
 assert.equal(v.install(null),null);
 assert.equal(v.install({...d,key:'shore'}),null);
 assert.equal(g.scene.children.length,0);
 const set=v.install(d);
 assert.equal(g.scene.children.length,1);
 assert(set.children.length<=12);
 let triangles=0,shadowCalls=0;
 for(const m of set.children){
  const {attributes:a,index}=m.geometry;
  triangles+=index.count/3*(m.isInstancedMesh?m.count:1);
  if(m.castShadow)shadowCalls++;
  for(const [name,attr] of Object.entries(a)){
   assert.equal(attr.count,a.position.count,m.name+' '+name);
   assert(attr.array.every(Number.isFinite));
  }
  assert(index.array.every(i=>i<a.position.count));
  if(a.fac)assert(a.fac2&&a.uv&&a.color&&a.fac.itemSize===4);
  if(!m.isInstancedMesh)for(let i=0;i<a.position.count;i++){
   assert(!d.inside(a.position.getX(i),a.position.getZ(i),.0001),m.name+' enters the live street');
  }
 }
 assert(triangles<=100000,triangles+' triangles');
 const cast=(x,y,z,dx,dy,dz,objects)=>{
  const ray=new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(dx,dy,dz).normalize());
  return ray.intersectObjects(objects,false)[0];
 };
 const ground=[set.getObjectByName('Street margins')],walk=[set.getObjectByName('Walks')];
 const skyline=[set.getObjectByName('Facing blocks'),set.getObjectByName('Roofline')];
 const paint=[set.getObjectByName('Beyond the stop bars')];
 assert(!cast(256,10,352,0,-1,0,ground),'excavation stays open');
 const exits=[];
 for(const x of [192,256,320])for(const s of [-1,1])exits.push([x,s<0?312:392,0,s]);
 for(const z of [320,384])for(const s of [-1,1])exits.push([s<0?184:328,z,s,0]);
 for(const [x,z,dx,dz] of exits){
  assert(cast(x,1.7,z,dx,0,dz,skyline),'open skyline at '+[x,z]);
  assert(cast(x+.02*dx,1,z+.02*dz,0,-1,0,ground));
  assert(!cast(x-.02*dx,1,z-.02*dz,0,-1,0,ground));
  assert(cast(x+16*dx+9*dz,1,z+16*dz+9*dx,0,-1,0,walk));
  if(z!==384)assert(cast(x+16*dx+.13*dz,1,z+16*dz+.13*dx,0,-1,0,paint),'missing median at '+[x,z]);
 }
 assert(!cast(288,180,288,0,-1,0,skyline),'park kept clear');
 for(const [x,z,roof] of [[352,286,4.42],[352,349,8.33],[284,405,11.05],[225,400,5.4]]){
  const hit=cast(x,1,z-38,0,0,1,skyline);
  assert(hit&&hit.point.z<z);
  const a=hit.object.geometry.attributes.fac2;
  assert(Math.abs(a.getX(hit.face.a)-roof)<.001,'surveyed roof at '+[x,z]);
 }
 console.log('Verve q='+level,triangles,'triangles,',set.children.length,'main batches,',shadowCalls,'shadow casters');
 return triangles;
}
assert(measure(0)<measure(2));
