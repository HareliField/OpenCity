// Exercise the same ledger, frame window and matching logic as the playable lab.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'../js/ui/street-lab.js'),'utf8');
vm.runInNewContext(source,{qp:new URLSearchParams()});
const store=new Map();
function run(side,move=false){
 const gl={TEXTURE_2D:1,TEXTURE0:2,RGBA:3,UNSIGNED_BYTE:4,bindTexture(){},deleteTexture(){},
  activeTexture(){},generateMipmap(){},texImage2D(){},compressedTexImage2D(){}};
 const player={pos:{x:0,z:0}},panel={querySelector:()=>({hidden:true})};
 const ctx=vm.createContext({THREE,player,camYaw:0,lookYaw:0,lookPitch:0,cameraMode:0,
  qp:new URLSearchParams('district=verve&bench='+side),performance:{now:()=>0},
  canvas:{addEventListener(){}},renderer:{getContext:()=>gl,info:{memory:{}}},
  CityTextures:{stats:()=>({})},sceneryPool:{stats:()=>({})},
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
  document:{createElement:()=>panel,body:{append(){}}},startTime:{value:10},startWeather:{value:'clear'}});
 vm.runInContext(source,ctx);
 const a={},b={};
 gl.bindTexture(1,a);gl.texImage2D(1,0,3,3,4,{width:512,height:512});
 gl.generateMipmap(1);
 gl.bindTexture(1,b);gl.texImage2D(1,0,3,512,512,0,3,4,null);
 if(side==='after'){
  gl.deleteTexture(a);gl.bindTexture(1,{});
  gl.compressedTexImage2D(1,0,0,512,512,0,new Uint8Array(262144));
 }
 for(let i=0;i<120;i++){
  if(move&&i===5)player.pos.x=2;
  ctx.StreetLab.frame({ms:100,tris:99,calls:7,update:1,draw:2,
   passes:{sunMoving:{calls:2,ms:1},road:{calls:1,ms:.4}}},'High');
 }
}
run('before',true);assert.equal(store.size,0);
run('before');run('after');assert.equal(store.size,1);
const {before,after}=JSON.parse([...store.values()][0]).saved;
assert.equal(before['2D art MiB ≈'],4/3);assert.equal(after['2D art MiB ≈'],.25);
assert.equal(after['Targets MiB ≈'],1);assert.equal(after['Shadow calls'],2);
assert.equal(after['Reflection calls'],1);assert.equal(after['Longest ms'],100);
assert.equal(after['Shadow GPU ms¹'],null);assert.equal(after.Frames,120);
console.log('Street Lab allocations, disposal, interrupted run, paired captures and pass counters passed.');
