// Inspect the mould, lettering coordinates and the moving liquid cut in real Three.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const marks=[],noop=()=>{};
const document={createElement:()=>({getContext:()=>({
 fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,stroke:noop,
 fill:noop,save:noop,restore:noop,translate:noop,scale:noop,
 fillText:(letter,x,y)=>marks.push({letter,x,y}),measureText:s=>({width:22*s.length})
})})};
const ctx=vm.createContext({THREE,document,window:{}});
vm.runInContext(read('lib/cannon.js'),ctx);
vm.runInContext(read('js/scenery/soundings.js'),ctx);
const {Soundings:S}=ctx,C=ctx.window.CANNON;
function near(a,b,eps=.00005){assert(Math.abs(a-b)<eps,a+' vs '+b);}
const specimens=[];
for(const lod of [0,1,2]){
 const root=S.build(lod);specimens.push(root);
 const bounds=new THREE.Box3().setFromObject(root),dims=bounds.getSize(new V());
 near(bounds.min.y,0);near(dims.x,.067,.0006);near(dims.z,.067,.0006);near(dims.y,.210);
 let triangles=0,bytes=0;
 for(const o of root.children){
  const g=o.geometry;
  for(const a of Object.values(g.attributes)){
   assert(a.array.every(Number.isFinite));bytes+=a.array.byteLength;
  }
  triangles+=(g.index?.count??g.attributes.position.count)/3;
  bytes+=g.index?.array.byteLength||0;
  if(o.material.map){
   const {width,height}=o.material.map.image;
   bytes+=width*height*4;
  }
 }
 assert(triangles<[24600,7500,450][lod]&&bytes<[1800000,650000,150000][lod]);
 console.log('Soundings detail',lod,{triangles,draws:root.children.length,bytes});
}
const root=specimens[0],[pet,cap,wrap]=root.children;
const feet=pet.geometry.attributes.position;
let toeCount=0;
for(let i=0;i<feet.count;i++)if(feet.getY(i)<1e-7)toeCount++;
assert.equal(toeCount,5);
near(wrap.geometry.parameters.height,.046);
const reader=new THREE.Raycaster(new V(0,.084,.2),new V(0,0,-1));
const front=reader.intersectObject(wrap)[0];near(front.uv.x,.25);
reader.set(new V(0,.084,-.2),new V(0,0,1));
near(reader.intersectObject(wrap)[0].uv.x,.75);
const title=marks.slice(0,9);
assert.equal(title.map(m=>m.letter).join(''),'SOUNDINGS');
near((title[0].x+title[8].x+22)/2,256);
assert(marks.map(m=>m.letter).join('').includes('500 mL'));
const shader={...THREE.ShaderLib.standard,uniforms:{}};
pet.material.onBeforeCompile(shader);
assert(shader.fragmentShader.includes('mouldN')&&shader.fragmentShader.includes('meniscus'));
const print={...THREE.ShaderLib.standard,uniforms:{}};
wrap.material.onBeforeCompile(print);
assert(print.fragmentShader.includes('!gl_FrontFacing'),'ink only on the outside of the paper');
assert(shader.fragmentShader.includes('dot(fillPlane,vec4(bottleP,1.))')&&shader.vertexShader.includes('bottleP=position'));
const body=new C.Body({mass:S.mass});
body.addShape(new C.Box(new C.Vec3(.0335,.105,.0335)));
const {surface,plane}=root.userData.liquid;
near(-plane.w,.059,.001);
assert(-plane.w<.061,'water just below the label');
assert.equal(shader.uniforms.fillPlane.value,plane);
for(const hz of [24,30,60]){
 for(let i=0;i<=hz*2;i++){
  const a=Math.PI*i/hz;
  body.quaternion.setFromEuler(a,.85*a,.71*a);
  body.velocity.x=2*Math.sin(a);
  S.update(root,i===hz?.33:1/hz,body);
  const gravity=new V(plane.x,plane.y,plane.z).applyQuaternion(body.quaternion);
  assert(gravity.y>.90,'plane follows gravity with bounded slosh');
  const {attributes:{position:p},drawRange:d}=surface.geometry;
  assert(d.count>120&&d.start>=0);
  for(let i=0;i<d.count;i+=3){
   const k=surface.geometry.index.array[i];
   const v=new V().fromBufferAttribute(p,k);
   assert(Math.abs(v.x*plane.x+v.y*plane.y+v.z*plane.z+plane.w)<.000001,'constant apparent potential');
   assert(v.y>=0&&v.y<=.194&&Math.hypot(v.x,v.z)<.0332,'liquid inside bottle');
  }
 }
}
const exhibit=S.layout.build(),poses=S.layout.beginProof(exhibit);
const tableShader={...THREE.ShaderLib.standard,uniforms:{}};
exhibit.children[1].material.onBeforeCompile(tableShader);
for(const [index,[title,from,to,fov]] of S.layout.views.entries()){
 poses.show(index);
 assert.equal(tableShader.uniforms.prone.value,index===3||index===5?1:0,'contact follows the pose');
 const sample=exhibit.children[0],camera=new THREE.PerspectiveCamera(fov,1,.04,120);
 camera.position.fromArray(from);camera.lookAt(new V(...to));camera.updateMatrixWorld();
 sample.updateMatrixWorld(true);
 const bounds=new THREE.Box3(),point=new V();
 for(const part of sample.children){
  const p=part.geometry.attributes.position;
  for(let i=0;i<p.count;i++)bounds.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(part.matrixWorld));
 }
 assert(Math.abs(bounds.min.y)<.001,'foot contact '+title);
 if(index===3)assert(bounds.max.y<.068&&Math.abs(sample.userData.liquid.plane.y)<1e-6);
 if(index>3)continue;
 for(const part of sample.children){
  const p=part.geometry.attributes.position;
  for(let i=0;i<p.count;i+=5){
   const v=new V().fromBufferAttribute(p,i).applyMatrix4(part.matrixWorld).project(camera);
   assert(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1,'complete proof view '+title);
  }
 }
}
poses.restore();
assert(!exhibit.children[0].userData.prone);
console.log('Dimensions, cap and wrap orientation, water level, camera stations and pose restoration passed.');
