// Ground-floor public functions only. Exercise the compact kit against the
// actual counter dimensions, service panels and game clock in a Node VM.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const read=id=>fs.readFileSync(path.join(__dirname,'..','js',id+'.js'),'utf8');
const source=read('places/public-reception'),off={};vm.runInNewContext(source,off);
assert.equal(off.PublicReception,undefined);
const noop=()=>{},labels=[],events=[],messages=[];
const document={createElement:()=>({getContext:()=>new Proxy({fillText:s=>labels.push(s)},{get:(o,k)=>o[k]||noop})})};
const cx=vm.createContext({document,THREE,console,events,messages,CompactCity:{},assert});
const run=source=>vm.runInContext(source,cx);
function part(id,begin,end){
 const file=read(id),a=file.indexOf(begin),b=file.indexOf(end,a+1);
 assert(a>=0&&b>a,id+' '+begin);run(file.slice(a,b));
}
const near=(a,b,t=1e-5)=>assert(Math.abs(a-b)<t,a+' vs '+b);
for(const f of ['cvs','ctex','lin'])run(read('core').match(new RegExp('^function '+f+'\\(.*$','m'))[0]);
run(read('environment/weather'));
run(`
 const scene=new THREE.Scene(),V3=THREE.Vector3,SW=4,STATIC=[],places=[];
 const camera={position:new V3(173,1.62,160)},player={pos:new V3(171.4,.15,160)};
 const CITY_WORKS={panels:[],lifts:[]},weather=new CoastalWeather(172,11.25,'clear',()=>.5);
 let power=true,blocked=false;
 const cityPowerAt=()=>power,toast=label=>messages.push(label),rayWorld=()=>blocked?.7:1;
 const groundY=()=>.15,dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 globalThis.commonstreetAgentEvent=(name,data)=>events.push({name,...data});
`);
part('world','const SIDEANG=','const PASTEL=');
part('city-works','function worksPanel(','function buildLift(');
part('city-works','function worksAction(','function liftDoorOccupied(');
part('main','function canReachPlace(','function actionCtx(');
run(read('buildings/shop-geometry'));run(source);
const {PublicReception:kit}=cx;
assert.equal(kit.build(),undefined);
const hq=read('places/headquarters');
assert(hq.includes("solid(limestone,-2.96,2.96,.15,1.08,10,10.92);box(m.darkWood,-3.02,3.02,1.08,1.15,9.96,10.96)"));
const {scene,player,weather,camera,post,CITY_WORKS,STATIC,worksAction,nearPlace}=run(`
 const M=sideFrame({x0:136,x1:184,z0:136,z1:184},'E');
 const post={room:'Public records',actor:{}},office={name:'Old Town headquarters',posts:[post]};
 places.push({kind:'police',office,door:lpt(M,0,-1.8),interact:lpt(M,0,8.6)});
 ({scene,player,weather,camera,post,CITY_WORKS,STATIC,worksAction,nearPlace})
`);
const root=kit.build();
assert(root?.parent===scene&&kit.build()===root);
assert.equal(scene.children.length,1);assert.equal(CITY_WORKS.panels.length,2);
const front=run('lpt(M,0,9.96)');near(root.position.x+.50,front.x);
const at=(x,z,y=.15)=>{player.pos.set(x,y,z);return worksAction(player.pos);};
const advance=delta=>kit.tick(delta,player);
assert.equal(at(171.4,160),null);assert.equal(nearPlace().office.name,'Old Town headquarters');
for(const r of STATIC){
 assert(r.x0>=169.04&&r.x1<=170.04&&r.z0>=156.98&&r.z1<=163.02,'counter-only contacts');
 assert(r.y0>=1.15&&r.h>r.y0&&r.h<2);
}
advance(.016);assert(root.visible);
for(const word of ['Visitor guide','OLD TOWN','PUBLIC RECORDS','Lighthouse Cove','11:15','01   ·   Staff at counter'])
 assert(labels.includes(word),word);
