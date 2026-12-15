// Draw the live Cape shell and streamed fitting GLBs in isolation. No GPU,
// bitmap decode or city boot. Check every discarded slot against its own eye.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const T=require('../lib/three.min.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f));
const scene=new T.Scene(),requests=[];
const ctx=vm.createContext({THREE:T,scene,console,performance,URL,URLSearchParams,Blob,ArrayBuffer,TextDecoder,
 location:{hostname:'127.0.0.1',search:'?home=review'},navigator:{userAgent:'node'},QUALITY:{level:2},
 fetch:async file=>({ok:true,json:()=>JSON.parse(read(file))}),document:{
  createElement:tag=>{assert.equal(tag,'script');return {};},
  head:{append:s=>{assert.equal(s.async,false);requests.push(s.src);run(read(s.src));s.onload();}}
 }});
const run=src=>vm.runInContext(src.toString(),ctx);
function load(name,a,b){
 const src=read('js/'+name+'.js').toString();
 run(a?src.slice(src.indexOf(a),src.indexOf(b)):src);
}
ctx.self=ctx;
run(read('lib/GLTFLoader.js'));
T.FileLoader.prototype.load=function(file,done){
 const b=read(file);queueMicrotask(()=>done(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)));
};
T.TextureLoader.prototype.load=function(file,done){
 const texture=new T.Texture();queueMicrotask(()=>done(texture));return texture;
};
load('core','const rnd=','const isMobile=');
load('core','function geometryWithBounds(','function addGeo(');
load('world','const SIDEANG=','const PASTEL=');
load('city-works','const worksRect=','function worksGroundMesh(');
for(const id of ['city-view','buildings/access','buildings/building-construction','buildings/suite-interiors',
 'buildings/domestic-fittings','buildings/cottage-fittings','buildings/fitted-homes','scenery/scenery-library'])load(id);
