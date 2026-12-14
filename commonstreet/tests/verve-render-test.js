// Real r128 projections, scene traversal and shader arithmetic. The renderer
// records pass inputs only. GPU compilation and frame timing need a preview.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../lib/three.min.js'),V=T.Vector3,M=T.Matrix4;
const read=name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8');
function load(options={}){
 const ctx=vm.createContext({THREE:{...T,ShaderChunk:{...T.ShaderChunk}},VerveSite:{},GL2:true,
  QUALITY:{level:2},climateUniforms:{uWetness:{value:.7}},qp:new URLSearchParams('q=2'),...options});
 for(const name of ['render-budget','shade','depth','sun-filter'])
  vm.runInContext(read('streets/verve/'+name),ctx,{filename:name+'.js'});
 return ctx;
}
const ctx=load(),frame=ctx.VerveFrame;
function close(a,b){assert(Math.abs(a-b)<1e-8,a+' != '+b);}
function camera(){
 const c=new T.PerspectiveCamera(58,1.6,.12,2600);
 c.position.set(0,1.7,10);c.updateMatrixWorld();return c;
}
function renderer(){
 return {target:new T.WebGLRenderTarget(64,64),color:new T.Color(0x334455),alpha:.4,autoClear:true,
  capabilities:{isWebGL2:true},shadowMap:{autoUpdate:true,needsUpdate:true,type:T.PCFSoftShadowMap},
  getRenderTarget(){return this.target;},setRenderTarget(t){this.target=t;},clear(){},
  getClearAlpha(){return this.alpha;},getClearColor(c){return c.copy(this.color);},
  setClearColor(c,a){this.color.set(c);this.alpha=a;}};
}

