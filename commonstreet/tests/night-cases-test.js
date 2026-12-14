// Night Shift's counter in room coordinates. No renderer or city is required.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const T=require('../lib/three.min.js'),ctx=vm.createContext({THREE:T,V3:T.Vector3});
for(const file of ['buildings/shop-geometry','buildings/shop-architecture','streets/verve/night-cases']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/'+file+'.js'),'utf8'),ctx,{filename:file});
}
const api=ctx.NightCases,g=api.build(),{cases,trays,solids}=g.userData;
const approx=(x,y,eps=1e-6)=>assert.ok(Math.abs(x-y)<eps,x+' vs '+y);
const items=group=>group.userData.trays.flatMap(p=>p.pieces);
const energy=group=>items(group).reduce((e,q)=>e+.5*q.kg*(q.vx*q.vx+q.vz*q.vz),0);
const mass=group=>items(group).reduce((sum,q)=>sum+q.kg,0);
assert.equal(cases.length,2);assert.equal(trays.length,12);assert.equal(api.stock(g),104);
assert.equal(new Set(items(g).map(q=>q.id)).size,104);
for(const [i,c] of cases.entries()){
 assert.ok(c.fixed&&c.kg===180&&c.support==='shop slab');
 const x=[.17,2.45][i];
 [x-1.075,x+1.075,3.28,4.16,.174,1.65].forEach((v,j)=>approx(solids[i][j],v));
 assert.equal(trays.filter(p=>p.support===c.id).length,6);
}
function contacts(group,tolerance=1e-5){
 for(const p of group.userData.trays){
  const c=cases.find(c=>c.id===p.support);assert.ok(c&&p.kg>0);
  assert.ok(Math.abs(p.x-c.x)+p.half<1.075&&p.z0>=-4.16&&p.z1<=-3.28);
  for(const [i,q] of p.pieces.entries()){
   assert.equal(q.support,p.id);assert.equal(q.y,p.y);assert.ok(q.kg>.07&&q.kg<.11);
   assert.ok(Math.abs(q.x-p.x)+q.r<=p.half+1e-8);
   assert.ok(q.z-q.r>=p.z0-1e-8&&q.z+q.r<=p.z1+1e-8);
   for(let j=0;j<i;j++){
    const a=p.pieces[j],gap=Math.hypot(q.x-a.x,q.z-a.z)-q.r-a.r;
    assert.ok(gap>=-tolerance,'pan overlap '+gap);
   }
  }
 }
}
function drawing(group,near,range=Infinity,close=false){
 api.lod(group,near,range);
 let calls=0,tris=0,stock=0;
 const visible=[],bounds=new T.Box3(),m=new T.Matrix4(),v=new T.Vector3();
 group.traverseVisible(mesh=>{
  if(!mesh.isMesh)return;
  const geo=mesh.geometry;
  for(const b of Object.values(geo.attributes))assert.ok(b.array.every(Number.isFinite));
  calls++;tris+=geo.index.count/3*(mesh.isInstancedMesh?mesh.count:1);
  geo.computeBoundingBox();
  if(!mesh.isInstancedMesh){bounds.union(geo.boundingBox);return;}
  if(near){
   const {position, pastry}=geo.attributes;
   // The garnish sits on the crown. The contact patch stays inside the
   // collision disk and has enough width for a continuous outer fade.
   let patch=0,points=0;
   for(let i=0;i<position.count;i++){
    const r=Math.hypot(position.getX(i),position.getZ(i));
    assert.ok(r<=.080001);
    if(pastry.getY(i)===-2){patch++;approx(r,.08);approx(position.getY(i),.00032);}
    if(pastry.getY(i)>=0&&r>.04&&r<.052&&position.getY(i)>.060)points++;
   }
   assert.equal(patch,8);
   assert.ok(close?points>=26:points<26);
  }
  stock+=mesh.count;
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m);v.setFromMatrixPosition(m);
   visible.push(v.clone());
   const box=geo.boundingBox.clone().applyMatrix4(m);
   approx(box.min.y,v.y);assert.ok(box.max.y-v.y<.08);
  }
 });
 assert.equal(stock,api.stock(group));assert.ok(calls<=10);
 for(const q of items(group))assert.ok(visible.some(v=>v.distanceTo(q)<1e-5));
 approx(bounds.min.x,-.905);approx(bounds.max.x,3.525);approx(bounds.min.y,.174);
 approx(bounds.max.y,1.65);approx(bounds.min.z,-4.16);approx(bounds.max.z,-3.28);
 assert.ok(tris<(close?61000:near?35000:4000));return tris;
}
contacts(g);
const high=drawing(g,true),low=drawing(g,false);
const saleFirst=api.next(g),close=drawing(g,true,1.1,true);
assert.ok(close>high);
const heroMesh=g.getObjectByName('Glazed Raised'),detail=heroMesh.geometry;
assert.equal(drawing(g,true,2.87,true),close);
assert.equal(drawing(g,true,3.06),high);
assert.equal(drawing(g,true,2.87),high);
assert.equal(drawing(g,true,2.63,true),close);
assert.equal(heroMesh.geometry,detail);assert.deepEqual(api.next(g),saleFirst);
assert.equal(drawing(g,false),low);
const ratios=new Set(),mat=new T.Matrix4(),scale=new T.Vector3();
for(let i=0;i<heroMesh.count;i++){
 heroMesh.getMatrixAt(i,mat);scale.setFromMatrixScale(mat);ratios.add((scale.z/scale.x).toFixed(3));
}
assert.ok(ratios.size>6,'varied oval sections');
assert.equal(api.impact(g,1.31,300,10),false);
assert.equal(api.impact(g,.2,1,2),false);
assert.equal(api.impact(g,.2,NaN,300),false);
assert.equal(api.step(g,.1),false);
const before=items(g).map(q=>[q.x,q.z]);
assert.ok(api.impact(g,.2,70,-80));api.step(g,.04);
assert.notEqual(before[0][0],items(g)[0].x);
for(const [i,q] of items(g).entries())if(q.x>1.31)assert.deepEqual(before[i],[q.x,q.z]);
drawing(g,true);drawing(g,false);
let sold=new Set(),kg=mass(g);
while(api.stock(g)){
 const sale=api.next(g),q=items(g).find(q=>q.id===sale.id);
 assert.equal(sale.flavor,['Raised Ring','Glazed Raised','Chocolate Vermicelli','Berry Raised','Cinnamon Raised'][q.flavor]);
 assert.equal(sale.price,q.flavor?3.75:3.50);
 assert.equal(sale.id,api.next(g).id);
 const id=api.take(g);assert.equal(id,sale.id);assert.ok(id&&!sold.has(id));sold.add(id);
 assert.ok(mass(g)<kg);kg=mass(g);
 assert.equal(api.stock(g),104-sold.size);
 if(sold.size%19===1){drawing(g,true);drawing(g,true,1.6,true);drawing(g,false);}
}
assert.equal(kg,0);assert.equal(api.next(g),null);assert.equal(api.take(g),null);assert.equal(api.impact(g,.17,100,0),false);
drawing(g,true);drawing(g,false);