run(`
 const STATIC=[],lin=c=>new THREE.Color(c).convertSRGBToLinear(),mat=new THREE.MeshStandardMaterial();
 const MAT={fac:{},darkMetal:mat,metal:mat,trim:mat,stone:mat,roof:mat};
 const INTERIORS={materials:{},fixtures:[]};
 for(const id of ['glass','wood','plaster','wallTile','tile','ceiling','darkWood'])INTERIORS.materials[id]=mat.clone();
 INTERIORS.materials.glass.transparent=true;
`);
const ready=key=>ctx.CityView.prepareReview({key});
function eye(x,y,z,dx,dy,dz){
 const c=new T.PerspectiveCamera(58,16/9,.12,2600);
 c.position.set(x,y,z);c.lookAt(x+dx,y+dy,z+dz);c.updateMatrixWorld();return c;
}
function check(label,c,sun){
 const shell=ctx.VerveShells,fit=ctx.VerveFittingView;
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 const rows=scene.children.filter(m=>m.isInstancedMesh&&m.visible).map(m=>({
  m,count:m.count,poses:m.instanceMatrix,tint:m.instanceColor
 }));
 let total=0,kept=0,pane=0;
 const box=new T.Box3(),pose=new T.Matrix4(),slot=new T.Matrix4();
 try{
  shell.select(c,sun);fit.select(scene,c,sun);
  for(const {m,count,poses,tint} of rows){
   const {geometry:g}=m;
   const n=m.visible&&(!m.frustumCulled||frustum.intersectsObject(m))?m.count:0;
   const tris=(g.index||g.attributes.position).count/3;
   total+=count*tris;kept+=n*tris;
   if(m.panes)pane+=n;
   let j=0;
   for(let i=0;i<count;i++){
    pose.fromArray(poses.array,16*i);
    if(j<n){
     m.getMatrixAt(j,slot);
     if(pose.equals(slot)){
      if(tint)for(let k=0;k<3;k++)assert.equal(tint.array[3*i+k],m.instanceColor.array[3*j+k]);
      j++;continue;
     }
    }
    assert(!frustum.intersectsBox(box.copy(g.boundingBox).applyMatrix4(pose.premultiply(m.matrixWorld))),
     label+' lost '+(m.userData.partKind||'building')+' instance '+i);
   }
   assert.equal(j,n);
   if(sun&&m.castShadow)assert.equal(m.count,count);
  }
 }finally{fit.restore();shell.restore();}
 for(const {m,count,poses,tint} of rows){
  assert(m.visible&&m.count===count&&m.instanceMatrix===poses&&m.instanceColor===tint);
 }
 console.log(label,total,'->',kept,'triangles,',pane,'pane instances');
 return {total,kept,pane};
}
async function test(){
 await ready('pier');await ready('shore');await ready('water');
 ctx.QUALITY.level=1;await ready('cape');ctx.QUALITY.level=2;
 assert.equal(requests.length,0);
 await ready('cape');
 assert(ctx.VerveShade&&ctx.VerveFittingView&&ctx.VerveShells&&ctx.VerveBounds&&!ctx.VerveSite);
 run(`
  const b={i:15,j:12,bld:[],dist:'beach'};
  const rect={x0:988.716636,x1:1011.7237985,z0:804.234596,z1:819.596287};
  const house=createStoreys(b,rect,.15,4.4,[{rect,mat,h:17.2,style:4,bay:3.2,fh:3.2}]);
  planUpperRooms(b);
  const level=house.levels[4],unit=level.rooms[1];
  const shell=buildPartBatches(house.levels.flatMap(storeyParts));
 `);
 const ids=['apartment-bed','bedside-lamp','flat-refrigerator','pier-board'];
 for(const id of ids)ctx.fittingTemplate(id);
 await run('Promise.all(sceneryModels.values())');
 const pool=run('BUILDING_FITTINGS');
 for(const id of ids.slice(0,3)){
  ctx.id=id;
  const items=run('house.levels.slice(2).flatMap(l=>l.fittings.filter(f=>f.id===id))');
  ctx.refreshFittingBatches(id,items,pool.templates.get(id));
 }
 scene.updateMatrixWorld();
 const out=eye(1008.35,15.6,818.123,1,-.12,-.2),unit=run('unit');
 const main=check('Cape, looking east',out);
 assert(main.kept<main.total*.45&&main.pane>0);
 const other=check('Return at doorway',eye(unit.doorV,15.6,unit.partition-.58,1,0,.5));
 assert(other.kept>main.kept);
 assert(check('Street',eye(1019,1.7,818,-1,1.3,0)).pane>0);
 check('Sun fallback',out,new T.OrthographicCamera(-5,5,5,-5,.1,50));
 run(`
  const camera=new THREE.PerspectiveCamera(58,16/9,.12,2600);
  const renderer={shadowMap:{autoUpdate:false},getRenderTarget(){},setRenderTarget(){},clear(){},
   render(world,rc){reflected=rc.clone();}};
  let reflected;
  const REFL={hide:[]};
 `);
 load('core','const _rtv=','function renderReflection(');
 run(`
  camera.position.set(1008.35,15.6,818.123);camera.lookAt(1009.35,15.48,817.923);
  capturePlanar(new THREE.PerspectiveCamera(),{},new THREE.Matrix4(),new V3(-1,0,0),new V3(rect.x1-.114,0,0),true);
 `);
 assert(check('Window mirror',run('reflected')).kept>main.kept);
 ctx.disposePartBatches(run('shell'));ctx.disposePartBatches(pool.batches);
 pool.batches.length=0;
 ctx.location.search='?swell=review';
 load('environment/swell-review');load('environment/pier-review');
 load('city-view');ctx.VerveShells=null;ctx.FittedHomes=null;
 await ready('pier');assert(ctx.CityView.coastalReview);
 run('PierReview.boards({x0:1064,x1:1174,soffit:1.527,y:1.6,z0:426.08,z1:434.08})');
 const boards=[...pool.outdoor.values()].flat().filter(b=>Math.hypot(b.x-1095.43891,b.z-430.08)<b.reach);
 ctx.refreshFittingBatches('pier-board',boards,pool.templates.get('pier-board'));
 scene.updateMatrixWorld();
 const deck=check('Pier east',eye(1095.43891,3.2,430.08,1,-.1,0));
 assert(deck.kept>0&&deck.kept<deck.total*.55);
 assert(check('Pier return',eye(1095.43891,3.2,430.08,-1,-.1,0)).kept>0);
 // Only a fitted Market Flats trial should install the same drawing
 // passes. Its street approach does not borrow a Verve site or shop.
 load('city-view');ctx.VerveShells=null;
 ctx.location.search='?supply=review';
 load('buildings/shop-geometry');load('places/supply-review');
 const before=requests.length;
 await ready('diner');assert.equal(requests.length,before);
 ctx.QUALITY.level=0;await ready('water');assert.equal(requests.length,before);
 ctx.QUALITY.level=2;await ready('water');assert(ctx.CityView.coastalReview);
 assert.equal(requests.length,before+4);
 assert(!ctx.VerveSite);
 await ready('water');assert.equal(requests.length,before+4);
}
test().catch(e=>{console.error(e);process.exitCode=1;});
