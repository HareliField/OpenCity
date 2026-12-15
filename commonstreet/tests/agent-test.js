// Contract checks for the controller with an instrumented simulation tick.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'../js/agent-controller.js'),'utf8');
const element = {append(){},addEventListener(){},querySelector(){return element;},
 classList:{contains(){return false;}},textContent:'Sound off'};
const calls=[];
const context=vm.createContext({
 qp:new URLSearchParams('agent=1'),time:0,state:'play',structuredClone,
 window:{addEventListener(){}},document:{body:element,head:element,createElement(){return element;}},
 MutationObserver:class {observe(){}},navigator:{},$:()=>element,policeDesk:{open:false},cityMap:{open:false},
 shopOpen:false,deskStation:null,player:{pos:{x:1,y:0,z:2},yaw:0,own:{},ammo:{},cash:0},
 wanted:0,heat:0,evadeT:0,LAW:{checked:new Set(),plates:new Map()},TRAFFIC_PATROL:{limit:null,posts:[]},PoliceDepartment:{tickets:[]},cameraMode:0,camYaw:0,lookYaw:0,lookPitch:0,
 caseCamera:{enabled:false},canFollowStreetCase:()=>false,camera:{position:{x:0,y:2,z:0}},robbing:null,actionCtx:()=>null,
 step(dt,input){calls.push({...input});context.time+=dt;},drawMap(){},hud(){},renderFrame(){},clock:{getDelta(){}}
});
vm.runInNewContext(source,{qp:new URLSearchParams()}); // Human mode has no controller dependency.
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/environment/weather.js'),'utf8'),context);
vm.runInContext('const weather=new CoastalWeather(30,10),weatherCover=null',context);
vm.runInContext(source,context);
const run=context.window.commonstreetAgent.run;
assert.equal(run({op:'observe'}).paused,true);
assert.throws(()=>run({op:'profile'}),/profile=1/);
context.window.commonstreetFrameProfile={report:(offset,limit)=>({offset,limit})};
assert.equal(run({op:'profile',offset:120,limit:60}).offset,120);
assert.equal(run({op:'profile'}).limit,0);
assert.throws(()=>run({op:'profile',limit:121}));
assert.throws(()=>run({op:'profile',offset:-1}));
delete context.window.commonstreetFrameProfile;
assert.equal(run({op:'environment'}).clock,'10:00');
assert(run({op:'help'}).weatherTypes.includes('storm'));
assert.throws(()=>run({op:'step',forward:1,ticks:.5}));
assert.throws(()=>run({op:'step',forward:2}));
assert.equal(calls.length,0);
run({op:'step',ticks:3,forward:1,turn:-1,fire:true});
run({op:'step'});
assert.equal(calls.length,4);
assert.equal(calls[2].fire,true);
assert.equal(calls[3].fire,false);
assert.equal(calls[3].forward,0);
assert.throws(()=>run({op:'stats',cash:150,armor:-1}));
assert.equal(context.player.cash,0);
run({op:'clock',paused:false});
assert.throws(()=>run({op:'step'}));
const start=run({op:'observe'}).cursor;
for(let i=0;i<513;i++) context.commonstreetAgentEvent('message',{text:'event '+i});
const journal=run({op:'events',after:start});
assert.equal(journal.missed,1);
assert.equal(journal.events.length,512);
journal.events[0].text='modified';
assert.equal(run({op:'events',after:start}).events[0].text,'event 1');
assert.equal(run({op:'events',after:journal.cursor}).events.length,0);
const followCase={op:'act',action:'followStreetCase'};
assert.throws(()=>run(followCase),/Action unavailable/);
context.canFollowStreetCase=()=>true;
context.toggleCaseCamera=()=>{context.caseCamera.enabled=!context.caseCamera.enabled;};
assert.equal(run(followCase).camera.mode,'case');
assert.equal(run(followCase).camera.mode,'follow');
let timer;
context.setTimeout=(fn,ms)=>{timer={fn,ms};return timer;};
context.clearTimeout=handle=>{assert.equal(handle,timer);timer=null;};
assert.throws(()=>run({op:'clock',paused:false,seconds:0}));
assert.throws(()=>run({op:'clock',paused:false,seconds:61}));
assert.throws(()=>run({op:'clock',paused:true,seconds:12}));
assert.equal(run({op:'clock',paused:false,seconds:12}).paused,false);
assert.equal(timer.ms,12000);timer.fn();
assert.equal(run({op:'observe'}).paused,true);
assert.equal(run({op:'events',after:run({op:'observe'}).cursor-1}).events.at(-1).type,'sample-end');
run({op:'clock',paused:false,seconds:8});
run({op:'clock',paused:true});assert.equal(timer,null);
// Reuse a controller route under a plain clock, even without a codec.
const rider=context.window.commonstreetAgent;
const drive={op:'clock',paused:false,seconds:7,lookYaw:.29,moves:[{seconds:1,forward:.41},{seconds:.5,turn:-.27}]};
assert.throws(()=>run({...drive,seconds:undefined}),/duration/);
assert.throws(()=>run({...drive,moves:[{seconds:.7,forward:4}]}));
assert(rider.paused&&!timer);
run(drive);
const runningTimer=timer;
assert.equal(timer.ms,7000);assert.equal(context.lookYaw,.29);
assert.throws(()=>run({...drive,lookYaw:9}));assert.equal(timer,runningTimer);
for(let i=0;i<30;i++)assert.equal(rider.cue(1/30).forward,.41);
for(let i=0;i<15;i++)assert.equal(rider.cue(1/30).turn,-.27);
assert.equal(rider.cue(.02).turn,0);
timer.fn();assert(rider.paused);assert.equal(rider.cue(.1),null);
run(drive);run({op:'clock',paused:true});
assert(rider.paused&&!timer);assert.equal(rider.cue(.1),null);
context.StreetFurniture={survey:()=>({counts:{bench:3}})};
context.auditSceneDraws=()=>({main:{triangles:300}});
assert.equal(run({op:'fixtures'}).counts.bench,3);
assert.equal(run({op:'draws'}).main.triangles,300);
console.log('Agent mode isolation, bounded input, stat validation, event cursors and case camera passed.');
// Exercise the same programmed move sequence without requiring a GPU codec.
let ended;
context.MotionCapture={session:()=>({info:()=>({supported:true}),record(seconds,title,done){
 assert.equal(seconds,3);ended=done;return {recording:true};
}})};
context.renderer={domElement:{}};
vm.runInContext(source,context);
const filmed=context.window.commonstreetAgent, take=filmed.run;
assert.throws(()=>take({op:'film',seconds:9}));
assert.throws(()=>take({op:'film',seconds:2,moves:[{seconds:3}]}));
assert.throws(()=>take({op:'film',seconds:2,moves:[{seconds:1,turn:2}]}));
assert(take({op:'film',seconds:3,moves:[{seconds:1,forward:1},{seconds:1,turn:-1,sprint:true}]}).recording);
assert.throws(()=>take({op:'clock',paused:true}));
assert.throws(()=>take({op:'step'}));
for(let i=0;i<30;i++)assert.equal(filmed.cue(1/30).forward,1);
for(let i=0;i<30;i++)assert.equal(filmed.cue(1/30).turn,-1);
assert.equal(filmed.cue(1/30).forward,0);
ended({ready:true});assert(filmed.paused);assert.equal(filmed.cue(.05),null);
console.log('Agent recording inputs, timing, errors and auto-pause passed.');