// Evaluate the shipped tap locations and weights. Its vec2 arithmetic is
// componentwise, so run those declarations once per axis as scalar JS.
function filterMath(chunk){
 const body=chunk.match(/float\s+verveShadow\s*\([^)]*\)\s*{([^}]+)}/)[1];
 const declarations=body.match(/vec2\s+\w+\s*=[^;]+;/g);
 const pairs=declarations.join('\n');
 const vars=Array.from(pairs.matchAll(/(\w+)\s*=/g),m=>m[1]);
 const prelude=body.slice(0,body.indexOf(declarations[0])).replace(/vec3\s+(\w+)\s*=([^;]+);/,(_,name,expr)=>
  'const '+name+'={'+[...'xyz'].map(k=>k+':'+expr.replace(/\.xyz/g,'.'+k)).join(',')+'};');
 const taps=body.slice(body.indexOf(declarations.at(-1))+declarations.at(-1).length);
 return vm.runInNewContext(`(size,shadow,bias,texture)=>{
  const any=Boolean,vec2=Number,lessThan=(p,b)=>p.x<b||p.y<b,greaterThan=(p,b)=>p.x>b||p.y>b;
  ${prelude.replace(/\.xy/g,'')}
  const fract=x=>x-Math.floor(x),vec3=(x,y,z)=>[x,y,z],verveSunDepth=null;
  function axis(size,pos){
   ${pairs.replace(/vec2/g,'const').replace(/pos\.xy/g,'pos')}
   return {${vars}};
  }
  const X=axis(size.x,pos.x),Y=axis(size.y,pos.y);
  ${vars.map(v=>'const '+v+'={x:X.'+v+',y:Y.'+v+'};').join('\n')}
  ${taps.replace(/float/g,'const').replace(/(\w+)\.xy/g,'$1.x,$1.y')}
 }`);
}
function filter(){
 for(const options of [{GL2:false},{VerveSite:null},{qp:new URLSearchParams('pcf=packed')}]){
  const off=load(options);
  assert(!off.VerveSunFilter);
  assert.equal(off.THREE.ShaderChunk.lights_fragment_begin,T.ShaderChunk.lights_fragment_begin);
  assert.equal(off.THREE.ShaderChunk.shadowmap_pars_fragment,T.ShaderChunk.shadowmap_pars_fragment);
 }
 const chunks=ctx.THREE.ShaderChunk,compare=filterMath(chunks.shadowmap_pars_fragment);
 assert.match(chunks.lights_fragment_begin,/verveShadow\s*\(/);
 const w=16,h=8,clamp=(i,n)=>Math.max(0,Math.min(n-1,i));
 const size={x:w,y:h};
 for(const [x,y,z] of [[-.01,0,.3],[0,-.01,.3],[1.01,1,.5],[1,1.01,.8],[.5,.5,.99]])
  assert.equal(compare(size,{x,y,z,w:1},.02,()=>assert.fail('sampled outside the shadow frustum')),1);
 function sample(x,y,z){
  const depth=((clamp(x,w)*17+clamp(y,h)*7+3)%23)/22;
  return Number(z<=depth);
 }
 for(const z of [0,.31,.5,.92,1])for(let j=0;j<=h*4;j++)for(let i=0;i<=w*4;i++){
  const x=i/4-.5,y=j/4-.5,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
  // Expand r128 PCFSoft's nine terms, including the mixed outer
  // corners, into all sixteen nearest comparisons with edge clamping.
  const wx=[1-fx,1,1,fx],wy=[1-fy,1,1,fy];
  let sum=0,calls=0;
  for(let b=0;b<4;b++)for(let a=0;a<4;a++)sum+=wx[a]*wy[b]*sample(ix+a-1,iy+b-1,z);
  const actual=compare(size,{x:i/(2*w),y:j/(2*h),z:2*z+.125,w:2},-.0625,(_, [u,v,d])=>{
   calls++;
   const s=u*w-.5,t=v*h-.5,l=Math.floor(s),b=Math.floor(t),a=s-l,c=t-b;
   const row=k=>sample(l,k,d)*(1-a)+sample(l+1,k,d)*a;
   return row(b)*(1-c)+row(b+1)*c;
  });
  assert.equal(calls,4);close(actual,sum/9);
 }
}

function prime(){
 const r=renderer(),prev=r.target,scene=new T.Scene(),light=new T.DirectionalLight(),filter=ctx.VerveSunFilter;
 const mat=new T.MeshStandardMaterial(),basic=new T.MeshBasicMaterial(),params=new Map();
 const prior={},handle={};
 let bound=prior;
 const gl={TEXTURE_2D:1,TEXTURE_COMPARE_MODE:2,TEXTURE_COMPARE_FUNC:3,COMPARE_REF_TO_TEXTURE:4,LEQUAL:5,
  getParameter:()=>bound,bindTexture:(t,obj)=>{bound=obj;},
  texParameteri:(t,k,v)=>{assert.equal(bound,handle);params.set(k,v);}};
 r.getContext=()=>gl;r.properties={get:()=>({__webglTexture:handle})};
 mat.onBuild=function(shader){assert.equal(this,mat);shader.uniforms.previous={value:2};};
 scene.add(new T.Mesh(new T.BoxGeometry(),[mat,mat,basic]));
 filter.prime(r,scene,light);
 const map=light.shadow.map,shader={uniforms:{}};
 assert.equal(bound,prior);assert.equal(r.target,prev);
 assert.equal(params.get(gl.TEXTURE_COMPARE_MODE),gl.COMPARE_REF_TO_TEXTURE);
 assert.equal(params.get(gl.TEXTURE_COMPARE_FUNC),gl.LEQUAL);
 assert.equal(map.texture.minFilter,T.NearestFilter);
 assert(map.depthTexture.isDepthTexture);
 assert.equal(map.depthTexture.minFilter,T.LinearFilter);assert.equal(map.depthTexture.magFilter,T.LinearFilter);
 mat.onBuild(shader,r);
 assert.equal(shader.uniforms.previous.value,2);
 assert.equal(shader.uniforms.verveSunDepth.value,map.depthTexture);
 assert(mat.defines.VERVE_COMPARE&&!basic.defines?.VERVE_COMPARE);
 filter.prime(r,scene,light);assert.equal(light.shadow.map,map);assert.equal(filter.count(),1);
}
filter();prime();

const pane=(x,z=0)=>({center:new V(x,1.7,z),normal:new V(0,0,1),half:1.1,y0:.24,h:3.6});
function captures(){
 const c=camera(),r=renderer(),prev=r.target,hidden=new T.Mesh();
 Object.assign(ctx,{camera:c,renderer:r,scene:new T.Scene(),V3:V,REFL:{hide:[hidden]}});
 const core=read('core');
 vm.runInContext(core.slice(core.indexOf('const _rtv='),core.indexOf('function renderReflection(')),ctx);
 const w=973,h=609,target=new T.WebGLRenderTarget(w,h),full=target.viewport.clone();
 const rc=new T.PerspectiveCamera(),uv=new M();
 function capture(face,points,fail=false){
  let checked=0;
  r.render=(_,eye)=>{
   assert.equal(eye,rc);assert.equal(r.target,target);assert(!hidden.visible&&!r.shadowMap.autoUpdate);
   const {x:l,y:b,z:width,w:height}=target.viewport;
   assert(l>=0&&b>=0&&width>0&&height>0&&l+width<=w&&b+height<=h);
   assert(width*height<w*h,'expected a cropped reflection');
   const identity=eye.projectionMatrix.clone().multiply(eye.projectionMatrixInverse);
   identity.elements.forEach((v,i)=>close(v,i%5===0?1:0));
   for(const p of points){
    const q=new T.Vector4(p.x,p.y,p.z,1).applyMatrix4(uv);
    if(q.w<=0||q.x<0||q.y<0||q.x>q.w||q.y>q.w)continue;
    const x=w*q.x/q.w,y=h*q.y/q.w,ndc=p.clone().project(eye);
    assert(x>=l&&x<=l+width&&y>=b&&y<=b+height,'valid receiver clipped');
    close(l+(ndc.x+1)*width/2,x);close(b+(ndc.y+1)*height/2,y);
    checked++;
   }
   if(fail)throw Error('reflection interrupted');
  };
  const run=()=>ctx.capturePlanar(rc,target,uv,face?.normal||new V(0,1,0),
   face?face.center.clone().addScaledVector(face.normal,.06):new V(0,.016,0),face);
  if(fail)assert.throws(run,/reflection interrupted/);else run();
  assert(checked>8);assert(target.viewport.equals(full));
  assert.equal(r.target,prev);assert(hidden.visible&&r.shadowMap.autoUpdate);
 }
 function panes(...faces){
  frame.begin(c);
  assert(!frame.collect(pane(100)));assert(!frame.collect(pane(0,15)));
  const points=[];
  for(const f of faces){
   assert(frame.collect(f));
   for(const y of [f.y0,1.7,f.h])for(let i=-10;i<=10;i++){
    const s=i*f.half/10;
    points.push(new V(f.center.x+s*f.normal.z,y,f.center.z-s*f.normal.x));
   }
  }
  capture(faces[0],points);
 }
 panes(pane(-2),pane(2));
 // A pane extends past the eye as the player walks parallel to the glass.
 c.position.x=.65;c.updateMatrixWorld();
 panes({...pane(0,9),half:3,normal:new V(1,0,0)});
 const points=[];
 for(let x=-35;x<=35;x++)for(const d of [3,6,12,33,90,900])
  points.push(new V(x,.016,c.position.z-d));
 capture(null,points);
 c.lookAt(0,0,-3);c.rotateZ(.17);c.setViewOffset(1200,800,64,83,1110,704);c.updateMatrixWorld();
 capture(null,points,true);
 assert.equal(frame.roadWindow(c,w,h),null);
 c.position.y=-1;c.updateMatrixWorld();assert.equal(frame.roadWindow(c,w,h),null);
}
function cadence(){
 const c=camera(),front=pane(0),r={last:10,cam:c.clone(),eye:c.position.clone(),orientation:c.quaternion.clone(),front};
 const wet=t=>frame.wet(r,c,10+t),glass=(t,moved=true,f=front)=>frame.glass(r,c,10+t,f,moved);
 assert(!frame.sunlight(10,1/60)&&frame.sunlight(10,1/30));
 for(const t of [-1,0])assert(frame.sunlight(10,t)&&glass(t,false)&&wet(t));
 assert(!wet(.01)&&!glass(.01)&&!glass(.01,false,pane(3)));
 assert(glass(.01,false,pane(0,.5)));
 assert(!glass(.07,false)&&glass(.15,false)&&glass(.07));
 assert(wet(.15)&&!wet(.08));
 c.position.x=.4;
 assert(wet(.08)&&!glass(.08),'stagger moving mirrors when the wet road refreshed');
 ctx.climateUniforms.uWetness.value=.04;assert(!wet(.09)&&wet(.17));
 ctx.climateUniforms.uWetness.value=.7;
 frame.lighting(10.075,true);assert(!wet(.075)&&!glass(.075));
 frame.lighting(10.075,false);assert(glass(.075));
 for(const change of [()=>c.position.z+=3,()=>c.rotateY(.24),()=>c.fov-=8,()=>c.aspect=1]){
  c.copy(r.cam);change();assert(wet(.005)&&glass(.005),'camera cut must refresh both mirrors');
 }
}
captures();cadence();

const block=()=>new T.Mesh(new T.BoxGeometry(4,4,1),new T.MeshStandardMaterial());
function depth(){
 const d=ctx.VerveDepth,r=renderer(),world=new T.Scene(),c=camera(),main=new T.WebGLRenderTarget(2560,1440);
 const wall=block(),sign=block(),glass=block(),behind=block(),tiny=block(),other=block();
 sign.material.alphaTest=.3;glass.material.transparent=true;behind.position.z=20;tiny.scale.setScalar(.01);other.layers.set(3);
 world.add(wall,sign,glass,behind,tiny,other);world.updateMatrixWorld();
 const wavy=block(),batch=new T.InstancedMesh(wall.geometry,wall.material,2);
 wavy.material.onBeforeCompile=s=>{s.vertexShader+='transformed.x+=0.1;';};
 batch.setColorAt(0,new T.Color());
 assert(!d.eligible(batch)&&!d.eligible(wavy));
 assert(!d.draw(r,world,c,new T.WebGLMultisampleRenderTarget(2560,1440)));
 assert(!d.draw(r,world,c,new T.WebGLRenderTarget(640,480)));
 world.overrideMaterial=glass.material;assert(!d.draw(r,world,c,main));world.overrideMaterial=null;
 for(const fail of [1,2,0]){
  let calls=0,pre;
  r.render=(scene,eye)=>{
   calls++;assert(eye===c&&r.target===main);
   if(calls===1){
    pre=scene;assert(pre!==world&&pre.children.length===1&&pre.children[0]===wall);
    assert(!pre.overrideMaterial.colorWrite&&pre.overrideMaterial.depthWrite);
    assert(r.autoClear&&!r.shadowMap.needsUpdate);
   }else assert(scene===world&&r.shadowMap.needsUpdate&&!r.autoClear);
   if(calls===fail)throw Error('depth interrupted');
  };
  const draw=()=>d.draw(r,world,c,main);
  if(fail)assert.throws(draw,/depth interrupted/);else assert(draw());
  assert.equal(calls,fail||2);assert(r.autoClear&&r.shadowMap.needsUpdate);
  assert(!pre.children.length&&wall.parent===world&&!world.overrideMaterial);
 }
}
depth();

function shade(){
 const shade=ctx.VerveShade,world=new T.Scene(),c=camera(),sun=new T.DirectionalLight(),r=renderer();
 const prev=r.target,color=r.color.clone(),wall=block(),door=block(),actor=new T.SkinnedMesh(wall.geometry,wall.material);
 const lamps=new T.InstancedMesh(wall.geometry,wall.material,2),off=block();
 actor.bind(new T.Skeleton([new T.Bone()]));off.layers.set(3);
 for(const o of [sun,wall,door,actor,lamps,off]){o.castShadow=true;world.add(o);}
 let passes,fail,selected=false,base;
 ctx.VerveCrowd={
  select(){selected=true;if(fail==='selection')throw Error('shadow interrupted');},
  restore(){selected=false;}
 };
 r.render=(s,eye)=>{
  assert(!selected&&eye===sun.shadow.camera&&!r.shadowMap.needsUpdate);
  assert.equal(r.color.getHex(),0xffffff);assert.equal(r.alpha,1);
  const moving=r.target===sun.shadow.map;
  if(!moving)base=r.target;
  else{
   const pass=s.children.find(o=>o.material.isShaderMaterial);
   assert(pass.material.depthTest&&pass.material.depthWrite);
   assert(pass.material.uniforms.base.value===base.texture);
   assert.equal(base.width,r.target.width);assert.equal(base.height,r.target.height);
  }
  passes.push({nodes:[...s.children],moving});
  if(fail===(moving?'moving':'fixed'))throw Error('shadow interrupted');
 };
 function draw(t,count){
  passes=[];world.updateMatrixWorld();
  const ok=shade.draw(t,r,world,c,sun);
  assert.equal(ok,count>0);assert.equal(passes.length,count);
  if(count===2)assert(!passes[0].moving);
  if(count)assert(passes[count-1].moving);
  assert(!selected&&r.target===prev&&r.color.equals(color)&&r.alpha===.4);
  return passes.at(-1)?.nodes;
 }
 function proxy(nodes,o){
  const node=nodes.find(n=>n.matrixWorld===o.matrixWorld);
  assert(node&&node!==o&&node.geometry===o.geometry&&node.material.isMeshDepthMaterial);
  assert(o.parent===world);return node;
 }
 const live=draw(1,2),fixed=passes[0].nodes;
 assert.equal(fixed.length,3);
 proxy(fixed,wall);proxy(fixed,door);
 assert(proxy(fixed,lamps).instanceMatrix===lamps.instanceMatrix);
 assert(proxy(live,actor).skeleton===actor.skeleton);
 assert(proxy(draw(1.03,1),actor).bindMatrix===actor.bindMatrix);
 door.position.x=.7;
 proxy(draw(1.06,2),door);assert.equal(passes[0].nodes.length,2);
 door.position.x=1.4;
 proxy(draw(1.09,1),door);
 lamps.setMatrixAt(0,new M().makeTranslation(4,0,0));lamps.instanceMatrix.needsUpdate=true;
 assert(proxy(draw(1.12,2),lamps).count===2);
 actor.visible=false;
 assert(!draw(1.15,1).some(n=>n.isSkinnedMesh));
 sun.position.x=1;draw(1.18,2);draw(1.21,1);
 draw(1.6,2);draw(1.5,2);
 const extra=new T.PointLight();extra.castShadow=true;world.add(extra);
 draw(1.53,0);extra.visible=false;draw(1.56,2);
 r.capabilities.isWebGL2=false;draw(1.59,0);r.capabilities.isWebGL2=true;
 sun.shadow.map.dispose();sun.shadow.map=null;sun.shadow.mapSize.setScalar(1024);
 draw(1.62,2);assert.equal(sun.shadow.map.width,1024);
 // Fail a rebuild caused only by departing geometry. The immediate retry
 // must replace the incomplete base, even though the sun didn't move.
 wall.visible=false;
 for(const stage of ['selection','fixed','moving']){
  const pending=stage!=='moving';
  r.shadowMap.needsUpdate=pending;fail=stage;
  assert.throws(()=>draw(stage==='moving'?1.71:1.65,2),/shadow interrupted/);
  assert(!selected&&r.target===prev&&r.color.equals(color)&&r.alpha===.4);
  assert.equal(r.shadowMap.needsUpdate,pending,stage+' failure changed the pending shadow request');
  fail=null;
  if(stage==='fixed'){draw(1.68,2);assert.equal(passes[0].nodes.length,0);}
 }
}
shade();
console.log('Verve High shadow filtering, reflection crops and refresh, depth passes and shadow recovery passed.');
