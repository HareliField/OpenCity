// Stress real Three geometry and charge the sizes of decoded maps. The fake
// decoder holds requests at explicit boundaries so no timing depends on I/O.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const source=file=>fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8');
let now=0,requested=0,decoding=0,peak=0,closes=0,inputsClosed=0,failResize=false;
const waiting=[],warnings=[];
const objects=[];
const tick=()=>new Promise(ok=>setImmediate(ok));
function ready(){
 const job=waiting.shift();assert(job);
 const group=new THREE.Group();
 const mapImage={width:2048,height:1024,close:()=>inputsClosed++};
 const color=new THREE.Texture(mapImage),emissive=color.clone(),normal=new THREE.Texture({width:1024,height:1024});
 for(const t of [color,emissive,normal])t.flipY=false;
 const mat=new THREE.MeshStandardMaterial({map:color,normalMap:normal,emissiveMap:emissive});
 const geo=new THREE.BoxGeometry(.83,1.18,.96);
 const box=new THREE.Mesh(geo,mat);
 group.add(box,box.clone());
 for(const name of ['Fan1','Fan2']){
  const rotor=new THREE.Group();rotor.name=name;group.add(rotor);
 }
 if(job.url==='grocery-cooler'){
  for(const side of ['LeftDoor','RightDoor']){
   const part=new THREE.Group();part.name=side;part.position.x=side==='LeftDoor'?-.4:.4;group.add(part);
  }
 }
 const disposed=[];
 for(const value of [geo,mat,color,normal,emissive])value.addEventListener('dispose',()=>disposed.push(value));
 const capture={url:job.url,disposed,mat,geo,color,normal,emissive};
 objects.push(capture);decoding--;job.resolve({scene:group});return capture;
}
class TestLoader{
 loadAsync(url){
  requested++;decoding++;peak=Math.max(peak,decoding);
  return new Promise((resolve,reject)=>waiting.push({url,resolve,reject}));
 }
}
const ctx=vm.createContext({THREE:{...THREE,GLTFLoader:TestLoader},V3:THREE.Vector3,assert,
 performance:{now:()=>now},QUALITY:{level:0},console:{warn(...args){warnings.push(args);}},
 createImageBitmap:async(image,options)=>{
  assert.equal(options.premultiplyAlpha,'none');
  if(failResize)throw Error('Decoder unavailable');
  return {width:options.resizeWidth,height:options.resizeHeight,close(){closes++;}};
 },scene:new THREE.Scene(),player:{pos:new THREE.Vector3()},caseCamera:{focus:null},
 PROPS:{list:[]},cars:[],updateDetailLOD(){},updateDoorModels(){},shadeFixture(){},
 cityPowerAt:()=>true,worksPanel(){},time:0,clamp:THREE.MathUtils.clamp});
