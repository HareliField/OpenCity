// Exercise the actual timed controller, frame meter and review export.
// Substitute only the DOM, clocks, renderer, recorder and street state.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8');
const source=read('streets/verve/evidence');
for(const [query,VerveReview] of [['agent=1',{}],['profile=1',{}],['agent=1&profile=1',null]]){
 vm.runInNewContext(source,{qp:new URLSearchParams(query),VerveReview,window:{},MutationObserver:class{},
  document:{addEventListener(){assert.fail('unexpected listener');},getElementById(){assert.fail('unexpected panel lookup');}}});
}
vm.runInNewContext(source,{});
vm.runInNewContext(source,{window:{},document:{},MutationObserver:class{},qp:new URLSearchParams('agent=1&profile=1'),VerveReview:{}});
let now=0,finish,recording=false,download,blob,revoked;
const elements={},changes=new Map();
function element(){
 const handlers={};
 return {handlers,append(){},setAttribute(){},classList:{contains:()=>false},
  after(next){elements[next.id]=next;},
  addEventListener(name,fn,capture){
   const key=(capture===true?'capture-':'')+name,prior=handlers[key];
   handlers[key]=(...args)=>{prior?.(...args);fn(...args);};
  },
  querySelector(key){return elements[key]??=element();},
  click(){if(this.download)download=this.download;else this.handlers.click();}};
}
const document=Object.assign(element(),{body:element(),head:element(),readyState:'loading',
 getElementById:id=>elements[id],createElement:element});
document.body.append=el=>{elements[el.id]=el;};
const info={autoReset:true,render:{},reset(){}};
const site={stage:'markings',closed:true,travelPhase:'Attached',travelDone:false,
 installation:{id:'east-inlet',lift:0,rigged:true,seated:true},secret:'private'};
