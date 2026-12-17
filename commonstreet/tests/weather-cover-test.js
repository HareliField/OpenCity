// Real shelter map and climate, generic stamps. No shop or city geometry required.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const source=name=>fs.readFileSync(path.join(__dirname,'../js/environment',name+'.js'),'utf8');
const sky=source('atmosphere'),core=source('../core'),query='?district=diner&hospitality=review';
function load(hostname,search){
 const ctx=vm.createContext({THREE,V3:THREE.Vector3,URLSearchParams,location:{hostname,search},REFL:{uniforms:{}},
  blocks:[],STREET:{steps:[]},STATIC:[],CITY_WORKS:{floors:[]},GRADE_ROADS:{routes:[]},stampCoveRoof(){}});
 const run=s=>vm.runInContext(s,ctx);
 for(const id of ['weather','weather-cover','microclimate'])run(source(id));
 run(sky.slice(sky.indexOf('const climateUniforms='),sky.indexOf('scene.fog=')));
 run(core.slice(core.indexOf('const WETCODE='),core.indexOf('/* ---- post:')));
 return run('({initWeatherCover,weatherCeilings,CoastalGround,COVER_SHADER,makeWet,climateUniforms,u:climateUniforms.uCover,map:()=>weatherCover,detail:WEATHER_DETAIL})');
}
function fragment(f,opt={paving:true}){
 const mat=f.makeWet(new THREE.MeshStandardMaterial(),opt);
 const sh={...THREE.ShaderLib.standard,uniforms:{}};
 mat.onBeforeCompile(sh);
 assert.equal(sh.uniforms.uWind,f.climateUniforms.uWind);
 mat.dispose();
 return sh.fragmentShader;
}
const ordinary=load('localhost','?district=diner');
for(const [host,q] of [['example.org',query],['localhost','?hospitality=review'],
 ['127.0.0.1','?district=civic&hospitality=review'],['[::1]','?district=diner&hospitality=1']]){
 const off=load(host,q);
 assert.equal(off.detail,null);
 assert.equal(off.COVER_SHADER,ordinary.COVER_SHADER);
}
const trial=load('127.0.0.1',query);
assert(load('[::1]',query).detail&&load('localhost',query).detail);
const south={x0:611.31,x1:617.48,z0:624.15,z1:625.285,h:2.73};
const east={x0:626.8,x1:627.31,z0:596.5,z1:603.6,h:2.73};
for(const f of [ordinary,trial]){
 f.weatherCeilings.push(south,east,{x0:12,x1:15,z0:12,z1:15,h:3});
 f.CoastalGround.drain(627.06,601.3);
 f.initWeatherCover();
 assert.equal(f.u.value.image.data,f.map().pixels);
 assert.equal(f.u.value.minFilter,THREE.NearestFilter);
 assert.equal(f.u.value.magFilter,THREE.NearestFilter);
 assert.equal(f.u.value.generateMipmaps,false);
 assert.equal(f.map().heightAt(13,13),3);
 assert.equal(f.map().heightAt(-120,10),0);
 assert.equal(f.COVER_SHADER.match(/texture2D\(uCover/g).length,2,'one lookup each for shelter and drain');
}
const base=ordinary.map(),map=trial.map();
// The material follows both real stamp axes. It never softens the shelter
// test for snow or rain impacts, nor adds cover taps for the splash margin.
const walk=fragment(trial);
assert(!fragment(ordinary).includes('wetHem'));
for(const opt of [{},{road:true},{paving:true,inst:true}])assert(!fragment(trial,opt).includes('wetHem'));
assert.equal(walk.match(/wetHem\(vWP/g).length,2);
assert(walk.includes('wetHem(vWP.xz,uWind.xy,vec4(611.3100,617.4800,624.1500,625.2850)'));
assert(walk.includes('wetHem(vWP.zx,uWind.yx,vec4(596.5000,603.6000,626.8000,627.3100)'));
assert.equal(walk.match(/coverHeight\(vWP/g).length,1);
assert(walk.includes('exposed=step(roof-.25,vWP.y)'));
assert(walk.includes('if(pud*uRain*exposed>.014)')&&walk.includes('uSnowCover>.015 && exposed'));
assert(walk.indexOf('wetHem(vWP')<walk.indexOf('groundDrain(vWP'));
assert.equal(base.pixels.byteLength,4194304);
assert.equal(map.pixels.byteLength-base.pixels.byteLength,524288);
assert.equal(trial.u.value.image.height,1152);
assert.ok(Buffer.from(base.pixels.buffer).equals(Buffer.from(map.pixels.buffer,0,base.pixels.byteLength)));
assert.equal(map.drainAt(627.06,601.3),1);
assert.equal(base.drainAt(627.8,601.3),map.drainAt(627.8,601.3));
assert.equal(base.heightAt(627.05,601.3),0);
assert.equal(base.heightAt(617,625.4),2.75);
assert.equal(map.heightAt(627.05,601.3),2.75);
assert.equal(map.heightAt(617,625.4),0);
for(const r of [east,south]){
 for(const axis of ['x','z'])for(const end of [0,1]){
  const p={x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2};
  for(let mm=-40;mm<=40;mm++){
   p[axis]=r[axis+end]+(end?mm:-mm)/1000;
   if(Math.abs(mm)>12)assert.equal(map.heightAt(p.x,p.z),mm<0?2.75:0);
  }
 }
}
// Check the transposed strip against the actual uploaded rows.
const i=4*((1024+Math.floor((627.05-625.5)/.0234375))*1024+512+Math.floor((601.3-594)/.0234375));
assert.equal(map.pixels[i]*256+map.pixels[i+1],44);
assert(trial.COVER_SHADER.includes('vec2(512.,1024.)+floor(local.yx)'));
assert(trial.COVER_SHADER.includes('vec2(0.,1024.)+floor(local.xy)'));
assert(!ordinary.COVER_SHADER.includes('1152.'));
const air=(x,y,windX)=>trial.CoastalGround.air({x,y,z:601.3},
 {windX,windZ:0,sun:{x:0,y:1,z:0},temperature:14,direct:.2,wetness:1},map);
for(const wind of [-4,4]){
 assert(!air(627.23,1.35,wind).exposed&&air(627.35,1.35,wind).exposed);
 assert(air(627.23,2.75,wind).exposed);
}
// A higher deck has an opening over a lower canopy. Order must not matter.
map.stamp({...east,x0:626.6,x1:627.7},(x,z)=>z<600||z>602?9:0);
map.stamp(east);
assert.equal(map.heightAt(627,599),9);
assert.equal(map.heightAt(627,601),2.75);
assert.equal(map.heightAt(627.5,601),0);
map.stamp({x0:618.5,x1:619.5,z0:625,z1:626,radius:.5,h:4});
assert.equal(map.heightAt(619.42,625.5),4);
assert.equal(map.heightAt(619.42,625.92),0);
assert.equal(map.heightAt(619.51,625.5),0);
let disposed=0;
trial.u.value.addEventListener('dispose',()=>disposed++);
trial.weatherCeilings.length=0;
trial.initWeatherCover();
assert(!fragment(trial).includes('wetHem'));
assert.equal(disposed,1);
assert.equal(trial.map().heightAt(627,599),0);
assert.equal(trial.map().heightAt(619,625.5),0);
trial.u.value.dispose();ordinary.u.value.dispose();
console.log('Local shelter strips, shared drain data, rounded edges, upper openings and texture replacement passed.');
