// Exercise the actual game material injection without starting a renderer.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const trial='js/environment/swell-review.js',coast='js/environment/coast.js';
const page=read('index.html');
assert(page.includes(trial)&&page.indexOf(trial)<page.indexOf(coast));
function local(hostname,search){
 const ctx=vm.createContext({location:{hostname,search},URLSearchParams});
 vm.runInContext(read(trial),ctx);
 return ctx.CoastalSwellReview;
}
for(const host of ['localhost','127.0.0.1','[::1]']){
 assert(local(host,'?swell=review'));
 assert(!local(host,'?swell=1'));
}
for(const host of ['localhost.example.org','192.168.0.2','127.0.0.1.invalid',''])
 assert(!local(host,'?swell=review'));

function coastScene(level,search){
 const ctx=vm.createContext({location:{hostname:'localhost',search},URLSearchParams,THREE,level});
 const run=s=>vm.runInContext(s,ctx);
 run(`
 const W=1024,HALF=8,CELL=64,COVE={z:838.8},QUALITY={level},clamp=THREE.MathUtils.clamp;
 const scene=new THREE.Scene(),WATERT={value:0},climateUniforms={};
 const mirror={reflMat:{value:new THREE.Matrix4()},reflOn:{value:1},tRefl:{value:new THREE.Texture()}};
 const STREET={materials:{}},REFL={uniforms:mirror,hide:[],waterBounds:[]},COVER_SHADER='';
 const TLD={load:()=>new THREE.Texture()},lin=x=>new THREE.Color(x),pbr=()=>new THREE.MeshStandardMaterial();
 function northBeachSpit(){}
 `);
 const core=read('js/core.js');
 run(core.slice(core.indexOf('const WETCODE='),core.indexOf('function makeWet(')));
 for(const file of ['js/places/harbor.js','js/environment/microclimate.js',trial,coast])run(read(file));
 // Omit scenery batches. Still construct the actual relief and water grid.
 run('sampleBeachRelief();buildSandTiles=()=>{};');
 const water=run('buildCoastalWater()');
 assert(run('scene.children.length===1&&REFL.hide[0]===scene.children[0]'));
 function shader(m){
  const sh={...THREE.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(sh);
  assert(!sh.fragmentShader.includes('undefined'));
  return sh;
 }
 return {quality:run('QUALITY'),mirror:run('mirror'),geometry:water.geometry,water:shader(water.material),sand:shader(run('beachMaterial()')),
  sea:ctx.CoastalSea,ground:ctx.CoastalGround};
}
for(const level of [0,2]){
 const base=coastScene(level,''),test=coastScene(level,'?swell=review');
 for(const name of ['water','sand']){
  assert.equal(test[name].vertexShader,base[name].vertexShader);
  const expected=Object.keys(base[name].uniforms);
  if(name==='water')expected.push('uSeaRim');
  assert.deepEqual(Object.keys(test[name].uniforms),expected);
  assert(!base[name].fragmentShader.includes('fwidth('));
  assert(test[name].fragmentShader.includes('fwidth('));
 }
 const rim=test.water.uniforms.uSeaRim;
 assert(!base.water.fragmentShader.includes('uSeaRim'));
 assert(!test.sand.fragmentShader.includes('uSeaRim'));
 assert(test.water.fragmentShader.includes('if(uSeaRim>0.)'));
 assert.equal(test.water.fragmentShader.split('texture2DProj(tRefl,uv)').length-1,1);
 assert(!('uSeaRim' in test.mirror));
 for(const key of ['reflMat','reflOn','tRefl'])assert.equal(test.water.uniforms[key],test.mirror[key]);
 assert.equal(rim.value,level===2?.004:0);
 for(const next of [2,1,0,2,level]){
  test.quality.level=next;
  assert.equal(rim.value,next===2?.004:0);
 }
 assert.deepEqual(test.geometry.index.array,base.geometry.index.array);
 assert.deepEqual(test.geometry.attributes.position.array,base.geometry.attributes.position.array);
 for(const fragment of ['rippleSlope(p,uTime)','foamEdge(p,d,uTime,lace)'])
  assert(test.water.fragmentShader.includes(fragment));
 assert(test.sand.fragmentShader.includes('pressureAt(printPoint)'));
 const sea=test.water.fragmentShader,beach=test.sand.fragmentShader;
 assert(sea.includes('uv.w*(1.-pileShade)'));
 assert(sea.includes('sunHit=p+uSun.xz')&&sea.includes('moonHit=p+uMoon.xz'));
 assert(!sea.includes('gl_FragColor.rgb*=1.-.39*pierCover'));
 assert(beach.includes('float driftLine=entrance*strand*(1.-wet)*(1.-press.b)'));
 assert(beach.includes('float rise=smoothstep(.025,.18,vGround.y)'));
 assert(beach.indexOf('flake*bed*driftLine')<beach.indexOf('float snow='));
 assert(!base.sand.fragmentShader.includes('driftLine'));
 let checked=0;
 // The contact sampler belongs to the floating-body extension when present.
 if(test.sea){
  assert(test.water.fragmentShader.includes('hullDistance(bodyBasis*delta)'));
  for(const hz of [24,30,60])for(const gust of [0,2,18,34]){
   let time=0;
   for(let i=0;i<3*hz;i++){
    time+=i===hz?.37:1/hz;
    const w={gust,windX:gust*Math.cos(time),windZ:gust*Math.sin(time)};
    for(const z of [325,426.48,433.68,838.8,879.992,960]){
     const x=Math.abs(z-430.08)<4?1088:1085.4+Math.sin(time*2.6)*4+3;
     const actual=test.sea.sample(x,z,time,w);
     assert.deepEqual({...actual},{...base.sea.sample(x,z,time,w)});
     assert(Object.values(actual).every(Number.isFinite)&&actual.depth>=0);
     checked++;
    }
   }
  }
 }
 console.log('Swell review',level,{triangles:test.geometry.index.count/3,identicalContactSamples:checked});
}