// A local paused camera can inspect a held object without relocating the
// visitor or overwriting the next normal render, including a failed render.
{
 const THREE=require('../lib/three.min.js'),camera=new THREE.PerspectiveCamera(56,1.6,.12,500);
 camera.position.set(1,1.8,-1);camera.rotateY(.6);camera.updateMatrixWorld();
 const origin=camera.matrixWorld.clone(),sky=new THREE.Object3D();sky.position.copy(camera.position);
 const scope=vm.createContext({...context,qp:new URLSearchParams('agent=1&frames=1'),
  location:{hostname:'127.0.0.1'},WEATHER_FRONTS:{},THREE,camera,sky,window:{addEventListener(){}},
  state:'play',player:{pos:new THREE.Vector3(1,0,2)},cityMap:{open:false},shopOpen:false,
  renderFrame(){assert.equal(camera.fov,35);assert.equal(camera.near,.045);
   assert(camera.position.equals(sky.position));assert.equal(camera.position.x,3);}
 });
 vm.runInContext(source,scope);
 const test=scope.window.commonstreetAgent.run,input={op:'tripod',eye:[3,1.6,1],aim:[1,.7,2],fov:35};
 assert.throws(()=>run(input),/frames=1/);
 assert.throws(()=>test({...input,eye:[3,1.6,Infinity]}));
 assert.throws(()=>test({...input,aim:[1,20,2]}));
 assert.throws(()=>test({...input,aim:[3,0,1]}));
 assert.throws(()=>test({...input,fov:99}));
 assert.equal(test(input).view.fov,35);
 assert(camera.matrixWorld.equals(origin)&&sky.position.equals(camera.position));
 assert.equal(camera.near,.12);assert.equal(camera.fov,56);
 for(const op of ['jump','clock','survey','film'])assert.throws(()=>test({op}),/tripod/);
 scope.renderFrame=()=>{throw Error('interrupted')};
 assert.throws(()=>test(input),/interrupted/);assert(camera.matrixWorld.equals(origin));
 scope.renderFrame=()=>assert.equal(camera.fov,56);
 assert.equal(test({op:'tripod',clear:true}).view,null);
 assert(scope.player.pos.equals(new THREE.Vector3(1,0,2)));
}