const run=s=>vm.runInContext(s,ctx);
run(source('scenery/scenery-library'));
run('readSceneryRecord=async id=>({url:id})');
run(source('scenery/city-fixtures'));
run(source('scenery/scenery'));
const pool=run('sceneryPool');
async function test(){
 assert(!pool.acquire('../bad'));
 const anchor=pool.acquire('a'),shared=pool.acquire('a');
 const neighbour=pool.acquire('b'),skipped=pool.acquire('c');
 skipped.release();skipped.release();
 await tick();
 assert.equal(requested,2);assert.equal(pool.stats().waiting,1);
 const first=ready(),second=ready();
 const root=await shared.ready;
 assert.equal(root,await anchor.ready);
 assert.equal(await skipped.ready,null);
 assert.equal(first.color.image.width,1024);
 assert.equal(first.color.image.height,512);
 assert.equal(first.color.image,first.emissive.image,'shared pixels require a single resize');
 assert.equal(first.normal.image.width,512);
 assert.equal(first.color.flipY,false);
 assert.equal(pool.stats().skipped,1);
 assert.equal(pool.stats().downsized,4);
 assert.equal(pool.stats().originalPixels,2*(2048*1024+1024**2));
 assert.equal(pool.stats().pixels,2*(1024*512+512**2));
 anchor.release();neighbour.release();anchor.release();
 now+=7900;pool.trim();
 assert.equal(first.disposed.length+second.disposed.length,0,'short return keeps the template');
 now+=200;pool.trim();
 assert.equal(first.disposed.length,0,'remaining loan protects a shared array');
 assert.equal(new Set(second.disposed).size,5);
 assert.equal(second.disposed.length,5);
 shared.release();now+=8300;pool.trim();
 assert.equal(first.disposed.length,5);
 assert.equal(closes,4);assert.equal(inputsClosed,0);
 assert.equal(pool.stats().instances,0);
 const late={};let attachments=0;
 ctx.borrowScenery(late,'miss',()=>attachments++);
 await tick();ctx.dropScenery(late);
 const abandoned=ready();await tick();
 assert.equal(abandoned.disposed.length,5);
 assert.equal(attachments,0);
 assert.equal(pool.stats().live,0,'departure during decode leaked a template');
 const fixed=ctx.requestScenery('fixed'),temporary=pool.acquire('fixed');
 await tick();const pinned=ready();await fixed;
 assert.equal(pinned.color.image.width,2048);
 temporary.release();now+=20000;pool.trim();
 assert.equal(pool.stats().fixed,1);
 assert.equal(pinned.disposed.length,0,'shared instancing template was retired');
 // Simulate rapid jumps through twelve distinct legacy sets.
 const across=Array.from({length:12},(_,i)=>pool.acquire('visit-'+i));
 await tick();
 for(let i=0;i<across.length;i++){ready();await tick();}
 await Promise.all(across.map(a=>a.ready));assert.equal(peak,2);
 across.forEach(loan=>loan.release());pool.trim();
 assert(pool.stats().idle<=5,'idle pixel budget exceeded');
 now+=9000;pool.trim();assert.equal(pool.stats().idle,0);
 for(const entry of objects.filter(o=>o.url.startsWith('visit-')))assert.equal(entry.disposed.length,5);
 ctx.QUALITY.level=2;
 const full=pool.acquire('native');await tick();const original=ready();await full.ready;
 assert.equal(original.normal.image.width,1024);assert.equal(original.color.image.width,2048);
 full.release();now+=9000;pool.trim();ctx.QUALITY.level=0;
 failResize=true;
 const fallback=pool.acquire('fallback');await tick();const unsupported=ready();await fallback.ready;
 assert.equal(unsupported.color.image.width,2048);fallback.release();now+=9000;pool.trim();failResize=false;
 const flaky=pool.acquire('flaky');await tick();decoding--;waiting.shift().reject(Error('Transient'));
 assert.equal(await flaky.ready,null);flaky.release();
 assert.equal(warnings.length,1);assert(!pool.acquire('flaky'),'failed model retried too soon');
 now+=10100;
 const retry=pool.acquire('flaky');await tick();ready();assert(await retry.ready);
 retry.release();now+=9000;pool.trim();
 const update=()=>ctx.updateOutdoorModels(1,ctx.player.pos.x,0);
 const fan=ctx.placeCityMachine('condenser-bank',0,0,0,0,[1,1,1]);
 const show=[];
 ctx.registerOutdoorModel('condenser-bank',0,0,0,0,[1,1,1],on=>show.push(on),fan);
 const cooler=ctx.placeCityMachine('grocery-cooler',1,0,0,0,[1,1,1]);
 ctx.registerOutdoorModel('grocery-cooler',1,0,0,0,[2,1,1],null,cooler);
 update();await tick();ready();ready();await tick();
 assert.equal(ctx.scene.children.length,2);assert(!show.at(-1));
 cooler.target=-1;ctx.updateCityMachines(.4,ctx.player.pos);
 const opened=cooler.parts[0].position.x;
 assert(opened>-.4);
 ctx.player.pos.x=49;update();assert(show.at(-1));
 assert.equal(ctx.scene.children.length,2);
 ctx.player.pos.x=250;update();assert.equal(ctx.scene.children.length,0);
 assert.equal(run('CITY_MACHINES.moving.length'),0);assert.equal(pool.stats().instances,0);
 now+=8200;pool.trim();
 ctx.player.pos.x=0;update();await tick();ready();ready();await tick();
 assert.equal(cooler.parts[0].position.x,opened,'sliding door jumped shut after streaming');
 assert.equal(run('CITY_MACHINES.moving.length'),2);
 assert.equal(ctx.scene.children.length,2);
 assert.equal(inputsClosed,0);assert.equal(warnings.length,1);
 console.log('Shared textures, two concurrent decodes, hysteresis, cancellation, retry, 12 locations and returning machinery passed.',pool.stats());
}
test().catch(e=>{console.error(e);process.exitCode=1;});
