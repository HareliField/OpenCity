// Verify the game camera and control state independently of the renderer.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js');
function control(){
 const handlers={};
 return {hidden:true,handlers,addEventListener(name,fn){handlers[name]=fn},
  setAttribute(k,v){this[k]=v},focus(){},classList:{toggle(k,v){this[k]=v}}};
}
const button=control(),overlay=control(),canvas=control();
const ctx=vm.createContext({THREE,canvas,window:control(),document:{getElementById:id=>id==='aimToggle'?button:overlay},
 player:{pos:new THREE.Vector3(),c:{aim:0},yaw:0,weapon:'fist'},cameraMode:0,keys:{},lookPitch:0,lookYaw:0,camYaw:0,
 camera:new THREE.PerspectiveCamera(46,1,.12,600),cameraClearance:()=>1,lerp:(a,b,t)=>a+(b-a)*t,
 clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),innerWidth:600,innerHeight:600});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/ui/aim-view.js'),'utf8'),ctx);
const view=ctx.AimView;
view.tick(true);assert(button.hidden);
ctx.player.weapon='pistol';view.tick(true);assert(!button.hidden);
ctx.keys.KeyQ=true;view.tick(true);assert(view.active&&!view.scoped);
view.frame(0);assert(Number.isFinite(view.score(-.48,1.62,10,.4)));
assert.equal(view.score(-.48,1.62,-10,.4),Infinity);
ctx.keys.KeyQ=false;view.tick(true);assert(overlay.hidden);
ctx.player.optics={smg:true};ctx.player.weapon='smg';view.tick(true);button.handlers.click();view.tick(true);
assert(view.scoped&&overlay.classList.scoped);view.frame(0);
view.drag(60,30);assert(ctx.player.yaw<0&&ctx.lookPitch>0);
ctx.player.car={};view.tick(true);assert(!view.active&&button.hidden&&overlay.hidden);
ctx.player.car=null;ctx.player.weapon='shotgun';view.tick(true);
canvas.handlers.pointerdown({button:2,pointerId:9});view.tick(true);assert(view.active&&!view.scoped);
ctx.window.handlers.pointerup({pointerId:9});view.tick(true);assert(!view.active);
view.reset();assert(overlay.hidden);
console.log('Hold, toggle, scope, camera projection, release and vehicle reset passed.');
const yaw=ctx.player.yaw,pitch=ctx.lookPitch;
ctx.keys.KeyS=true;view.press('KeyS');view.tick(true,.1);assert(!view.active);
view.tick(true,.16);assert(view.active);assert.equal(ctx.lookPitch,pitch);
ctx.keys.KeyS=false;view.tick(true,.02);
view.press('KeyW');view.press('KeyD');view.tick(true,1/60);
assert(view.active&&ctx.lookPitch<pitch&&ctx.player.yaw<yaw);
const turned=ctx.player.yaw;
view.tick(true,1/60);assert(view.active&&ctx.player.yaw===turned);
ctx.keys.KeyA=ctx.keys.KeyS=true;view.tick(true,1/30);
assert(ctx.player.yaw>yaw&&ctx.lookPitch>pitch);
ctx.keys.KeyA=ctx.keys.KeyS=false;
view.press('KeyQ');view.tick(true,1/60);assert(!view.active);
console.log('WASD, short taps, retained aim and Q dismissal passed.');