// The two local study buttons share the shipped sequential JPEG writer.
// Each synthetic JPEG payload identifies its tick, independent of wall time.
async function frameButtons(){
 const writer=fs.readFileSync(path.join(__dirname,'../js/ui/motion-capture.js'),'utf8');
 function open(hostname,query='agent=1&frames=1'){
  const buttons={},fields={},frames=[],ticks=[],files=[],revoked=[];
  const node=()=>({addEventListener(){},querySelector(key){return fields[key]??=node();},
   after(...items){for(const b of items)buttons[b.textContent]=b;},
   click(){files.push(this.download);}});
  const canvas={width:640,height:360,toBlob(done,type){
   frames.push(scope.time);
   queueMicrotask(()=>done(frames.length===canvas.failAt?null:new Blob([Uint8Array.of(ticks.length)],{type})));
  }};
  const scope=vm.createContext({...context,qp:new URLSearchParams(query),location:{hostname},WEATHER_FRONTS:{},
   window:{addEventListener(){}},document:{head:element,body:element,createElement:node},renderer:{domElement:canvas},
   Blob,URL:{createObjectURL(blob){scope.blob=blob;return 'test';},revokeObjectURL(url){revoked.push(url);}},
   $:()=>({...element,getAttribute:()=>String(!!scope.soundOn)}),weather:{snapshot:()=>({})},weatherCover:null,
   time:0,lookYaw:.3,lookPitch:.1,player:{pos:{x:0,y:0,z:0}},caseCamera:{enabled:false},
   VerveReview:{state:()=>({id:'walk'})},
   step(dt,input){assert.equal(dt,1/30);ticks.push({...input});scope.time+=dt;}
  });
  vm.runInContext(writer,scope);vm.runInContext(source,scope);
  return {buttons,fields,scope,frames,ticks,files,revoked,agent:scope.window.commonstreetAgent};
 }
 for(const [host,query] of [['example.org'],['localhost.example.org'],['127.0.0.1','agent=1'],['localhost','frames=1']])
  assert.deepEqual(open(host,query).buttons,{});
 for(const host of ['localhost','[::1]'])assert(open(host).buttons['Record move']);
 const {buttons,fields,scope,frames,ticks,files,revoked,agent}=open('127.0.0.1');
 const neutral=buttons['Record 60 frames'],move=buttons['Record move'],save=buttons['Save frames'];
 const result=()=>JSON.parse(fields.pre.textContent);
 const command={op:'step',forward:.586};
 const enter=value=>fields.textarea.value=JSON.stringify(value);
 fields.textarea={value:'invalid'};
 await neutral.onclick();
 assert.equal(ticks.length,59);assert(ticks.every(t=>!t.forward&&!t.turn&&!t.sprint&&!t.fire&&t.looking));
 assert(!save.disabled);assert.equal(result().filename,'commonstreet-walk-30hz.mjpeg');
 await move.onclick();assert(result().error);
 for(const invalid of [null,[],{}, {op:'step'}, {op:'clock'}, ...[{op:'act'},{forward:0},{forward:1.1},{forward:'1'},
  {turn:null},{turn:-2},{sprint:1},{ticks:1},{lookYaw:0},{fire:false},{moves:[]}].map(v=>({...command,...v}))]){
  enter(invalid);await move.onclick();assert(result().error);
 }
 enter(command);
 agent.run({op:'clock',paused:false});await move.onclick();assert.match(result().error,/Pause/);
 agent.run({op:'clock',paused:true});
 scope.soundOn=true;await move.onclick();assert.match(result().error,/Sound off/);scope.soundOn=false;
 scope.player.car={};await move.onclick();assert.match(result().error,/on foot/);scope.player.car=null;
 assert.equal(ticks.length,59);assert(!save.disabled);assert.deepEqual(revoked,[]);
 frames.length=ticks.length=0;
 const start=scope.time,take=move.onclick();
 assert(neutral.disabled&&move.disabled&&save.disabled&&agent.paused);
 for(const op of ['clock','step','film','survey','tripod','act','capture'])assert.throws(()=>agent.run({op}),/study/);
 enter({...command,forward:1,sprint:true,turn:.5}); // Editing mid-take cannot change the recorded move.
 await neutral.onclick();await take;
 assert.equal(frames.length,60);assert.equal(ticks.length,59);
 assert(ticks.every(t=>t.forward===.586&&t.turn===0&&!t.sprint&&!t.fire&&t.looking));
 for(let i=0;i<60;i++)assert(Math.abs(frames[i]-start-i/30)<1e-12);
 assert.deepEqual([...new Uint8Array(await scope.blob.arrayBuffer())],Array.from({length:60},(_,i)=>i));
 assert.deepEqual(result().move,{forward:.586,turn:0,sprint:false});
 assert.equal(result().end,scope.time);assert.equal(result().start,start);
 assert.equal(agent.run({op:'events'}).events.at(-1).move.forward,.586);
 assert(agent.paused&&!move.disabled&&!neutral.disabled&&!save.disabled);
 save.onclick();assert.deepEqual(files,['commonstreet-walk-move-30hz.mjpeg']);
 frames.length=ticks.length=0;
 scope.renderer.domElement.failAt=4;
 await move.onclick();assert.match(result().error,/Missing JPEG/);assert.equal(ticks.length,3);
 assert(agent.paused&&!move.disabled&&!neutral.disabled&&save.disabled&&!save.onclick);
 assert.deepEqual(revoked,['test','test']);
 await move.onclick();assert.equal(ticks.length,62);assert(!save.disabled&&agent.paused);
 assert(ticks.every(t=>t.forward===1&&t.turn===.5&&t.sprint&&!t.fire));
 console.log('Local frame controls, input validation, fixed ticks, conflict rejection and capture recovery passed.');
}
frameButtons().catch(error=>{console.error(error);process.exitCode=1;});
