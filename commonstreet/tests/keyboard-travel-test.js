// Exercise the same input handlers and per-frame values consumed by drive and walking.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../js/main.js'),'utf8');
function section(start,end){
 const from=source.indexOf(start),to=source.indexOf(end,from);
 assert(from>=0&&to>from);
 return source.slice(from,to);
}
const handlers={},player={car:null,yaw:0,c:{},pos:{y:0}},ctx=vm.createContext({
 player,robbing:false,keys:{},inp:{jx:0,jy:0},state:'play',shopOpen:false,caseCamera:{},cityMap:{},agentInput:null,
 addEventListener:(name,fn)=>handlers[name]=fn,HTMLSelectElement:class{},HTMLButtonElement:class{},
 Traversal:{interaction:()=>null,jump:p=>{p.jump={}},reset:p=>{p.jump=null}},
 clamp:(v,min,max)=>Math.max(min,Math.min(max,v))
});
vm.runInContext(section('let autoMove=', 'function toggleHUD()')+
 'function frame(){'+section('const kx=(keys.ArrowRight','const riding=globalThis.CoastTransit')+
 'return {jx,jy,sprint,fire}}',ctx);
function tap(code){
 handlers.keydown({code,target:{},preventDefault(){}});
 ctx.releaseKey(code);
}
tap('ControlLeft');assert.equal(ctx.frame().jy,0);
tap('ShiftLeft');assert(ctx.frame().sprint);assert.equal(ctx.frame().jy,1);
tap('ShiftLeft');assert.equal(ctx.frame().jy,0);
let swaps=0;ctx.cycleWeapon=()=>swaps++;
handlers.keydown({code:'KeyZ',target:{}});assert.equal(swaps,1);ctx.releaseKey('KeyZ');assert.equal(swaps,1);
ctx.keys.ShiftLeft=true;assert(ctx.frame().sprint);ctx.keys.ShiftLeft=false;
tap('KeyX');assert(player.jump);player.jump=null;
tap('ShiftLeft');
tap('Space');assert(ctx.frame().fire);assert(!ctx.frame().fire);
player.car={};assert.equal(ctx.frame().jy,0);
tap('ShiftLeft');ctx.keys.ArrowLeft=true;
assert.equal(ctx.frame().jx,-1);assert.equal(ctx.frame().jy,1);
ctx.keys.ArrowLeft=false;tap('ArrowDown');assert.equal(ctx.frame().jy,0);
tap('ShiftLeft');tap('KeyX');assert.equal(ctx.frame().jy,0);
tap('ShiftLeft');player.car=null;assert.equal(ctx.frame().jy,0);
tap('ShiftLeft');ctx.shopOpen=true;ctx.frame();ctx.shopOpen=false;assert.equal(ctx.frame().jy,0);
console.log('Automatic travel, steering, brake, mode transitions and short Space taps passed.');
let calls=0,scheduled=null,label='ACTION';
const panel={hidden:true};
Object.assign(ctx,{
 $:()=>panel,actionCtx:()=>({label}),useContextAction:()=>calls++,
 setTimeout:fn=>{scheduled=fn;return 1},clearTimeout:()=>scheduled=null,
 drawChoice:()=>panel.hidden=false
});
tap('ShiftLeft');
tap('KeyC');assert(panel.hidden);assert.equal(ctx.frame().jy,1);assert.equal(calls,0);
label='ENTER';tap('KeyC');assert.equal(calls,1);assert(panel.hidden);assert.equal(ctx.frame().jy,0);
for(const value of ['ACTION','ENTER']){
 label=value;
 handlers.keydown({code:'KeyC',target:{}});scheduled();ctx.releaseKey('KeyC');
 assert(!panel.hidden);assert.equal(calls,1);tap('Escape');assert(panel.hidden);
}
console.log('C taps, empty context, hold-only menu and cancellation passed.');
