// Project the actual crossing fixtures into the on-foot opening frame.
// Never hide the housing to fix the camera. It must be present on a turn.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8');
const g=vm.createContext({THREE,assert,console});
const run=s=>vm.runInContext(s,g);
const part=(id,start,end)=>{
 const src=read(id),a=src.indexOf(start),b=src.indexOf(end,a);
 assert(a>=0&&b>a);run(src.slice(a,b));
};
run(`
 const V3=THREE.Vector3,CELL=64,N=16,HALF=8,W=CELL*N,scene=new THREE.Scene();
 const lerp=(a,b,t)=>a+(b-a)*t,clamp=THREE.MathUtils.clamp;
 const STATIC=[],MAT={},ACCESS={grid:new Map()},traceCove=()=>1;
 const cellKey=(x,z)=>Math.floor(x/CELL)*N+Math.floor(z/CELL);
 const blocks=Array.from({length:N*N},()=>({bld:[],residual:[]}));
 const noop=()=>{},cyl=noop,plainBox=noop,worksBeam=noop,lin=c=>new THREE.Color(c);
 const meshes=[];
 const addGeo=(mat,geo)=>{if(geo.parameters?.width===.59)meshes.push(geo);};
`);
run(read('streets/street-plan'));run(read('streets/street-signals'));
part('main','const STREET_START=','function makePlayerChar');
part('main','function cameraClearance(','function updateDrivingLight(');
part('game','function traceBox(','const los=');
run(`
 makeStreetSigns=noop;pedestrianAtlas=()=>new THREE.Texture();signFace=noop;
 buildTrafficLights({node:(i,j)=>i===4&&j===5,road:()=>false});
 const displays=STATIC.filter(s=>s.y0===2.085);
 assert.equal(displays.length,8);
 assert.equal(meshes.length,8);
 for(const m of meshes){
  m.computeBoundingBox();
  const {min,max}=m.boundingBox;
  assert(displays.some(b=>Math.max(Math.abs(b.x0-min.x),Math.abs(b.x1-max.x),
   Math.abs(b.z0-min.z),Math.abs(b.z1-max.z),Math.abs(b.y0-min.y),Math.abs(b.h-max.y))<.00004));
 }
 const {x,z}=STREET_START;
 const target=new V3(x,.15,z);
 function inFrame(distance,aspect){
  const camera=new THREE.PerspectiveCamera(aspect<1?68:56,aspect,.12,2600);
  camera.position.set(x,2.31,z-distance);camera.lookAt(x,1.58,z+3);camera.updateMatrixWorld();
  const view=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  return meshes.filter(m=>m.boundingBox.distanceToPoint(camera.position)<2&&view.intersectsBox(m.boundingBox)).length;
 }
 assert(inFrame(4.55,16/9)>0,'reproduce obstructed original opening');
 for(const aspect of [.48,1,4/3,16/9,2.4,3.1])assert.equal(inFrame(walkingBoom(0),aspect),0,String(aspect));
 for(let k=0;k<=140;k++){
  const v=k*.05;assert(walkingBoom(v)>=3.78&&walkingBoom(v)<=4.55);
  assert.equal(walkingBoom(v),walkingBoom(-v));assert(walkingBoom(v+.01)>=walkingBoom(v));
 }
 // The bench and both shoes used to be below the bottom of a low
 // follow view. Sample the full-body envelope in all common orientations.
 for(const site of ['press-bench','treadmill','spin-bike','bicycle'])for(const aspect of [4/3,16/9,2.4]){
  const drop=followOffset(site,site==='bicycle',null),d=walkingBoom(0);
  const cam=new THREE.PerspectiveCamera(56,aspect,.12,2600);
  const body=site==='press-bench'?[[-.82,.45],[-.48,.82],[0,.43],[.72,.1],[.97,.04]]:
   [[0,.1],[0,1.57],[.30,1.22],[-.21,.23]];
  for(const dir of [0,.83,1.57,3.14]){
   cam.position.set(-Math.sin(dir)*d,2.16,-Math.cos(dir)*d);
   cam.lookAt(Math.sin(dir)*3,1.43-drop*(1+3/d),Math.cos(dir)*3);
   cam.updateMatrixWorld();
   for(const [z,y] of body){
    const q=new V3(0,y,z).project(cam);
    assert(Math.abs(q.x)<.88&&Math.abs(q.y)<.95,site+' framing '+dir+' '+q.y);
   }
  }
 }
 assert.equal(followOffset(null,false,null),0);
 // A thin wall can be between the just-interpolated eye and the subject
 // even after the new goal has cleared it.
 const slab={x0:x-.37,x1:x+.37,z0:z-2.1,z1:z-2,y0:.1,h:4};
 blocks[cellKey(x,z)].bld.push(slab);
 for(const [rate,stall] of [[24,0],[30,0],[60,0],[30,.1]]){
  const eye=new V3(x,2.31,z-3.78),goal=new V3(x+1.55,2.31,z-3.78);
  assert.equal(cameraClearance(x,1.77,z,goal.x,goal.y,goal.z),1);
  let clamped=false;
  for(let i=0;i<rate*2;i++){
   const dt=stall&&i===7?stall:1/rate;
   eye.lerp(goal,1-Math.exp(-11*dt));clamped=constrainEye(target,1.77,eye,goal)||clamped;
   assert.equal(rayWorld(x,z,eye.x,eye.z,1.77,eye.y,.12),1,'eye passed behind the corner');
  }
  assert(clamped);assert(eye.distanceTo(goal)<.0001);
 }
`);
console.log('Opening frame clear at six aspect ratios, eight crossing bounds matched, and eased eye clears a corner at 24/30/60 Hz plus a stall.');
