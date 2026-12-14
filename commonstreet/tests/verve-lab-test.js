// Run the isolated Workshop layout and controller in the preview's order.
// No street globals, collision hooks, audio, sky loader or city renderer.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const node=()=>({children:[],hidden:true,value:'',classList:{add(){}},
 replaceChildren(){this.children=[];},append(el){this.children.push(el);},
 setAttribute(key,v){this[key]=v;}});
const dom={},nav=node();
const el=id=>dom[id]??=node();
const document={getElementById:el,querySelector:()=>nav,createElement:node};
const ctx=vm.createContext({THREE,document,RepairYard:{layout:{}},Waterworks:{layout:{}}});
function load(name){
 const file=path.join(__dirname,'../js',name+'.js');
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
}
load('ui/room-tour');
assert(!ctx.RoomTour.layouts['verve-cover']);
for(const name of ['works-plan','section','ironwork','lab'])load('streets/verve/'+name);
load('ui/room-tour');
const plan=ctx.VerveWorksPlan;
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' vs '+y);
function inspect(id){
 const scene=new THREE.Scene();
 const key=new THREE.DirectionalLight();
 el('light').value='day';
 const tour=ctx.RoomTour.load(id,scene,{key,ground:{},rim:{},fill:{}},()=>{});
 assert.equal(scene.children.length,1);
 assert.equal(el('verveControls').hidden,false);
 assert.equal(nav.children.length,tour.spec.views.length);
 for(const [i,button] of nav.children.entries()){
  button.onclick();
  assert.equal(button['aria-pressed'],'true');
  assert.equal(tour.index,i);
  const camera=new THREE.PerspectiveCamera(45,16/9,.01,100);
  tour.cameraAt(camera,0,0,1);
  camera.updateMatrixWorld(true);
  const [,eye,aim,fov]=tour.spec.views[i];
  near(camera.position.distanceTo(new THREE.Vector3(...eye)),0);
  const point=new THREE.Vector3(...aim).project(camera);
  near(point.x,0);near(point.y,0);near(camera.fov,fov);
  camera.aspect=.65;tour.cameraAt(camera,.5,-.21,.84);
  assert(camera.projectionMatrix.elements.every(Number.isFinite));
 }
 tour.select(0);
 return tour;
}
for(const [id,d,partName,shellName] of [
 ['verve-cover',plan.cover,'CITY SEWER','Sanitary riser'],
 ['verve-grate',plan.drains[0],'Storm grille','Catch basin']
]){
 const tour=inspect(id),root=tour.root,part=root.getObjectByName(partName);
 const shell=root.getObjectByName(shellName),plane=shell.material.clippingPlanes[0];
 const cap=root.getObjectByName('Concrete section');
 const rig=()=>root.getObjectByName('Portable screw lift');
 const state=()=>root.userData.reading;
 assert.equal(root.children.length,1);assert.equal(root.children[0].name,d.id);
 assert.equal(state().id,d.id);assert(!rig());
 near(state().kg,part.userData.kg);
 assert(state().kg>0&&part.material.roughness>=.74);
 near(root.children[0].getWorldPosition(new THREE.Vector3()).x,0);
 near(root.children[0].getWorldPosition(new THREE.Vector3()).z,0);
 const whole=plane.constant;
 tour.select(3);assert(plane.constant<whole&&cap.visible);
 const vertices=cap.geometry.attributes.position;
 let width=Infinity;
 for(let i=0;i<vertices.count;i++){
  const point=new THREE.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(cap.matrixWorld);
  near(plane.distanceToPoint(point),0);
  width=Math.min(width,Math.abs(point.z));
 }
 assert(width>.35&&width<.47);
 tour.select(4);assert(plane.constant<whole&&cap.visible);
 tour.select(2);near(plane.constant,whole);assert(!cap.visible);
 const [,eye,aim,lens]=tour.spec.views[5];
 const reference=d===plan.cover?
  [[251.86,1.42,354.95],[253.09,.092,356],45]:
  [[262.94,.82,339.3],[263.71,.027,340.63],48];
 for(const [i,n] of [d.x,plan.surface(d.x,d.z),d.z].entries()){
  near(eye[i]+n,reference[0][i]);near(aim[i]+n,reference[1][i]);
 }
 near(lens,reference[2]);
 for(const hz of [24,30,60]){
  el('verveToggle').onclick();
  for(let n=0;n<hz*3;n++)tour.update(1/hz);
  near(state().lift,.56);near(part.position.y,.56);
  near(state().workJ,part.userData.kg*9.81*.56);
  near(rig().getObjectByName('Spindles and clevises').position.y,.56);
  // Keep both spindle tips and bearing feet inside the hoist view.
  const camera=new THREE.PerspectiveCamera(45,1,.01,100);
  tour.cameraAt(camera,0,0,1);camera.updateMatrixWorld(true);
  const p=new THREE.Vector3();
  rig().traverse(o=>{
   if(!o.isMesh)return;
   const a=o.geometry.attributes.position;
   for(let i=0;i<a.count;i++){
    p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(camera);
    assert(Math.abs(p.x)<.9&&Math.abs(p.y)<.9&&Math.abs(p.z)<1);
   }
  });
  el('verveToggle').onclick();tour.update(.5);assert(state().lift<.56);
  for(let n=0;n<hz*3;n++)tour.update(1/hz);
  assert(state().seated);assert(!rig());
 }
 el('verveStage').onclick();const mounted=rig();
 assert(mounted&&state().rigged&&state().seated);
 el('verveCycle').onclick();assert(el('verveToggle').disabled);
 tour.update(.3);near(state().lift,0);
 tour.update(2.3);near(state().lift,.56);assert.equal(rig(),mounted);
 tour.update(2.5);assert(state().seated&&state().rigged);assert.equal(rig(),mounted);
 assert(!el('verveToggle').disabled);
 const check=tour.spec.beginProof(root);check.show(1);check.restore();
 assert(state().rigged&&rig()===mounted);
 el('verveStage').onclick();assert(!state().rigged&&!rig());
 el('verveLift').value='245';el('verveLift').oninput();tour.update(.5);
 near(state().lift,.245);
 const proof=tour.spec.beginProof(root);
 for(const i of tour.spec.proof){tour.select(i);proof.show(i);near(state().lift,i===2?.56:0);}
 proof.restore();near(part.position.y,.245);
 el('verveReset').onclick();assert(state().seated);assert(!rig());
 tour.dispose();
}
const tour=inspect('verve-paving'),layers=tour.root.children;
assert.equal(layers.length,plan.layers.length);
near(tour.root.userData.reading.kg,plan.layers.reduce((sum,row)=>sum+row.kgM2,0));
let bottom=-tour.root.userData.reading.depth;
for(const [i,m] of layers.entries()){
 const row=plan.layers[i];
 assert.equal(m.name,row.id);near(m.userData.kg,row.kgM2);
 const p=m.geometry.attributes.position;
 for(let n=0;n<p.count;n++){
  const y=p.getY(n)-p.getX(n)*.02;
  assert(Math.min(Math.abs(y-bottom),Math.abs(y-bottom-row.thickness))<1e-6);
 }
 bottom+=row.thickness;
}
near(bottom,0);
assert(el('verveStage').hidden);
el('verveCycle').onclick();tour.update(2.55);near(tour.root.userData.reading.depth,1.02);
tour.update(2.5);near(tour.root.userData.reading.depth,.62);
el('verveToggle').onclick();tour.update(3);
near(tour.root.userData.reading.depth,1.02);
layers.forEach((m,i)=>near(m.position.y,i*.1));
el('verveReset').onclick();near(tour.root.userData.reading.depth,.62);
tour.dispose();
console.log('Verve lab: isolated stations, hoist, section, four-view restore and paving courses passed');
