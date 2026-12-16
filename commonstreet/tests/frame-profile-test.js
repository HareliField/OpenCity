// Verify how raw presentation intervals, pauses and render-pass counters are reported.
const assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../js/ui/frame-profile.js'),'utf8');
vm.runInNewContext(src,{qp:new URLSearchParams()});
let now = 0, panel, hide;
const info = {autoReset:true, render:{}, reset(){this.render.calls=this.render.triangles=0;}};
const context = {qp:new URLSearchParams('profile=1'), window:{}, renderer:{info},
 canvas:{width:1280,height:720}, QUALITY:{level:1}, GRAPHICS_LEVELS:['Low','Medium','High'],
 performance:{now:()=>now},document:{addEventListener(name,fn){if(name==='visibilitychange')hide=fn;},
 body:{append(p){panel=p;}},createElement(){return {setAttribute(){}};}}};
vm.runInNewContext(src,context);
const meter = context.window.commonstreetFrameProfile;
function frame(ms) {
 now+=ms-5;
 meter.begin(ms/1000);
 now+=2;meter.draw();
 assert.equal(info.autoReset,false);
 info.render.calls+=7;info.render.triangles+=28200;
 info.render.calls+=3;info.render.triangles+=1800;
 now+=3;meter.end();
 assert.equal(info.autoReset,true);
}
for(let k=0;k<185;k++)frame(25);
assert.match(panel.textContent,/40.0 fps · 0 slower/);
assert.match(panel.textContent,/10 draws · 30k triangles/);
assert.match(panel.textContent,/update 2.0  draw 3.0/);
hide();frame(9999);frame(400);
for(let k=0;k<45;k++)frame(25);
assert.match(panel.textContent,/1 slower than 30 fps/);
assert.match(panel.textContent,/worst 400.0/);
for(let k=0;k<460;k++)frame(20);
assert.match(panel.textContent,/360 frames · 7.2 s/);
assert.match(panel.textContent,/50.0 fps · 0 slower/);
context.QUALITY.level=0;frame(60);
assert.match(panel.textContent,/Low · 1280×720 · warming up/);
assert.equal(meter.report(),null);
assert.throws(()=>meter.exportSample(),/Finish/);
meter.restart();
assert.throws(()=>meter.exportSample(),/Finish/);
frame(33);frame(88);
for(let i=0;i<200;i++)frame(20);
frame(420);
hide();frame(5800);
for(let i=0;i<500;i++)frame(16);
meter.finish();
const saved=meter.exportSample(),file=JSON.parse(saved.json);
assert.equal(file.format,'commonstreet-timing-1');
assert.equal(file.district,'city');assert.equal(file.unit,'ms');
assert.equal(file.rows.length,702);assert.equal(saved.frames,702);
assert.equal(file.rows.filter(r=>r.ms>1000/24).length,file.all.slowerThan24);
assert.equal(file.rows.filter(r=>!r.warming).length,file.warm.frames);
assert.equal(file.rows.filter(r=>!r.warming&&r.ms>1000/30).length,file.warm.slowerThan30);
assert(!file.truncated&&!saved.truncated);
const report=meter.report(0,5);
assert(!report.active&&!report.truncated);
assert.equal(report.all.slowerThan24,2);
assert.equal(report.warm.slowerThan24,1);
assert.equal(report.all.frames,702);
assert.equal(report.warm.worst,420,'a spike before the last 360 frames still counts');
assert.equal(report.warm.p50,16);
assert.equal(report.warm.triangles,30000);
assert.equal(report.nextOffset,5);
assert.equal(report.rows.length,5);
report.rows[0].ms=33333;
assert.equal(meter.report(0,1).rows[0].ms,88,'report is detached from the trial');
assert.equal(meter.report(700,10).nextOffset,null);
meter.restart();frame(20);frame(30);
context.QUALITY.level=2;frame(15);frame(14);
meter.finish();
assert.equal(meter.report().settings.length,2);
assert.equal(meter.report().all.frames,2,'do not count the frame straddling a mode switch');
assert.equal(meter.report().warm,null,'short sample has no warm frames');
meter.restart();
meter.begin(.03);
now+=3;meter.phase('physics');
now+=8;meter.phase('player');
now+=5;meter.phase('physics');
now+=1;meter.draw();now+=1;
info.render.calls+=3;info.render.triangles+=151;meter.markPass('road');
info.render.calls+=8;info.render.triangles+=91;now+=1;meter.end();
frame(59);frame(29);meter.finish();
const costs=meter.report(0,2);
assert.equal(costs.all.stages.physics.mean,4);
assert.equal(costs.all.stages.physics.max,8);
assert.equal(costs.all.stages.physics.meanSlow,8);
assert.equal(costs.all.stages.player.meanSlow,8);
assert.equal(costs.rows[0].stages.hud,1);
assert.equal(costs.rows[0].update,17);
assert.equal(costs.all.passes.road.frames,1);
assert.equal(costs.all.passes.road.ms,.5);
assert.equal(costs.rows[0].passes.road.tris,151);
assert.equal(costs.rows[0].passes.compose.calls,8);
assert.equal(costs.rows[0].passes.compose.ms,1);
costs.rows[0].passes.road.tris=-1;
assert.equal(meter.report(0,1).rows[0].passes.road.tris,151);
costs.rows[0].stages.physics=1000;
assert.equal(meter.report(0,1).rows[0].stages.physics,8);
meter.restart();frame(16);frame(16);frame(17);frame(33);frame(34);frame(40);frame(43);meter.finish();
const pacing=meter.report().all;
context.DistrictTest={key:'cape'};
context.player={pos:{x:1008.35,y:14,z:818.123},spd:0};
meter.restart();frame(40);frame(16);
context.player.car={pos:{x:1024,y:0,z:810},speed:9};frame(82);frame(17);meter.finish();
const latest=JSON.parse(meter.exportSample().json);
assert.equal(latest.district,'cape');assert.equal(latest.rows.length,3);
assert.equal(latest.rows[0].y,14);assert.equal(latest.rows[2].x,1024);
assert.equal(latest.rows[2].speed,9);assert(latest.rows[2].car);
assert.equal(JSON.parse(saved.json).rows.length,702);
assert.equal(pacing.slowerThan30,3);
assert.equal(pacing.over60Budget,5);
assert.equal(pacing.slowerThan24,1,'retain the earlier diagnostic for archived data');
// The viewer can lose its GPU allocation without losing the running world.
// Three r128 keeps the renderer and replaces its info object in that case.
const afterRestore={autoReset:true,render:{},reset:info.reset,memory:{geometries:17,textures:8}};
meter.restart();frame(35);context.renderer.info=afterRestore;
for(let i=0;i<2;i++){
 now+=45;meter.begin(.045);meter.draw();
 assert.equal(afterRestore.autoReset,false);
 afterRestore.render.calls=41;afterRestore.render.triangles=32010;
 meter.end();assert.equal(afterRestore.autoReset,true);
}
meter.finish();
const rebuilt=JSON.parse(meter.exportSample().json);
assert.equal(rebuilt.rows[0].calls,10);
assert.equal(rebuilt.rows[1].calls,41);
assert.equal(rebuilt.rows[1].resources.contextRestores,1);
assert.equal(rebuilt.rows[1].resources.textures,8);
console.log('Frame meter counts all passes, preserves stalls and separates pauses, restores and quality changes.');

