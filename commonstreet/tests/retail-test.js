const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const T=require('../lib/three.min.js'),scene=new T.Scene(),player={pos:new T.Vector3(),cash:250,ammo:{},own:{},c:{bones:{}},weapon:'fist'};
const items=[],alarms=[],ui={items:{replaceChildren(){items.length=0},append(n){items.push(n)}},shop:{style:{}},cargo:{}};
const ctx=vm.createContext({player,scene,THREE:T,V3:T.Vector3,STATIC:[],MAT:{},INTERIORS:{materials:{},emitters:[]},
 lin:c=>new T.Color(c),plainBox(){},addGeo(){},ctex(){return null},cvs:()=>[{}, {fillText(){},fillRect(){}}],
 $:id=>ui[id],document:{createElement:()=>({append(n){this.button=n}})},
 dist2:(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),rayWorld:()=>1,cityPowerAt:()=>true,
 state:'play',shopOpen:false,WEAP:{sniper:{n:'PRECISION'}},resetGameControls(){},registerIncident(){},crime:n=>alarms.push(n),toast(){},beep(){}});
function code(f){return fs.readFileSync(path.join(__dirname,'../js/'+f+'.js'),'utf8')}
const run=s=>vm.runInContext(s,ctx);
run(code('world').slice(code('world').indexOf('function lrect('),code('world').indexOf('const PASTEL=')));
const chars=code('residents/chars');
run(chars.slice(chars.indexOf('const gunMat='),chars.indexOf('const blobG=')));
run(code('buildings/retail'));run(code('buildings/lock-load'));
const r=ctx.Retail,rect={x0:-9,x1:9,z0:0,z1:14};
ctx.LockLoad.build({},new T.Matrix4().makeRotationY(Math.PI),rect,.15);
const s=r.shops[0];assert.equal(s.items.length,8);assert.equal(scene.children.length,10);
function visit(p){player.pos.set(p.x,.15,p.z);return r.action(player.pos)}
const sniper=s.items[4],rifle=s.items[3],optic=s.items[5];
visit(sniper).fn();assert(!sniper.model.visible);
visit(s.till).fn();assert.equal(player.cash,250);assert(r.held);
visit(sniper).fn();assert(sniper.model.visible&&!r.held);
visit(rifle).fn();player.pos.z=-.4;r.tick();r.tick();assert.deepEqual(alarms,[450]);
assert(player.own.rifle);assert.equal(player.cash,250);
visit(sniper).fn();player.cash=500;const pay=visit(s.till);pay.fn();pay.fn();
assert.equal(player.cash,20);assert.equal(player.ammo.sniper,12);
player.cash=100;visit(optic).fn();visit(s.till).fn();r.bag();
items.find(row=>row.textContent.startsWith('PRECISION')).button.onclick();
assert.equal(player.cash,40);assert(player.optics.sniper);assert.equal(player.spareScopes,0);
r.add({x0:60,x1:69,z0:0,z1:9},.15,{x:61,z:2},[{...r.clothes[0],x:65,z:6}]);
visit({x:65,z:6}).fn();visit({x:61,z:2}).fn();r.bag();
items.find(row=>row.textContent==='Canvas work coat').button.onclick();
assert.equal(player.outfit,'Canvas work coat');assert.equal(player.cash,16);
console.log('Eight displays, return, failed payment, theft, exact charge, optic installation and changing clothes passed.');
