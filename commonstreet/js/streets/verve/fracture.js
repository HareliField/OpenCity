/* Street response in the High inspection district, in metres. Intact
 * panels retain the exact survey planes. A damaged panel swaps those
 * planes for one deformation field used for every road contact. */
globalThis.VerveFracture=(()=>{
 const S=VerveWorksPlan,T=THREE,{clamp,noise,ramp}=VerveField,step=.05;
 const route={x:258.45,z:355.52};
 const panels=[];
 // Do not span a buried chamber, the open service cut, a curb return,
 // a gutter seat, or the transition to the adjoining block.
 function panel(z0,z1,x0=249.15,x1=262.85){
  panels.push(Object.freeze({x0,z0,x1,z1}));
 }
 panel(328,336);panel(336,342);panel(342,349.5);
 panel(349.5,350.5,252,262.85);panel(350.5,355.4);
 panel(355.4,356.6,249.15,252.5);panel(355.4,356.6,253.7,262.85);
 panel(356.6,362);panel(362,368);panel(368,376);
 function support(b){
  const xs=b.x0<256&&b.x1>256?[b.x0,256,b.x1]:[b.x0,b.x1],faces=[];
  for(let k=1;k<xs.length;k++){
   const x=xs[k-1],u=xs[k],z=b.z0,v=b.z1;
   const a=[x,S.surface(x,z),z],e=[x,S.surface(x,v),v],c=[u,S.surface(u,v),v],d=[u,S.surface(u,z),z];
   // Preserve NW–SE diagonal, especially on approach to a crosswalk.
   faces.push([a,e,c],[a,c,d]);
  }
  const positions=[],uv=[];
  for(const f of faces)for(const [x,y,z] of f){
   positions.push(x,y,z);uv.push(x/7,-z/7);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('groundState',new T.Float32BufferAttribute(new Float32Array(positions.length),3));
  g.computeVertexNormals();g.computeBoundingSphere();
  return {g,faces};
 }
 function overlap(b,x,z,s=0){
  return x>=b.x0-s&&x<=b.x1+s&&z>=b.z0-s&&z<=b.z1+s;
 }
 function bond(x,z){
  const end=Math.min(x-249.15,262.85-x,z-328,376-z);
  // The west lateral and the concrete collar carry their own surfaces.
  const clay=Math.max(x-252,Math.abs(z-350)-.5);
  const collar=Math.max(Math.abs(x-253.1)-.60,Math.abs(z-356)-.60);
  const flare=10.08-Math.abs(x-256)-3.95*(1-ramp(335.95,340,z));
  return ramp(.002,.115,Math.min(end,clay,collar,flare));
 }
 function create(source,sheet){
  const root=new T.Group(),sites=[],records=[],tiles=[],pending=[],settle=[];
  root.name='Verve / replaceable paving';scene.add(root);
  // Close the 9 mm height difference to the crossing's visual sheet.
  // Collision ends on the original shared datum. No extra support slab.
  const edge=[];
  for(const z of [328,376]){
   const [a,b]=z===328?[249.15,262.85]:[262.85,249.15];
   edge.push(a,0,z,b,0,z,a,-.009,z,b,0,z,b,-.009,z,a,-.009,z);
  }
  const joint=new T.BufferGeometry();
  joint.setAttribute('position',new T.Float32BufferAttribute(edge,3));
  joint.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(edge.length*2/3),2));
  joint.computeVertexNormals();
  const seal=new T.Mesh(joint,source.asphalt);seal.name='Verve / crossing seal';root.add(seal);
  const mat=VerveScarFinish.material(source.asphalt);
  globalThis.VerveSunFilter?.bind?.(mat);
  // Intact triangles share the street shader. Keep the rupture shader
  // out of every undamaged pixel until this panel has actually moved.
  const intact=typeof qp!=='undefined'&&qp.get('course')==='shared'?mat:source.asphalt;
  const pixels=new Uint8Array(321*961);
  const mask=new T.DataTexture(pixels,321,961,GL2?T.RedFormat:T.LuminanceFormat);
  mask.minFilter=mask.magFilter=T.LinearFilter;mask.generateMipmaps=false;mask.needsUpdate=true;
  // A marking or the lip of a pond cannot span unsupported pavement.
  function trim(m,world){
   if(!m)return;
   const inject=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-torn-paving';
   m.onBeforeCompile=sh=>{
    inject.call(m,sh);sh.uniforms.tornRoad={value:mask};
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tornRoad;')
     .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      vec2 tearUV=((${world}-vec2(248.,328.))*20.+.5)/vec2(321.,961.);
      if(texture2D(tornRoad,tearUV).r>.13)discard;`);
   };
  }
  trim(source.paint,'vWP.xz');trim(sheet?.material,'patchXZ');
  for(const b of panels){
   const {g,faces}=support(b),mesh=new T.Mesh(g,intact);
   mesh.name='Verve / wearing course '+b.x0+' '+b.z0;mesh.receiveShadow=true;
   root.add(mesh);
   const tile=Object.assign(newTerrain(false),b,{faces,verve:true,bottom:S.sectionFloor});
   // Reserve the bounded survey arrays during loading. In ordinary use
   // each panel submits only its two surveyed triangles per half-street.
   const grid=VerveField.create(b,step,S.surface,{sharedEdges:true});
   const node={b,mesh,original:g,tile,grid,active:false,islands:[]};
   // Index only the tile here. The common ground lookup reads this panel
   // directly, so no intact face can remain underneath a later depression.
   finishTerrain(tile);tiles.push(node);
  }
  const at=(x,z)=>tiles.find(o=>overlap(o.b,x,z));
  function height(x,z){
   if(x<249.15||x>262.85||z<328||z>376)return null;
   const o=at(x,z);
   if(!o)return null;
   return o.active?o.grid.height(x,z):S.surface(x,z);
  }
  function sample(x,z){
   const o=at(x,z);
   if(!o?.active)return {depth:0,grit:0,fracture:0};
   const g=o.grid,i=Math.round((x-o.b.x0)/step),j=Math.round((o.b.z1-z)/step),n=i*g.column+j;
   return {depth:g.state[3*n],fracture:g.state[3*n+1],grit:g.state[3*n+2]};
  }
  function switchSurface(o,active){
   o.active=active;o.mesh.geometry=active?o.grid.geo:o.original;
   o.mesh.material=active?mat:intact;
   if(active)o.tile.buildFieldBody=o.grid.install;else delete o.tile.buildFieldBody;
   const previous=STREETS_PHYS.bodies.get(o.tile);
   if(previous){
    physRemove(previous);STREETS_PHYS.bodies.set(o.tile,terrainBody(o.tile));
   }
  }
  function detail(o,x,z){
   const {grid:g,b,islands}=o,{nx,nz,column,geo,datum}=g,idx=geo.index.array;
   if(!islands.some(p=>Math.hypot(x-p.x,z-p.z)<.15))islands.push({x,z});
   let used=0;
   function quad(i,j,u,v){
    const p=i*column+j,r=u*column+j,t=i*column+v,w=u*column+v;
    idx[used++]=p;idx[used++]=r;idx[used++]=t;
    idx[used++]=w;idx[used++]=t;idx[used++]=r;
   }
   // Retain the original planes outside the broken area. Never shorten
   // a diagonal at the crown or the change of grade.
   const size=12;
   for(let i=0;i<nx;i+=size)for(let j=0;j<nz;j+=size){
    const u=Math.min(nx,i+size),v=Math.min(nz,j+size);
    const bend=Math.abs(datum[i*column+j]+datum[u*column+v]-datum[u*column+j]-datum[i*column+v]);
    const nearby=islands.some(p=>p.x>=b.x0+i*step-1.22&&p.x<=b.x0+u*step+1.22&&
     p.z>=b.z1-v*step-1.22&&p.z<=b.z1-j*step+1.22);
    if(bend<.000001&&!nearby)quad(i,j,u,v);
    else for(let U=i;U<u;U++)for(let V=j;V<v;V++)quad(U,V,U+1,V+1);
   }
   geo.setDrawRange(0,used);
   geo.index.updateRange.offset=0;geo.index.updateRange.count=used;geo.index.needsUpdate=true;
  }
  function disturb(x,z,seed){
   let changed=0,deepest=0,loss=0;
   const angle=noise(seed,916)*Math.PI*2,c=Math.cos(angle),s=Math.sin(angle);
   for(const o of tiles){
    const b=o.b;
    if(!overlap(b,x,z,1.03))continue;
    const g=o.grid;
    const {nx,nz,heights,datum,column,state}=g;
    const l=Math.max(0,Math.floor((x-1.03-b.x0)/step)),r=Math.min(nx,Math.ceil((x+1.03-b.x0)/step));
    const a=Math.max(0,Math.floor((b.z1-z-1.03)/step)),e=Math.min(nz,Math.ceil((b.z1-z+1.03)/step));
    let affected=0;
    for(let i=l;i<=r;i++)for(let j=a;j<=e;j++){
     const I=Math.round((b.x0-248)/step)+i,J=Math.round((b.z1-328)/step)-j;
     const X=248+step*I,Z=328+step*J,glue=bond(X,Z);
     if(!glue)continue;
     const dx=X-x,dz=Z-z,u=(dx*c-dz*s)/.72,v=(dx*s+dz*c)/.59;
     const rough=noise(I+seed,J),a=Math.atan2(v,u);
     const lobes=.105*Math.sin(5*a+.3)+.085*Math.cos(3*a+angle)+.064*Math.sin(9*a+seed);
     const r=Math.hypot(u,v)/(1+lobes+.086*(rough-.5));
     if(r>1.36)continue;
     const n=i*column+j,d=datum[n]-heights[n];
     const face=1-ramp(.85,1.018,r),core=1-ramp(.49,.96,r);
     const cut=(.076+.019*rough)*face+(.054+.018*noise(I-19,J+seed))*core;
     const rim=ramp(.91,1.018,r)*(1-ramp(1.04,1.34,r));
     const buckling=rim*(.009+.033*noise(Math.floor(I/2),Math.floor(J/2)));
     const depth=glue*(cut-buckling);
     const next=cut>0?Math.min(.31,Math.max(d,depth)+.32*Math.min(cut,Math.max(0,d))):d>.005?d:Math.min(d,depth);
     if(Math.abs(next-d)<.00002)continue;
     const dv=g.set(n,datum[n]-next);
     // Shared boundary nodes carry half the area on either side.
     loss-=dv*(i===0||i===nx?.5:1)*(j===0||j===nz?.5:1);
     state[n*3]=datum[n]-heights[n];
     state[n*3+1]=Math.max(state[n*3+1],glue*(1-ramp(.02,.23,Math.abs(r-.95))));
     state[n*3+2]=Math.max(state[n*3+2],face*(.44+.56*rough));
     pixels[J*321+I]=Math.min(255,Math.abs(next)*33000);
     deepest=Math.max(deepest,next);affected++;
    }
    if(!affected)continue;
    g.flush();detail(o,x,z);
    if(!o.active)switchSurface(o,true);
    changed+=affected;
   }
   if(!changed)return null;
   mask.needsUpdate=true;
   return {x,z,seed,changed,deepest,netRemovedL:loss*1000};
  }
  const grade=(x,z)=>height(x,z)??builtStreetHeight(x,z);
  function retire(g){
   if(!g)return;
   root.remove(g);
   g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
  }
  function rebuild(site){
   retire(site.geo);
   site.geo=VerveScarFinish.relief(site.x,site.z,height,site.seed,sample);
   root.add(site.geo);
  }
  function impact(x,y,z,delay=0){
   if(![x,y,z,delay].every(Number.isFinite)||delay<0||delay>2||pending.length>=8)return false;
   const floor=height(x,z);
   if(floor===null||Math.abs(y-floor)>.62||bond(x,z)<.08)return false;
   pending.push({x,z,delay});return true;
  }
  const debris=VerveFragments.create(root,grade);
  function stepDamage(dt){
   if(!(dt>0))return;
   // Break the driving surface first. Show newly uncovered aggregate
   // as the dust clears, one small patch per frame.
   if(settle.length&&debris.age>.09)rebuild(settle.shift());
   let applied=false;
   for(let i=pending.length-1;i>=0;i--){
    const e=pending[i];e.delay-=dt;
    if(e.delay>1e-7||applied)continue;
    pending.splice(i,1);
    const change=disturb(e.x,e.z,records.length+7);
    if(!change)continue;
    const {x,z,seed}=change;
    records.push(change);applied=true;
    let merged=false;
    for(const item of sites){
     const d=Math.hypot(item.x-x,item.z-z);
     if(d<.54)merged=true;
     if(d<3.25&&!settle.includes(item)){
      if(item.geo)item.geo.visible=false;
      settle.push(item);
     }
    }
    if(!merged&&sites.length<18){
     const item={x,z,seed};sites.push(item);settle.push(item);
    }
    debris.release(x,z,seed);
   }
   debris.step(dt);
  }
  function reset(){
   pending.length=records.length=settle.length=0;debris.reset();
   for(const item of sites)retire(item.geo);
   sites.length=0;
   for(const o of tiles)if(o.active){
    switchSurface(o,false);o.grid.reset();o.islands.length=0;
   }
   pixels.fill(0);mask.needsUpdate=true;
  }
  function report(){
   return {count:records.length,pending:pending.length,last:records.length?{...records.at(-1)}:null,
    panels:tiles.filter(o=>o.active).length,...debris.report()};
  }
  function warm(){
   const ready=debris.warm();
   // Exercise both retained finishes during the existing off-screen
   // setup. The ordinary field, incident records and bodies stay intact.
   const mark=VerveScarFinish.relief(256,352,grade,7,sample);
   root.add(mark);
   const probe=tiles.find(o=>!o.active);
   if(probe)probe.mesh.material=mat;
   return ()=>{
    if(probe&&!probe.active)probe.mesh.material=intact;
    ready?.();retire(mark);
   };
  }
  return {fragments:debris,warm,impact,height,sample,step:stepDamage,sync:()=>debris.step(0),reset,report,tiles,root};
 }
 return {panels,route,create,bond};
})();