context.renderer.info=info;

// Presentation windows never span a pause, a mode change or the end
// of a partial sample. A real stall of two seconds can leave zero frames.
meter.restart();frame(16);
for(let i=0;i<100;i++)frame(20);
assert.equal(meter.report().all.minimumFps2s,50);
assert.equal(meter.report().all.slowerThan50,0);
frame(2000);
assert.equal(meter.report().all.minimumFps2s,.5);
frame(2001);
assert.equal(meter.report().all.minimumFps2s,0);
meter.restart();frame(1);frame(1500);hide();frame(5000);frame(1500);
assert.equal(meter.report().all.minimumFps2s,null);
meter.restart();frame(10);
for(let i=0;i<48;i++)frame(1000/24);
assert.equal(meter.report().all.minimumFps2s,24);
meter.restart();frame(1);
const series=Array.from({length:313},(_,i)=>8+(i*79)%71+(i===100?940:0));
const endpoints=[0];for(const ms of series){frame(ms);endpoints.push(endpoints.at(-1)+ms);}
const counts=endpoints.filter(t=>t+2000<=endpoints.at(-1)).map(t=>endpoints.filter(x=>t<x&&x<=t+2000).length);
assert.equal(meter.report().all.minimumFps2s,Math.min(...counts)/2);
console.log('Rolling two-second FPS, stalls and pause boundaries passed.');