let baseline;
for(const hz of [24,30,60]){
 const test=api.build(),load=mass(test);
 for(const [i,[ix,iz]] of [[-400,-900],[8600,0],[15,530],[610,-900],[-680,840]].entries()){
  assert.ok(api.impact(test,.17,ix,iz));
  for(const q of items(test))assert.ok(Math.hypot(q.vx,q.vz)<.70001);
  let previous=energy(test);
  for(let frame=0;frame<hz;frame++){
   const awake=api.step(test,i===2&&frame===2?.23:1/hz);
   const e=energy(test);assert.ok(e<=previous+1e-9);previous=e;
   contacts(test,awake?.002:.00002);
   if(!awake)break;
  }
  assert.equal(api.step(test,1/hz),false);assert.equal(energy(test),0);approx(mass(test),load);
 }
 const result=items(test).flatMap(q=>[q.x,q.z]);
 if(baseline)result.forEach((v,i)=>approx(v,baseline[i]));else baseline=result;
}
const labels=[],noop=()=>{};
ctx.document={createElement:()=>({getContext:()=>({
 fillText:text=>labels.push(text),fillRect:noop,lineTo:noop,stroke:noop,beginPath:noop,moveTo:noop
})})};
const lit=api.build({uniforms:{shopPower:{value:1}}});
assert.ok(labels.includes('Berry')&&labels.includes('Vermicelli'));
const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
lit.getObjectByName('Berry Raised').material.onBeforeCompile(shader);
assert.ok(shader.uniforms.shopPower&&shader.fragmentShader.includes('caseStrip'));
assert.ok(shader.vertexShader.includes('attribute vec2 pastry')&&shader.fragmentShader.includes('crust.z'));
const glass={...T.ShaderLib.standard,uniforms:{}};
lit.getObjectByName('Bent display glass').material.onBeforeCompile(glass);
assert.ok(glass.fragmentShader.includes('reflect(ray,bend)')&&glass.uniforms.shopPower);
assert.ok(glass.fragmentShader.includes('glassLip')&&glass.fragmentShader.includes('paneLight'));
for(const on of [false,true]){
 api.setPower(lit,on);
 assert.equal(shader.uniforms.caseStrip.value,Number(on));
 assert.equal(lit.getObjectByName('Warm shelf strips').material.emissiveIntensity,Number(on));
 assert.equal(api.stock(lit),104);
}
console.log('Night Shift cases pass.',close,'close /',high,'near /',low,'far triangles, 104 unique sales, 24/30/60 Hz and stalled contact.');
