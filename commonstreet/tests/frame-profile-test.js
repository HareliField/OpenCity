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
assert.match(panel.textContent,/1 slower than 24 fps/);
assert.match(panel.textContent,/worst 400.0/);
for(let k=0;k<460;k++)frame(20);
assert.match(panel.textContent,/360 frames · 7.2 s/);
assert.match(panel.textContent,/50.0 fps · 0 slower/);
context.QUALITY.level=0;frame(60);
assert.match(panel.textContent,/Low · 1280×720 · warming up/);
assert.equal(meter.report(),null);
meter.restart();
frame(33);frame(88);
for(let i=0;i<200;i++)frame(20);
frame(420);
hide();frame(5800);
for(let i=0;i<500;i++)frame(16);
meter.finish();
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
console.log('Frame meter counts all passes, preserves stalls and separates pauses and quality changes.');
