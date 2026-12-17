// Render-free Workshop with the real Cannon fixed step, material load paths,
// patch mesh and a disposable set of controls. No player or city globals.
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..'),read=file=>fs.readFileSync(path.join(base,file),'utf8');
const THREE=require('../lib/three.min.js');
class Loader{
 load(name){
  assert(fs.statSync(path.join(base,name)).size>1000);
  return new THREE.Texture();
 }
}
const context=vm.createContext({THREE:{...THREE,TextureLoader:Loader},assert,console,window:{}});
const run=src=>vm.runInContext(src,context);
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,clamp=THREE.MathUtils.clamp,V3=THREE.Vector3,CELL=64,W=16*CELL,HALF=8;
 const requestScenery=id=>{assert.equal(id,'receiving-carton');return null;};
`);
for(const file of ['vehicles/phys','environment/microclimate','places/harbor','environment/coast','environment/flotation','ui/tide-bench'])
 run(read('js/'+file+'.js'));
run(`
 const {layout,inspect}=TideBench;
 const controls={},el=id=>controls[id]??={id,querySelector:()=>({remove(){}})};
 Object.entries({payload:'parcel',fallHeight:'100',breeze:'4',waterSite:'open'}).forEach(([k,v])=>el(k).value=v);
 const root=layout.build(),test=inspect(root);
 let repaints=0;
 const update=layout.connect(root,el,()=>{repaints++;});
 update(.063);
 assert.equal(test.status().time,0,'a held object has no drop time');
 const ground=root.children.find(m=>m.material?.map&&m.geometry?.attributes.position.count===49*49);
 const base=ground.geometry.attributes.position,c=24*49+24;
 assert.equal(base.count,49*49);
 assert.equal(base.getX(c-16),-3.5);
 assert.equal(base.getZ(c+16*49),3);
 assert.equal(base.getX(c+24),82,'distant ring');
 el('liftSample').onclick();
 assert.equal(PH.w.bodies.length,2);
 assert.equal(test.status().mass,4);assert.equal(el('tidePhase').textContent,'Ready');
 el('releaseSample').onclick();
 for(let i=0;i<75;i++)update(1/30);
 const afloat=test.status();
 assert.equal(afloat.contacts,1);assert.equal(afloat.status,'Afloat');
 assert(afloat.immersed>0&&afloat.immersed<.6);
 el('tidePause').onclick();
 update(.35);
 assert.equal(test.status().time,afloat.time,'pause suppresses wall time');
 el('tideStep').onclick();
 assert(Math.abs(test.status().time-afloat.time-1/90)<1e-9);
 assert(test.status().paused);
 el('payload').value='block';el('payload').onchange();
 el('waterSite').value='harbor';el('waterSite').onchange();
 el('breeze').value=17;el('breeze').oninput();
 assert.equal(el('breezeLabel').textContent,'17 m/s');
 el('releaseSample').onclick();
 for(let i=0;i<128;i++)update(1/30);
 const sink=test.status();
 assert.equal(sink.status,'On bed');assert.equal(sink.contacts,1);
 const scene=new THREE.Scene(),sky={material:new THREE.MeshBasicMaterial()};
 test.cameraMedium(new THREE.Vector3(0,-1,0),scene,sky);
 assert(scene.fog.density>.35&&sky.material.color.r<.1);
 test.cameraMedium(new THREE.Vector3(0,1,0),scene,sky);
 assert(scene.fog.density<.03&&sky.material.color.r===1);
 assert(sink.immersed>.999);
 assert(Math.abs(root.userData.focus.y+2.34)<.015);
 el('liftSample').onclick();
 assert(test.status().held&&!test.status().paused&&test.status().contacts===0);
 const sims=[24,30,60],runs=[];
 for(const hz of sims){
  test.setup('open','parcel',1);test.setWind(3);test.release();
  for(let i=0;i<2*hz;i++)test.advance(1/hz);
  runs.push(root.userData.focus.clone());
 }
 for(const v of runs)assert(v.distanceTo(runs[0])<1e-7);
 for(let i=0;i<9;i++){
  test.setup(['beach','harbor','open'][i%3],i%2?'parcel':'block',1.35);
  test.release();test.advance(.76);
  assert(test.status().time<=.100001&&test.status().time>.088);
  assert(Number.isFinite(test.status().depth));
  assert.equal(PH.w.bodies.length,2);
  assert.equal(root.children.length,5,'single cutaway, two display samples and one splash draw');
 }
 test.dispose();assert.equal(PH.w.bodies.length,0);assert(repaints>20);
 console.log('Shoreline cutaway, controls, single step, repeatable 24/30/60 Hz, stalled frame and water contact passed.');
`);