const g=vm.createContext({
 qp:new URLSearchParams('district=verve&revision=service&agent=1&profile=1&secret=private'),
 window:element(),document,performance:{now:()=>now},structuredClone,Blob,navigator:{},
 MutationObserver:class{constructor(fn){this.fn=fn;}observe(el){changes.set(el,this.fn);}},
 URL:{createObjectURL(b){blob=b;return 'blob:local';},revokeObjectURL(url){revoked=url;}},
 setTimeout(f,ms){if(ms===1000)f();else finish=f;},clearTimeout(){},
 QUALITY:{level:0},GRAPHICS_LEVELS:['Low','Medium','High'],canvas:{width:1152,height:648},renderer:{info},
 MotionCapture:{session(){return {info:()=>({supported:true,recording,reason:'private'}),
  record(seconds,name,done){recording=true;finish=()=>{recording=false;done({ready:true});};return {recording};}};}},
 VerveSite:{report:()=>site,endPass(){}},state:'play',time:0,cityMap:{open:false},shopOpen:false,
 player:{pos:{x:246,y:.15,z:338}},lookYaw:0,lookPitch:0,clock:{getDelta(){}},caseCamera:{enabled:false},
 policeDesk:element(),deskStation:null,$:()=>element(),hud(){},drawMap(){},renderFrame(){},weatherCover:null,
 canFollowStreetCase:()=>false,actionCtx:()=>null,LAW:{checked:new Set(),plates:new Map()},TRAFFIC_PATROL:{},
 PoliceDepartment:{tickets:[]},wanted:0,heat:0,evadeT:0,robbing:null,cameraMode:0,camYaw:0,camera:{position:{x:0,y:1,z:0}}
});
function load(name){vm.runInContext(read(name),g,{filename:name});}
load('environment/weather');vm.runInContext("const weather=new CoastalWeather(179,19,'rain',()=>.5)",g);
load('streets/verve/survey');vm.runInContext(source,g);
assert(!elements['verve-measurements'],'no early controller access');
load('ui/frame-profile');load('agent-controller');document.handlers.DOMContentLoaded();
const panel=elements['agent-controller'],button=elements['verve-measurements'];
const meter=g.window.commonstreetFrameProfile,agent=g.window.commonstreetAgent;
const notify=()=>changes.get(elements.frameProfile)();
function frame(ms){
 now+=ms;meter.begin(ms/1000);
 now+=1;meter.phase('environment');now+=2;meter.draw();
 info.render.calls=364;info.render.triangles=1220696;
 now+=3;meter.end();
}
function submit(c){
 panel.handlers['capture-submit']();
 panel.querySelector('textarea').value=JSON.stringify(c);
 elements.form.onsubmit({preventDefault(){}});
 panel.handlers.submit();
}
(async()=>{
 assert(button.disabled);
 g.VerveReview.select('grate-service',()=>{});
 submit({op:'film',seconds:7,notes:'private'});
 assert(recording&&!agent.paused);
 frame(15);notify();
 assert(button.disabled);
 frame(217.3);frame(14.25);frame(185.4);
 for(let n=0;n<380;n++)frame(16);
 site.travelPhase='Seated';site.travelDone=true;
 finish();notify();
 assert(!button.disabled&&agent.paused);
 g.VerveReview.select('studio-crossing',()=>{});
 button.click();
 assert.equal(download,'verve-service-grate-service-film.json');
 assert.equal(revoked,'blob:local');assert.equal(blob.type,'application/json');
 const text=await blob.text(),take=JSON.parse(text);
 assert(!text.includes('private'));
 assert.equal(take.firstDisplayMs,21);
 assert.equal(take.start.works.travelPhase,'Attached');
 assert.equal(take.end.works.travelPhase,'Seated');
 assert.equal(take.end.station.id,'grate-service');
 assert.equal(take.start.weather.front,'rain');assert(Number.isFinite(take.start.weather.lamps));
 const expected=meter.report(0,32768);
 for(const field of ['settings','all','warm','rows'])assert.deepEqual(take[field],JSON.parse(JSON.stringify(expected[field])));
 assert.equal(take.rows.length,383);
 assert.equal(take.rows[0].stages.environment,1);
 assert.equal(take.all.slowerThan30,2);assert.equal(take.minimumFPS,30);assert.equal(take.targetFPS,60);
 assert.equal(take.all.slowerThan24,2);assert.equal(take.warm.slowerThan24,0);
 assert.deepEqual(take.slow.map(r=>r.index),[0,2]);
 assert.equal(take.slow[1].startMs,take.rows[0].ms+take.rows[1].ms);
 // A programmatic clock command can follow a finished video. No stale
 // recording flag, weather, camera, warm summary or profile rows may leak.
 g.VerveSite=null;
 agent.run({op:'clock',paused:false,seconds:2});
 frame(14);notify();frame(21);
 document.hidden=true;document.handlers.visibilitychange();document.hidden=false;
 frame(4500);frame(17);
 g.QUALITY.level=2;frame(180);notify();frame(48);
 finish();notify();button.click();
 const sample=JSON.parse(await blob.text());
 assert.equal(sample.mode,'clock');assert.equal(sample.start.station.id,'studio-crossing');
 assert.equal(sample.start.works,null);assert.equal(sample.warm,null);
 assert(sample.hidden&&sample.settings.length===2);
 assert.deepEqual(sample.rows.map(row=>row.ms),[21,17,48]);
 assert.equal(sample.activeMs,86);assert.equal(sample.slow[0].startMs,38);
 // Retain only the measured contact counters from an observer pass.
 g.VerveSite={report:()=>site};
 site.pass={station:'drive-cover',object:'municipal-cover',mode:'car',seen:[0,0,0,0],frames:0,secret:'private'};
 g.VerveReview.state=()=>({revision:'street',id:'drive-cover',operatorVisible:true});
 submit({op:'clock',paused:false,seconds:2});
 frame(15);notify();frame(16);frame(17);
 site.pass.seen[1]=2;site.pass.frames=3;
 finish();notify();
 site.pass.seen[1]=20;
 button.click();
 const pass=JSON.parse(await blob.text());
 assert.equal(pass.start.works.pass.seen[1],0);
 assert.equal(pass.end.works.pass.seen[1],2);
 assert.equal(pass.end.works.pass.frames,3);
 assert.equal(pass.end.station.operatorVisible,true);
 assert(!JSON.stringify(pass).includes('private'));
 console.log('Verve measurements: full raw film and clock rows, slow times, pauses, camera, weather and settings passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
