/* Compare the actual paired hair cards before and after template fitting.
 * Positions, UVs, bone indices and weights must agree even across split
 * vertices. The skinned silhouette must survive from either direction. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {THREE:T}=require('./player-wardrobe-test.js'),V=T.Vector3;
const ctx=vm.createContext({THREE:T,window:{},V3:V,CV:V,console,scene:new T.Scene(),LOWSHADOW:false});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/residents/chars.js'),'utf8'),ctx);
function surface(g){
 const {position,normal,uv,skinIndex,skinWeight}=g.attributes,keys=new Map();
 const vector=(a,i)=>new V().fromBufferAttribute(a,i);
 for(let i=0;i<g.index.count;i+=3){
  const ids=[0,1,2].map(k=>g.index.getX(i+k));
  const corners=ids.map(id=>[position,uv,skinIndex,skinWeight].flatMap(a=>
   Array.from({length:a.itemSize},(_,k)=>a[['getX','getY','getZ','getW'][k]](id))).join(','));
  const key=corners.sort().join(';');
  const [a,b,c]=ids.map(id=>vector(position,id)),dir=T.Triangle.getNormal(a,b,c,new V());
  const worst=Math.min(...ids.map(id=>dir.dot(vector(normal,id).normalize())));
  if(!keys.has(key))keys.set(key,[]);
  keys.get(key).push({dir,worst});
 }
 return keys;
}
async function audit(){
 const loader=new T.GLTFLoader(),name='Male_Adult_07';
 const gltf=await loader.loadAsync('models/'+name+'.json');
 const meshes={};
 gltf.scene.traverse(o=>{if(o.isMesh)meshes[o.material.name]=o;});
 const hair=meshes.m013_opacity,geom=hair.geometry,source=surface(geom);
 const saved=new Map(Object.values(meshes).map(o=>[o,o.geometry.index]));
 const bindings={...geom.attributes},mat=hair.material;
 assert.equal(source.size,118);
 let mixed=0;
 for(const pair of source.values()){
  assert.equal(pair.length,2);
  assert(pair[0].dir.dot(pair[1].dir)<-.99999);
  mixed+=pair.filter(x=>x.worst<0).length;
 }
 assert.equal(mixed,66);
 // A changed export, damaged pair or single-sided material must be left alone.
 const altered=geom.clone(),old=altered.index;
 old.setX(0,old.getX(1));
 ctx.fitSuitHair({geometry:altered,material:mat});
 assert.equal(altered.index,old);
 for(const change of [{name:'another_actor'},{side:T.FrontSide}]){
  ctx.fitSuitHair({geometry:geom,material:{...mat,...change}});
  assert.equal(geom.index,saved.get(hair));
 }
 ctx.addAnimSource('x',await loader.loadAsync('models/anim_x.json'),0,null);
 ctx.addTemplate(name,gltf,'player','x',{idle:'idle',walk:'walk',run:'run'});
 const single=surface(geom);
 assert.equal(geom.index.count,354);
 assert.equal(single.size,source.size);
 for(const [key,[face]] of single){
  assert(source.has(key));
  assert(face.worst>.90);
 }
 for(const [m,index] of saved)if(m!==hair)assert.equal(m.geometry.index,index);
 for(const key in bindings)assert.equal(bindings[key],geom.attributes[key]);
 assert.equal(mat,hair.material);assert.equal(mat.side,T.DoubleSide);assert.equal(mat.alphaTest,.45);
 const selected=geom.index;
 ctx.fitSuitHair(hair);
 assert.equal(selected,geom.index);
 for(const clip of ['idle','walk','run']){
  const actor=ctx.makeChar(name),copy=actor.model.getObjectByProperty('name',hair.name);
  assert.equal(copy.geometry,geom);
  for(const [key,a] of Object.entries(actor.acts))a.setEffectiveWeight(key===clip?1:0);
  for(const hz of [24,30,60])for(let i=0;i<hz;i++){
   actor.mixer.update(1/hz);actor.root.updateMatrixWorld(true);
   copy.skeleton.update();
   assert(copy.skeleton.boneMatrices.every(Number.isFinite));assert.equal(copy.geometry.index,selected);
  }
 }
 console.log('Stock suit keeps all 118 two-sided hair faces, no conflicting normals. Idle, walk and run passed.');
}
audit().catch(e=>{console.error(e);process.exitCode=1;});
