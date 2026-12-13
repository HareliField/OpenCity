// Check the r128 material hooks without a browser or a full city build.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..','js',name),'utf8');
const context=vm.createContext({THREE,assert});
const run=src=>vm.runInContext(src,context);
const world=read('world.js'),core=read('core.js');
run(`
 const REFL={uniforms:{}},climateUniforms={uLamp:{value:0}},COVER_SHADER='';
 const lin=c=>new THREE.Color(c).convertSRGBToLinear();
`);
run(core.slice(core.indexOf('const WETCODE='),core.indexOf('/* ---- post:')));
run(world.slice(0,world.indexOf('function fieldSurface(')));
run(read('buildings/building-construction.js'));
run(`
 const requests=[];
 TLD.load=url=>{requests.push(url);return new THREE.Texture();};
 function shaderFor(m,scale){
  const standard=THREE.ShaderLib.standard;
  const sh={...standard,uniforms:THREE.UniformsUtils.clone(standard.uniforms)};
  m.onBuild(sh);m.onBeforeCompile(sh);
  // The renderer overwrites its own transform with the map's matrix.
  m.map.updateMatrix();
  sh.uniforms.uvTransform.value.copy(m.map.matrix);
  const matrix=sh.uniforms[m.defines.uvTransform].value;
  assert.equal(matrix,m.surfaceUV);
  assert(new THREE.Vector2(2,-3).applyMatrix3(matrix).distanceTo(new THREE.Vector2(2*scale,-3*scale))<1e-9);
  return sh;
 }
 const street=makeWet(pbr('street-asphalt',.83,{rmap:1}),{road:true});
 const bridge=pbr('street-asphalt',7,{rmap:1});
 assert.equal(requests.length,3);
 for(const key of ['map','normalMap','roughnessMap']){
  assert.equal(street[key],bridge[key]);
  assert.equal(street[key].encoding,key==='map'?THREE.sRGBEncoding:THREE.LinearEncoding);
 }
 const wet=shaderFor(street,1/.83);
 assert(wet.fragmentShader.includes('uWetness'));
 setSurfaceRepeat(street,1);
 assert.equal(wet.uniforms.surfaceUV.value.elements[0],1);
 shaderFor(bridge,1/7);
 const facade=facadeMat('concrete',3.5);
 MAT.fac={concrete:facade};
 const finish=constructionFinish(facade);
 const clone=finish.clone();
 assert.equal(facade.map,finish.map);
 assert.equal(finish.map,clone.map);
 assert.equal(finish.map,pbr('concrete',1.15).map);
 assert.equal(requests.length,5);
 setSurfaceRepeat(clone,2);
 shaderFor(clone,2);
 assert(shaderFor(facade,1/3.5).vertexShader.includes('vFac=fac'));
 assert(shaderFor(finish,1/3.5).vertexShader.includes('uvTransform*vec3(wallUV'));
 assert.equal(pbr('grass',1.15).map.repeat.x,1/1.15);
 assert.equal(T('sand','n',1/40).repeat.y,1/40);
 assert.equal(pbr('sand',4).normalMap.repeat.y,1);
 assert.notEqual(T('concrete','d',1,false),facade.map);
`);
console.log('Shared surface textures, asphalt override, metric walls and clone transforms passed');