const display=root.getObjectByName('Visitor information · live'),hinge=root.getObjectByName('Visitor directory · page hinge');
const hour=root.getObjectByName('Lobby hour hand'),minute=root.getObjectByName('Lobby minute hand');
// Raycast the actual front faces after batching. The two labels, binder
// and back of house screen all need a clear line to their own reader.
function readable(eye,local,name){
 root.updateMatrixWorld(true);
 const from=new V(...eye),target=root.localToWorld(new V(...local)),distance=from.distanceTo(target);
 const ray=new THREE.Raycaster(from,target.sub(from).normalize(),0,distance+.04);
 const hit=ray.intersectObject(root,true).find(r=>r.object.visible&&r.object.parent.visible);
 assert.equal(hit?.object.name,name);
 near(hit.distance,distance,.0002);
}
readable([170.75,1.78,157.92],[2.08,.326,.205],display.name);
readable([170.75,1.74,162.1],[-2.032,.0347,.263],'Next sheet');
readable([171.4,1.78,160],[-.739,.092,.326],'Oak and printed stock');
readable([174,1.74,160],[3.296,.822,-2.441],'Oak and printed stock');
readable([168.2,1.7,160.74],[-.74,.345,-.288],'Staff terminal');
const tex=display.material.map,last=tex.version;
advance(.25);assert.equal(tex.version,last);
near(hour.rotation.z,-Math.PI*11.25/6);near(minute.rotation.z,-Math.PI*.5);
weather.hour=19.75;advance(.1);
near(minute.rotation.z,-1.5*Math.PI);assert(labels.includes('19:45'));
post.actor=null;advance(.1);assert(labels.includes('01   ·   Records desk'));
const kiosk=()=>at(170.75,157.92),binder=()=>at(170.75,162.1);
for(const label of ['Waiting area','Lift','Public records']){
 assert.equal(kiosk().label,'VISITOR GUIDE');kiosk().fn();assert(labels.slice(-5).includes(label));
}
kiosk().fn();advance(14);assert(labels.slice(-5).includes('Public records'));
run('power=false');advance(.03);assert(!display.visible&&!root.getObjectByName('Records terminal').visible);
assert.equal(kiosk().label,'NO POWER');kiosk().fn();assert(messages.at(-1).includes('printed'));
for(const hz of [24,30,60]){
 const before=events.length;
 assert.equal(binder().label,'TURN PAGE');
 binder().fn();binder().fn();assert.equal(events.length,before+1);
 for(let n=0;n<hz/3;n++)advance(1/hz);
 assert(hinge.visible&&hinge.rotation.z>1.2&&hinge.rotation.z<2.1);
 const sweep=new THREE.Box3().setFromObject(hinge);
 assert(sweep.min.x>169.6&&sweep.max.x<170.04&&sweep.max.y<1.42);
 assert.equal(binder().label,'TURNING PAGE');advance(.4);
 assert(!hinge.visible);
}
run('power=true;blocked=true');advance(.01);assert(display.visible);
assert.equal(kiosk(),null);assert.equal(binder(),null);
run('blocked=false');assert.equal(at(170.75,162.1,3.8),null);
assert.equal(at(168.2,161.5),null);assert.equal(at(168.2,159.4),null);
let draws=0,tris=0;
root.traverseVisible(o=>{
 if(!o.isMesh)return;
 const g=o.geometry;
 assert([...g.attributes.position.array,...g.attributes.normal.array].every(Number.isFinite));
 draws++;tris+=g.index.count/3;
});
assert(draws<=18&&tris<16000);
const bounds=new THREE.Box3().setFromObject(root);
assert(bounds.min.y>.149&&bounds.max.y<3.45);
assert(bounds.min.z>155.49&&bounds.max.z<165);
assert(bounds.max.x<170.04,'No projection into approach');
camera.position.set(100,2,155);player.pos.set(100,.15,155);advance(.1);assert(!root.visible);
player.pos.set(171.4,.15,160);advance(.1);assert(root.visible,'visible on map arrival');
camera.position.set(172,1.8,160);advance(.1);assert(root.visible);
console.log('Public desk and wing controls passed.',{draws,tris,contacts:STATIC.length});
