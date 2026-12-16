// Exercise the r128 render-list boundary with real materials, matrices
// and camera state. The hardware blit is checked in the browser.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),T=require('../lib/three.min.js');
const world=new T.Scene(),eye=new T.PerspectiveCamera(55,1.6,.12,2600);
const rt=new T.WebGLMultisampleRenderTarget(1280,720,{type:T.HalfFloatType});
rt.samples=4;
const props=new WeakMap(),main={},previous={},list={opaque:[],transparent:[],sort(){}};
props.set(rt,{__webglMultisampledFramebuffer:main});
let active=previous,bound=main,blits=0,throwAtCopy=false,drawn=[];
const gl={COLOR_BUFFER_BIT:0x4000,NEAREST:0x2600,DRAW_FRAMEBUFFER:0x8ca9,FRAMEBUFFER:0x8d40,
 FRAMEBUFFER_COMPLETE:0x8cd5,checkFramebufferStatus(){return this.FRAMEBUFFER_COMPLETE;},
 bindFramebuffer(key,buffer){assert.equal(key,this.DRAW_FRAMEBUFFER);bound=buffer;},
 blitFramebuffer(...args){
  assert.notEqual(bound,main);
  assert.deepEqual(args,[0,0,1280,720,0,0,1280,720,this.COLOR_BUFFER_BIT,this.NEAREST]);
  if(throwAtCopy)throw Error('interrupted copy');
  blits++;
 }
};
const sort=list.sort;
const renderer={
 capabilities:{isWebGL2:true},autoClear:true,sortObjects:true,shadowMap:{needsUpdate:false},
 renderLists:{get:()=>list},properties:{get(rt){if(!props.has(rt))props.set(rt,{});return props.get(rt);}},
 getRenderTarget:()=>active,getContext:()=>gl,
 setRenderTarget(t){active=t;if(t?.isWebGLRenderTarget&&t!==rt)this.properties.get(t).__webglFramebuffer={};},
 render(scene,camera){
  assert.equal(scene,world);assert.equal(camera,eye);
  list.opaque.length=list.transparent.length=0;
  scene.traverseVisible(o=>{
   if(!o.isMesh)return;
   (o.material.transparent?list.transparent:list.opaque).push({material:o.material,object:o});
  });
  list.sort();
  drawn=[];
  for(const {material,object} of [...list.opaque,...list.transparent]){
   object.onBeforeRender(this,world,eye,object.geometry,material,null);
   if(object.geometry.drawRange.count)drawn.push([object,material]);
  }
 }
};
const climateUniforms={uWetness:{value:0},uSnowCover:{value:0}},weather={flash:0};
const ctx=vm.createContext({CityView:{full:true},THREE:T,QUALITY:{level:2},weather,climateUniforms,cars:[]});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/streets/opaque-layer.js'),'utf8'),ctx);
const layer=ctx.StreetLayer;
function block(options={},root=world){
 const o=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial(options));
 root.add(o);return o;
}
const house=new T.Group();world.add(house);
const wall=block({},house),sliding=block(),tile=block(),tree=block({alphaTest:.4}),glass=block({transparent:true});
tile.material.userData.wet={};
const car=new T.Group(),body=block({},car);world.add(car);ctx.cars.push({mesh:car});
const lamp=new T.PointLight(0xffddaa,1,10);world.add(lamp);
const get=o=>drawn.find(([m])=>m===o)?.[1];
const wallMaterial=wall.material;
const parts=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),2);world.add(parts);
const frame=(t,used=true)=>{
 world.updateMatrixWorld();eye.updateMatrixWorld();const listBefore=world.children.slice();
 try{assert.equal(layer.draw(renderer,world,eye,rt,t),used);}
 finally{
  assert.equal(bound,main);assert.equal(list.sort,sort);assert.equal(active,previous);
  assert.equal(wall.material,wallMaterial);
  assert.deepEqual(world.children,listBefore);
 }
};
frame(.01,false);frame(.02);assert.equal(blits,1);assert.equal(get(wall),wallMaterial);
frame(.04);assert.equal(blits,1);
assert.equal(get(wall).colorWrite,false);assert(get(wall).depthWrite);assert(get(wall).depthTest);
for(const live of [tree,glass,body])assert.equal(get(live),live.material);
sliding.position.x+=.19;frame(.06);assert.equal(blits,2);
sliding.position.x+=.05;frame(.08);
assert.equal(blits,2);assert.equal(get(sliding),sliding.material);
assert.equal(get(wall).colorWrite,false);
lamp.intensity=2;frame(.09);assert.equal(blits,3);
parts.instanceMatrix.needsUpdate=true;frame(.10);assert.equal(blits,4);
climateUniforms.uWetness.value=.6;frame(.11);assert.equal(blits,5);
frame(.12);assert.equal(get(tile),tile.material);
renderer.shadowMap.needsUpdate=true;frame(.13);assert.equal(blits,6);
renderer.shadowMap.needsUpdate=false;
world.remove(house);frame(.14);assert.equal(blits,7);
eye.position.x=.01;frame(.15,false);frame(.16);assert.equal(blits,8);
eye.fov=61;eye.updateProjectionMatrix();frame(.17,false);frame(.18);assert.equal(blits,9);
weather.flash=1;frame(.19,false);weather.flash=0;frame(.20,false);
throwAtCopy=true;assert.throws(()=>frame(.21),/interrupted copy/);throwAtCopy=false;
rt.dispose();frame(.22,false);frame(.23);frame(.25);
const old=blits;frame(.37);assert.equal(blits,old+1);
frame(.37,false);ctx.QUALITY.level=1;frame(.38,false);
layer.dispose();
console.log('Stationary layer, real depth, motion, instance changes, lamp, weather, cut, release and independent glass passed.');
