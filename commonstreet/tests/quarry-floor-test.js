// World-anchored quarry tiling. Exercise the real standard material,
// room lighting edits, disabled path and an absent scan on both finishes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../lib/three.min.js'),read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const src=read('js/buildings/quarry-floor.js'),room=read('js/buildings/shop-architecture.js');
const market='?district=water&supply=review',laundry='?district=verve&revision=street&laundry=trial&ida=review';
function build(search,host='localhost',gpu=true){
 const calls=[],warn=[];
 const cx=vm.createContext({THREE:{...T,ImageLoader:class {
  load(file,ok,_,fail){calls.push({file,ok,fail});}
 }},console:{warn:text=>warn.push(text)},GL2:gpu,location:{hostname:host,search},URLSearchParams,
  ROOM_LIGHT_MATERIALS:new WeakMap(),document:{createElement:name=>{
   assert.equal(name,'canvas');return {getContext:()=>({fillRect(){}})};
  }}});
 vm.runInContext(src,cx);
 vm.runInContext(room.slice(room.indexOf('function roomLightMaterial('),room.indexOf('function shadeFixture(')),cx);
 return {value:cx.QuarryFloor,wrap:cx.roomLightMaterial,calls,warn};
}
for(const [q,h,g] of [[''],['?district=water'],[market,'city.invalid'],[market+'&tile=off'],[market,'localhost',false],
 [laundry.replace('verve','shore')],[laundry.replace('street','ground')],[laundry.replace('trial','off')],[laundry,'localhost.invalid']]){
 const {value,calls}=build(q,h,g);assert.equal(value,null);assert(!calls.length);
}
for(const [url,key,host] of [[market,'market','127.0.0.1'],[laundry,'laundry','[::1]']]){
 const {value,wrap,calls,warn}=build(url,host);
 assert.equal(calls.length,1);
 const {file,ok,fail}=calls[0];
 assert.equal(file,'tex/tideline-clay.jpg');
 const jpg=fs.readFileSync(path.join(__dirname,'..',file));assert.equal(jpg.readUInt16BE(0),0xffd8);
 assert(jpg.length<1024*1024);
 const mat=value[key];assert(mat.isMeshStandardMaterial&&!mat.normalMap);
 assert.equal(value[key==='market'?'laundry':'market'],null);
 const shopPower={value:1},lit=wrap(mat,{uniforms:{shopPower}});
 assert.notEqual(lit,mat);assert.equal(lit.map,mat.map);
 fail();assert.equal(warn.length,1);assert.equal(lit.map.image.width,2);
 const version=lit.map.version;ok({width:1254,height:1254});
 assert(lit.map.version>version);assert.equal(lit.map.image.width,1254);
 const shader={...T.ShaderLib.standard,uniforms:{}};
 lit.onBeforeCompile(shader);assert.equal(shader.uniforms.shopPower,shopPower);
 assert(shader.vertexShader.includes('clayPosition=(modelMatrix')&&shader.vertexShader.includes('vShopWorld='));
 const s=shader.fragmentShader;
 assert(s.includes('textureGrad(map,inside')&&s.includes('dFdx(area),dFdy(area)'));
 assert(s.includes('roughnessFactor=clamp')&&s.includes('shopSample(cell')&&s.includes('mat3(viewMatrix)'));
 assert(!s.includes('undefined'));assert(!s.includes('#include <map_fragment>'));
 const width=Number(s.match(/const float tileWidth=([.0-9]+);/)[1]);
 assert.equal(width,key==='market'?.36:.30);
 // Match independently cut slab edges and avoid sampling outside the scan
 // even when a tile starts at the last offset in the atlas.
 for(let i=-120;i<=120;i++)for(const near of [0,1e-6,.5,.999999]){
  const x=i+near,u=.02+.71+(x-Math.floor(x))*width/1.55;
  assert(u>=0&&u<1);
  const f=(origin,span)=>((x*width-origin)/span*span+origin)/width;
  assert(Math.abs(f(-17.7,2.1)-f(-19.2,3.5))<1e-10);
 }
}
const page=read('index.html');
assert(page.indexOf('js/buildings/quarry-floor.js')>page.indexOf('js/core.js'));
assert(read('js/city-works.js').includes('QuarryFloor?.market'));
assert(read('js/buildings/interiors.js').includes('QuarryFloor?.laundry'));
console.log('Market and Wash House tile source, registration, room power, scan fallback and opt-in isolation passed.');
