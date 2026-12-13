// Check the canvas-only recorder with a controllable clock. No audiovisual
// inputs and no downloads are used in the harness. Test codecs in the browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../js/ui/motion-capture.js'),'utf8');
const timers=[],released=[],files=[];
let recorder,stops=0;
const ctx=vm.createContext({
 Blob,URL:{createObjectURL:b=>'motion/'+b.size,revokeObjectURL:u=>released.push(u)},
 document:{createElement:tag=>{assert.equal(tag,'a');return {click(){files.push([this.download,this.href]);}};}},
 setTimeout(fn,ms){timers.push({fn,ms});return timers.length;},clearTimeout(){},
 MediaRecorder:class{
  static isTypeSupported(type){return type.includes('vp8');}
  constructor(s,opts){assert.equal(s.name,'canvas');assert(opts.mimeType.includes('vp8'));recorder=this;}
  start(){this.state='recording';}
  stop(){this.state='inactive';this.onstop();}
 }
});
vm.runInContext(source,ctx);
const canvas={captureStream(fps){assert.equal(fps,30);return {name:'canvas',getTracks:()=>[{stop(){stops++;}}]};}};
const status={},button={};
const film=ctx.MotionCapture.session(canvas,button,status);
let completed=0;
assert.equal(film.info().supported,true);
assert.throws(()=>film.record(9,'test'));
assert.throws(()=>film.record(0,'test'));
assert.equal(timers.length,0);
film.record(4,'wheels',()=>completed++);
assert.throws(()=>film.record(1,'overlap'));
assert.equal(timers.at(-1).ms,4000);
for(let i=0;i<5;i++)recorder.ondataavailable({data:new Blob(['123'])});
timers.at(-1).fn();
assert.equal(completed,1);assert(stops>0);
assert(film.info().ready&&!button.disabled);
button.onclick();assert.deepEqual(files,[['commonstreet-wheels.webm','motion/15']]);
film.record(1,'too-large',()=>completed++);
assert.deepEqual(released,['motion/15']);assert(button.disabled);
recorder.ondataavailable({data:{size:13*1024*1024}});
assert(!film.info().ready&&film.info().reason.includes('12 MiB'));
assert.equal(completed,2);
film.record(2,'test');
recorder.onerror({error:Error('Unavailable')});
assert(!film.info().recording&&button.disabled&&status.textContent.includes('Unavailable'));
assert.equal(ctx.MotionCapture.session({},button,status).info().supported,false);
console.log('Motion review bounds, canvas isolation, start/stop, error and unload passed.');
