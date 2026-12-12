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
console.log('Frame meter counts all passes, preserves stalls and separates pauses and quality changes.');
