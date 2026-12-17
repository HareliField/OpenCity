// Replay the lab's own routes through a deliberately small fake controller.
// Pass lengths, trigger order and speed seeding are checked independently
// of the real driving and contact harnesses. No wall-clock claims here.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'../js/streets/verve',name+'.js'),'utf8');
const q='district=verve&revision=ground&profile=1&agent=1&lab=1';
function boot(query,opts={}){
 const ctx=vm.createContext({qp:new URLSearchParams(query),VerveSite:{revision:'ground'},...opts});
 vm.runInContext(read('trials'),ctx);
 return ctx.VerveTrials;
}
for(const p of ['lab','profile','agent']){
 const params=new URLSearchParams(q);params.delete(p);assert.equal(boot(params),null);
}
assert.equal(boot(q,{VerveSite:null}),null);
assert.equal(boot(q,{VerveSite:{revision:'service'}}),null);
const lab=boot(q);
const ctx=vm.createContext({qp:new URLSearchParams(q),VerveSite:{closed:false}});
vm.runInContext(read('survey'),ctx);
const available=new Set(ctx.VerveReview.select('list'));
const ids=new Set(),records={};
function take(id,{vehicle=true,down=0,canExit=true,canEnter=true}={}){
 const commands=[];
 function submit(c){
  commands.push(c);
  if(c.op==='act'){
   assert.equal(c.action,'interact');
   if(vehicle&&canExit)vehicle=false;
   else if(!vehicle&&canEnter&&!id.startsWith('dig'))vehicle=true;
  }
  if(c.op==='step')assert(c.ticks>0&&c.ticks<=120);
  if(c.op==='survey'&&c.station!=='clear'){
   assert(available.has(c.station),c.station);
   if(c.to)assert(available.has(c.to),c.to);
  }
  return {player:{vehicle,down}};
 }
 const options=lab.prepare(id,submit);
 assert.equal(options.id,id);
 assert.equal(commands[0].station,'clear');assert.equal(commands[1].op,'observe');
 const reset=commands.findIndex(c=>c.action==='reset-ground');
 assert(reset>=2);
 if(down>0)assert(commands[2].op==='step'&&commands[2].ticks>=100);
 const sum=options.moves.reduce((s,m)=>{
  assert(!m.fire&&Math.abs(m.turn??0)<=1&&Math.abs(m.forward??0)<=1);
  assert(m.seconds>=.1);return s+m.seconds;
 },0);
 assert(options.seconds>=1&&options.seconds<=8&&sum<=options.seconds);
 const tail=commands.slice(reset+1),jump=tail.filter(x=>x.op==='jump').at(-1);
 return {commands:tail,jump,options,vehicle};
}
for(const [id,label,seconds,station,to] of lab.choices){
 assert(label&&id&&!ids.has(id));ids.add(id);
 const r=records[id]=take(id);
 assert.equal(r.options.seconds,seconds);
 assert.equal(r.commands.find(c=>c.op==='survey')?.station,station);
 assert.equal(r.commands.find(c=>c.op==='survey')?.to,to);
}
assert.throws(()=>lab.prepare('unknown',()=>assert.fail('unrecognised run changed the scene')),/Choose/);
assert.throws(()=>take('walk',{canExit:false}),/Exit/);
assert.throws(()=>take('drive',{vehicle:false,canEnter:false}),/coupe/);
take('sprint',{vehicle:false,down:1});
for(const id of ['wheel','lip','plate','back','axle','rapid']){
 const r=records[id];assert(r.vehicle);
 const first=r.commands[0];
 assert(first.op==='works'&&first.action==='impact'&&first.delay===0);
 assert.equal(r.commands[1].op,'step');
 assert.equal(r.jump.yaw,0);
}
assert.equal(records.wheel.jump.x,257.64);
assert.equal(records.plate.jump.x,257.89);
assert.equal(records.back.jump.z,359.6);
assert(records.back.options.moves[0].forward<0);
assert.deepEqual(records.plate.options.moves,records.wheel.options.moves);
assert.equal(records.rolling.commands.at(-1).action,'rolling');
assert.equal(records.rolling.jump.x,253.64);
assert.equal(records.rolling.jump.z,324.9);
assert(records.rolling.options.moves[0].forward>0);
assert(records.sprint.options.moves[0].sprint);
assert(records.turn.options.moves.some(m=>m.turn&&m.sprint));
assert(!records.turn.commands.some(c=>c.action==='slip'));
assert.equal(records.fall.commands.at(-1).action,'slip');
assert.equal(records.brace.commands.at(-1).action,'slip');
assert.deepEqual(records.stride.options.moves,records.walk.options.moves);
ctx.player={pos:{x:249.8,y:.12,z:350}};
ctx.caseCamera={enabled:false};ctx.VerveSite.endPass=()=>{};
const start=ctx.VerveReview.select('mud-stride',()=>assert.fail('observer must not move the player'));
ctx.player.pos.x+=3.25;ctx.player.pos.y-=.2;
const end=ctx.VerveReview.state();
assert.equal(end.eye[0]-start.eye[0],3.25);
assert.equal(end.aim[0]-start.aim[0],3.25);
assert.equal(end.eye[1],start.eye[1]);assert.equal(end.aim[2],start.aim[2]);
for(const [i,id] of ['dig','dig-edge','dig-high'].entries()){
 const r=records[id];assert(!r.vehicle);
 assert.equal(r.commands.filter(c=>c.op==='act').length,i+1);
 assert.equal(r.commands.at(-1).action,'interact');
}
for(const id of ['impact','plan'])assert.equal(records[id].commands.at(-1).action,'impact');
console.log('Verve lab routes:',ids.size,'take definitions, controls, contacts, observer stations and closure checks passed.');
