// Exercise the shipped grid, climate and iron, without building a city.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
globalThis.THREE=require('../lib/three.min.js');
for(const file of ['environment/weather','city-services','streets/verve/works-plan',
 'streets/verve/ironwork','streets/verve/tread-film','streets/verve/runoff','streets/verve/ground-field','streets/verve/clay']){
 vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),{filename:file});
}
const plan=VerveWorksPlan,create=VerveRunoff.create;
const near=(a,b,tolerance=1e-6)=>assert(Math.abs(a-b)<=tolerance,a+' vs '+b);
const storm={rain:1,wetness:1,direct:0,gust:0},dry={rain:0,wetness:0,direct:1,gust:1};
const at=(x,z)=>({x,z,y:plan.surface(x,z)});
const sample=(hz,x,speed,load=3200)=>{
 const drain=create({visual:true,tracks:true}),w={suspensionForce:load};
 const t=drain.tread;
 assert(t);assert(!create().tread);
 drain.setBlockage('west-inlet',1);
 drain.tick(45,storm);
 const start=drain.report();
 near(start.balanceL,0);
 const shader={uniforms:{},fragmentShader:'#include <common>\nvoid main(){if(vWP.y<.27 && pud>.001)pud=0.;}'};
 t.shade(shader);assert(shader.fragmentShader.includes('texture2D(verveFilm,filmAt)'));
 // Three expands the include before compiling GLSL. Leave the uniform
 // on its own source line, not behind a literal backslash and n.
 assert.match(shader.fragmentShader,/^#include <common>\nuniform sampler2D verveFilm;$/m);
 const data=shader.uniforms.verveFilm.value.image;
 assert.equal(data.width,128);assert.equal(data.height,384);
 const point=(i)=>at(x,348+speed*i/hz);
 for(let i=0;i<=hz;i++){
  t.touch(w,point(i),1/hz);
  drain.tick(1/hz,storm);
  near(drain.report().balanceL,0);
 }
 const peak=drain.report().tread;
 if(load>0&&Math.abs(speed)>3){
  assert(peak.contacts>0&&peak.marks>0&&peak.drops>0&&peak.airborne>0,JSON.stringify(peak));
  assert(data.data.some((v,i)=>i%4===1&&v>0));
 }else if(!load||!speed)assert.equal(peak.contacts,0);
 // Leaving the sheet, streaming back in, jumping and a missed frame
 // must not stamp a long line of water behind the chassis.
 t.touch(w,at(259,350),.25);t.touch(w,at(259,350),.01);
 t.touch(w,at(242,354),.01);t.touch(w,at(258.9,354),1/hz);
 t.touch(w,{x:258.9,y:6,z:354},.01);
 near(t.report().movedL,peak.movedL);
 drain.setPaused(true);drain.tick(.5,dry);assert.deepEqual(t.report(),peak);
 drain.setPaused(false);drain.tick(14,dry);
 assert.equal(t.report().marks,0);assert.equal(t.report().airborne,0);
 near(drain.report().balanceL,0);
 const v=drain.group.getObjectByName('Verve • tyre spray');
 assert(!v.visible);assert(v.geometry.attributes.position.array.every(Number.isFinite));
 return peak;
};
const amounts=[];
for(const hz of [24,30,60,90]){
 const r=sample(hz,plan.strips[0].x1+.11,8);
 assert(r.movedL>0&&r.movedL<50,JSON.stringify(r));amounts.push(r.movedL);
}
assert(Math.max(...amounts)/Math.min(...amounts)<1.01,'cross-cell transfer varies with step');
assert.equal(sample(60,248.81,8).movedL,0,'both shoulders remain in one cell');
sample(30,248.81,-7);sample(24,248.81,0);sample(60,248.81,15,0);
const clean=create({visual:true,tracks:true}),clay=VerveClay.create();
clean.attachClay(clay);clean.tick(27,storm);
const wheel={suspensionForce:4100};
for(let i=0;i<15;i++)clean.tread.touch(wheel,at(250.1,349.65+.05*i),1/60);
assert.equal(clean.tread.report().contacts,0);near(clean.report().balanceL,0);
console.log('Wet contact, reverse, no load, clay, pause and dry recovery',amounts);
